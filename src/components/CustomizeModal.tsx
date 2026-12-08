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

export function CharacterPicker({ prefs, level, onChange }: Omit<Props, 'onClose'>) {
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
            aria-label={locked ? `${c.name}, locked until Level ${c.unlockLevel}` : c.name}
            data-autofocus={selected ? '' : undefined}
            onClick={() => !locked && onChange({ character: c.id })}
            className={`relative flex flex-col items-center rounded-3xl border-2 bg-white p-2 pb-3 shadow-soft transition ${
              selected ? 'border-accent' : 'border-transparent'
            } ${locked ? 'cursor-not-allowed' : ''}`}
          >
            <Character character={c.id} color={prefs.color} level={level} fill={locked ? 0 : undefined} className="h-20 w-20" />
            <span className="text-sm font-extrabold">{c.name}</span>
            <span className="text-[11px] text-ink/70">{locked ? `Unlocks at Level ${c.unlockLevel}` : '\u00a0'}</span>
            {locked && (
              <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink/70 text-[11px] font-extrabold text-white" aria-hidden="true">
                {c.unlockLevel}
              </span>
            )}
            {selected && (
              <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs text-white" aria-hidden="true">{'\u2713'}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function ColorPicker({ prefs, onChange }: Pick<Props, 'prefs' | 'onChange'>) {
  return (
    <div role="radiogroup" aria-label="Body color" className="grid grid-cols-6 gap-2">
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
            style={{ backgroundColor: c.fill }}
            className={`flex aspect-square min-h-11 items-center justify-center rounded-full border-4 text-lg font-extrabold shadow-soft ${
              selected ? 'border-accent' : 'border-white'
            }`}
          >
            {selected && <span aria-hidden="true">{'\u2713'}</span>}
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
            className={`h-12 rounded-full text-sm font-extrabold shadow-soft ${
              selected ? 'bg-accent text-white' : 'bg-white text-accent-dark'
            }`}
          >
            {formatGoal(m)}
          </button>
        )
      })}
    </div>
  )
}

const H3 = 'mb-3 mt-6 text-sm font-extrabold uppercase tracking-wide text-ink/70'

export default function CustomizeModal({ prefs, level, onChange, onClose }: Props) {
  return (
    <Modal title="Customize" onClose={onClose}>
      <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink/70">Characters</h3>
      <CharacterPicker prefs={prefs} level={level} onChange={onChange} />
      <p className="mt-2 text-xs text-ink/70">New friends unlock as your brain grows. Your growth stays with you, whoever you pick.</p>

      <h3 className={H3}>Body color</h3>
      <ColorPicker prefs={prefs} onChange={onChange} />

      <h3 className={H3}>Daily goal</h3>
      <GoalPicker prefs={prefs} onChange={onChange} />

      <button type="button" onClick={onClose} className="mt-6 h-14 w-full rounded-full bg-accent text-lg font-extrabold text-white shadow-soft">
        Done
      </button>
    </Modal>
  )
}
