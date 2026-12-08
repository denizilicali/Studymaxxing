import type { ActiveTimer, Segment, Session } from './types'
import { segmentsDuration } from './time'

/** Pure timer transitions. All take `now` explicitly so they are trivially testable. */

export function newId(now: number): string {
  return `s-${now}-${Math.random().toString(36).slice(2, 8)}`
}

export function startTimer(now: number, id = newId(now)): ActiveTimer {
  return { id, status: 'running', startedAt: now, segments: [], runStartedAt: now }
}

export function pauseTimer(a: ActiveTimer, now: number): ActiveTimer {
  if (a.status !== 'running' || a.runStartedAt == null) return a
  const end = Math.max(now, a.runStartedAt) // never let a backwards clock produce negative time
  const segments: Segment[] = end > a.runStartedAt ? [...a.segments, [a.runStartedAt, end]] : a.segments
  return { ...a, status: 'paused', segments, runStartedAt: null }
}

export function resumeTimer(a: ActiveTimer, now: number): ActiveTimer {
  if (a.status !== 'paused') return a
  const lastEnd = a.segments.length ? a.segments[a.segments.length - 1][1] : a.startedAt
  return { ...a, status: 'running', runStartedAt: Math.max(now, lastEnd) }
}

/** Closes any open interval and returns the session to record (or null if nothing worth saving). */
export function finishTimer(a: ActiveTimer, now: number, minMs = 1000): { session: Session | null; durationMs: number } {
  const closed = pauseTimer(a, now)
  const segments: Segment[] = closed.segments
  const durationMs = segmentsDuration(segments)
  if (durationMs < minMs) return { session: null, durationMs }
  return {
    durationMs,
    session: { id: a.id, start: a.startedAt, end: segments[segments.length - 1][1], durationMs, segments },
  }
}
