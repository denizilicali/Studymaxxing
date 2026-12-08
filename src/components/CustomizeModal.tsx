import Modal from './Modal'
import Character from './Character'
import { CHARACTERS, COLORS } from '../lib/types'
import type { Prefs } from '../lib/types'

interface Props {
  prefs: Prefs
  level: number
  onChange: (patch: Partial<Prefs>) => void
  onClose: () => void
}

export default function CustomizeModal({ prefs, level, onChange, onClose }: Props) {
  return (
    <Modal title="Customize" onClose={onClose}>
      <p className="mb-5 text-sm text-ink/70">Your growth stays with you, whoever you pick.</p>

      <div role="radiogroup" aria-label="Character" className="grid grid-cols-3 gap-2">
        {CHARACTERS.map((c) => {
          const selected = prefs.character === c.id
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={selected}
              data-autofocus={selected ? '' : undefined}
              onClick={() => onChange({ character: c.id })}
              className={`relative flex flex-col items-center rounded-3xl border-2 bg-white p-2 pb-3 shadow-soft transition ${
                selected ? 'border-accent' : 'border-transparent'
              }`}
            >
              <Character character={c.id} color={prefs.color} level={level} className="h-20 w-20" />
              <span className="text-sm font-extrabold">{c.name}</span>
              {selected && (
                <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs text-white" aria-hidden="true">✓</span>
              )}
            </button>
          )
        })}
      </div>

      <h3 className="mb-3 mt-6 text-sm font-extrabold uppercase tracking-wide text-ink/70">Body color</h3>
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
              {selected && <span aria-hidden="true">✓</span>}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-6 h-14 w-full rounded-full bg-accent text-lg font-extrabold text-white shadow-soft"
      >
        Done
      </button>
    </Modal>
  )
}
