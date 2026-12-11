import { useCallback, useEffect, useState } from 'react'
import { getVerification } from '../api/verification'
import { useChatEvent } from '../realtime/useChat'

// Лимиты мастера: у непроверенного их больше, после проверки администратором они снимаются.
// Пока данные не загрузились (или не загрузились совсем), возвращает null: интерфейс тогда
// ничего не блокирует, а сервер всё равно проверит лимиты сам.
// Когда администратор подтверждает профиль, приходит уведомление (NotificationsChanged), и лимиты
// перечитываются сами, без перезагрузки страницы.
// { isVerified, limits: { maxServices (null = без ограничений), maxPortfolioItems, maxOffersPerDay (null = без ограничений) } }
export function useVerificationLimits() {
  const [state, setState] = useState(null)

  const load = useCallback(() => {
    let cancelled = false
    getVerification()
      .then((d) => { if (!cancelled) setState({ isVerified: d.isVerified, limits: d.limits }) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => load(), [load])
  useChatEvent('NotificationsChanged', load)

  return state
}
