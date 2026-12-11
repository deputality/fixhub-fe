import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import './ScrollX.css'

/* Горизонтальная прокрутка без системной полосы.
   Вместо неё: мягкое затухание у краёв, за которыми есть содержимое, и тонкий плавающий ползунок,
   который проявляется при наведении или прокрутке. Ползунок можно тянуть мышью, по дорожке можно щёлкнуть.
   Тачпад, Shift+колесо и свайп работают как обычно: прокручивается сам контейнер. */
export default function ScrollX({ className = '', children, ...rest }) {
  const viewRef = useRef(null)
  const railRef = useRef(null)
  const dragRef = useRef(null)
  const idleRef = useRef(0)
  const [m, setM] = useState({ overflow: false, start: true, end: true, size: 1, offset: 0 })
  const [active, setActive] = useState(false)

  const measure = useCallback(() => {
    const v = viewRef.current
    if (!v) return
    const { scrollLeft, scrollWidth, clientWidth } = v
    const overflow = scrollWidth - clientWidth > 1
    const size = overflow ? clientWidth / scrollWidth : 1
    const max = scrollWidth - clientWidth
    const ratio = max > 0 ? scrollLeft / max : 0
    const next = {
      overflow,
      start: scrollLeft <= 1,
      end: scrollLeft >= max - 1,
      size,
      offset: ratio * (1 - size),
    }
    setM((p) => (p.overflow === next.overflow && p.start === next.start && p.end === next.end
      && Math.abs(p.size - next.size) < 0.001 && Math.abs(p.offset - next.offset) < 0.0005 ? p : next))
  }, [])

  useLayoutEffect(measure, [measure, children])

  useEffect(() => {
    const v = viewRef.current
    if (!v || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(v)
    if (v.firstElementChild) ro.observe(v.firstElementChild)
    return () => ro.disconnect()
  }, [measure])

  useEffect(() => () => clearTimeout(idleRef.current), [])

  function wake() {
    setActive(true)
    clearTimeout(idleRef.current)
    idleRef.current = setTimeout(() => { if (!dragRef.current) setActive(false) }, 900)
  }

  function onScroll() { measure(); wake() }

  function onThumbDown(e) {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const v = viewRef.current
    const rail = railRef.current
    dragRef.current = { x: e.clientX, left: v.scrollLeft, k: v.scrollWidth / rail.clientWidth }
    e.currentTarget.setPointerCapture(e.pointerId)
    setActive(true)
  }
  function onThumbMove(e) {
    const d = dragRef.current
    if (!d) return
    viewRef.current.scrollLeft = d.left + (e.clientX - d.x) * d.k
  }
  function onThumbUp() { dragRef.current = null; wake() }

  // щелчок по дорожке: плавно переносим видимую область так, чтобы место щелчка оказалось по центру
  function onRailDown(e) {
    if (e.button !== 0 || e.target !== e.currentTarget) return
    const v = viewRef.current
    const r = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - r.left) / r.width
    v.scrollTo({ left: ratio * v.scrollWidth - v.clientWidth / 2, behavior: 'smooth' })
  }

  const cls = ['sx', className,
    m.overflow && 'sx-on',
    m.overflow && !m.start && 'sx-fade-l',
    m.overflow && !m.end && 'sx-fade-r',
    active && 'sx-active',
  ].filter(Boolean).join(' ')

  return (
    <div className={cls} {...rest}>
      <div className="sx-view" ref={viewRef} onScroll={onScroll}>{children}</div>
      {m.overflow && (
        <div className="sx-rail" ref={railRef} onPointerDown={onRailDown} aria-hidden="true">
          <div
            className="sx-thumb"
            style={{ width: `${m.size * 100}%`, transform: `translateX(${(m.offset / m.size) * 100}%)` }}
            onPointerDown={onThumbDown}
            onPointerMove={onThumbMove}
            onPointerUp={onThumbUp}
            onPointerCancel={onThumbUp}
          />
        </div>
      )}
    </div>
  )
}
