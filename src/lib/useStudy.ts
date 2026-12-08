import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ActiveTimer, Prefs, Session } from './types'
import { loadActive, loadPrefs, loadSessions, saveActive, savePrefs, saveSessions, STORAGE_KEYS } from './storage'
import { activeElapsed, segmentsDuration, splitByDay } from './time'
import { getGrowth } from './growth'

export interface FinishResult {
  durationMs: number
  recorded: boolean
  levelBefore: number
  levelAfter: number
  fractionBefore: number
  fractionAfter: number
  totalBefore: number
  totalAfter: number
}

function initialState() {
  const sessions = loadSessions()
  let active = loadActive()
  // Crash safety: if the session was already recorded but the active timer wasn't cleared.
  if (active && sessions.some((s) => s.id === sessionId(active!))) {
    active = null
    saveActive(null)
  }
  return { sessions, active }
}

const sessionId = (a: ActiveTimer) => `s-${a.startedAt}`

export function useStudy() {
  const init = useRef(initialState())
  const [sessions, setSessions] = useState<Session[]>(init.current.sessions)
  const [active, setActive] = useState<ActiveTimer | null>(init.current.active)
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs)
  const [now, setNow] = useState(() => Date.now())

  const sessionsRef = useRef(sessions)
  const activeRef = useRef(active)
  const finishing = useRef(false)

  const commitSessions = (next: Session[]) => {
    sessionsRef.current = next
    setSessions(next)
    saveSessions(next)
  }
  const commitActive = (next: ActiveTimer | null) => {
    activeRef.current = next
    setActive(next)
    saveActive(next)
  }

  // Tick while running; resync immediately when the tab becomes visible again.
  const running = active?.status === 'running'
  useEffect(() => {
    setNow(Date.now())
    if (!running) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    const sync = () => setNow(Date.now())
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('focus', sync)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('focus', sync)
    }
  }, [running])

  // Keep multiple tabs consistent.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && !Object.values(STORAGE_KEYS).includes(e.key)) return
      const s = initialState()
      sessionsRef.current = s.sessions
      activeRef.current = s.active
      setSessions(s.sessions)
      setActive(s.active)
      setPrefsState(loadPrefs())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const start = useCallback(() => {
    if (activeRef.current) return
    const t = Date.now()
    commitActive({ status: 'running', startedAt: t, segments: [], runStartedAt: t })
    setNow(t)
  }, [])

  const pause = useCallback(() => {
    const a = activeRef.current
    if (!a || a.status !== 'running' || a.runStartedAt == null) return
    const t = Math.max(Date.now(), a.runStartedAt)
    commitActive({ ...a, status: 'paused', segments: [...a.segments, [a.runStartedAt, t]], runStartedAt: null })
    setNow(t)
  }, [])

  const resume = useCallback(() => {
    const a = activeRef.current
    if (!a || a.status !== 'paused') return
    const t = Date.now()
    commitActive({ ...a, status: 'running', runStartedAt: t })
    setNow(t)
  }, [])

  const finish = useCallback((): FinishResult | null => {
    const a = activeRef.current
    if (!a || finishing.current) return null
    finishing.current = true
    try {
      const t = Date.now()
      const segments =
        a.status === 'running' && a.runStartedAt != null
          ? [...a.segments, [a.runStartedAt, Math.max(t, a.runStartedAt)] as [number, number]]
          : a.segments
      const durationMs = segmentsDuration(segments)
      const before = sessionsRef.current
      const totalBefore = before.reduce((n, s) => n + s.durationMs, 0)
      const recorded = durationMs >= 1000
      let totalAfter = totalBefore
      if (recorded) {
        const id = sessionId(a)
        if (!before.some((s) => s.id === id)) {
          const end = segments[segments.length - 1][1]
          commitSessions([...before, { id, start: a.startedAt, end, durationMs, segments }])
          totalAfter += durationMs
        }
      }
      commitActive(null)
      const gb = getGrowth(totalBefore)
      const ga = getGrowth(totalAfter)
      return {
        durationMs,
        recorded,
        levelBefore: gb.level,
        levelAfter: ga.level,
        fractionBefore: gb.fraction,
        fractionAfter: ga.fraction,
        totalBefore,
        totalAfter,
      }
    } finally {
      finishing.current = false
    }
  }, [])

  const setPrefs = useCallback((patch: Partial<Prefs>) => {
    setPrefsState((p) => {
      const next = { ...p, ...patch }
      savePrefs(next)
      return next
    })
  }, [])

  const totalMs = useMemo(() => sessions.reduce((n, s) => n + s.durationMs, 0), [sessions])
  const byDay = useMemo(() => {
    const out: Record<string, number> = {}
    for (const s of sessions) for (const [k, v] of Object.entries(splitByDay(s.segments))) out[k] = (out[k] ?? 0) + v
    return out
  }, [sessions])

  return {
    sessions, active, prefs, now,
    elapsedMs: activeElapsed(active, now),
    totalMs, byDay, growth: getGrowth(totalMs),
    start, pause, resume, finish, setPrefs,
  }
}
