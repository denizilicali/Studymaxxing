import { useState } from 'react'
import Character from './Character'
import { CharacterPicker, ColorPicker, GoalPicker } from './CustomizeModal'
import type { Prefs } from '../lib/types'

interface Props {
  prefs: Prefs
  level: number
  onChange: (patch: Partial<Prefs>) => void
  onDone: () => void
}

const cta = 'h-16 w-full rounded-full bg-accent text-lg font-extrabold uppercase tracking-wide text-white shadow-soft hover:bg-accent-dark'

export default function Onboarding({ prefs, level, onChange, onDone }: Props) {
  const [step, setStep] = useState(0)
  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-5 pb-8 pt-8">
      <p className="text-center text-sm font-extrabold uppercase tracking-[0.2em] text-accent-dark">Studymaxxing</p>
      <p className="mt-1 text-center text-xs text-ink/70">Step {step + 1} of 2</p>

      {step === 0 ? (
        <section className="mt-4 flex flex-1 flex-col" aria-labelledby="ob-title">
          <h1 id="ob-title" className="text-center text-3xl font-extrabold">Choose your study buddy</h1>
          <Character character={prefs.character} color={prefs.color} level={level} className="mx-auto my-2 h-48 w-48" title="Preview of your study buddy" />
          <CharacterPicker prefs={prefs} level={level} onChange={onChange} />
          <div className="mt-5"><ColorPicker prefs={prefs} onChange={onChange} /></div>
          <div className="mt-auto pt-6">
            <button type="button" className={cta} onClick={() => setStep(1)}>Next</button>
          </div>
        </section>
      ) : (
        <section className="mt-4 flex flex-1 flex-col" aria-labelledby="ob-title">
          <h1 id="ob-title" className="text-center text-3xl font-extrabold">Set a daily goal</h1>
          <p className="mt-2 text-center text-sm text-ink/70">Your buddy fills with color as you study. Pick a goal that feels friendly; you can change it any time.</p>
          <Character character={prefs.character} color={prefs.color} level={level} fill={0.45} className="mx-auto my-4 h-52 w-52" title="Your buddy filling with color" />
          <GoalPicker prefs={prefs} onChange={onChange} />
          <div className="mt-auto flex gap-3 pt-6">
            <button type="button" onClick={() => setStep(0)} className="h-16 rounded-full bg-white px-6 text-base font-extrabold text-accent-dark shadow-soft">Back</button>
            <button type="button" className={cta} onClick={onDone}>Get started</button>
          </div>
        </section>
      )}
    </main>
  )
}
