import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Bell, CircleAlert, CircleCheck, Info, MessageCircle, TriangleAlert, X } from 'lucide-react'

const ToastContext = createContext(null)

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext)

const LIFETIME = 3200
const EXIT = 260
const MAX_TOASTS = 3

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Set())
  // что сейчас на экране: по нему не показываем одинаковое уведомление второй раз
  const shown = useRef([])

  useEffect(() => {
    const all = timers.current
    return () => all.forEach(clearTimeout)
  }, [])

  useEffect(() => { shown.current = toasts }, [toasts])

  const later = useCallback((fn, ms) => {
    const t = setTimeout(() => {
      timers.current.delete(t)
      fn()
    }, ms)
    timers.current.add(t)
  }, [])

  const dismiss = useCallback((id) => {
    setToasts((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)))
    later(() => setToasts((list) => list.filter((t) => t.id !== id)), EXIT)
  }, [later])

  // options: { action: { label, onClick }, duration, icon: 'message' | 'bell' } — кнопка в тосте (например, «Отменить»)
  // type: 'success' | 'error' | 'warning' | 'info'; message может быть и разметкой (имя и текст сообщения).
  // warning: напоминание, что нужно сделать (не сбой). options.key: такое же уведомление не показывается второй раз, пока висит первое
  const show = useCallback((message, type = 'success', options = {}) => {
    const key = options.key ?? (typeof message === 'string' ? `${type}:${message}` : null)
    if (key && shown.current.some((t) => t.key === key && !t.leaving)) return

    const id = `${Date.now()}-${Math.random()}`
    const duration = options.duration ?? LIFETIME
    setToasts((list) => [...list.slice(-(MAX_TOASTS - 1)), { id, key, message, type, action: options.action, duration, icon: options.icon }])
    later(() => dismiss(id), duration)
  }, [dismiss, later])

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast toast-${t.type}${t.leaving ? ' leaving' : ''}`}
            role="status"
          >
            {t.icon === 'message' ? <MessageCircle size={18} /> : t.icon === 'bell' ? <Bell size={18} /> : t.type === 'error' ? <CircleAlert size={18} /> : t.type === 'warning' ? <TriangleAlert size={18} /> : t.type === 'info' ? <Info size={18} /> : <CircleCheck size={18} />}
            <span>{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => { dismiss(t.id); t.action.onClick() }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" className="toast-close" aria-label="Закрыть" onClick={() => dismiss(t.id)}>
              <X size={15} />
            </button>
            <i className="toast-bar" style={{ animationDuration: `${t.duration}ms` }} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}