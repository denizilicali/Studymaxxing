import type { ActiveTimer, Segment } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

export function formatHMS(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

/** Short human duration: "45s", "12m", "1h 05m". */
export function formatShort(ms: number, ceilMinutes = false): string {
  const total = Math.max(0, ms)
  if (!ceilMinutes && total < 60_000) return `${Math.floor(total / 1000)}s`
  const mins = ceilMinutes ? Math.ceil(total / 60_000) : Math.floor(total / 60_000)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h > 0 ? `${h}h ${pad(m)}m` : `${m}m`
}

/** Local calendar date key, e.g. "2026-12-08". */
export function dayKey(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function nextLocalMidnight(ms: number): number {
  const d = new Date(ms)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()
}

/** Splits active segments across local calendar days. Returns ms per day key. */
export function splitByDay(segments: Segment[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [s, e] of segments) {
    let cur = s
    while (cur < e) {
      const cut = Math.min(e, nextLocalMidnight(cur))
      const k = dayKey(cur)
      out[k] = (out[k] ?? 0) + (cut - cur)
      cur = cut
    }
  }
  return out
}

export function segmentsDuration(segments: Segment[]): number {
  return segments.reduce((sum, [s, e]) => sum + Math.max(0, e - s), 0)
}

export function activeElapsed(a: ActiveTimer | null, now: number): number {
  if (!a) return 0
  const open = a.status === 'running' && a.runStartedAt != null ? Math.max(0, now - a.runStartedAt) : 0
  return segmentsDuration(a.segments) + open
}

/** The last `n` local calendar days, oldest first. */
export function lastDays(n: number, now: number): { key: string; date: Date }[] {
  const d = new Date(now)
  const out: { key: string; date: Date }[] = []
  for (let i = n - 1; i >= 0; i--) {
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i, 12)
    out.push({ key: dayKey(day.getTime()), date: day })
  }
  return out
}

/** Goal label from minutes: 30 -> "30m", 120 -> "2h". */
export function formatGoal(min: number): string {
  return min % 60 === 0 ? `${min / 60}h` : min > 60 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${min}m`
}
