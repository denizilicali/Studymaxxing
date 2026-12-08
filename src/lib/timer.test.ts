import { describe, expect, it } from 'vitest'
import { finishTimer, pauseTimer, resumeTimer, startTimer } from './timer'
import { activeElapsed } from './time'

const T = 1_700_000_000_000

describe('timer transitions', () => {
  it('counts up from zero while running', () => {
    const a = startTimer(T)
    expect(activeElapsed(a, T)).toBe(0)
    expect(activeElapsed(a, T + 5_000)).toBe(5_000)
  })

  it('does not count paused time', () => {
    let a = startTimer(T)
    a = pauseTimer(a, T + 10_000)
    expect(activeElapsed(a, T + 10_000)).toBe(10_000)
    expect(activeElapsed(a, T + 999_000)).toBe(10_000)
    a = resumeTimer(a, T + 60_000)
    expect(activeElapsed(a, T + 65_000)).toBe(15_000)
  })

  it('handles many pause/resume cycles', () => {
    let a = startTimer(T)
    let t = T
    for (let i = 0; i < 20; i++) {
      t += 3_000
      a = pauseTimer(a, t)
      t += 7_000
      a = resumeTimer(a, t)
    }
    t += 3_000
    expect(activeElapsed(a, t)).toBe(21 * 3_000)
    expect(a.segments).toHaveLength(20)
  })

  it('ignores invalid transitions', () => {
    const run = startTimer(T)
    expect(resumeTimer(run, T + 1)).toBe(run)
    const paused = pauseTimer(run, T + 1000)
    expect(pauseTimer(paused, T + 2000)).toBe(paused)
  })

  it('clamps a backwards clock instead of producing negative time', () => {
    let a = startTimer(T)
    a = pauseTimer(a, T - 60_000)
    expect(activeElapsed(a, T)).toBe(0)
    const b = resumeTimer(pauseTimer(startTimer(T), T + 5_000), T - 10_000)
    expect(b.runStartedAt).toBe(T + 5_000)
  })

  it('finish while running closes the open interval', () => {
    const a = pauseTimer(resumeTimer(pauseTimer(startTimer(T, 'x'), T + 4_000), T + 9_000), T + 9_000)
    const { session } = finishTimer(resumeTimer(a, T + 20_000), T + 26_000)
    expect(session?.durationMs).toBe(4_000 + 6_000)
    expect(session?.segments).toEqual([[T, T + 4_000], [T + 20_000, T + 26_000]])
    expect(session?.start).toBe(T)
    expect(session?.end).toBe(T + 26_000)
    expect(session?.id).toBe('x')
  })

  it('finish while paused uses only already-banked time', () => {
    const a = pauseTimer(startTimer(T), T + 8_000)
    expect(finishTimer(a, T + 500_000).session?.durationMs).toBe(8_000)
  })

  it('does not record sub-second sessions', () => {
    const { session, durationMs } = finishTimer(startTimer(T), T + 400)
    expect(session).toBeNull()
    expect(durationMs).toBe(400)
  })

  it('generates unique ids even at the same millisecond', () => {
    expect(startTimer(T).id).not.toBe(startTimer(T).id)
  })
})
