import { useState } from 'react'
import Modal from '../common/Modal'
import '../feedback/Complaint.css'
import '../../pages/admin/AdminSections.css'

// eslint-disable-next-line react-refresh/only-export-components
export const COMPLAINT_REASONS = {
  spam: 'Спам или реклама',
  abuse: 'Оскорбления или грубость',
  fake: 'Ложная информация',
  fraud: 'Мошенничество',
  other: 'Другое',
}


// Окно решения: принять (с побочными действиями) или отклонить
export default function ComplaintDecisionModal({ complaint, mode, busy, onConfirm, onClose }) {
  const isReview = complaint.kind === 'Review'
  const [note, setNote] = useState('')
  const [hideReview, setHideReview] = useState(isReview && !complaint.reviewIsHidden)
  const [blockPerformer, setBlockPerformer] = useState(false)

  const accept = mode === 'resolve'

  return (
    <Modal title={accept ? 'Принять жалобу' : 'Отклонить жалобу'} onClose={onClose}>
      <div className="cmp-form">
        <p className="as-decide-text">
          {accept
            ? 'Нарушение подтверждено. Выберите, что сделать, и при желании оставьте заметку для журнала.'
            : 'Нарушения не найдено. Жалоба будет закрыта, на сайте ничего не изменится.'}
        </p>

        {accept && isReview && !complaint.reviewIsHidden && (
          <label className="as-check">
            <input type="checkbox" checked={hideReview} onChange={(e) => setHideReview(e.target.checked)} />
            <span><b>Скрыть отзыв</b>Он пропадёт с сайта и не будет учитываться в рейтинге</span>
          </label>
        )}
        {accept && complaint.performerId && !complaint.performerIsBlocked && (
          <label className="as-check">
            <input type="checkbox" checked={blockPerformer} onChange={(e) => setBlockPerformer(e.target.checked)} />
            <span><b>Заблокировать мастера</b>{complaint.performerName} не сможет войти, а его услуги исчезнут из каталога</span>
          </label>
        )}

        <div className="field">
          <label className="field-label" htmlFor="decide-note">Заметка (необязательно)</label>
          <textarea
            id="decide-note"
            className="cmp-text"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Например: подтвердили скриншотом"
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Отмена</button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={busy}
            onClick={() => onConfirm({ note: note.trim() || null, hideReview: accept && hideReview, blockPerformer: accept && blockPerformer })}
          >
            {accept ? 'Принять' : 'Отклонить'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
