import { useEffect, useState } from 'react'

// «6 420 BYN», «4.9», «128»: приставка, число и хвост. Число считаем, остальное оставляем как есть.
const NUM = /^([^\d-]*)(-?\d[\d\s\u00a0\u202f]*(?:[.,]\d+)?)([\s\S]*)$/

function parse(value) {
  const text = String(value ?? '')
  const m = text.match(NUM)
  if (!m) return null
  const raw = m[2]
  const num = parseFloat(raw.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'))
  if (!Number.isFinite(num)) return null
  const frac = raw.match(/[.,](\d+)$/)
  return { text, prefix: m[1], suffix: m[3], num, decimals: frac ? frac[1].length : 0, grouped: /[\s\u00a0\u202f]/.test(raw) }
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Число плавно «докручивается» до значения при появлении и при каждом изменении (новый заказ на лету).
export default function CountUp({ value, duration = 900 }) {
  // в значение может прийти и разметка (например, «сумма <small>BYN</small>»): её показываем как есть
  const plain = typeof value === 'string' || typeof value === 'number'
  const parsed = plain ? parse(value) : null
  const key = plain ? String(value) : ''
  const to = parsed ? parsed.num : 0
  const [anim, setAnim] = useState({ key: '', from: 0, to: 0, t: 0 })

  useEffect(() => {
    if (!parsed || reduced()) return undefined
    let frame = 0
    let start = 0
    const from = anim.to
    const step = (now) => {
      if (!start) start = now
      const p = Math.min(1, (now - start) / duration)
      setAnim({ key, from, to, t: 1 - (1 - p) ** 3 })
      if (p < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (!parsed) return plain ? key : (value ?? null)
  if (reduced()) return parsed.text
  const fresh = anim.key === key
  if (fresh && anim.t >= 1) return parsed.text
  // до первого кадра показываем прошлое значение (при первом показе это 0), дальше докручиваем до нового
  const current = fresh ? anim.from + (anim.to - anim.from) * anim.t : anim.to
  const shown = current.toLocaleString('ru-RU', {
    minimumFractionDigits: parsed.decimals, maximumFractionDigits: parsed.decimals, useGrouping: parsed.grouped,
  })
  return `${parsed.prefix}${shown}${parsed.suffix}`
}
