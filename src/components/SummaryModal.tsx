import Modal from './Modal'
import type { Session } from '../lib/types'
import { dayKey, formatShort, lastDays } from '../lib/time'

interface Props {
  sessions: Session[]
  byDay: Record<string, number>
  totalMs: number
  now: number
  onClose: () => void
}

const fmtDate = (ms: number) =>
  new Date(ms).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

export default function SummaryModal({ sessions, byDay, totalMs, now, onClose }: Props) {
  const days = lastDays(7, now)
  const todayKey = dayKey(now)
  const max = Math.max(60_000, ...days.map((d) => byDay[d.key] ?? 0))
  const recent = [...sessions].sort((a, b) => b.end - a.end).slice(0, 6)

  return (
    <Modal title="Study summary" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4">
          <p className="eyebrow">Total</p>
          <p className="text-2xl font-extrabold">{formatShort(totalMs)}</p>
        </div>
        <div className="card p-4">
          <p className="eyebrow">Today</p>
          <p className="text-2xl font-extrabold">{formatShort(byDay[todayKey] ?? 0)}</p>
        </div>
      </div>

      <h3 className="mb-2 mt-6 eyebrow">Last 7 days</h3>
      <ul className="card flex h-36 items-end gap-2 p-3">
        {days.map((d) => {
          const ms = byDay[d.key] ?? 0
          const isToday = d.key === todayKey
          return (
            <li key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[11px] font-bold leading-none">{ms > 0 ? formatShort(ms) : '–'}</span>
              <div
                className={`w-full rounded-t-xl ${isToday ? 'bar-fill' : 'bg-accent/30'}`}
                style={{ height: `${Math.max(ms > 0 ? 6 : 2, (ms / max) * 70)}%`, minHeight: 2 }}
                aria-hidden="true"
              />
              <span className={`text-[11px] leading-none ${isToday ? 'font-extrabold' : 'text-ink/70'}`}>
                {isToday ? 'Today' : d.date.toLocaleDateString('en-US', { weekday: 'short' })}
              </span>
            </li>
          )
        })}
      </ul>

      <h3 className="mb-2 mt-6 eyebrow">Recent sessions</h3>
      {recent.length === 0 ? (
        <p className="card p-4 text-sm text-ink/70">No sessions yet. Your first one will show up here.</p>
      ) : (
        <ul className="divide-y divide-ink/10 card px-4">
          {recent.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-3 text-sm">
              <span>{fmtDate(s.start)}</span>
              <span className="font-extrabold">{formatShort(s.durationMs)}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
