import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  X,
} from 'lucide-react'
import { money, order, scenarios, type Item, type OrderView, type Scenario } from './model'
import { csv, invoiceName, shipments } from './documents'
import { Fitting } from './Fitting'

const titles = {
  profile: 'Реквизиты плательщика',
  docs: 'Документы',
  shipping: 'Сроки отгрузки',
  history: 'История заявки',
}
export type PanelName = keyof typeof titles | Item
export type OpenPanel = (name: PanelName) => void

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [result, setResult] = useState('')
  useEffect(() => {
    if (!result) return
    const timeout = setTimeout(() => setResult(''), 2200)
    return () => clearTimeout(timeout)
  }, [result])
  return (
    <button
      className="copy"
      aria-label={label}
      title={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setResult('Скопировано')
        } catch {
          setResult('Не удалось скопировать')
        }
      }}
    >
      {result === 'Скопировано' ? <Check size={18} /> : <Copy size={18} />}
      <span role="status">{result}</span>
    </button>
  )
}

export function InvoiceLink({ view }: { view: OrderView }) {
  const file = invoiceName(view)
  return (
    file && (
      <a className="download" href={'./' + file} download={file}>
        <Download size={19} /> Скачать счёт <span>PDF</span>
      </a>
    )
  )
}

function Profile() {
  const payer = order.payer
  const details = [
    ['Покупатель и плательщик', payer.name],
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Электронная почта', payer.email],
  ]
  return (
    <>
      <dl>
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {value}
              <CopyButton label={'Скопировать ' + label.toLowerCase()} value={value} />
            </dd>
          </div>
        ))}
      </dl>
      <p>{payer.note}</p>
    </>
  )
}

function Documents({ view }: { view: OrderView }) {
  const file = invoiceName(view)
  return (
    <>
      {file ? (
        <>
          <div className="doc-title">
            <FileText size={21} />
            Счёт № {order.invoice.number}
          </div>
          <p>
            {money(view.total)} · {view.payment === 'paid' ? 'Оплачен' : 'Не оплачен'}
          </p>
          <p>{order.invoice.note}</p>
          <InvoiceLink view={view} />
          <a className="preview" target="_blank" rel="noopener" href={'./' + file}>
            Открыть PDF в новой вкладке <ArrowUpRight size={15} />
          </a>
        </>
      ) : (
        <p>Счёт появится, когда поставщики подтвердят цены.</p>
      )}
      <div className="export">
        <div className="doc-title">
          <FileSpreadsheet size={21} />
          Товары по заявке №{order.number}
        </div>
        <p>Все {view.items.length} позиций с текущими статусами. Файл можно открыть в Excel.</p>
        <a
          className="secondary"
          download={'order-' + order.number + '.csv'}
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv(view.items))}
        >
          <Download size={17} /> Скачать таблицу CSV
        </a>
      </div>
    </>
  )
}

const events = {
  received: 'Получили список из 10 позиций и реквизиты плательщика.',
  matching: 'Подобрали 9 позиций и выставили по ним счёт. Запросили наличие тройника DN160/110 45°.',
  ready: `Тройника у поставщиков нет. В предложении остаются ${order.processedCount} позиций на ${money(order.totalKopecks)}.`,
  paid: 'Оплата отмечена в демо. Готовим товары к отгрузке в два срока.',
}
const stages = Object.keys(scenarios) as Scenario[]

function Timeline({ scenario, change }: { scenario: Scenario; change: (next: Scenario) => void }) {
  const index = stages.indexOf(scenario)
  const next = stages[index + 1]
  return (
    <>
      <ol className="timeline">
        {stages.slice(0, index + 1).map((key, i) => (
          <li key={key} aria-current={i === index ? 'step' : undefined}>
            <span>
              <Check size={15} />
            </span>
            <div>
              <strong>{scenarios[key]}</strong>
              <p>{events[key]}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="next-demo">
        <small>{next ? 'Следующий сценарий демо' : 'Демонстрация завершена'}</small>
        <button className="secondary" onClick={() => change(next ?? 'received')}>
          {next ? 'Показать «' + scenarios[next] + '»' : 'Начать с приёма заявки'}
        </button>
      </div>
    </>
  )
}

function Shipping({ view }: { view: OrderView }) {
  return (
    <>
      <p>Срок отсчитывается от оплаты до передачи товара перевозчику. Время в пути сюда не входит.</p>
      {shipments(view.items).map((group) => (
        <details key={group.eta} className="shipment">
          <summary>
            <span>
              <CalendarDays size={18} />
              {group.eta.split(' после')[0].replace('-', '–')}
            </span>
            <strong>{money(group.total)}</strong>
            <ChevronDown size={16} />
            <small>
              {group.rows.length} {group.rows.length === 2 ? 'позиции' : 'позиций'}
            </small>
          </summary>
          {group.rows.map((item) => (
            <div className="shipping-row" key={item.id}>
              <span>{item.clientName}</span>
              <strong>
                {item.quantity} {item.unit}
              </strong>
            </div>
          ))}
        </details>
      ))}
      <p>
        {view.complete
          ? 'Тройник DN160/110 45° недоступен и не войдёт в отгрузку.'
          : 'Для тройника DN160/110 45° срок пока неизвестен.'}
      </p>
    </>
  )
}

function Position({ item }: { item: Item }) {
  return (
    <>
      <div className="position-name">
        <Fitting id={item.id} />
        <div>
          <small>Ваша заявка</small>
          <h3>{item.clientName}</h3>
        </div>
      </div>
      <dl>
        <div>
          <dt>Предложение поставщика</dt>
          <dd>
            {item.supplierName ?? (item.status === 'pending' ? 'Ожидает подбора' : 'Нет у поставщиков')}
          </dd>
        </div>
        {item.supplierSku && (
          <div>
            <dt>Артикул</dt>
            <dd>
              {item.supplierSku}
              <CopyButton label="Скопировать артикул" value={item.supplierSku} />
            </dd>
          </div>
        )}
        <div>
          <dt>Количество</dt>
          <dd>
            {item.quantity} {item.unit}
          </dd>
        </div>
        {item.lineTotalKopecks !== null && (
          <>
            <div>
              <dt>Стоимость позиции</dt>
              <dd>
                {item.quantity} × {money(item.unitPriceKopecks)} = {money(item.lineTotalKopecks)}
              </dd>
            </div>
            <div>
              <dt>Отгрузка</dt>
              <dd>{item.shippingEta?.replace('-', '–')}</dd>
            </div>
          </>
        )}
      </dl>
      {item.lineTotalKopecks === null && (
        <p>Цена и срок не указаны. Позиция не включена в сумму заявки.</p>
      )}
    </>
  )
}

interface PanelProps {
  name: PanelName
  scenario: Scenario
  view: OrderView
  change: (next: Scenario) => void
  close: () => void
}

export function Panel({ name, scenario, view, change, close }: PanelProps) {
  const modal = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = modal.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={modal}
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === modal.current) close()
      }}
    >
      <div className="modal-inner">
        <div className="modal-top">
          <h2 id="dialog-title">{typeof name === 'string' ? titles[name] : 'Позиция №' + name.id}</h2>
          <button aria-label="Закрыть" onClick={close}>
            <X size={21} />
          </button>
        </div>
        {name === 'docs' && <Documents view={view} />}
        {name === 'profile' && <Profile />}
        {name === 'history' && <Timeline scenario={scenario} change={change} />}
        {name === 'shipping' && <Shipping view={view} />}
        {typeof name === 'object' && <Position item={name} />}
      </div>
    </dialog>
  )
}
