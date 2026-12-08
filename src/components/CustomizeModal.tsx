import Modal from './Modal'
import Character from './Character'
import { CHARACTERS, COLORS, GOAL_OPTIONS } from '../lib/types'
import type { Prefs } from '../lib/types'
import { formatGoal } from '../lib/time'

interface Props {
  prefs: Prefs
  level: number
  onChange: (patch: Partial<Prefs>) => void
  onClose: () => void
}

type PickerProps = Pick<Props, 'prefs' | 'onChange'> & { level: number }

function Lock() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 018 0v3" />
    </svg>
  )
}

export function CharacterPicker({ prefs, level, onChange }: PickerProps) {
  return (
    <div role="radiogroup" aria-label="Character" className="grid grid-cols-3 gap-2">
      {CHARACTERS.map((c) => {
        const selected = prefs.character === c.id
        const locked = level < c.unlockLevel
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-disabled={locked}
            aria-label={locked ? `${c.name}, unlocks at Level ${c.unlockLevel}` : c.name}
            data-autofocus={selected ? '' : undefined}
            onClick={() => !locked && onChange({ character: c.id })}
            className={`flex flex-col items-center rounded-2xl border px-1 pb-2 pt-1 transition-colors ${
              selected ? 'border-accent bg-accent-soft' : 'border-transparent hover:bg-accent-soft/50'
            } ${locked ? 'cursor-not-allowed' : ''}`}
          >
            <Character character={c.id} color={prefs.color} level={level} fill={locked ? 0 : undefined} className={`h-[5.5rem] w-full ${locked ? 'opacity-60' : ''}`} />
            <span className={`text-sm font-semibold ${locked ? 'text-ink/60' : ''}`}>{c.name}</span>
            <span className="flex h-4 items-center gap-1 text-xs text-ink/60">
              {locked && <><Lock />Level {c.unlockLevel}</>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function ColorPicker({ prefs, onChange }: Pick<Props, 'prefs' | 'onChange'>) {
  return (
    <div role="radiogroup" aria-label="Body color" className="flex justify-between">
      {COLORS.map((c) => {
        const selected = prefs.color === c.id
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={c.name}
            title={c.name}
            onClick={() => onChange({ color: c.id })}
            className="flex h-11 w-11 items-center justify-center rounded-full"
          >
            <span
              className={`block h-8 w-8 rounded-full transition-shadow ${selected ? 'ring-2 ring-accent-dark ring-offset-2 ring-offset-ivory' : 'ring-1 ring-ink/10'}`}
              style={{ backgroundColor: c.fill }}
            />
          </button>
        )
      })}
    </div>
  )
}

export function GoalPicker({ prefs, onChange }: Pick<Props, 'prefs' | 'onChange'>) {
  return (
    <div role="radiogroup" aria-label="Daily goal" className="grid grid-cols-5 gap-2">
      {GOAL_OPTIONS.map((m) => {
        const selected = prefs.goalMin === m
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange({ goalMin: m })}
            className={`h-11 rounded-xl border text-sm font-semibold transition-colors ${
              selected ? 'border-accent bg-accent-soft text-accent-dark' : 'border-line bg-paper hover:bg-accent-soft/50'
            }`}
          >
            {formatGoal(m)}
          </button>
        )
      })}
    </div>
  )
}

export default function CustomizeModal({ prefs, level, onChange, onClose }: Props) {
  const character = CHARACTERS.find((c) => c.id === prefs.character && level >= c.unlockLevel) ?? CHARACTERS[0]
  const color = COLORS.find((c) => c.id === prefs.color) ?? COLORS[0]
  return (
    <Modal
      title="Your study buddy"
      onClose={onClose}
      footer={<button type="button" onClick={onClose} className="btn-primary h-12 w-full text-base">Done</button>}
    >
      <div className="flex flex-col items-center">
        <Character character={character.id} color={color.id} level={level} className="h-44 w-44" title={`${character.name} preview`} />
        <p className="mt-1 text-xl font-bold">{character.name}</p>
        <p className="text-sm text-ink/60">Grows with every session.</p>
      </div>

      <div className="mt-5">
        <CharacterPicker prefs={prefs} level={level} onChange={onChange} />
      </div>

      <div className="mb-1 mt-5 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">Color</h3>
        <span className="text-sm text-ink/60" aria-live="polite">{color.name}</span>
      </div>
      <ColorPicker prefs={prefs} onChange={onChange} />
    </Modal>
  )
}
