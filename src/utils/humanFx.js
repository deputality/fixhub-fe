// Мелкие «живые» эффекты: прожектор за курсором на карточках, волна от касания на кнопках,
// лёгкий наклон карточек услуг и полоска прогресса прокрутки.
// Один раз вешаем делегированные слушатели на документ: компонентам ничего подключать не нужно.
const SPOT = '.pf-stat, .adm-stat, .rq-card, .prof-card'
const RIPPLE = '.btn, .ord-btn'
const TILT = '.card'
const TILT_DEG = 7
const CONFETTI_COLORS = ['#2563eb', '#7c3aed', '#16a34a', '#f59e0b', '#ef4444', '#06b6d4']

// Праздничные конфетти для удачных моментов (например, заказ оформлен)
export function burstConfetti(count = 70) {
  if (typeof document === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const layer = document.createElement('div')
  layer.className = 'fx-confetti'
  layer.setAttribute('aria-hidden', 'true')

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('i')
    const angle = (Math.random() * 120 + 30) * (Math.PI / 180)
    const power = 260 + Math.random() * 420
    piece.style.setProperty('--dx', `${Math.cos(angle) * power * (Math.random() < 0.5 ? -1 : 1)}px`)
    piece.style.setProperty('--dy', `${-Math.sin(angle) * power}px`)
    piece.style.setProperty('--rot', `${Math.round(Math.random() * 900 - 450)}deg`)
    piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length]
    piece.style.animationDuration = `${1.5 + Math.random() * 1.1}s`
    piece.style.animationDelay = `${Math.random() * 0.12}s`
    if (i % 3 === 0) piece.style.borderRadius = '50%'
    layer.appendChild(piece)
  }

  document.body.appendChild(layer)
  setTimeout(() => layer.remove(), 3200)
}

export function initHumanFx() {
  if (typeof window === 'undefined' || window.__fixhubFx) return
  window.__fixhubFx = true

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
  let frame = 0

  document.addEventListener('pointermove', (e) => {
    if (reduced.matches || !fine.matches) return
    const card = e.target instanceof Element ? e.target.closest(SPOT) : null
    if (!card) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const r = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${e.clientX - r.left}px`)
      card.style.setProperty('--my', `${e.clientY - r.top}px`)
    })
  }, { passive: true })

  // наклон карточки в сторону курсора; на выходе возвращаем в покой
  document.addEventListener('pointermove', (e) => {
    if (reduced.matches || !fine.matches) return
    const card = e.target instanceof Element ? e.target.closest(TILT) : null
    if (!card) return
    const r = card.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    card.style.setProperty('--tilt-y', `${(px * TILT_DEG).toFixed(2)}deg`)
    card.style.setProperty('--tilt-x', `${(-py * TILT_DEG).toFixed(2)}deg`)
  }, { passive: true })

  document.addEventListener('pointerout', (e) => {
    const card = e.target instanceof Element ? e.target.closest(TILT) : null
    if (!card || (e.relatedTarget instanceof Node && card.contains(e.relatedTarget))) return
    card.style.removeProperty('--tilt-x')
    card.style.removeProperty('--tilt-y')
  }, { passive: true })

  // тонкая полоска прогресса прокрутки под шапкой
  const bar = document.createElement('div')
  bar.className = 'fx-progress'
  bar.setAttribute('aria-hidden', 'true')
  document.body.appendChild(bar)
  const updateBar = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`
  }
  window.addEventListener('scroll', updateBar, { passive: true })
  window.addEventListener('resize', updateBar, { passive: true })
  updateBar()

  document.addEventListener('pointerdown', (e) => {
    if (reduced.matches) return
    const btn = e.target instanceof Element ? e.target.closest(RIPPLE) : null
    if (!btn || btn.disabled) return
    const r = btn.getBoundingClientRect()
    const dot = document.createElement('span')
    dot.className = 'fx-ripple'
    dot.style.left = `${e.clientX - r.left}px`
    dot.style.top = `${e.clientY - r.top}px`
    btn.appendChild(dot)
    dot.addEventListener('animationend', () => dot.remove(), { once: true })
  }, { passive: true })
}
