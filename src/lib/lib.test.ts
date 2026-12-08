import { describe, expect, it } from 'vitest'
import { getGrowth } from './growth'
import { splitByDay, formatHMS, dayKey } from './time'
import { sanitizeSessions, sanitizeActive } from './storage'

const H = 3_600_000
describe('growth', () => {
  it('levels at thresholds', () => {
    expect(getGrowth(0).level).toBe(1)
    expect(getGrowth(H - 1).level).toBe(1)
    expect(getGrowth(H).level).toBe(2)
    expect(getGrowth(3 * H).level).toBe(3)
    expect(getGrowth(6 * H).level).toBe(4)
    expect(getGrowth(10 * H).level).toBe(5)
    expect(getGrowth(10 * H).maxed).toBe(true)
    expect(getGrowth(2 * H).fraction).toBeCloseTo(0.5)
  })
})
describe('time', () => {
  it('formats', () => expect(formatHMS(3_725_000)).toBe('01:02:05'))
  it('splits across midnight and excludes pauses', () => {
    const a = new Date(2026, 0, 1, 23, 30).getTime()
    const m = new Date(2026, 0, 2, 0, 0).getTime()
    const out = splitByDay([[a, m + 20 * 60_000], [m + 40 * 60_000, m + 50 * 60_000]])
    expect(out[dayKey(a)]).toBe(30 * 60_000)
    expect(out[dayKey(m)]).toBe(30 * 60_000)
  })
})
describe('storage sanitizing', () => {
  it('drops malformed data', () => {
    expect(sanitizeSessions('x')).toEqual([])
    expect(sanitizeSessions([{ id: 'a' }, null, { id: 'b', start: 1, end: 5001, durationMs: 5000 }])).toHaveLength(1)
    expect(sanitizeActive({ status: 'running' })).toBeNull()
    expect(sanitizeActive({ status: 'paused', startedAt: 1, segments: [[1, 2]] })?.status).toBe('paused')
  })
})
