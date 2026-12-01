import { useEffect, useState } from 'react'
import { Mail } from 'lucide-react'
import { getMe, resendConfirmation } from '../../api/auth'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import './EmailConfirmBanner.css'

const COOLDOWN = 60

// Полоса над сайтом для человека с неподтверждённой почтой: объясняет ограничения и даёт отправить письмо ещё раз
export default function EmailConfirmBanner() {
  const { user, updateUser } = useAuth()
  const { show } = useToast()
  const [sending, setSending] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  // undefined у тех, кто вошёл до появления подтверждения: статус уточняем у сервера
  const needsCheck = Boolean(user) && user.role !== 'Admin' && user.emailConfirmed !== true
  const unconfirmed = needsCheck && user.emailConfirmed === false

  // подтвердили в другом браузере или вкладке: при возврате на страницу статус обновляется
  useEffect(() => {
    if (!needsCheck) return undefined
    const refresh = () => getMe().then((me) => updateUser({ emailConfirmed: me.emailConfirmed })).catch(() => {})
    refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
    // updateUser меняется при каждом рендере
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsCheck])

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function resend() {
    setSending(true)
    try {
      const res = await resendConfirmation()
      if (res.alreadyConfirmed) {
        updateUser({ emailConfirmed: true })
      } else {
        show(res.message)
        setCooldown(COOLDOWN)
      }
    } catch (err) {
      // 429: письмо только что уходило, ждём минуту
      if (err?.status === 429) setCooldown(COOLDOWN)
      show(err?.error ?? 'Не удалось отправить письмо. Попробуйте позже', 'error')
    } finally {
      setSending(false)
    }
  }

  if (!unconfirmed) return null

  return (
    <div className="ecb" role="status">
      <div className="container">
        <div className="ecb-inner">
          <Mail size={18} />
          <span>
            Подтвердите почту <b>{user.email}</b>:{' '}
            {user.role === 'Performer'
              ? 'пока этого не сделано, клиенты вас не видят, а публиковать услуги и работать с заказами нельзя.'
              : 'пока этого не сделано, нельзя делать заказы и запросы.'}
          </span>
          <button type="button" className="ecb-btn" onClick={resend} disabled={sending || cooldown > 0}>
            {cooldown > 0 ? `Отправить ещё раз (${cooldown} с)` : 'Отправить письмо ещё раз'}
          </button>
        </div>
      </div>
    </div>
  )
}
