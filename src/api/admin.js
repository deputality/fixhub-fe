import { api } from './client'

export const getAdminStats = () => api('/api/admin/stats')

// заказы по дням за последние N дней, дни без заказов приходят с нулём
export const getOrdersByDay = (days) => api(`/api/admin/stats/orders-by-day?days=${days}`)

// role: 'Performer' и т.п.; isVerified: true, false или undefined (все)
// быстрые фильтры: isBlocked, emailConfirmed (true/false), registeredWithinHours (число), suspicious (true)
export function getAdminUsers({ search, role, isVerified, isBlocked, isDeleted, emailConfirmed, registeredWithinHours, suspicious, verificationPending, hasDocuments, page, pageSize }) {
  const qs = new URLSearchParams({ page, pageSize })
  if (search) qs.set('search', search)
  if (role) qs.set('role', role)
  if (isVerified !== undefined) qs.set('isVerified', isVerified)
  if (isBlocked !== undefined) qs.set('isBlocked', isBlocked)
  if (emailConfirmed !== undefined) qs.set('emailConfirmed', emailConfirmed)
  if (registeredWithinHours) qs.set('registeredWithinHours', registeredWithinHours)
  if (isDeleted !== undefined) qs.set('isDeleted', isDeleted)
  if (suspicious) qs.set('suspicious', 'true')
  if (verificationPending) qs.set('verificationPending', 'true')
  if (hasDocuments !== undefined) qs.set('hasDocuments', hasDocuments)
  return api(`/api/admin/users?${qs}`)
}

// отметка «Проверенный мастер» (только для исполнителей)
export const verifyUser = (id) => api(`/api/admin/users/${id}/verify`, { method: 'POST' })

// отказ в проверке: мастер получит причину уведомлением
export const rejectVerification = (id, reason) => api(`/api/admin/users/${id}/reject-verification`, { method: 'POST', body: { reason } })

export const unverifyUser = (id) => api(`/api/admin/users/${id}/unverify`, { method: 'POST' })

// reason попадает в журнал действий (поле details)
export const blockUser = (id, reason) => api(`/api/admin/users/${id}/block`, { method: 'POST', body: reason ? { reason } : undefined })

export const unblockUser = (id, reason) => api(`/api/admin/users/${id}/unblock`, { method: 'POST', body: reason ? { reason } : undefined })

// «мягкое» удаление: пользователь помечается удалённым, данные не стираются
export const deleteUser = (id, reason) => api(`/api/admin/users/${id}`, { method: 'DELETE', body: { reason } })

// отмена удаления
export const restoreUser = (id) => api(`/api/admin/users/${id}/restore`, { method: 'POST' })

// isHidden: true, false или undefined (все отзывы)
export function getAdminReviews({ isHidden, page, pageSize }) {
  const qs = new URLSearchParams({ page, pageSize })
  if (isHidden !== undefined) qs.set('isHidden', isHidden)
  return api(`/api/admin/reviews?${qs}`)
}

export const hideReview = (id) => api(`/api/admin/reviews/${id}/hide`, { method: 'POST' })

export const showReview = (id) => api(`/api/admin/reviews/${id}/show`, { method: 'POST' })

// удаление отзыва насовсем; reason обязателен, клиент получит его в уведомлении
export const deleteReview = (id, reason) => api(`/api/admin/reviews/${id}`, { method: 'DELETE', body: { reason } })

// удаление публичного ответа мастера на отзыв
export const deleteReviewReplyAdmin = (id, reason) => api(`/api/admin/reviews/${id}/reply`, { method: 'DELETE', body: { reason } })

// все категории, включая скрытые, с числом услуг и исполнителей
export const getAdminCategories = () => api('/api/admin/categories')

export const hideCategory = (id) => api(`/api/admin/categories/${id}/hide`, { method: 'POST' })

export const showCategory = (id) => api(`/api/admin/categories/${id}/show`, { method: 'POST' })

// body: { name, parentId }
export const createCategory = (body) => api('/api/categories', { method: 'POST', body })

export const updateCategory = (id, body) => api(`/api/categories/${id}`, { method: 'PUT', body })

export const deleteCategory = (id) => api(`/api/categories/${id}`, { method: 'DELETE' })

// ---------- журнал действий

// targetType: 'User' | 'Review' | 'Category' | 'Complaint' или пусто (все)
export function getAuditLog({ targetType, page, pageSize }) {
  const qs = new URLSearchParams({ page, pageSize })
  if (targetType) qs.set('targetType', targetType)
  return api(`/api/admin/audit?${qs}`)
}

// ---------- жалобы

// status: 'New' | 'Resolved' | 'Rejected' или пусто (все)
export function getAdminComplaints({ status, page, pageSize }) {
  const qs = new URLSearchParams({ page, pageSize })
  if (status) qs.set('status', status)
  return api(`/api/admin/complaints?${qs}`)
}

export const getComplaintsCount = () => api('/api/admin/complaints/count')

// body: { note, hideReview, blockPerformer }
export const resolveComplaint = (id, body) => api(`/api/admin/complaints/${id}/resolve`, { method: 'POST', body })

// удаление жалобы из списка
export const deleteComplaint = (id, reason) => api(`/api/admin/complaints/${id}`, { method: 'DELETE', body: { reason } })

// body: { note }
export const rejectComplaint = (id, body) => api(`/api/admin/complaints/${id}/reject`, { method: 'POST', body })

// ---------- документы мастера для проверки

export const getUserDocuments = (userId) => api(`/api/admin/users/${userId}/documents`)

// ---------- сообщения в чатах заказов

// список чатов: по одному на заказ; search: имя, текст или номер заказа
export function getAdminChats({ search, page, pageSize }) {
  const qs = new URLSearchParams({ page, pageSize })
  if (search) qs.set('search', search)
  return api(`/api/admin/chats?${qs}`)
}

// вся переписка по заказу
export const getAdminChat = (orderId) => api(`/api/admin/chats/${orderId}`)

// удалить чат целиком
export const deleteChat = (orderId, reason) => api(`/api/admin/chats/${orderId}`, { method: 'DELETE', body: { reason } })

// удалить одно сообщение
export const deleteMessage = (id, reason) => api(`/api/admin/messages/${id}`, { method: 'DELETE', body: { reason } })
