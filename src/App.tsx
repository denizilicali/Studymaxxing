import { useEffect, useRef, useState } from 'react'
import Character from './components/Character'
import CustomizeModal from './components/CustomizeModal'
import SummaryModal from './components/SummaryModal'
import ResultModal from './components/ResultModal'
import { useStudy } from './lib/useStudy'
import type { FinishResult } from './lib/useStudy'
import Onboarding from './components/Onboarding'
import GoalModal from './components/GoalModal'
import { dayKey, formatGoal, formatHMS, formatShort, splitByDay } from './lib/time'
import { CHARACTERS, COLORS } from './lib/types'
import { growthValue } from './lib/growth'
import type { Mood } from './lib/types'

const primaryBtn = 'btn-primary h-16 min-w-[9rem] flex-1 px-6 text-lg'
const secondaryBtn = 'btn-soft h-14 flex-1 px-5 text-base'
const ghostBtn = 'btn-ghost h-16 min-w-[9rem] flex-1 px-6 text-lg'

export default function App() {
  const s = useStudy()
  const [modal, setModal] = useState<'customize' | 'summary' | 'goal' | null>(null)
  const [result, setResult] = useState<FinishResult | null>(null)
  const [happy, setHappy] = useState(false)
  const [growKey, setGrowKey] = useState(0)
  const happyTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(happyTimer.current), [])

  const status = s.active?.status ?? 'idle'
  const character = CHARACTERS.find((c) => c.id === s.prefs.character && s.growth.level >= c.unlockLevel)?.id ?? 'cat'
  const mood: Mood = happy ? 'happy' : status === 'running' ? 'studying' : status === 'paused' ? 'paused' : 'idle'

  const onFinish = () => {
    const r = s.finish()
    if (!r) return
    setResult(r)
    if (r.recorded) {
      setHappy(true)
      window.clearTimeout(happyTimer.current)
      happyTimer.current = window.setTimeout(() => setHappy(false), 1800)
    }
  }

  const { growth } = s
  // Pulse the character whenever a new growth level is reached (live while studying).
  const prevLevel = useRef(growth.level)
  useEffect(() => {
    if (growth.level > prevLevel.current) setGrowKey((k) => k + 1)
    prevLevel.current = growth.level
  }, [growth.level])
  const todayKey = dayKey(s.now)
  const liveSegments = s.active
    ? [...s.active.segments, ...(s.active.runStartedAt != null ? [[s.active.runStartedAt, s.now] as [number, number]] : [])]
    : []
  // Today's total includes the session in progress so the character fills as you study.
  const today = (s.byDay[todayKey] ?? 0) + (splitByDay(liveSegments)[todayKey] ?? 0)
  const stageColor = (COLORS.find((c) => c.id === s.prefs.color) ?? COLORS[0]).fill
  const goalMs = s.prefs.goalMin * 60_000
  const goalFill = Math.min(1, today / goalMs)
  const goalMet = today >= goalMs
  const pct = Math.round(growth.fraction * 100)

  if (!s.prefs.onboarded) {
    return (
      <Onboarding prefs={s.prefs} level={growth.level} onChange={s.setPrefs} onDone={() => s.setPrefs({ onboarded: true })} />
    )
  }

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-full max-w-md flex-col items-center px-5 pb-8 pt-6">
      <header className="flex w-full items-center justify-between">
        <h1 className="text-base font-bold tracking-tight text-accent-dark">Studymaxxing</h1>
        <button
          type="button"
          onClick={() => setModal('goal')}
          aria-label={`Daily goal ${formatGoal(s.prefs.goalMin)}. Change goal`}
          className="btn-soft h-10 gap-1.5 px-3 text-sm"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="0.8" fill="currentColor" />
          </svg>
          Goal {formatGoal(s.prefs.goalMin)}
        </button>
      </header>

      <div className="mt-2 flex w-full flex-1 flex-col items-center justify-center">
        <div className="relative flex w-full max-w-[22rem] items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-[54%] aspect-square w-[84%] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ backgroundColor: `${stageColor}38` }}
          />
        <Character
          character={character}
          fill={goalFill}
          color={s.prefs.color}
          level={growth.level}
          progress={growthValue(growth)}
          mood={mood}
          growKey={growKey}
          title={`Your ${character}, ${Math.round(goalFill * 100)}% of today's goal, growth level ${growth.level}`}
          className="relative h-[min(44dvh,21rem)] w-full"
        />

        </div>

        <p
          className="mt-3 text-[3.5rem] font-semibold leading-none tabular-nums tracking-tight text-ink"
          role="timer"
          aria-label={`Study timer ${formatHMS(s.elapsedMs)}`}
        >
          {formatHMS(s.elapsedMs)}
        </p>
        <p className="mt-3 h-5 text-sm font-semibold text-ink/60" aria-live="polite">
          {status === 'idle' ? 'Ready when you are' : status === 'running' ? 'Studying…' : 'Paused'}
        </p>

        <div className="mt-4 flex w-full gap-3">
          {status === 'idle' && (
            <button type="button" className={primaryBtn} onClick={s.start}>Start studying</button>
          )}
          {status === 'running' && (
            <>
              <button type="button" className={ghostBtn} onClick={s.pause}>Pause</button>
              <button type="button" className={primaryBtn} onClick={onFinish}>Finish</button>
            </>
          )}
          {status === 'paused' && (
            <>
              <button type="button" className={primaryBtn} onClick={s.resume}>Resume</button>
              <button type="button" className={ghostBtn} onClick={onFinish}>Finish</button>
            </>
          )}
        </div>
        <p className="mt-3 min-h-[2.5rem] text-center text-xs text-ink/70">
          {status === 'idle'
            ? 'Your buddy grows while you study.'
            : 'The timer keeps going until you pause or finish, even if you refresh or leave this tab.'}
        </p>
      </div>

      <section aria-label="Progress" className="card mt-4 w-full p-5">
        <div className="flex items-baseline justify-between text-sm">
          <span>Today <strong className="ml-1 text-base font-bold">{formatShort(today)}</strong> <span className="text-ink/70">of {formatGoal(s.prefs.goalMin)}</span></span>
          <span className="font-bold">{goalMet ? '\u2713 Goal reached' : `${Math.round(goalFill * 100)}%`}</span>
        </div>
        <div
          className="mt-3 h-3 overflow-hidden rounded-full bg-accent-soft"
          role="progressbar"
          aria-label="Today's goal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(goalFill * 100)}
        >
          <div className="bar-fill h-full rounded-full transition-[width] duration-700" style={{ width: `${goalFill * 100}%` }} />
        </div>
        <div className="mt-4 flex items-baseline justify-between text-sm">
          <span className="font-bold">Level {growth.level}</span>
          <span className="text-xs text-ink/70">
            {growth.maxed ? 'Fully grown' : `${formatShort(growth.remainingMs, true)} to Level ${growth.level + 1}`}
          </span>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-accent-soft"
          role="progressbar"
          aria-label="Growth progress to next level"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div className="h-full rounded-full bg-accent/50 transition-[width] duration-700" style={{ width: `${pct}%` }} />
        </div>
      </section>

      <div className="mt-4 flex w-full gap-3">
        <button type="button" className={secondaryBtn} onClick={() => setModal('customize')}>Customize</button>
        <button type="button" className={secondaryBtn} onClick={() => setModal('summary')}>Study summary</button>
      </div>

      {modal === 'customize' && (
        <CustomizeModal prefs={s.prefs} level={growth.level} onChange={s.setPrefs} onClose={() => setModal(null)} />
      )}
      {modal === 'summary' && (
        <SummaryModal sessions={s.sessions} byDay={s.byDay} totalMs={s.totalMs} now={s.now} onClose={() => setModal(null)} />
      )}
      {modal === 'goal' && <GoalModal prefs={s.prefs} onChange={s.setPrefs} onClose={() => setModal(null)} />}
      {result && <ResultModal result={result} onClose={() => setResult(null)} />}
    </main>
  )
}
