import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleAlert, CircleCheck, CircleX, FileText, ShieldAlert, Star } from 'lucide-react'
import { getAdminComplaints, getAdminUsers, rejectComplaint, rejectVerification, resolveComplaint } from '../../api/admin'
import { useToast } from '../../context/ToastContext'
import { useAuthGuard } from '../../utils/useAuthGuard'
import ComplaintDecisionModal, { COMPLAINT_REASONS } from '../../components/admin/ComplaintDecisionModal'
import DocumentsModal from '../../components/admin/DocumentsModal'
import { useUserActions } from '../../components/admin/useUserActions'
import ReasonModal from '../../components/common/ReasonModal'
import './AdminPage.css'
import './AdminSections.css'
import './AdminInbox.css'

const LIMIT = 10

const REJECT_PRESETS = [
  'Документы нечитаемы',
  'Имя в документах не совпадает с именем в профиле',
  'Нужен документ, подтверждающий квалификацию',
]

const TABS = [
  { id: 'all', label: 'Всё' },
  { id: 'masters', label: 'Мастера на проверку' },
  { id: 'complaints', label: 'Жалобы' },
]

function formatDateTime(iso) {
  const d = new Date(iso)
  const date = d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  return `${date}  ${time}`
}

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

function Stars({ value }) {
  return (
    <span className="as-stars" role="img" aria-label={`Оценка ${value} из 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={14} fill={n <= value ? '#f59e0b' : 'none'} stroke={n <= value ? '#f59e0b' : '#cbd5e1'} />
      ))}
    </span>
  )
}

// чтобы число на пункте меню «Входящие» обновилось сразу
const notifyChanged = () => window.dispatchEvent(new Event('fixhub:inbox-changed'))

const EMPTY_LIST = { status: 'loading', items: [], total: 0, error: '' }

export default function AdminInbox() {
  const onAuthError = useAuthGuard()
  const { show } = useToast()
  const [tab, setTab] = useState('all')
  const [reload, setReload] = useState(0)
  const [masters, setMasters] = useState(EMPTY_LIST)
  const [complaints, setComplaints] = useState(EMPTY_LIST)
  const [docsUser, setDocsUser] = useState(null)
  const [rejecting, setRejecting] = useState(null)
  const [decision, setDecision] = useState(null)
  const [deciding, setDeciding] = useState(false)

  useEffect(() => {
    let cancelled = false
    getAdminUsers({ role: 'Performer', isVerified: false, isBlocked: false, verificationPending: true, hasDocuments: true, page: 1, pageSize: 50 })
      .then((r) => {
        if (cancelled) return
        // подстраховка на случай, если сервер не применил фильтры: во входящих только те, кто правда ждёт проверки
        const waiting = r.items.filter((u) => u.role === 'Performer' && !u.isVerified && !u.isBlocked && !u.isDeleted
          && !u.verificationRejectedAt && u.documentsCount > 0)
        const total = waiting.length === r.items.length ? r.totalCount : waiting.length
        setMasters({ status: 'ready', items: waiting.slice(0, LIMIT), total, error: '' })
      })
      .catch((err) => {
        if (cancelled || onAuthError(err)) return
        setMasters({ status: 'error', items: [], total: 0, error: err?.error ?? 'Не удалось загрузить мастеров' })
      })
    getAdminComplaints({ status: 'New', page: 1, pageSize: LIMIT })
      .then((r) => { if (!cancelled) setComplaints({ status: 'ready', items: r.items, total: r.totalCount, error: '' }) })
      .catch((err) => {
        if (cancelled || onAuthError(err)) return
        setComplaints({ status: 'error', items: [], total: 0, error: err?.error ?? 'Не удалось загрузить жалобы' })
      })
    return () => { cancelled = true }
  }, [reload, onAuthError])

  const dropMaster = useCallback((id) => {
    setMasters((m) => ({ ...m, items: m.items.filter((u) => u.id !== id), total: Math.max(0, m.total - 1) }))
    notifyChanged()
  }, [])

  const { perform, busyIds } = useUserActions({
    onChanged: (updated, kind) => {
      // «Отменить» вернула мастера в очередь: проще перечитать список
      if (kind.startsWith('undo-')) {
        setReload((r) => r + 1)
        notifyChanged()
        return
      }
      updated.forEach((u) => dropMaster(u.id))
    },
  })

  async function confirmReject(reason) {
    const user = rejecting
    try {
      await rejectVerification(user.id, reason)
      dropMaster(user.id)
      show('Проверка отклонена. Мастер получил причину')
      setRejecting(null)
    } catch (err) {
      if (!onAuthError(err)) show(err?.error ?? 'Не удалось выполнить действие', 'error')
    }
  }

  async function confirmDecision(body) {
    setDeciding(true)
    try {
      const { complaint, mode } = decision
      if (mode === 'resolve') await resolveComplaint(complaint.id, body)
      else await rejectComplaint(complaint.id, { note: body.note })
      show(mode === 'resolve' ? 'Жалоба принята' : 'Жалоба отклонена')
      setComplaints((c) => ({ ...c, items: c.items.filter((x) => x.id !== complaint.id), total: Math.max(0, c.total - 1) }))
      notifyChanged()
      setDecision(null)
    } catch (err) {
      if (!onAuthError(err)) show(err?.error ?? 'Не удалось выполнить действие', 'error')
    } finally {
      setDeciding(false)
    }
  }

  const loading = masters.status === 'loading' || complaints.status === 'loading'
  const total = masters.total + complaints.total
  const showMasters = tab !== 'complaints'
  const showComplaints = tab !== 'masters'

  const retry = (
    <button type="button" className="link-btn" onClick={() => { setMasters(EMPTY_LIST); setComplaints(EMPTY_LIST); setReload((r) => r + 1) }}>
      Повторить
    </button>
  )

  return (
    <div className="admin-page">
      <header className="admin-head">
        <h1>Входящие</h1>
        <p>Всё, что ждёт вашего решения: мастера на проверку и новые жалобы. Решение принимается прямо в карточке.</p>
      </header>

      <div className="adm-tabs" role="tablist" aria-label="Что показать">
        {TABS.map((t) => {
          const count = t.id === 'all' ? total : t.id === 'masters' ? masters.total : complaints.total
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`adm-tab${tab === t.id ? ' active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {!loading && <span className="adm-tab-count">{count.toLocaleString('ru-RU')}</span>}
            </button>
          )
        })}
      </div>

      {(masters.status === 'error' || complaints.status === 'error') && (
        <div className="form-alert adm-alert" role="alert">
          <CircleAlert size={18} />
          <span>{masters.error || complaints.error} {retry}</span>
        </div>
      )}

      {!loading && masters.status === 'ready' && complaints.status === 'ready' && total === 0 && (
        <p className="inbox-empty">Всё разобрано. Новые заявки появятся здесь.</p>
      )}

      {showMasters && masters.items.length > 0 && (
        <section className="adm-panel inbox-section">
          <div className="adm-panel-head">
            <h2>Мастера на проверку</h2>
            <Link to="/admin" className="link-btn">Все пользователи</Link>
          </div>
          <div className="as-complaints">
            {masters.items.map((u) => {
              const busy = busyIds.has(u.id)
              const reasons = u.suspicionReasons ?? []
              return (
                <article key={u.id} className="as-complaint">
                  <header className="as-complaint-head">
                    <span className="adm-mini-avatar">{initials(u.fullName)}</span>
                    <b>{u.fullName}</b>
                    <span className="inbox-email">{u.email}</span>
                    <span className="as-complaint-date">Регистрация: {formatDateTime(u.createdAt)}</span>
                  </header>

                  <div className="inbox-facts">
                    <span className="adm-pill adm-st-verified">Документов: {u.documentsCount}</span>
                    {u.emailConfirmed === false && <span className="adm-pill adm-st-attention">Почта не подтверждена</span>}
                    {reasons.map((r) => (
                      <span key={r} className="adm-suspect"><ShieldAlert size={14} /> {r}</span>
                    ))}
                  </div>

                  <div className="as-complaint-actions">
                    <button type="button" className="adm-act-btn docs" onClick={() => setDocsUser(u)}>
                      <FileText size={15} /> Документы
                    </button>
                    <button type="button" className="adm-act-btn verify" disabled={busy} onClick={() => perform('verify', [u])}>
                      <CircleCheck size={15} /> Одобрить
                    </button>
                    <button type="button" className="adm-act-btn block" disabled={busy} onClick={() => setRejecting(u)}>
                      <CircleX size={15} /> Отклонить
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
          {masters.total > masters.items.length && (
            <p className="inbox-more">Показаны первые {masters.items.length} из {masters.total}. Остальные появятся после решений.</p>
          )}
        </section>
      )}

      {showComplaints && complaints.items.length > 0 && (
        <section className="adm-panel inbox-section">
          <div className="adm-panel-head">
            <h2>Жалобы</h2>
            <Link to="/admin/complaints" className="link-btn">Все жалобы</Link>
          </div>
          <div className="as-complaints">
            {complaints.items.map((c) => (
              <article key={c.id} className="as-complaint">
                <header className="as-complaint-head">
                  <span className="adm-pill adm-st-verified">{c.kind === 'Review' ? 'На отзыв' : 'На мастера'}</span>
                  <b>{COMPLAINT_REASONS[c.reason] ?? c.reason}</b>
                  <span className="as-complaint-date">№{c.id} · {formatDateTime(c.createdAt)}</span>
                </header>

                <p className="as-complaint-from">
                  <span>От: {c.reporterName}</span>
                  {c.comment ? <q>{c.comment}</q> : <i>Без пояснения</i>}
                </p>

                <div className="as-target-box">
                  {c.kind === 'Review' && (
                    <>
                      <div className="as-target-top">
                        <Stars value={c.reviewRating ?? 0} />
                        {c.reviewIsHidden && <span className="adm-pill adm-st-blocked">Отзыв скрыт</span>}
                      </div>
                      <p>{c.reviewText ?? 'Отзыв удалён'}</p>
                    </>
                  )}
                  <div className="as-target-top">
                    <span>Мастер: <Link to={`/performers/${c.performerId}`} target="_blank" rel="noreferrer">{c.performerName}</Link></span>
                    {c.performerIsBlocked && <span className="adm-pill adm-st-blocked">Заблокирован</span>}
                  </div>
                </div>

                <div className="as-complaint-actions">
                  <button type="button" className="adm-act-btn verify" onClick={() => setDecision({ complaint: c, mode: 'resolve' })}>
                    <CircleCheck size={15} /> Принять
                  </button>
                  <button type="button" className="adm-act-btn dismiss" onClick={() => setDecision({ complaint: c, mode: 'reject' })}>
                    <CircleX size={15} /> Отклонить
                  </button>
                </div>
              </article>
            ))}
          </div>
          {complaints.total > complaints.items.length && (
            <p className="inbox-more">Показаны первые {complaints.items.length} из {complaints.total}. Остальные появятся после решений.</p>
          )}
        </section>
      )}

      {docsUser && (
        <DocumentsModal
          user={docsUser}
          busy={busyIds.has(docsUser.id)}
          onToggle={async (u) => { await perform('verify', [u]); setDocsUser(null) }}
          onClose={() => setDocsUser(null)}
        />
      )}

      {rejecting && (
        <ReasonModal
          title="Отклонить проверку"
          text={`${rejecting.fullName} получит причину уведомлением и сможет загрузить документы заново. Причина попадёт в журнал действий.`}
          presets={REJECT_PRESETS}
          confirmLabel="Отклонить"
          onConfirm={confirmReject}
          onClose={() => setRejecting(null)}
        />
      )}

      {decision && (
        <ComplaintDecisionModal
          complaint={decision.complaint}
          mode={decision.mode}
          busy={deciding}
          onConfirm={confirmDecision}
          onClose={() => setDecision(null)}
        />
      )}
    </div>
  )
}
