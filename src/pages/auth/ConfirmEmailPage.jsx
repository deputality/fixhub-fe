import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { confirmEmail, getMe } from '../../api/auth'
import { useAuth } from '../../context/AuthContext'
import '../info/StaticPages.css'
import { useLogoSrc } from '../../utils/theme'

// Сюда ведёт ссылка из письма: /confirm-email?token=...
export default function ConfirmEmailPage() {
  const logoSrc = useLogoSrc()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { user, updateUser } = useAuth()

  // loading | ok | error | missing
  const [status, setStatus] = useState(token ? 'loading' : 'missing')
  const [error, setError] = useState('')
  // ссылка одноразовая: в режиме разработки React запускает эффект дважды, второй запрос не нужен
  const started = useRef(false)

  useEffect(() => {
    if (!token || started.current) return
    started.current = true
    confirmEmail(token)
      .then(() => {
        setStatus('ok')
        // человек мог открыть ссылку под другим аккаунтом, поэтому статус берём с сервера
        if (localStorage.getItem('token')) {
          getMe().then((me) => updateUser({ emailConfirmed: me.emailConfirmed })).catch(() => {})
        }
      })
      .catch((err) => {
        setError(err?.error ?? 'Не удалось подтвердить почту. Попробуйте позже')
        setStatus('error')
      })
    // updateUser меняется при каждом рендере, а запрос нужен один раз
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const home = user?.role === 'Performer' ? '/performer' : '/'

  let content
  if (status === 'loading') {
    content = <p className="auth-sub">Подтверждаем почту…</p>
  } else if (status === 'ok') {
    content = (
      <>
        <div className="form-ok" role="status"><CircleCheck size={18} /><span>Почта подтверждена. Теперь можно делать заказы и публиковать услуги.</span></div>
        {user
          ? <Link to={home} className="btn btn-primary btn-block">Продолжить</Link>
          : <Link to="/login" className="btn btn-primary btn-block">Войти</Link>}
      </>
    )
  } else {
    content = (
      <>
        <div className="form-alert" role="alert" style={{ marginBottom: 20 }}>
          <CircleAlert size={18} />
          <span>{status === 'missing' ? 'В ссылке нет кода подтверждения. Откройте ссылку из письма целиком.' : error}</span>
        </div>
        <p className="auth-sub">Новое письмо можно запросить после входа: наверху страницы есть кнопка «Отправить письмо ещё раз».</p>
        <Link to={user ? home : '/login'} className="btn btn-primary btn-block">{user ? 'На главную' : 'Войти'}</Link>
      </>
    )
  }

  return (
    <div className="auth-layout">
      <div className="auth-bg" aria-hidden="true"><i /><i /><i /></div>
      <Link to="/" className="auth-logo"><img src={logoSrc} alt="FixHub" /></Link>

      <main className="auth-solo">
        <section className="auth-card">
          <h1>Подтверждение почты</h1>
          {content}
        </section>
      </main>
    </div>
  )
}
