import ComplaintButton from '../../components/feedback/ComplaintButton'
import { useEffect, useState } from 'react'
import { CircleAlert, Star } from 'lucide-react'
import { deleteReviewReply, getPerformerReviews, replyToReview } from '../../api/performer'
import { useToast } from '../../context/ToastContext'
import Button from '../../components/common/Button'
import { ReviewPhotos, ReviewReply } from '../../components/feedback/ReviewExtras'
import '../../components/common/Features.css'
import { useAuthGuard } from '../../utils/useAuthGuard'
import { useChatConnection, useChatEvent } from '../../realtime/useChat'

const PAGE = 6

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

function Stars({ value }) {
  return (
    <span className="pf-stars" role="img" aria-label={`Оценка ${value} из 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={15} fill={n <= value ? '#f59e0b' : 'none'} stroke={n <= value ? '#f59e0b' : '#cbd5e1'} />
      ))}
    </span>
  )
}

// Форма ответа мастера на отзыв
function ReplyForm({ review, onSaved, onCancel }) {
  const guard = useAuthGuard()
  const { show } = useToast()
  const [text, setText] = useState(review.replyText ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!text.trim()) return setError('Напишите ответ')
    setBusy(true)
    try {
      onSaved(await replyToReview(review.id, text.trim()))
      show('Ответ опубликован')
    } catch (err) {
      if (!guard(err)) setError(err?.error ?? 'Не удалось сохранить ответ')
      setBusy(false)
    }
  }

  return (
    <form className="rv-reply-form" onSubmit={submit} noValidate>
      <textarea className="sp-comment" rows={3} maxLength={1000} placeholder="Ваш публичный ответ клиенту"
        value={text} onChange={(e) => { setText(e.target.value); setError('') }} autoFocus />
      {error && <div className="form-alert" role="alert"><CircleAlert size={18} /><span>{error}</span></div>}
      <div className="rv-reply-actions">
        <Button type="submit" loading={busy}>Опубликовать</Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Отмена</Button>
      </div>
    </form>
  )
}

export default function ReviewsPanel() {
  const guard = useAuthGuard()
  const { show } = useToast()
  const [replyingId, setReplyingId] = useState(null)
  const [state, setState] = useState({ status: 'loading', rating: null, total: 0, items: [], page: 1, totalPages: 1, error: '' })
  const [more, setMore] = useState(false)

  useEffect(() => {
    let cancelled = false
    getPerformerReviews({ page: 1, pageSize: PAGE })
      .then((d) => {
        if (cancelled) return
        setState({
          status: 'ready', rating: d.rating, total: d.reviewCount,
          items: d.reviews.items, page: d.reviews.page, totalPages: d.reviews.totalPages, error: '',
        })
      })
      .catch((err) => {
        if (cancelled || guard(err)) return
        setState((s) => ({ ...s, status: 'error', error: err?.error ?? 'Не удалось загрузить отзывы' }))
      })
    return () => { cancelled = true }
  }, [guard])

  // новый отзыв приходит уведомлением: первая страница обновляется сама.
  // Если человек уже подгрузил следующие страницы, список не трогаем, чтобы он не «прыгал»
  useChatConnection()
  useChatEvent('NotificationsChanged', () => {
    if (state.page !== 1) return
    getPerformerReviews({ page: 1, pageSize: PAGE })
      .then((d) => setState((s) => (s.page !== 1 ? s : {
        ...s, status: 'ready', rating: d.rating, total: d.reviewCount,
        items: d.reviews.items, totalPages: d.reviews.totalPages, error: '',
      })))
      .catch(() => {})
  })

  async function loadMore() {
    setMore(true)
    try {
      const d = await getPerformerReviews({ page: state.page + 1, pageSize: PAGE })
      setState((s) => ({ ...s, items: [...s.items, ...d.reviews.items], page: d.reviews.page, totalPages: d.reviews.totalPages }))
    } catch (err) {
      guard(err)
    } finally {
      setMore(false)
    }
  }

  function applyReview(updated) {
    setState((s) => ({ ...s, items: s.items.map((r) => (r.id === updated.id ? updated : r)) }))
    setReplyingId(null)
  }

  async function removeReply(review) {
    try {
      applyReview(await deleteReviewReply(review.id))
      show('Ответ удалён')
    } catch (err) {
      if (!guard(err)) show(err?.error ?? 'Не удалось удалить ответ', 'error')
    }
  }

  return (
    <section className="pf-panel">
      <div className="pf-panel-top">
        <div>
          <h2>Отзывы</h2>
          <p className="pf-panel-lead">Что клиенты пишут о вашей работе.</p>
        </div>
        {state.rating != null && (
          <div className="pf-rating-pill">
            <Star size={18} fill="#f59e0b" stroke="#f59e0b" />
            <b>{Number(state.rating).toFixed(1)}</b>
            <span>на основе {state.total}</span>
          </div>
        )}
      </div>

      {state.status === 'loading' && (
        <div aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="skeleton pf-sk-row" />)}</div>
      )}
      {state.status === 'error' && (
        <div className="form-alert" role="alert"><CircleAlert size={18} /><span>{state.error}</span></div>
      )}
      {state.status === 'ready' && state.items.length === 0 && (
        <div className="empty">
          <Star size={42} strokeWidth={1.5} />
          <h3>Отзывов пока нет</h3>
          <p>Отзыв появится после того, как клиент оценит выполненный заказ</p>
        </div>
      )}

      {state.items.length > 0 && (
        <ul className="pf-reviews">
          {state.items.map((r) => (
            <li key={r.id} className="pf-review">
              <span className="avatar">{initials(r.clientName)}</span>
              <div className="pf-review-body">
                <div className="pf-review-top">
                  <b>{r.clientName}</b>
                  <span>{new Date(r.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
                <Stars value={r.rating} />
                <div className="pf-review-service">{r.serviceTitle}</div>
                <p>{r.text}</p>
                <ReviewPhotos photos={r.photoUrls} />
                <ReviewReply review={r} />
                {replyingId === r.id ? (
                  <ReplyForm review={r} onSaved={applyReview} onCancel={() => setReplyingId(null)} />
                ) : (
                  <div className="rv-reply-actions">
                    <button type="button" className="rv-link" onClick={() => setReplyingId(r.id)}>
                      {r.replyText ? 'Изменить ответ' : 'Ответить'}
                    </button>
                    {r.replyText && (
                      <button type="button" className="rv-link danger" onClick={() => removeReply(r)}>Удалить ответ</button>
                    )}
                  </div>
                )}
                <ComplaintButton kind="Review" targetId={r.id} label="Пожаловаться на отзыв" />
              </div>
            </li>
          ))}
        </ul>
      )}

      {state.status === 'ready' && state.page < state.totalPages && (
        <button type="button" className="pf-more" onClick={loadMore} disabled={more}>
          {more ? 'Загрузка...' : 'Показать ещё'}
        </button>
      )}
    </section>
  )
}
