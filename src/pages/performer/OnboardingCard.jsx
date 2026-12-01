import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Circle, CircleCheck } from 'lucide-react'
import { resendConfirmation } from '../../api/auth'
import { getOnboarding } from '../../api/onboarding'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

// Тексты и ссылки шагов; какие шаги выполнены, сообщает сервер (GET /api/performer/onboarding)
const STEPS = {
  email: { title: 'Подтвердите почту', hint: (email) => `Письмо со ссылкой отправлено на ${email}` },
  profile: { title: 'Заполните профиль', hint: () => 'Телефон, специализация, город и коротко о себе', to: '/performer/profile', cta: 'Заполнить' },
  service: { title: 'Опубликуйте первую услугу', hint: () => 'Без услуг клиенты вас не найдут', to: '/performer/services', cta: 'Добавить' },
  documents: { title: 'Загрузите документы', hint: () => 'Паспорт или сертификат: они нужны для проверки', to: '/performer/profile', cta: 'Загрузить' },
  verified: { title: 'Пройдите проверку', hint: () => 'Администратор проверит документы, после этого ограничения снимутся сами' },
}

// Чек-лист на главной мастера: что осталось сделать, чтобы начать получать заказы
export default function OnboardingCard() {
  const { user, updateUser } = useAuth()
  const { show } = useToast()
  const [data, setData] = useState(null)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let cancelled = false
    getOnboarding()
      .then((d) => { if (!cancelled) setData(d) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  async function resend() {
    setSending(true)
    try {
      const res = await resendConfirmation()
      if (res.alreadyConfirmed) {
        updateUser({ emailConfirmed: true })
        setData((d) => ({ ...d, steps: d.steps.map((s) => (s.key === 'email' ? { ...s, done: true } : s)) }))
      } else {
        show(res.message)
      }
    } catch (err) {
      show(err?.error ?? 'Не удалось отправить письмо. Попробуйте позже', 'error')
    } finally {
      setSending(false)
    }
  }

  // пока грузится, при ошибке и когда всё пройдено, карточку не показываем
  if (!data || data.completed) return null

  return (
    <section className="pf-onb" aria-label="Начало работы">
      <div className="pf-onb-head">
        <h2>{data.stage === 'Setup' ? 'Завершите настройку, чтобы начать работать' : 'Пройдите проверку, чтобы снять ограничения'}</h2>
        <span>Готово на {data.percent}%</span>
      </div>
      <p className="pf-onb-hint">
        {data.stage === 'Setup'
          ? 'Пока не пройдены первые четыре шага, заказы, запросы клиентов, портфолио и расписание закрыты.'
          : 'Вы уже можете работать, но с ограничениями: не больше 3 услуг, 5 работ в портфолио и 3 новых предложений в сутки. После проверки администратором ограничения снимутся.'}
      </p>
      <div className="pf-onb-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={data.percent}>
        <i style={{ width: `${data.percent}%` }} />
      </div>

      <ol className="pf-onb-list">
        {data.steps.map((step) => {
          const info = STEPS[step.key]
          if (!info) return null
          return (
            <li key={step.key} className={`pf-onb-step${step.done ? ' done' : ''}`}>
              <span className="pf-onb-mark" aria-hidden="true">
                {step.done ? <CircleCheck size={22} /> : <Circle size={22} />}
              </span>
              <div className="pf-onb-body">
                <div className="pf-onb-title">{info.title}</div>
                {!step.done && <div className="pf-onb-hint">{info.hint(user.email)}</div>}
              </div>
              {!step.done && info.to && (
                <Link to={info.to} className="btn btn-outline btn-sm">{info.cta}</Link>
              )}
              {!step.done && step.key === 'email' && (
                <button type="button" className="btn btn-outline btn-sm" onClick={resend} disabled={sending}>
                  Отправить ещё раз
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
