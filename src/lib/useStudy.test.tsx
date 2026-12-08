// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStudy } from './useStudy'
import type { FinishResult } from './useStudy'
import { dayKey, formatHMS } from './time'
import { STORAGE_KEYS } from './storage'

const T0 = new Date(2026, 0, 15, 10, 0, 0).getTime()
const adv = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })
const stored = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null')

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(T0)
})
afterEach(() => vi.useRealTimers())

describe('useStudy: timer', () => {
  it('starts at zero, counts while running, freezes while paused, continues on resume', () => {
    const { result } = renderHook(() => useStudy())
    expect(result.current.active).toBeNull()
    expect(formatHMS(result.current.elapsedMs)).toBe('00:00:00')

    act(() => result.current.start())
    adv(3_100)
    expect(formatHMS(result.current.elapsedMs)).toBe('00:00:03')

    act(() => result.current.pause())
    adv(20_000)
    expect(formatHMS(result.current.elapsedMs)).toBe('00:00:03')
    expect(result.current.active?.status).toBe('paused')

    act(() => result.current.resume())
    adv(2_100)
    expect(formatHMS(result.current.elapsedMs)).toBe('00:00:05')
  })

  it('updates the display once per second without skipping', () => {
    const { result } = renderHook(() => useStudy())
    act(() => result.current.start())
    const seen: string[] = []
    for (let i = 0; i < 12; i++) {
      adv(500)
      seen.push(formatHMS(result.current.elapsedMs))
    }
    expect([...new Set(seen)]).toEqual(['00:00:00', '00:00:01', '00:00:02', '00:00:03', '00:00:04', '00:00:05', '00:00:06'].slice(0, new Set(seen).size))
    const secs = [...new Set(seen)].map((s) => Number(s.slice(-2)))
    secs.forEach((s, i) => i && expect(s - secs[i - 1]).toBe(1))
  })

  it('is accurate after the tab was backgrounded (timers throttled, wall clock moved)', () => {
    const { result } = renderHook(() => useStudy())
    act(() => result.current.start())
    adv(1_100)
    // Browser froze our timers for 5 minutes; only the wall clock advanced.
    vi.setSystemTime(Date.now() + 300_000)
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(result.current.elapsedMs).toBeGreaterThanOrEqual(301_000)
    expect(result.current.elapsedMs).toBeLessThan(302_000)
  })

  it('ignores start while a session is active and pause/resume in wrong states', () => {
    const { result } = renderHook(() => useStudy())
    act(() => result.current.resume())
    act(() => result.current.pause())
    expect(result.current.active).toBeNull()
    act(() => result.current.start())
    const id = result.current.active!.id
    adv(1_000)
    act(() => result.current.start())
    expect(result.current.active!.id).toBe(id)
    expect(result.current.active!.startedAt).toBe(T0)
    act(() => result.current.resume())
    expect(result.current.active!.status).toBe('running')
  })
})

describe('useStudy: finishing', () => {
  it('records the session exactly once, even when finish is called twice', () => {
    const { result } = renderHook(() => useStudy())
    act(() => result.current.start())
    adv(5_100)
    let r1: FinishResult | null = null
    let r2: FinishResult | null = null
    act(() => { r1 = result.current.finish(); r2 = result.current.finish() })
    expect(r1).not.toBeNull()
    expect(r2).toBeNull()
    expect(result.current.sessions).toHaveLength(1)
    expect(stored(STORAGE_KEYS.sessions)).toHaveLength(1)
    expect(result.current.totalMs).toBe(5_100)
    expect(result.current.active).toBeNull()
    expect(localStorage.getItem(STORAGE_KEYS.active)).toBeNull()
    expect(formatHMS(result.current.elapsedMs)).toBe('00:00:00')
  })

  it('excludes paused time from the recorded duration', () => {
    const { result } = renderHook(() => useStudy())
    act(() => result.current.start())
    adv(4_000)
    act(() => result.current.pause())
    adv(60_000)
    act(() => result.current.resume())
    adv(6_000)
    act(() => { result.current.finish() })
    const s = result.current.sessions[0]
    expect(s.durationMs).toBe(10_000)
    expect(s.end - s.start).toBe(70_000)
    expect(s.segments).toHaveLength(2)
  })

  it('finishing while paused works and never counts the pause', () => {
    const { result } = renderHook(() => useStudy())
    act(() => result.current.start())
    adv(7_000)
    act(() => result.current.pause())
    adv(120_000)
    let r: FinishResult | null = null
    act(() => { r = result.current.finish() })
    expect(r!.durationMs).toBe(7_000)
  })

  it('supports back-to-back sessions with distinct ids', () => {
    const { result } = renderHook(() => useStudy())
    for (let i = 0; i < 3; i++) {
      act(() => result.current.start())
      adv(2_000)
      act(() => { result.current.finish() })
    }
    expect(result.current.sessions).toHaveLength(3)
    expect(new Set(result.current.sessions.map((s) => s.id)).size).toBe(3)
    expect(result.current.totalMs).toBe(6_000)
  })

  it('does not save sub-second sessions but still resets the timer', () => {
    const { result } = renderHook(() => useStudy())
    act(() => result.current.start())
    adv(300)
    let r: FinishResult | null = null
    act(() => { r = result.current.finish() })
    expect(r!.recorded).toBe(false)
    expect(result.current.sessions).toHaveLength(0)
    expect(result.current.active).toBeNull()
  })

  it('reports level-up when a threshold is crossed (and only then)', () => {
    localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify([
      { id: 'old', start: T0 - 4e6, end: T0 - 4e6 + 3_595_000, durationMs: 3_595_000, segments: [[T0 - 4e6, T0 - 4e6 + 3_595_000]] },
    ]))
    const { result } = renderHook(() => useStudy())
    expect(result.current.growth.level).toBe(1)
    act(() => result.current.start())
    adv(10_000)
    let r: FinishResult | null = null
    act(() => { r = result.current.finish() })
    expect(r!.levelBefore).toBe(1)
    expect(r!.levelAfter).toBe(2)
    expect(result.current.growth.level).toBe(2)

    act(() => result.current.start())
    adv(5_000)
    act(() => { r = result.current.finish() })
    expect(r!.levelBefore).toBe(2)
    expect(r!.levelAfter).toBe(2)
  })

  it('never lowers progress: totals only grow', () => {
    const { result } = renderHook(() => useStudy())
    let last = 0
    for (let i = 0; i < 4; i++) {
      act(() => result.current.start())
      adv(1_500 * (i + 1))
      act(() => { result.current.finish() })
      expect(result.current.totalMs).toBeGreaterThanOrEqual(last)
      last = result.current.totalMs
      vi.setSystemTime(Date.now() + 3 * 86_400_000) // days off
    }
  })
})

describe('useStudy: persistence ("refresh")', () => {
  it('restores a running session and counts the time that passed while closed', () => {
    const first = renderHook(() => useStudy())
    act(() => first.result.current.start())
    adv(5_000)
    first.unmount()
    vi.setSystemTime(Date.now() + 10_000) // page was closed for 10s
    const { result } = renderHook(() => useStudy())
    expect(result.current.active?.status).toBe('running')
    expect(result.current.elapsedMs).toBeGreaterThanOrEqual(15_000)
    expect(result.current.elapsedMs).toBeLessThan(15_100)
  })

  it('restores a paused session without adding time', () => {
    const first = renderHook(() => useStudy())
    act(() => first.result.current.start())
    adv(5_000)
    act(() => first.result.current.pause())
    first.unmount()
    vi.setSystemTime(Date.now() + 3_600_000)
    const { result } = renderHook(() => useStudy())
    expect(result.current.active?.status).toBe('paused')
    expect(result.current.elapsedMs).toBe(5_000)
    act(() => result.current.resume())
    adv(2_100)
    expect(formatHMS(result.current.elapsedMs)).toBe('00:00:07')
  })

  it('finishing a restored session records it once', () => {
    const first = renderHook(() => useStudy())
    act(() => first.result.current.start())
    adv(5_000)
    first.unmount()
    const { result } = renderHook(() => useStudy())
    act(() => { result.current.finish() })
    expect(result.current.sessions).toHaveLength(1)
    expect(result.current.sessions[0].durationMs).toBe(5_000)
    const again = renderHook(() => useStudy())
    expect(again.result.current.sessions).toHaveLength(1)
    expect(again.result.current.active).toBeNull()
  })

  it('drops a leftover active timer whose session was already recorded (crash safety)', () => {
    const { result } = renderHook(() => useStudy())
    act(() => result.current.start())
    adv(3_000)
    const leftover = localStorage.getItem(STORAGE_KEYS.active)!
    act(() => { result.current.finish() })
    localStorage.setItem(STORAGE_KEYS.active, leftover) // simulate crash before clearing
    const again = renderHook(() => useStudy())
    expect(again.result.current.active).toBeNull()
    expect(again.result.current.sessions).toHaveLength(1)
  })

  it('survives malformed localStorage', () => {
    for (const k of Object.values(STORAGE_KEYS)) localStorage.setItem(k, '{not json')
    const { result } = renderHook(() => useStudy())
    expect(result.current.sessions).toEqual([])
    expect(result.current.active).toBeNull()
    expect(result.current.prefs.character).toBe('cat')
    expect(result.current.prefs.goalMin).toBe(120)
  })

  it('survives wrong-shaped data', () => {
    localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify([1, 'x', { id: 5 }, { id: 'a', start: 'n', end: 1, durationMs: 2 }]))
    localStorage.setItem(STORAGE_KEYS.active, JSON.stringify({ status: 'running', startedAt: 'yesterday' }))
    localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify({ character: 'dragon', color: 7, goalMin: -3 }))
    const { result } = renderHook(() => useStudy())
    expect(result.current.sessions).toEqual([])
    expect(result.current.active).toBeNull()
    expect(result.current.prefs).toMatchObject({ character: 'cat', color: 'lavender', goalMin: 120 })
  })

  it('syncs when another tab changes storage', () => {
    const { result } = renderHook(() => useStudy())
    localStorage.setItem(STORAGE_KEYS.active, JSON.stringify({ id: 'other', status: 'running', startedAt: Date.now() - 4_000, segments: [], runStartedAt: Date.now() - 4_000 }))
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.active })) })
    expect(result.current.active?.id).toBe('other')
    expect(result.current.elapsedMs).toBeGreaterThanOrEqual(4_000)
  })
})

describe('useStudy: daily totals and prefs', () => {
  it('splits a session that crosses local midnight across both days', () => {
    vi.setSystemTime(new Date(2026, 0, 15, 23, 59, 40).getTime())
    const { result } = renderHook(() => useStudy())
    act(() => result.current.start())
    adv(30_000)
    act(() => { result.current.finish() })
    const d1 = dayKey(new Date(2026, 0, 15, 12).getTime())
    const d2 = dayKey(new Date(2026, 0, 16, 12).getTime())
    expect(result.current.byDay[d1]).toBe(20_000)
    expect(result.current.byDay[d2]).toBe(10_000)
    expect(result.current.totalMs).toBe(30_000)
  })

  it('pauses across midnight are not attributed to any day', () => {
    vi.setSystemTime(new Date(2026, 0, 15, 23, 59, 50).getTime())
    const { result } = renderHook(() => useStudy())
    act(() => result.current.start())
    adv(5_000)
    act(() => result.current.pause())
    adv(60_000) // pause runs past midnight
    act(() => result.current.resume())
    adv(5_000)
    act(() => { result.current.finish() })
    const total = Object.values(result.current.byDay).reduce((a, b) => a + b, 0)
    expect(total).toBe(10_000)
  })

  it('persists character/color/goal and never touches progress', () => {
    const { result } = renderHook(() => useStudy())
    act(() => result.current.start())
    adv(4_000)
    act(() => { result.current.finish() })
    const before = result.current.totalMs
    act(() => result.current.setPrefs({ character: 'alien', color: 'rose' }))
    act(() => result.current.setPrefs({ goalMin: 60 }))
    expect(result.current.totalMs).toBe(before)
    expect(stored(STORAGE_KEYS.prefs)).toMatchObject({ character: 'alien', color: 'rose', goalMin: 60 })
    expect(renderHook(() => useStudy()).result.current.prefs).toMatchObject({ character: 'alien', color: 'rose', goalMin: 60 })
  })
})
