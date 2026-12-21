import order from './order.json' with { type: 'json' }

export { order }
export const scenarios = {
  received: 'Заявка принята',
  matching: 'Подбор товаров',
  ready: 'Предложение готово',
  paid: 'Счёт оплачен',
}
export type Scenario = keyof typeof scenarios

export function getOrderView(scenario: Scenario) {
  const received = scenario === 'received'
  const complete = scenario === 'ready' || scenario === 'paid'
  const items = order.items.map((item) => {
    if (received)
      return {
        ...item,
        status: 'pending',
        supplierName: null,
        supplierSku: null,
        unitPriceKopecks: null,
        lineTotalKopecks: null,
        shippingEta: null,
      }
    if (complete && item.status === 'pending') return { ...item, status: 'unavailable' }
    return item
  })
  const priced = items.filter((item) => item.lineTotalKopecks !== null)
  return {
    items,
    complete,
    step: received ? 0 : complete ? 2 : 1,
    payment: received ? null : scenario === 'paid' ? 'paid' : order.paymentStatus,
    count: priced.length,
    total: priced.length ? priced.reduce((sum, item) => sum + item.lineTotalKopecks!, 0) : null,
  }
}
export type OrderView = ReturnType<typeof getOrderView>
export type Item = OrderView['items'][number]

const formatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: order.currency,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
  useGrouping: true,
})
export function money(kopecks: number | null) {
  return kopecks === null ? '—' : formatter.format(kopecks / 100)
}

export function searchItems(items: Item[], query: string, status: string) {
  const terms = query.trim().toLowerCase().split(/\s+/)
  return items.filter((item) => {
    if (status !== 'all' && item.status !== status) return false
    const text = [item.clientName, item.supplierName, item.supplierSku].join(' ').toLowerCase()
    return terms.every((term) => text.includes(term))
  })
}
