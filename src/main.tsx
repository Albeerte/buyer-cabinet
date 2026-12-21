import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  FileText,
  History,
  Info,
  ListChecks,
  SlidersHorizontal,
  Truck,
} from 'lucide-react'
import '@fontsource-variable/inter'
import './style.css'
import './responsive.css'
import './interactions.css'
import { getOrderView, money, order, scenarios, type OrderView, type Scenario } from './model'
import { Products } from './Products'
import { CopyButton, InvoiceLink, Panel, type OpenPanel, type PanelName } from './Panel'

function ScenarioSelect({ scenario, change }: { scenario: Scenario; change: (next: Scenario) => void }) {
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
  return (
    <div
      className="demo"
      ref={wrapper}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false)
          trigger.current?.focus()
        }
      }}
    >
      <button className="demo-button" ref={trigger} aria-expanded={open} onClick={() => setOpen(!open)}>
        <SlidersHorizontal size={16} />{' '}
        <span>
          Демо<span className="wide">-режим</span>
        </span>{' '}
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="options">
          <strong>Сценарии заявки</strong>
          {(Object.keys(scenarios) as Scenario[]).map((key) => (
            <button
              key={key}
              aria-pressed={key === scenario}
              onClick={() => {
                change(key)
                setOpen(false)
                trigger.current?.focus()
              }}
            >
              {scenarios[key]}
              {key === scenario && <Check size={17} />}
            </button>
          ))}
          <small>Ссылку на выбранный сценарий можно скопировать из адресной строки.</small>
        </div>
      )}
    </div>
  )
}

const guidance = {
  received: [
    'Получили вашу заявку',
    'Проверим список и начнём подбор у поставщиков. Пока от вас ничего не требуется.',
  ],
  matching: [
    `Подобрано ${order.processedCount} из ${order.totalCount} позиций`,
    'Ищем тройник DN160/110 45°. Пока от вас ничего не требуется.',
  ],
  ready: [
    'Предложение готово',
    'Тройник DN160/110 45° недоступен. Проверьте цены и сроки по остальным 9 позициям и скачайте счёт.',
  ],
  paid: [
    'Предложение готово',
    'Готовим к отгрузке 9 позиций. Тройник DN160/110 45° не вошёл в счёт. От вас действий не требуется.',
  ],
}

function Progress({ view, scenario, open }: { view: OrderView; scenario: Scenario; open: OpenPanel }) {
  const [heading, note] = guidance[scenario]
  return (
    <section className="progress panel" aria-label="Обработка заявки">
      <div className="summary">
        <div className="stage-text">
          <span className={'badge ' + (view.complete ? 'green' : 'blue')}>
            {view.complete ? 'Подбор завершён' : view.step ? 'В работе' : 'Новая заявка'}
          </span>
          <h2>{heading}</h2>
          <p>{note}</p>
          <button className="context-link" onClick={() => open(view.count ? 'shipping' : 'history')}>
            {view.count ? (
              <>
                <Truck size={17} /> Сроки отгрузки
              </>
            ) : (
              <>
                <ListChecks size={17} /> Что дальше
              </>
            )}
            <ChevronRight size={15} />
          </button>
        </div>
        <img className="parcel" src="./parcel.svg" alt="" />
      </div>
      <ol className="steps">
        {['Заявка принята', 'Подбор товаров', 'Предложение готово'].map((name, index) => {
          const done = view.complete || index < view.step
          return (
            <li
              key={name}
              className={done ? 'done' : index === view.step ? 'active' : ''}
              aria-current={index === view.step ? 'step' : undefined}
            >
              <span>{done ? <Check size={15} strokeWidth={3} /> : index + 1}</span>
              {name}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Bill({ view }: { view: OrderView }) {
  return (
    <section className="bill panel" aria-label="Счёт">
      <div className="bill-heading">
        <h2>{view.total === null ? 'Счёт' : 'Сумма по ' + view.count + ' позициям'}</h2>
        <span
          className={'badge ' + (view.payment === 'paid' ? 'green' : view.payment ? 'amber' : 'neutral')}
        >
          {view.payment === 'paid' ? 'Оплачен' : view.payment ? 'Не оплачен' : 'Не выставлен'}
        </span>
      </div>
      {view.total === null ? (
        <div className="no-bill">
          <FileText size={35} />
          <p>Сумма и счёт появятся, когда поставщики подтвердят цены.</p>
        </div>
      ) : (
        <>
          <strong className="total">{money(view.total)}</strong>
          <p>
            {view.complete
              ? 'Тройник недоступен и не включён в сумму.'
              : 'Сумма может измениться после подбора последней позиции.'}
          </p>
          <InvoiceLink view={view} />
          <small>
            <Info size={14} /> Учебный счёт, не для оплаты
          </small>
        </>
      )}
    </section>
  )
}

function Header({ open }: { open: OpenPanel }) {
  const payer = order.payer
  return (
    <header>
      <div className="wrap bar">
        <div className="brand">
          <img src="./mark.svg" alt="" />
          СнабПро
        </div>
        <span className="caption">Кабинет покупателя</span>
        <button className="docs" aria-label="Документы" onClick={() => open('docs')}>
          <FileText size={18} />
          <span>Документы</span>
        </button>
        <button className="account" onClick={() => open('profile')} aria-label="Реквизиты плательщика">
          <span className="avatar">УП</span>
          <span className="account-text">
            <span className="account-name">{payer.name}</span>
            <small>
              Реквизиты<span className="wide"> плательщика</span>
            </small>
          </span>
          <ChevronDown size={16} />
        </button>
      </div>
    </header>
  )
}

function currentScenario(): Scenario {
  const name = window.location.hash.slice(1)
  return Object.hasOwn(scenarios, name) ? (name as Scenario) : 'matching'
}

function App() {
  const [scenario, setScenario] = useState(currentScenario)
  const [panel, setPanel] = useState<PanelName | null>(null)
  useEffect(() => {
    function handleHash() {
      setPanel(null)
      setScenario(currentScenario())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', handleHash)
    return () => window.removeEventListener('hashchange', handleHash)
  }, [])
  function change(next: Scenario) {
    setPanel(null)
    window.location.hash = next
  }
  const view = getOrderView(scenario)
  const payer = order.payer
  return (
    <>
      <Header open={setPanel} />
      <main className="wrap">
        <div className="page-title">
          <div>
            <h1>Заявка №{order.number}</h1>
            <CopyButton label="Скопировать номер заявки" value={order.number} />
          </div>
          <div className="actions">
            <button
              className="history"
              aria-label="История заявки"
              title="История заявки"
              onClick={() => setPanel('history')}
            >
              <History size={17} />
              <span className="wide">История заявки</span>
            </button>
            <ScenarioSelect scenario={scenario} change={change} />
          </div>
        </div>
        <div className="overview" aria-live="polite">
          <Progress view={view} scenario={scenario} open={setPanel} />
          <Bill view={view} />
        </div>
        <Products key={scenario} view={view} open={setPanel} />
        <footer>
          <Building2 size={17} />
          {payer.name}
          <span>ИНН {payer.inn}</span>
          <span>КПП {payer.kpp}</span>
          <span className="training">
            <CircleCheck size={15} /> Учебные данные
          </span>
        </footer>
      </main>
      {panel && (
        <Panel
          name={panel}
          scenario={scenario}
          view={view}
          change={change}
          close={() => setPanel(null)}
        />
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
