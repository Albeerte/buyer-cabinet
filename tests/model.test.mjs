import test from 'node:test'
import assert from 'node:assert/strict'
import { getOrderView, money, order, searchItems } from '../src/model.ts'

test('Учебная заявка сходится с суммой строк в копейках', () => {
  const view = getOrderView('matching')
  assert.deepEqual(view.items, order.items)
  assert.equal(view.items.length, 10)
  assert.equal(view.count, 9)
  assert.equal(view.total, order.totalKopecks)
  assert.equal(view.total, 13_178_600)
  for (const row of view.items.slice(0, 9)) {
    assert.equal(row.unitPriceKopecks * row.quantity, row.lineTotalKopecks)
  }
  assert.equal(money(view.items.at(-1).lineTotalKopecks), '—')
  assert.equal(money(view.total).replaceAll('\u00a0', ' '), '131 786 ₽')
})

test('Полученная заявка не содержит предложения или статуса оплаты', () => {
  const view = getOrderView('received')
  assert.equal(view.total, null)
  assert.equal(view.payment, null)
  assert.ok(view.items.every((i) => !i.supplierName && i.lineTotalKopecks === null && !i.shippingEta))
})

test('Поступление оплаты не меняет состав предложения или этап обработки', () => {
  const ready = getOrderView('ready')
  assert.equal(ready.items.at(-1).status, 'unavailable')
  assert.equal(ready.payment, 'unpaid')
  assert.deepEqual(getOrderView('paid'), { ...ready, payment: 'paid' })
  assert.equal(getOrderView('matching').items.at(-1).status, 'pending')
})

test('Поиск по заявке, предложению и артикулу с учётом фильтра', () => {
  for (const term of ['Ду110, 3 м', 'sinikon', ' DEMO-001 ']) {
    assert.deepEqual(searchItems(order.items, term, 'all'), [order.items[0]])
    assert.deepEqual(searchItems(order.items, term, 'pending'), [])
  }
})
