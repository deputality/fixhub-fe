// Куда вести человека по уведомлению. Один и тот же выбор для колокольчика и всплывающих уведомлений.
// null: перейти некуда
export function notificationPath(n, role) {
  if (role === 'Client') {
    // клиент: предложения по запросам цены, ответы мастеров на отзывы, заказы
    if (n.requestId || n.type === 'NewOffer') return '/requests'
    if (n.orderId || n.reviewId || n.type === 'ReviewReply') return '/orders'
    return null
  }
  if (n.type === 'OfferAccepted') return '/performer/orders'
  if (n.orderId) return '/performer/orders'
  if (n.reviewId) return '/performer/reviews'
  if (n.requestId) return '/performer/requests'
  if (n.type === 'ProfileVerified') return '/performer/profile'
  return null
}
