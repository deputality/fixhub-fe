import { useCallback, useEffect, useRef, useState } from 'react'
import { blockUser, deleteUser, restoreUser, unblockUser, unverifyUser, verifyUser } from '../../api/admin'
import { useToast } from '../../context/ToastContext'
import { useAuthGuard } from '../../utils/useAuthGuard'

// сколько секунд на кнопку «Отменить»
const UNDO_MS = 8000
// не больше стольких запросов одновременно, чтобы пачка из 50 человек не забила сервер
const PARALLEL = 4

function plural(n, one, few, many) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}

// Каждое действие: как выполнить, как отменить и что написать в тосте.
// Отмена удаления возвращает человека из «мягкого» удаления, остальные действия отменяются обратным.
const ACTIONS = {
  block: {
    run: (u, reason) => blockUser(u.id, reason),
    undo: (u) => unblockUser(u.id, 'Отмена блокировки'),
    done: (n) => `${n} ${plural(n, 'пользователь заблокирован', 'пользователя заблокированы', 'пользователей заблокированы')}`,
  },
  unblock: {
    run: (u, reason) => unblockUser(u.id, reason),
    undo: (u) => blockUser(u.id, 'Отмена разблокировки'),
    done: (n) => `Блокировка снята: ${n}`,
  },
  verify: {
    run: (u) => verifyUser(u.id),
    undo: (u) => unverifyUser(u.id),
    done: (n) => `${n} ${plural(n, 'мастер проверен', 'мастера проверены', 'мастеров проверены')}`,
  },
  unverify: {
    run: (u) => unverifyUser(u.id),
    undo: (u) => verifyUser(u.id),
    done: (n) => `Отметка проверки снята: ${n}`,
  },
  delete: {
    run: (u, reason) => deleteUser(u.id, reason),
    undo: (u) => restoreUser(u.id),
    done: (n) => `${n} ${plural(n, 'пользователь удалён', 'пользователя удалены', 'пользователей удалены')}`,
  },
  restore: {
    run: (u) => restoreUser(u.id),
    undo: (u, reason) => deleteUser(u.id, reason || 'Отмена восстановления'),
    done: (n) => `Восстановлено: ${n}`,
  },
}

async function inBatches(items, worker) {
  const results = new Array(items.length)
  let next = 0
  async function lane() {
    while (next < items.length) {
      const i = next++
      try {
        results[i] = { ok: true, value: await worker(items[i]) }
      } catch (error) {
        results[i] = { ok: false, error }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, items.length) }, lane))
  return results
}

// Выполняет действие над одним или несколькими пользователями.
// onChanged(updatedUsers, kind) вызывается после успеха и после отмены: списки обновляют строки или перечитывают страницу.
export function useUserActions({ onChanged } = {}) {
  const { show } = useToast()
  const onAuthError = useAuthGuard()
  const [busyIds, setBusyIds] = useState(() => new Set())
  const live = useRef({})
  useEffect(() => { live.current = { onChanged, show, onAuthError } })

  const setBusy = useCallback((ids, on) => {
    setBusyIds((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)))
      return next
    })
  }, [])

  const perform = useCallback(async (kind, users, reason) => {
    const action = ACTIONS[kind]
    const ids = users.map((u) => u.id)
    setBusy(ids, true)
    const results = await inBatches(users, (u) => action.run(u, reason))
    setBusy(ids, false)

    const ok = []
    const failed = []
    results.forEach((r, i) => (r.ok ? ok.push({ before: users[i], after: r.value }) : failed.push({ user: users[i], error: r.error })))

    if (failed.some((f) => live.current.onAuthError(f.error))) return { ok: [], failed }

    if (ok.length > 0) {
      live.current.onChanged?.(ok.map((o) => o.after), kind)

      live.current.show(action.done(ok.length), 'success', {
        duration: UNDO_MS,
        action: {
          label: 'Отменить',
          onClick: async () => {
            const undone = await inBatches(ok, (o) => action.undo(o.before, reason))
            const restored = undone.filter((r) => r.ok).map((r) => r.value)
            if (restored.length > 0) live.current.onChanged?.(restored, `undo-${kind}`)
            if (restored.length === ok.length) live.current.show('Действие отменено')
            else live.current.show(`Отменено ${restored.length} из ${ok.length}. Остальные верните вручную`, 'error')
          },
        },
      })
    }

    if (failed.length > 0) {
      const first = failed[0].error?.error ?? 'Не удалось выполнить действие'
      live.current.show(
        ok.length > 0 ? `Не удалось для ${failed.length}: ${first}` : first,
        'error',
      )
    }

    return { ok, failed }
  }, [setBusy])

  return { perform, busyIds }
}

// какие действия доступны над пользователем (используют и строка таблицы, и массовая панель)
export function availableActions(user) {
  if (user.role === 'Admin') return []
  if (user.isDeleted) return ['restore']
  const list = []
  if (user.role === 'Performer') list.push(user.isVerified ? 'unverify' : 'verify')
  list.push(user.isBlocked ? 'unblock' : 'block')
  list.push('delete')
  return list
}
