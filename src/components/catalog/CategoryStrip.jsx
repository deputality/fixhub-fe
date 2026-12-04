import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

// Лента категорий: вместо системного ползунка плавный край и стрелки.
// children — кнопки-чипы; activeKey меняется при выборе категории, и выбранный чип подтягивается в видимую область.
export default function CategoryStrip({ children, activeKey, count }) {
  const ref = useRef(null)
  const [edges, setEdges] = useState({ prev: false, next: false })

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const measure = () => {
      const prev = el.scrollLeft > 4
      const next = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
      setEdges((old) => (old.prev === prev && old.next === next ? old : { prev, next }))
    }
    // ResizeObserver срабатывает сразу после подключения и при любом изменении размеров ленты или чипов
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    Array.from(el.children).forEach((child) => observer.observe(child))
    el.addEventListener('scroll', measure, { passive: true })
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', measure)
    }
  }, [count])

  useEffect(() => {
    const active = ref.current?.querySelector('.chip.active')
    // block: 'nearest' — страница не прокручивается, двигается только лента
    active?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
  }, [activeKey])

  const scrollBy = (dir) => {
    const el = ref.current
    if (el) el.scrollBy({ left: dir * Math.max(200, el.clientWidth * 0.7), behavior: 'smooth' })
  }

  return (
    <div className={`chips-wrap${edges.prev ? ' can-prev' : ''}${edges.next ? ' can-next' : ''}`}>
      <button type="button" className="chips-nav prev" aria-label="Прокрутить категории влево" tabIndex={edges.prev ? 0 : -1} onClick={() => scrollBy(-1)}>
        <ChevronLeft size={20} />
      </button>
      <div ref={ref} className="chips">{children}</div>
      <button type="button" className="chips-nav next" aria-label="Прокрутить категории вправо" tabIndex={edges.next ? 0 : -1} onClick={() => scrollBy(1)}>
        <ChevronRight size={20} />
      </button>
    </div>
  )
}
