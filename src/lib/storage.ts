import { CHARACTERS, COLORS, DEFAULT_GOAL_MIN } from './types'
import type { ActiveTimer, Prefs, Segment, Session } from './types'

const K = {
  sessions: 'studymaxxing:v1:sessions',
  active: 'studymaxxing:v1:active',
  prefs: 'studymaxxing:v1:prefs',
}
export const STORAGE_KEYS = K

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or unavailable: keep running in memory */
  }
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function cleanSegments(v: unknown): Segment[] | null {
  if (!Array.isArray(v)) return null
  const out: Segment[] = []
  for (const s of v) {
    if (!Array.isArray(s) || s.length !== 2 || !num(s[0]) || !num(s[1]) || s[1] < s[0]) return null
    out.push([s[0], s[1]])
  }
  return out
}

export function sanitizeSessions(raw: unknown): Session[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: Session[] = []
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue
    const o = r as Record<string, unknown>
    if (typeof o.id !== 'string' || seen.has(o.id) || !num(o.start) || !num(o.end)) continue
    const segments = cleanSegments(o.segments) ?? (num(o.durationMs) && o.durationMs > 0 ? [[o.start, o.start + o.durationMs] as Segment] : null)
    if (!segments || segments.length === 0) continue
    const durationMs = segments.reduce((a, [s, e]) => a + (e - s), 0)
    if (durationMs <= 0) continue
    seen.add(o.id)
    out.push({ id: o.id, start: o.start, end: Math.max(o.end, o.start), durationMs, segments })
  }
  return out
}

export const loadSessions = (): Session[] => sanitizeSessions(read(K.sessions))
export const saveSessions = (s: Session[]) => write(K.sessions, s)

export function sanitizeActive(raw: unknown): ActiveTimer | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const segments = cleanSegments(o.segments)
  if (!num(o.startedAt) || !segments) return null
  const id = typeof o.id === 'string' && o.id ? o.id : `s-${o.startedAt}`
  if (o.status === 'running' && num(o.runStartedAt)) {
    return { id, status: 'running', startedAt: o.startedAt, segments, runStartedAt: o.runStartedAt }
  }
  if (o.status === 'paused') return { id, status: 'paused', startedAt: o.startedAt, segments, runStartedAt: null }
  return null
}

export const loadActive = (): ActiveTimer | null => sanitizeActive(read(K.active))
export const saveActive = (a: ActiveTimer | null) => write(K.active, a)

export function loadPrefs(): Prefs {
  const o = (read(K.prefs) ?? {}) as Record<string, unknown>
  return {
    character: CHARACTERS.find((c) => c.id === o.character)?.id ?? 'cat',
    color: COLORS.find((c) => c.id === o.color)?.id ?? 'lavender',
    goalMin: num(o.goalMin) && o.goalMin >= 5 && o.goalMin <= 720 ? Math.round(o.goalMin) : DEFAULT_GOAL_MIN,
    onboarded: o.onboarded === true,
  }
}
export const savePrefs = (p: Prefs) => write(K.prefs, p)
