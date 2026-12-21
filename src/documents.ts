import { order, type Item, type OrderView } from './model.ts'

export function invoiceName(view: OrderView) {
  if (!view.payment) return null
  if (!view.complete) return order.invoice.filename
  return view.payment === 'paid' ? 'invoice-paid.pdf' : 'invoice-ready.pdf'
}

export function shipments(items: Item[]) {
  const groups = new Map<string, Item[]>()
  for (const item of items) {
    if (item.shippingEta === null || item.lineTotalKopecks === null) continue
    const group = groups.get(item.shippingEta) ?? []
    group.push(item)
    groups.set(item.shippingEta, group)
  }
  return Array.from(groups, ([eta, rows]) => ({
    eta,
    rows,
    total: rows.reduce((sum, row) => sum + row.lineTotalKopecks!, 0),
  }))
}

function rubles(value: number | null) {
  return value === null ? '' : (value / 100).toFixed(2).replace('.', ',')
}

export function csv(items: Item[]) {
  const headers = [
    '№',
    'Ваша заявка',
    'Предложение поставщика',
    'Артикул',
    'Количество',
    'Ед.',
    'Цена, ₽',
    'Сумма, ₽',
    'Отгрузка',
    'Статус',
  ]
  const rows = items.map((i) => [
    i.id,
    i.clientName,
    i.supplierName ?? '',
    i.supplierSku ?? '',
    i.quantity,
    i.unit,
    rubles(i.unitPriceKopecks),
    rubles(i.lineTotalKopecks),
    i.shippingEta ?? '',
    i.status === 'pending'
      ? 'Ожидает подбора'
      : i.status === 'matched'
        ? 'Подобрано'
        : 'Нет у поставщиков',
  ])
  const quote = (cell: string | number) => '"' + String(cell).replaceAll('"', '""') + '"'
  return '\uFEFF' + [headers, ...rows].map((row) => row.map(quote).join(';')).join('\r\n')
}
