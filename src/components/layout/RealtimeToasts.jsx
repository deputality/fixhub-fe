import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { getNotifications } from '../../api/notifications'
import { isChatOpen } from '../../realtime/chatConnection'
import { useChatConnection, useChatEvent } from '../../realtime/useChat'
import { notificationPath } from '../../utils/notificationTarget'

const LIFETIME = 7000
const MAX_AT_ONCE = 3

// Всплывающие уведомления справа внизу: новое сообщение в чате, предложение по заявке, смена статуса заказа,
// отзыв и т.д. Ничего не рисует сам, только показывает тосты, пока человек в аккаунте.
export default function RealtimeToasts() {
  const { user } = useAuth()
  const { show } = useToast()
  const navigate = useNavigate()
  const role = user?.role
  const listens = Boolean(user) && role !== 'Admin'

  useChatConnection(Boolean(user))

  // id последнего уведомления, которое человек уже видел: всё, что новее, показываем тостом.
  // Старые непрочитанные при входе не всплывают
  const lastId = useRef(null)
  useEffect(() => {
    lastId.current = null
    if (!listens) return undefined
    let cancelled = false
    getNotifications()
      .then((d) => {
        if (cancelled || lastId.current !== null) return
        lastId.current = Math.max(0, ...d.items.map((n) => n.id))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [listens, user?.id])

  // Новое сообщение: если чат этого заказа сейчас открыт и виден, тост не нужен
  useChatEvent('UnreadChanged', ({ orderId, count, senderName, preview }) => {
    if (!listens || !preview || count <= 0) return
    if (isChatOpen(orderId) && document.visibilityState === 'visible') return

    const path = role === 'Performer' ? '/performer/orders' : '/orders'
    show(<span><b>{senderName}</b>{preview}</span>, 'info', {
      icon: 'message',
      duration: LIFETIME,
      action: { label: 'Открыть', onClick: () => navigate(path, { state: { openChat: orderId } }) },
    })
  })

  // Остальные уведомления: сервер сообщил, что появилось новое, берём свежие и показываем те, что ещё не видели.
  // Сообщения чата пропускаем: о них уже показал тост выше
  useChatEvent('NotificationsChanged', () => {
    if (!listens) return
    getNotifications()
      .then((d) => {
        const maxId = Math.max(0, ...d.items.map((n) => n.id))
        if (lastId.current === null) {
          lastId.current = maxId
          return
        }
        const fresh = d.items
          .filter((n) => n.id > lastId.current && !n.isRead && n.type !== 'NewMessage')
          .sort((a, b) => a.id - b.id)
          .slice(-MAX_AT_ONCE)
        lastId.current = Math.max(lastId.current, maxId)

        fresh.forEach((n) => {
          const path = notificationPath(n, role)
          show(n.text, 'info', {
            icon: 'bell',
            duration: LIFETIME,
            action: path ? { label: 'Открыть', onClick: () => navigate(path) } : undefined,
          })
        })
      })
      .catch(() => {})
  })

  return null
}
