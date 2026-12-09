import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ActiveTimer, Prefs, Session } from './types'
import { loadActive, loadPrefs, loadSessions, saveActive, savePrefs, saveSessions, STORAGE_KEYS } from './storage'
import { activeElapsed, splitByDay } from './time'
import { finishTimer, pauseTimer, resumeTimer, startTimer } from './timer'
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
  if (active && sessions.some((s) => s.id === active!.id)) {
    active = null
    saveActive(null)
  }
  return { sessions, active }
}

export function useStudy() {
  const init = useRef<ReturnType<typeof initialState> | null>(null)
  if (init.current === null) init.current = initialState()
  const [sessions, setSessions] = useState<Session[]>(init.current!.sessions)
  const [active, setActive] = useState<ActiveTimer | null>(init.current!.active)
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

  // Tick while running. Ticks are aligned to the next whole second of elapsed time so the
  // display changes steadily; timestamps (not tick counts) are the source of truth.
  const running = active?.status === 'running'
  useEffect(() => {
    setNow(Date.now())
    if (!running) return
    let id: number
    const schedule = () => {
      const elapsed = activeElapsed(activeRef.current, Date.now())
      id = window.setTimeout(() => {
        setNow(Date.now())
        schedule()
      }, Math.max(50, 1000 - (elapsed % 1000) + 15))
    }
    schedule()
    const sync = () => setNow(Date.now())
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('focus', sync)
    return () => {
      window.clearTimeout(id)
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
    commitActive(startTimer(t))
    setNow(t)
  }, [])

  const pause = useCallback(() => {
    const a = activeRef.current
    if (!a || a.status !== 'running') return
    const t = Date.now()
    commitActive(pauseTimer(a, t))
    setNow(t)
  }, [])

  const resume = useCallback(() => {
    const a = activeRef.current
    if (!a || a.status !== 'paused') return
    const t = Date.now()
    commitActive(resumeTimer(a, t))
    setNow(t)
  }, [])

  const finish = useCallback((): FinishResult | null => {
    const a = activeRef.current
    if (!a || finishing.current) return null
    finishing.current = true
    try {
      const { session, durationMs } = finishTimer(a, Date.now())
      const before = sessionsRef.current
      const totalBefore = before.reduce((n, s) => n + s.durationMs, 0)
      let totalAfter = totalBefore
      if (session && !before.some((s) => s.id === session.id)) {
        commitSessions([...before, session])
        totalAfter += session.durationMs
      }
      commitActive(null)
      const gb = getGrowth(totalBefore)
      const ga = getGrowth(totalAfter)
      return {
        durationMs,
        recorded: session !== null,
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

  // Growth is live: the session in progress counts toward it as you study.
  const elapsedMs = activeElapsed(active, now)
  const liveTotalMs = totalMs + elapsedMs
  return {
    sessions, active, prefs, now,
    elapsedMs,
    totalMs, liveTotalMs, byDay, growth: getGrowth(liveTotalMs),
    start, pause, resume, finish, setPrefs,
  }
}
