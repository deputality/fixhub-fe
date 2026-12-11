import { useCallback, useEffect, useState } from 'react'
import { CircleAlert, Search, Trash2 } from 'lucide-react'
import { deleteChat, deleteMessage, getAdminChat, getAdminChats } from '../../api/admin'
import { useToast } from '../../context/ToastContext'
import { useAuthGuard } from '../../utils/useAuthGuard'
import { useChatConnection, useChatEvent } from '../../realtime/useChat'
import Modal from '../../components/common/Modal'
import Pagination from '../../components/common/Pagination'
import ReasonModal from '../../components/common/ReasonModal'
import ScrollX from '../../components/common/ScrollX'
import './AdminPage.css'
import './AdminSections.css'
import './AdminChats.css'

const PAGE_SIZE = 10

function formatDateTime(iso) {
  const d = new Date(iso)
  const date = d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  return `${date}  ${time}`
}

// Открытый чат: вся переписка, удаление отдельных сообщений и чата целиком
function ChatViewer({ orderId, onClose, onChanged, onAuthError }) {
  const { show } = useToast()
  const [chat, setChat] = useState(null)
  const [error, setError] = useState('')
  const [removal, setRemoval] = useState(null) // { message } для одного сообщения, { all: true } для чата

  const load = useCallback(() => {
    return getAdminChat(orderId)
      .then((res) => { setChat(res); setError('') })
      .catch((err) => { if (!onAuthError(err)) setError(err?.error ?? 'Не удалось загрузить чат') })
  }, [orderId, onAuthError])

  useEffect(() => { load() }, [load])

  async function confirm(reason) {
    try {
      if (removal.all) {
        await deleteChat(orderId, reason)
        show('Чат удалён')
        onChanged()
        onClose()
        return
      }
      await deleteMessage(removal.message.id, reason)
      show('Сообщение удалено')
      setRemoval(null)
      await load()
      onChanged()
    } catch (err) {
      if (!onAuthError(err)) show(err?.error ?? 'Не удалось выполнить действие', 'error')
    }
  }

  return (
    <>
      <Modal title={`Чат по заказу №${orderId}`} size="lg" onClose={() => !removal && onClose()}>
        {error && <div className="form-alert" role="alert"><CircleAlert size={18} /><span>{error}</span></div>}
        {!chat && !error && <p className="ac-empty">Загрузка…</p>}
        {chat && (
          <>
            <p className="ac-people">
              <span>Клиент: <b>{chat.clientName}</b></span>
              <span>Мастер: <b>{chat.performerName}</b></span>
            </p>
            <div className="ac-thread">
              {chat.messages.length === 0 && <p className="ac-empty">В чате не осталось сообщений.</p>}
              {chat.messages.map((m) => (
                <div key={m.id} className={`ac-msg${m.senderRole === 'Performer' ? ' is-performer' : ''}`}>
                  <div className="ac-msg-head">
                    <span><b>{m.senderName}</b> · {m.senderRole === 'Performer' ? 'мастер' : 'клиент'}</span>
                    <span>{formatDateTime(m.createdAt)}</span>
                  </div>
                  <p>{m.text}</p>
                  <button type="button" className="ac-msg-del" onClick={() => setRemoval({ message: m })}>
                    <Trash2 size={13} /> Удалить
                  </button>
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Закрыть</button>
              {chat.messages.length > 0 && (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setRemoval({ all: true })}>
                  <Trash2 size={15} /> Удалить весь чат
                </button>
              )}
            </div>
          </>
        )}
      </Modal>

      {removal && (
        <ReasonModal
          title={removal.all ? `Удалить чат по заказу №${orderId}` : `Удалить сообщение №${removal.message.id}`}
          text={removal.all
            ? 'Вся переписка по заказу пропадёт у клиента и мастера. Действие попадёт в журнал.'
            : 'Сообщение пропадёт из чата у обоих участников. Действие попадёт в журнал.'}
          presets={['Оскорбления', 'Спам или реклама', 'Попытка увести сделку', 'Контакты в обход сервиса']}
          confirmLabel="Удалить"
          onConfirm={confirm}
          onClose={() => setRemoval(null)}
        />
      )}
    </>
  )
}

// Модерация чатов: список переписок (по одной на заказ); по клику открывается вся переписка
export default function AdminMessages() {
  const onAuthError = useAuthGuard()
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [openId, setOpenId] = useState(null)
  const [data, setData] = useState({ key: null, items: [], total: 0, totalPages: 0, error: '' })

  // запрос уходит, когда человек перестал печатать
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [search])

  const key = `${query}|${page}|${reload}`

  useEffect(() => {
    let cancelled = false
    getAdminChats({ search: query, page, pageSize: PAGE_SIZE })
      .then((res) => {
        if (cancelled) return
        setData({ key, items: res.items, total: res.totalCount, totalPages: res.totalPages, error: '' })
      })
      .catch((err) => {
        if (cancelled || onAuthError(err)) return
        setData({ key, items: [], total: 0, totalPages: 0, error: err?.error ?? 'Не удалось загрузить чаты' })
      })
    return () => { cancelled = true }
  }, [key, query, page, onAuthError])

  useChatConnection()
  useChatEvent('AdminChanged', () => {
    getAdminChats({ search: query, page, pageSize: PAGE_SIZE })
      .then((res) => setData((d) => (d.key !== key ? d : { key, items: res.items, total: res.totalCount, totalPages: res.totalPages, error: '' })))
      .catch(() => {})
  })

  const loading = data.key !== key

  // после удаления в открытом чате обновляем список; если страница опустела, идём назад
  function changed() {
    if (data.items.length === 1 && page > 1) setPage(page - 1)
    else setReload((r) => r + 1)
  }

  return (
    <div className="admin-page">
      <header className="admin-head">
        <h1>Чаты</h1>
        <p>Переписка клиентов и мастеров по заказам. Откройте чат, чтобы прочитать его, удалить сообщение или весь чат.</p>
      </header>

      <section className="adm-panel">
        <div className="adm-panel-head">
          <h2>Список чатов</h2>
          <label className="adm-search">
            <Search size={16} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Имя, текст или номер заказа…"
              aria-label="Поиск чатов"
              maxLength={100}
            />
          </label>
        </div>

        {data.error ? (
          <div className="form-alert adm-alert" role="alert">
            <CircleAlert size={18} />
            <span>
              {data.error}{' '}
              <button type="button" className="link-btn" onClick={() => setReload((r) => r + 1)}>Повторить</button>
            </span>
          </div>
        ) : (
          <ScrollX className="adm-table-wrap">
            <table className={`adm-table${loading ? ' is-loading' : ''}`}>
              <thead>
                <tr>
                  <th>Заказ</th>
                  <th>Клиент</th>
                  <th>Мастер</th>
                  <th>Сообщений</th>
                  <th>Последнее сообщение</th>
                  <th>Дата</th>
                </tr>
              </thead>
              <tbody key={data.key}>
                {data.items.map((c) => (
                  <tr key={c.orderId} className="ac-chat-row" tabIndex={0}
                    onClick={() => setOpenId(c.orderId)}
                    onKeyDown={(e) => e.key === 'Enter' && setOpenId(c.orderId)}>
                    <td className="adm-cell-id" data-label="Заказ">№{c.orderId}</td>
                    <td data-label="Клиент">{c.clientName}</td>
                    <td data-label="Мастер">{c.performerName}</td>
                    <td className="ac-count" data-label="Сообщений">{c.messagesCount}</td>
                    <td className="ac-last" data-label="Последнее">{c.lastMessageText}</td>
                    <td className="adm-cell-date" data-label="Дата">{formatDateTime(c.lastMessageAt)}</td>
                  </tr>
                ))}

                {!loading && data.items.length === 0 && (
                  <tr className="adm-row-empty"><td colSpan={6}>Чатов не найдено.</td></tr>
                )}
                {data.key === null && Array.from({ length: PAGE_SIZE }, (_, i) => (
                  <tr key={`sk-${i}`} className="adm-row-skel"><td colSpan={6}><i className="adm-skel" /></td></tr>
                ))}
              </tbody>
            </table>
          </ScrollX>
        )}

        <div className="adm-panel-foot">
          <span>Всего чатов: <b>{data.total.toLocaleString('ru-RU')}</b></span>
          <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
        </div>
      </section>

      {openId !== null && (
        <ChatViewer
          orderId={openId}
          onClose={() => setOpenId(null)}
          onChanged={changed}
          onAuthError={onAuthError}
        />
      )}
    </div>
  )
}
