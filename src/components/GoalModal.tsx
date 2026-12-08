import Modal from './Modal'
import { GoalPicker } from './CustomizeModal'
import type { Prefs } from '../lib/types'

interface Props {
  prefs: Prefs
  onChange: (patch: Partial<Prefs>) => void
  onClose: () => void
}

export default function GoalModal({ prefs, onChange, onClose }: Props) {
  return (
    <Modal
      title="Daily goal"
      onClose={onClose}
      footer={<button type="button" data-autofocus onClick={onClose} className="btn-primary h-12 w-full text-base">Done</button>}
    >
      <p className="mb-4 text-sm text-ink/60">Your buddy fills with color as you study toward this goal. Change it any time.</p>
      <GoalPicker prefs={prefs} onChange={onChange} />
    </Modal>
  )
}
