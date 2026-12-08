import { useEffect, useRef, useState } from 'react'
import Character from './components/Character'
import CustomizeModal from './components/CustomizeModal'
import SummaryModal from './components/SummaryModal'
import ResultModal from './components/ResultModal'
import { useStudy } from './lib/useStudy'
import type { FinishResult } from './lib/useStudy'
import Onboarding from './components/Onboarding'
import { dayKey, formatGoal, formatHMS, formatShort, splitByDay } from './lib/time'
import { CHARACTERS } from './lib/types'
import type { Mood } from './lib/types'

const primaryBtn =
  'h-16 min-w-[9rem] flex-1 rounded-full bg-accent px-6 text-lg font-extrabold text-white shadow-soft transition active:scale-[0.98] hover:bg-accent-dark'
const secondaryBtn =
  'h-14 flex-1 rounded-full bg-white px-5 text-base font-extrabold text-accent-dark shadow-soft transition active:scale-[0.98] hover:bg-accent-soft'
const ghostBtn =
  'h-16 min-w-[9rem] flex-1 rounded-full border-2 border-accent bg-white px-6 text-lg font-extrabold text-accent-dark shadow-soft transition active:scale-[0.98] hover:bg-accent-soft'

export default function App() {
  const s = useStudy()
  const [modal, setModal] = useState<'customize' | 'summary' | null>(null)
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
      if (r.levelAfter > r.levelBefore) setGrowKey((k) => k + 1)
    }
  }

  const { growth } = s
  const todayKey = dayKey(s.now)
  const liveSegments = s.active
    ? [...s.active.segments, ...(s.active.runStartedAt != null ? [[s.active.runStartedAt, s.now] as [number, number]] : [])]
    : []
  // Today's total includes the session in progress so the character fills as you study.
  const today = (s.byDay[todayKey] ?? 0) + (splitByDay(liveSegments)[todayKey] ?? 0)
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
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col items-center px-5 pb-8 pt-6">
      <h1 className="text-sm font-extrabold uppercase tracking-[0.2em] text-accent-dark">Studymaxxing</h1>

      <div className="mt-2 flex w-full flex-1 flex-col items-center justify-center">
        <Character
          character={character}
          fill={goalFill}
          color={s.prefs.color}
          level={growth.level}
          mood={mood}
          growKey={growKey}
          title={`Your ${character}, ${Math.round(goalFill * 100)}% of today's goal, growth level ${growth.level}`}
          className="h-[min(46dvh,22rem)] w-full max-w-[22rem]"
        />

        <p
          className="mt-2 text-5xl font-extrabold tabular-nums tracking-tight"
          role="timer"
          aria-label={`Study timer ${formatHMS(s.elapsedMs)}`}
        >
          {formatHMS(s.elapsedMs)}
        </p>
        <p className="mt-1 h-5 text-sm font-bold text-ink/70" aria-live="polite">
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
            ? 'Your study time is added to your growth when you finish.'
            : 'The timer keeps going until you pause or finish, even if you refresh or leave this tab.'}
        </p>
      </div>

      <section aria-label="Progress" className="mt-4 w-full rounded-3xl bg-white p-4 shadow-soft">
        <div className="flex items-baseline justify-between text-sm">
          <span>Today <strong className="ml-1 text-base font-extrabold">{formatShort(today)}</strong> <span className="text-ink/70">of {formatGoal(s.prefs.goalMin)}</span></span>
          <span className="font-extrabold">{goalMet ? '\u2713 Goal reached' : `${Math.round(goalFill * 100)}%`}</span>
        </div>
        <div
          className="mt-2 h-3 overflow-hidden rounded-full bg-accent-soft"
          role="progressbar"
          aria-label="Today's goal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(goalFill * 100)}
        >
          <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${goalFill * 100}%` }} />
        </div>
        <div className="mt-4 flex items-baseline justify-between text-sm">
          <span className="font-extrabold">Level {growth.level}</span>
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
          <div className="h-full rounded-full bg-accent/60 transition-[width] duration-700" style={{ width: `${pct}%` }} />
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
      {result && <ResultModal result={result} onClose={() => setResult(null)} />}
    </main>
  )
}
