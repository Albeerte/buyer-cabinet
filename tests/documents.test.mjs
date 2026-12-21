import test from 'node:test'
import assert from 'node:assert/strict'
import { csv, invoiceName, shipments } from '../src/documents.ts'
import { getOrderView, order, searchItems } from '../src/model.ts'

test('Суммы по срокам отгрузки сходятся со счётом, без тройника', () => {
  const groups = shipments(order.items)
  assert.deepEqual(
    groups.map((g) => g.rows.length),
    [7, 2],
  )
  assert.deepEqual(
    groups.map((g) => g.total),
    [6584400, 6594200],
  )
  assert.equal(
    groups.reduce((n, g) => n + g.total, 0),
    order.totalKopecks,
  )
  assert.deepEqual(shipments(getOrderView('received').items), [])
})

test('Для каждого сценария выбрана соответствующая версия счёта', () => {
  assert.equal(invoiceName(getOrderView('received')), null)
  assert.equal(invoiceName(getOrderView('matching')), order.invoice.filename)
  assert.equal(invoiceName(getOrderView('ready')), 'invoice-ready.pdf')
  assert.equal(invoiceName(getOrderView('paid')), 'invoice-paid.pdf')
})

test('CSV не заполняет неизвестные цены и экранирует кавычки', () => {
  const rows = csv(order.items).split('\r\n')
  assert.equal(rows.length, 11)
  assert.ok(rows.at(-1).includes('"";"";"";"Ожидает подбора"'))
  assert.match(rows[1], /"2038,00";"16304,00"/)
  assert.ok(csv([{ ...order.items[0], clientName: 'Труба "А"; 3 м' }]).includes('"Труба ""А""; 3 м"'))
})

test('Слова в поиске могут относиться к разным полям', () => {
  assert.deepEqual(searchItems(order.items, 'sinikon   Ду110 DEMO-001', 'all'), [order.items[0]])
})
