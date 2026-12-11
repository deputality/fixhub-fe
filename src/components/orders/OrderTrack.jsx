import { Check } from 'lucide-react'

const STEPS = [
  { status: 'New', label: 'Новый' },
  { status: 'Confirmed', label: 'Подтверждён' },
  { status: 'InProgress', label: 'В работе' },
  { status: 'Completed', label: 'Выполнен' },
]

// Трек заказа: четыре точки с заполнением по статусу. У отменённого заказа трека нет: он показан серым значком статуса.
export default function OrderTrack({ status, large = false }) {
  const idx = STEPS.findIndex((s) => s.status === status)
  if (idx < 0) return null
  return (
    <ol className={`ord-track${large ? ' ord-track--lg' : ''}`} aria-label={`Статус заказа: ${STEPS[idx].label}`}>
      {STEPS.map((s, i) => {
        // выполненный заказ: все точки закрашены
        const done = i < idx || (idx === STEPS.length - 1 && i === idx)
        const now = i === idx && !done
        return (
          <li key={s.status} className={done ? 'done' : now ? 'now' : ''} aria-current={i === idx ? 'step' : undefined}>
            <span className="ord-track-dot">{done && <Check size={large ? 13 : 11} strokeWidth={3} />}</span>
            <span className="ord-track-lbl">{s.label}</span>
          </li>
        )
      })}
    </ol>
  )
}
