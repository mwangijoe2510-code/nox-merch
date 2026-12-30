// Turns a form / order into a branded document set, emails it, and remembers it for the admin inbox.
import { brand } from '../brand.js'
import { blobToBase64, fileName, fmtDate, makeDocs, money, newRef } from './docs.js'
import { ls } from './store.js'

const LS = 'nox-requests-local'
const readLocal = () => { try { return JSON.parse(ls.getItem(LS) || '[]') } catch { return [] } }
export const localRequests = () => readLocal()
export function saveLocalRequest(spec) {
  try { ls.setItem(LS, JSON.stringify([{ id: spec.ref, kind: spec.kind, createdAt: Date.now(), status: 'new', spec }, ...readLocal().filter((x) => x.id !== spec.ref)].slice(0, 100))) } catch { /* ignore */ }
}

const base = (kind, ref) => ({ kind, ref: ref || newRef(kind), date: new Date().toISOString() })

export const specs = {
  order(o) {
    return {
      ...base('order', o.id),
      ...(o.createdAt ? { date: new Date(o.createdAt).toISOString() } : {}),
      customer: { name: o.name, phone: o.phone, location: o.location },
      meta: [['Order date', fmtDate(o.createdAt)], ['Items', `${o.items.reduce((n, i) => n + (i.qty || 1), 0)} piece${o.items.reduce((n, i) => n + (i.qty || 1), 0) === 1 ? '' : 's'}`], ['Payment', 'M-Pesa or on delivery'], ['Status', 'Awaiting confirmation']],
      table: {
        head: ['Item', 'Qty', 'Unit price', 'Amount'], align: ['l', 'c', 'r', 'r'], widths: [0.46, 0.1, 0.22, 0.22],
        imgs: o.items.map((i) => (i.img ? String(i.img).replace(/(?<!-t)\.webp$/, '-t.webp') : null)),
        rows: o.items.map((i) => [`${i.name}${i.colorLabel || (i.size && i.size !== 'One size') ? `\n${[i.colorLabel, i.size && i.size !== 'One size' ? 'Size ' + i.size : ''].filter(Boolean).join('  |  ')}` : ''}`, String(i.qty), money(i.price), money(i.price * i.qty)]),
      },
      totals: [['Subtotal', money(o.subtotal)], ...(o.discount ? [['Bundle saving', '- ' + money(o.discount)]] : []), ['Total', money(o.total), true]],
      notes: [o.note && `Your note: ${o.note}`, 'Prices are in Kenya shillings. Delivery cost depends on your location and is confirmed with you on WhatsApp before you pay.'].filter(Boolean).join('\n\n'),
      footnote: 'Thank you for shopping with NOX Digital.',
    }
  },
}

// Build the PDF, email it, keep a copy. Never throws: the customer always gets their files.
export async function sendRequest(spec, prebuilt) {
  saveLocalRequest(spec)
  let docs = {}, emailed = false, stored = false, error = ''
  try {
    docs = prebuilt ? { pdf: prebuilt } : await makeDocs(spec)
    const attachments = [{ filename: fileName(spec, 'pdf'), content: await blobToBase64(docs.pdf) }]
    const r = await fetch('/api/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ spec, attachments }) })
    const ct = r.headers.get('content-type') || ''
    const j = ct.includes('json') ? await r.json() : {}
    emailed = !!j.emailed; stored = !!j.stored; error = j.error || ''
  } catch (e) { error = String(e.message || e) }
  return { ref: spec.ref, spec, docs, emailed, stored, error }
}

export const brandWa = () => brand.whatsapp
