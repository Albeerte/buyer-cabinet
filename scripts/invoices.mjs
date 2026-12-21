// Regenerate the two optional demo documents without touching the supplied invoice.
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { order, money, getOrderView } from '../src/model.ts'
import { invoiceName } from '../src/documents.ts'

const fonts = ['latin', 'cyrillic', 'cyrillic-ext']
  .map((range) => {
    const path = 'node_modules/@fontsource-variable/inter/files/inter-' + range + '-wght-normal.woff2'
    return `@font-face{font-family:Inter; font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(path).toString('base64')})}`
  })
  .join('\n')
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
try {
  const page = await browser.newPage()
  const { payer, invoice } = order
  for (const scenario of ['ready', 'paid']) {
    const view = getOrderView(scenario)
    const paid = view.payment === 'paid'
    const rows = view.items.filter((i) => i.status === 'matched')
    await page.setContent(`<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><title>Учебный счёт ${invoice.number}</title>
      <style>${fonts}
        @page {size:A4;margin:0}
        * { box-sizing:border-box; -webkit-print-color-adjust:exact }
        body{font:13px/1.5 Inter, sans-serif;margin:0;padding:40px 46px;color:#182338}
        header,section,footer{display:flex;align-items:center;justify-content:space-between}
        header{color:#205ff3;font-size:22px;font-weight:800;padding-bottom:17px;border-bottom:3px solid}
        small{font-size:12px;color:#51607a;font-weight:500}
        h1{font-size:26px;letter-spacing:-.8px;margin:24px 0 3px}
        b{padding:6px 12px;border-radius:16px;font-size:13px;color:${paid ? '#086347' : '#814501'};background:${paid ? '#dbf8ed' : '#fff1d9'}}
        article{margin:20px 0;padding:14px 18px;line-height:1.65;background:#f1f6ff;border-radius:10px}
        table{width:100%;border-collapse:collapse;font-size:12px}
        td,th{text-align:right;padding:7px 7px;white-space:nowrap;border-bottom:1px solid #dee6f1}
        th{background:#f1f5fa;font-weight:600}
        td:nth-child(2),th:nth-child(2){text-align:left;width:49%;white-space:normal}
        td small{display:block;font-size:10px}
        strong{font-size:21px}
        .total{padding:14px 16px;background:#eaf2ff;border-radius:10px;margin:20px 0}
        footer{color:#526079;font-size:11px;position:fixed;bottom:32px;width:calc(100% - 92px);border-top:1px solid #dee6f1;padding-top:12px}
      </style>
      <header>СнабПро<small>Учебный документ · Не для оплаты</small></header>
      <section><h1>Счёт № ${invoice.number}</h1><b>${paid ? 'Оплачен' : 'Не оплачен'} · демо</b></section>
      <small>Заявка №${order.number} · Подбор завершён</small>
      <article>Поставщик &nbsp; ООО Учебный поставщик<br>Плательщик &nbsp; ${payer.name} · ИНН ${payer.inn} · КПП ${payer.kpp}<br>
      <small>${payer.address} · ${payer.email}</small></article>
      <table><thead><tr><th>№</th><th>Товар поставщика</th><th>Кол-во</th><th>Цена</th><th>Сумма</th></tr></thead>
      <tbody>${rows
        .map(
          (
            i,
          ) => `<tr><td>${i.id}</td><td>${i.supplierName}<small>${i.supplierSku} · ${i.shippingEta}</small></td>
        <td>${i.quantity} ${i.unit}</td><td>${money(i.unitPriceKopecks)}</td><td>${money(i.lineTotalKopecks)}</td></tr>`,
        )
        .join('')}</tbody></table>
      <section class="total">Итого по ${view.count} позициям<strong>${money(view.total)}</strong></section>
      <p>В счёт не включена позиция 10. Тройник DN160/110 45° отсутствует у поставщиков.</p>
      <small>Вымышленные данные. Денежные операции не проводились. НДС отдельно не начисляется.</small>
      <footer>СнабПро · Демонстрация кабинета покупателя<span>1 / 1</span></footer></html>`)
    await page.evaluate(() => document.fonts.ready)
    await page.pdf({
      path: 'public/' + invoiceName(view),
      preferCSSPageSize: true,
      printBackground: true,
    })
  }
} finally {
  await browser.close()
}
