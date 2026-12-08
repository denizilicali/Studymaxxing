import Modal from './Modal'
import { formatShort } from '../lib/time'
import { levelSpan, MAX_LEVEL } from '../lib/growth'
import type { FinishResult } from '../lib/useStudy'

export default function ResultModal({ result, onClose }: { result: FinishResult; onClose: () => void }) {
  const leveled = result.levelAfter > result.levelBefore
  const span = levelSpan(result.levelBefore)
  const pct = span > 0 ? Math.round(((result.totalAfter - result.totalBefore) / span) * 100) : 0

  let growth: string
  if (!result.recorded) growth = 'That was under a second, so nothing was added. Start again whenever you like.'
  else if (leveled) growth = `Your brain is growing: you reached Level ${result.levelAfter}!`
  else if (result.levelBefore >= MAX_LEVEL) growth = 'Fully grown, and your study time is still being saved.'
  else growth = `+${pct < 1 ? '<1' : pct}% of the way to Level ${result.levelBefore + 1}.`

  return (
    <Modal title="Nice work!" onClose={onClose}>
      <div role="status" className="space-y-3 text-center">
        {result.recorded && (
          <p className="text-4xl font-extrabold text-accent-dark">{formatShort(result.durationMs)}</p>
        )}
        {result.recorded && <p className="text-sm text-ink/70">studied this session</p>}
        <p className="rounded-3xl bg-white p-4 text-base font-bold shadow-soft">{growth}</p>
        {leveled && result.recorded && (
          <p className="text-sm font-bold text-accent-dark">Level up! Your character’s brain just got bigger.</p>
        )}
      </div>
      <button
        type="button"
        data-autofocus
        onClick={onClose}
        className="mt-6 h-14 w-full rounded-full bg-accent text-lg font-extrabold text-white shadow-soft"
      >
        Continue
      </button>
    </Modal>
  )
}
