import { useState } from 'react'
import { CalendarDays, Clock3, Search, X, PackageX, ChevronRight } from 'lucide-react'
import { money, searchItems, type Item, type OrderView } from './model'
import type { OpenPanel } from './Panel'
import { Fitting } from './Fitting'

function ProductRow({ item, open }: { item: Item; open: OpenPanel }) {
  const eta = item.shippingEta
    ?.replace('-', '–')
    .replace(' рабочих дней после оплаты', ' раб. дней')
    .replace(' рабочих дня после оплаты', ' раб. дня')
  return (
    <tr
      onClick={() => {
        if (!window.getSelection()?.toString()) open(item)
      }}
    >
      <td className="num">{item.id}</td>
      <td className="requested">
        <span className="mobile">Ваша заявка · {item.id}</span>
        <button
          className="position-button"
          aria-label={'Открыть позицию ' + item.id + ', ' + item.clientName}
          onClick={(e) => {
            e.stopPropagation()
            open(item)
          }}
        >
          {item.clientName}
          <ChevronRight size={15} />
        </button>
      </td>
      <td className="offer">
        <span className="mobile">Предложение поставщика</span>
        {item.supplierName ? (
          <div className="product">
            <Fitting id={item.id} />
            <div>
              {item.supplierName}
              <small>{item.supplierSku}</small>
            </div>
          </div>
        ) : item.status === 'pending' ? (
          <span className="waiting">
            <Clock3 size={16} /> Ожидает подбора
          </span>
        ) : (
          <span className="waiting unavailable">
            <PackageX size={16} /> Нет у поставщиков
          </span>
        )}
      </td>
      <td className="qty">
        <span className="mobile">Кол-во</span>
        {item.quantity} {item.unit}
      </td>
      <td className="price">
        <span className="mobile">Цена за ед.</span>
        {money(item.unitPriceKopecks)}
      </td>
      <td className="sum">
        <span className="mobile">Сумма</span>
        {money(item.lineTotalKopecks)}
      </td>
      <td className="eta">
        <span className="mobile">Отгрузка</span>
        {eta ? (
          <span>
            <CalendarDays size={15} />
            {eta}
            <span className="mobile"> после оплаты</span>
          </span>
        ) : (
          '—'
        )}
      </td>
    </tr>
  )
}

export function Products({ view, open }: { view: OrderView; open: OpenPanel }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const rows = searchItems(view.items, query, status)
  const filters = [
    { key: 'all', label: 'Все', count: view.items.length },
    { key: 'matched', label: 'Подобраны', count: view.count },
    {
      key: view.complete ? 'unavailable' : 'pending',
      label: view.complete ? 'Недоступны' : 'Ждут подбора',
      count: view.items.length - view.count,
    },
  ]
  return (
    <section className="panel products" aria-labelledby="products-title">
      <div className="tools">
        <h2 id="products-title">Товары</h2>
        <div className="filters" role="group" aria-label="Статус товара">
          {filters.map((filter) => (
            <button
              key={filter.key}
              aria-pressed={status === filter.key}
              onClick={() => setStatus(filter.key)}
            >
              {filter.label} <span>{filter.count}</span>
            </button>
          ))}
        </div>
        <div className="search">
          <Search size={17} />
          <input
            onKeyDown={(e) => {
              if (e.key === 'Escape') setQuery('')
            }}
            aria-label="Поиск по названию или артикулу"
            placeholder="Товар или артикул"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button aria-label="Очистить поиск" onClick={() => setQuery('')}>
              <X size={16} />
            </button>
          )}
        </div>
      </div>
      <span className="sr-only" role="status">
        Найдено позиций — {rows.length}
      </span>
      {rows.length ? (
        <table aria-label="Товары в заявке">
          <thead>
            <tr>
              <th>№</th>
              <th>Ваша заявка</th>
              <th>Предложение поставщика</th>
              <th>Кол-во</th>
              <th>Цена за ед.</th>
              <th>Сумма</th>
              <th>
                Отгрузка<small>после оплаты</small>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <ProductRow key={item.id} item={item} open={open} />
            ))}
          </tbody>
        </table>
      ) : (
        <div className="empty">
          <strong>Товары не найдены</strong>
          <button
            onClick={() => {
              setQuery('')
              setStatus('all')
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      )}
    </section>
  )
}
