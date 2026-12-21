import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Building2, Check, ChevronDown, CircleCheck, Copy, Download, FileText, Info,
  SlidersHorizontal, X,
} from 'lucide-react'
import '@fontsource-variable/inter'
import './style.css'
import './responsive.css'
import { getOrderView, money, order, scenarios, type OrderView, type Scenario } from './model'
import { Products } from './Products'

function CopyButton({ value, label }: { value: string, label: string }) {
  const [result, setResult] = useState('')
  useEffect(() => {
    if (!result) return
    const timeout = setTimeout(() => setResult(''), 2200)
    return () => clearTimeout(timeout)
  }, [result])
  return <button className="copy" aria-label={label} title={label} onClick={async () => {
    try {
      await navigator.clipboard.writeText(value)
      setResult('Скопировано')
    } catch { setResult('Не удалось скопировать') }
  }}>
    {result === 'Скопировано' ? <Check size={18}/> : <Copy size={18}/>}
    <span role="status">{result}</span>
  </button>
}

function ScenarioSelect({ scenario, change }: {scenario: Scenario, change: (next: Scenario) => void}) {
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [])
  return <div className="demo" ref={wrapper}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
    onKeyDown={event => { if (event.key === 'Escape') {setOpen(false); trigger.current?.focus()} }}>
    <button className="demo-button" ref={trigger} aria-expanded={open} onClick={() => setOpen(!open)}>
      <SlidersHorizontal size={16}/> <span>Демо<span className="wide">-режим</span></span> <ChevronDown size={15}/>
    </button>
    {open && <div className="options">
      <strong>Сценарии заявки</strong>
      {(Object.keys(scenarios) as Scenario[]).map(key =>
        <button key={key} aria-pressed={key === scenario} onClick={() => {
          change(key)
          setOpen(false)
          trigger.current?.focus()
        }}>
          {scenarios[key]}{key === scenario && <Check size={17}/>}
        </button>)}
      <small>При обновлении страницы вернётся исходная заявка.</small>
    </div>}
  </div>
}

const guidance = {
  received: ['Получили вашу заявку', 'Проверим список и начнём подбор у поставщиков. Пока от вас ничего не требуется.'],
  matching: [`Подобрано ${order.processedCount} из ${order.totalCount} позиций`, 'Ищем тройник DN160/110 45°. Как только закончим подбор, подготовим предложение.'],
  ready: ['Предложение готово', 'Тройник DN160/110 45° недоступен. Проверьте цены и сроки по остальным 9 позициям и скачайте счёт.'],
  paid: ['Предложение готово', 'Готовим к отгрузке 9 товаров. Тройник DN160/110 45° не вошёл в счёт. От вас действий не требуется.'],
}

function Progress({ view, scenario }: {view: OrderView, scenario: Scenario}) {
  const [heading, note] = guidance[scenario]
  return <section className="progress panel" aria-label="Обработка заявки">
    <div className="summary">
      <div className="stage-text">
        <span className={'badge ' + (view.complete ? 'green' : 'blue')}>
          {view.complete ? 'Подбор завершён' : view.step ? 'В работе' : 'Новая заявка'}
        </span>
        <h2>{heading}</h2>
        <p>{note}</p>
        {scenario === 'matching' && <p>Пока от вас ничего не требуется.</p>}
      </div>
      <img className="parcel" src="./parcel.svg" alt=""/>
    </div>
    <ol className="steps">
      {['Заявка принята', 'Подбор товаров', 'Предложение готово'].map((name, index) => {
        const done = view.complete || index < view.step
        return <li key={name} className={done ? 'done' : index === view.step ? 'active' : ''}
          aria-current={index === view.step ? 'step' : undefined}>
          <span>{done ? <Check size={15} strokeWidth={3}/> : index + 1}</span>{name}
        </li>
      })}
    </ol>
  </section>
}

function InvoiceLink() {
  return <a className="download" href={'./' + order.invoice.filename} download={order.invoice.filename}>
    <Download size={19}/> Скачать счёт <span>PDF</span>
  </a>
}

function Bill({ view }: { view: OrderView }) {
  return <section className="bill panel" aria-label="Счёт">
    <div className="bill-heading">
      <h2>{view.total === null ? 'Счёт' : 'Сумма по ' + view.count + ' позициям'}</h2>
      <span className={'badge ' + (view.payment === 'paid' ? 'green' : view.payment ? 'amber' : 'neutral')}>
        {view.payment === 'paid' ? 'Оплачен' : view.payment ? 'Не оплачен' : 'Не выставлен'}
      </span>
    </div>
    {view.total === null ? <div className="no-bill">
      <FileText size={35}/><p>Сумма и счёт появятся, когда поставщики подтвердят цены.</p>
    </div> : <>
      <strong className="total">{money(view.total)}</strong>
      <p>{view.complete ? 'PDF составлен во время подбора. В нём указаны статусы на дату выставления.' : 'Сумма может измениться после подбора последней позиции.'}</p>
      <InvoiceLink/>
      <small><Info size={14}/> Учебный счёт, не для оплаты</small>
    </>}
  </section>
}

const payer = order.payer
const details = [
  ['Покупатель и плательщик', payer.name], ['ИНН', payer.inn], ['КПП', payer.kpp],
  ['Адрес', payer.address], ['Электронная почта', payer.email],
]

function Header({view}: {view: OrderView}) {
  const modal = useRef<HTMLDialogElement>(null)
  const [profile, setProfile] = useState(true)
  function show(isProfile: boolean) {
    setProfile(isProfile)
    modal.current?.showModal()
  }
  return <header><div className="wrap bar">
    <div className="brand"><img src="./mark.svg" alt=""/>СнабПро</div>
    <span className="caption">Кабинет покупателя</span>
    <button className="docs" aria-label="Документы" onClick={() => show(false)}>
      <FileText size={18}/><span>Документы</span>
    </button>
    <button className="account" onClick={() => show(true)} aria-label="Реквизиты плательщика">
      <span className="avatar">УП</span><span className="account-text"><span className="account-name">{payer.name}</span><small>Реквизиты<span className="wide"> плательщика</span></small></span><ChevronDown size={16}/>
    </button>
    <dialog ref={modal} aria-labelledby="dialog-title" onClick={e => {
      if (e.target === modal.current) modal.current.close()
    }}>
      <div className="modal-inner">
        <div className="modal-top"><h2 id="dialog-title">{profile ? 'Реквизиты плательщика' : 'Документы'}</h2>
          <button aria-label="Закрыть" onClick={() => modal.current?.close()}><X size={21}/></button>
        </div>
        {profile ? <>
          <dl>{details.map(([label, value]) => <div key={label}>
            <dt>{label}</dt><dd>{value}<CopyButton label={'Скопировать ' + label.toLowerCase()} value={value}/></dd>
          </div>)}</dl>
          <p>{payer.note}</p>
        </> : view.payment ? <>
          <h3>Счёт № {order.invoice.number}</h3>
          <p>{money(view.total)} · {view.payment === 'paid' ? 'Оплачен' : 'Не оплачен'}</p>
          <p>{order.invoice.note} {view.complete && 'Статусы в PDF указаны на дату выставления.'}</p>
          <InvoiceLink/>
        </> : <p>К заявке №{order.number} пока нет документов. Здесь появится счёт после подтверждения цен.</p>}
      </div>
    </dialog>
  </div></header>
}

function App() {
  const [scenario, setScenario] = useState<Scenario>('matching')
  const view = getOrderView(scenario)
  return <>
    <Header view={view}/>
    <main className="wrap">
      <div className="page-title">
        <div>
          <h1>Заявка №{order.number}</h1>
          <CopyButton label="Скопировать номер заявки" value={order.number}/>
        </div>
        <ScenarioSelect scenario={scenario} change={setScenario}/>
      </div>
      <div className="overview" aria-live="polite">
        <Progress view={view} scenario={scenario}/>
        <Bill view={view}/>
      </div>
      <Products key={scenario} view={view}/>
      <footer><Building2 size={17}/>{payer.name}<span>ИНН {payer.inn}</span><span>КПП {payer.kpp}</span>
        <span className="training"><CircleCheck size={15}/> Учебные данные</span>
      </footer>
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)
