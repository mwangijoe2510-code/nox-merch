import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { state as cs, full } from '../lib/content.js'
import { thumb } from '../lib/merchTypes.js'
import { loadOrders, patchOrder, removeOrder, addOrder, downloadCsv, waNumber, isLocalToken } from './adminApi.js'
import { AI, Area, Badge, Card, Empty, Field, Modal, Num, Page, Sel, Text, ago, confirmBox, dayOf, kes, toast, when, useDebounced } from './ui.jsx'

export const STATUS = { new: 'New', confirmed: 'Confirmed', paid: 'Paid', packed: 'Packed', shipped: 'On its way', delivered: 'Delivered', cancelled: 'Cancelled' }
export const FLOW = ['new', 'confirmed', 'paid', 'packed', 'shipped', 'delivered']
export const statusKind = (s) => ({ new: 'warn', delivered: 'ok', cancelled: 'bad' }[s || 'new'] || 'info')
const pieces = (o) => o.items.reduce((n, i) => n + (i.qty || 1), 0)
const variant = (i) => [i.colorLabel, i.size && i.size !== 'One size' ? i.size : ''].filter(Boolean).join(' · ')

// Ready-to-edit WhatsApp messages. They only say what is true of the order; delivery cost and time are for you to fill in.
function message(o, status) {
  const n = (o.name || '').split(' ')[0] || 'there'
  const lines = o.items.map((i) => `• ${i.qty}× ${i.name}${variant(i) ? ' (' + variant(i) + ')' : ''}`).join('\n')
  const head = `Hi ${n}, this is NOX Studio about your order ${o.id}.`
  const tail = { new: `We have received your order:\n${lines}\nTotal: ${kes(o.total)}.`, confirmed: `Your order is confirmed:\n${lines}\nTotal: ${kes(o.total)}.\nDelivery to ${o.location || 'you'}: `, paid: `We have received your payment. Thank you! We are getting your order ready.`, packed: `Your order is packed and ready.`, shipped: `Your order is on its way to ${o.location || 'you'}.`, delivered: `Your order has been delivered. We hope you love it! If anything is not right, just reply here.`, cancelled: `Your order has been cancelled. If this is a surprise, please reply and we will sort it out.` }[status || 'new']
  return `${head}\n${tail}`
}
export const waLink = (o, status) => `https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(message(o, status))}`

function Thumb({ src, name }) {
  return <span className="ad-th">{src ? <img src={thumb(src)} alt="" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} /> : <AI n="box" s={18} w={1.4} />}<span className="sr">{name}</span></span>
}

function OrderView({ o, live, onChanged, onGone, onClose }) {
  const [note, setNote] = useState(o.adminNote || '')
  const [busy, setBusy] = useState(false)
  useEffect(() => { setNote(o.adminNote || '') }, [o.id, o.adminNote])
  const set = async (patch, msg) => {
    setBusy(true)
    try { await patchOrder(o.id, patch, live && !o._local); onChanged(o.id, patch); if (msg) toast(msg) } catch (e) { toast(e.message || 'Could not save', 'bad') }
    setBusy(false)
  }
  const next = FLOW[FLOW.indexOf(o.status || 'new') + 1]
  const pdf = async () => {
    try {
      const [{ buildPdf, saveBlob, fileName }, { specs }] = await Promise.all([import('../lib/docs.js'), import('../lib/requests.js')])
      const spec = specs.order(o)
      saveBlob(await buildPdf(spec), fileName(spec, 'pdf'))
    } catch (e) { toast('Could not make the PDF: ' + (e.message || e), 'bad') }
  }
  const del = async () => {
    if (!(await confirmBox({ title: 'Delete this order?', text: `Order ${o.id} will be removed for good. Use "Cancelled" instead if you want to keep a record.`, yes: 'Delete order', danger: true }))) return
    try { await removeOrder(o.id, live && !o._local); onGone(o.id); toast('Order deleted') } catch (e) { toast(e.message, 'bad') }
  }
  const hasPhone = !!waNumber(o.phone)
  return (
    <div className="ad-ov">
      <div className="ad-ov-h">
        <div><span className="ad-mono">{o.id}</span><h2>{o.name || 'Customer'}</h2><small>{when(o.createdAt)}{o.source === 'admin' ? ' · added by you' : ''}{o._local ? ' · this device only' : ''}</small></div>
        <button className="ad-x" onClick={onClose} aria-label="Close order"><AI n="close" s={20} /></button>
      </div>
      <div className="ad-ov-b">
        <div className="ad-stat-row">
          <Field label="Status" className="grow"><Sel value={o.status || 'new'} onChange={(v) => set({ status: v }, 'Marked ' + STATUS[v].toLowerCase())} options={Object.entries(STATUS)} disabled={busy} /></Field>
          {next && o.status !== 'cancelled' ? <button className="ad-btn" disabled={busy} onClick={() => set({ status: next }, 'Marked ' + STATUS[next].toLowerCase())}>Mark {STATUS[next].toLowerCase()} <AI n="right" s={16} /></button> : null}
        </div>
        <div className="ad-acts wrap">
          {hasPhone ? <a className="ad-btn ghost" href={waLink(o, o.status)} target="_blank" rel="noreferrer"><AI n="wa" s={16} /> WhatsApp {(o.name || '').split(' ')[0] || 'customer'}</a> : null}
          {o.phone ? <a className="ad-btn ghost" href={'tel:' + o.phone.replace(/[^\d+]/g, '')}><AI n="call" s={16} /> Call</a> : null}
          <button className="ad-btn ghost" onClick={pdf}><AI n="download" s={16} /> Order PDF</button>
        </div>
        <Card title="Customer">
          <dl className="ad-dl"><dt>Phone</dt><dd>{o.phone || '—'}</dd><dt>Deliver to</dt><dd>{o.location || '—'}</dd>{o.note ? <><dt>Their note</dt><dd>{o.note}</dd></> : null}</dl>
        </Card>
        <Card title={`Items (${pieces(o)})`}>
          <ul className="ad-items">
            {o.items.map((i, k) => <li key={k}><Thumb src={i.img} name={i.name} /><div><b>{i.name}</b><small>{variant(i) || 'One size'} · {kes(i.price)} each</small></div><span>{i.qty}×</span><b>{kes(i.price * i.qty)}</b></li>)}
          </ul>
          <dl className="ad-totals">
            <dt>Subtotal</dt><dd>{kes(o.subtotal)}</dd>
            {o.discount ? <><dt>Bundle saving</dt><dd>−{kes(o.discount)}</dd></> : null}
            <dt className="t">Total</dt><dd className="t">{kes(o.total)}</dd>
          </dl>
          <p className="ad-hint">Delivery is not included: you confirm it with the customer.</p>
        </Card>
        <Card title="Your note" sub="Only you see this.">
          <Area rows={3} value={note} onChange={setNote} placeholder="M-Pesa code, delivery arrangement, anything to remember…" aria-label="Your private note" />
          <div className="ad-acts end"><button className="ad-btn sm" disabled={busy || note === (o.adminNote || '')} onClick={() => set({ adminNote: note }, 'Note saved')}>Save note</button></div>
        </Card>
        {o.history && o.history.length ? (
          <Card title="History">
            <ol className="ad-tl">{[...o.history].reverse().map((h, k) => <li key={k}><i /><b>{STATUS[h.status] || h.status}</b><small>{when(h.at)}</small></li>)}</ol>
          </Card>
        ) : null}
        <button className="ad-btn danger ghost" onClick={del}><AI n="trash" s={16} /> Delete this order</button>
      </div>
    </div>
  )
}

// an order taken by phone or WhatsApp, typed in by hand
function NewOrder({ open, onClose, onAdd }) {
  const products = full('products')
  const blank = () => ({ name: '', phone: '', location: '', note: '', status: 'confirmed', discount: 0, lines: [{ slug: products[0]?.slug || '', color: '', size: '', qty: 1, price: '' }] })
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) setF(blank()) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const line = (i, patch) => setF((x) => ({ ...x, lines: x.lines.map((l, k) => (k === i ? { ...l, ...patch } : l)) }))
  const pick = (i, slug) => { const p = products.find((x) => x.slug === slug); line(i, { slug, color: p?.colors[0]?.id || '', size: p?.sizes.length === 1 ? p.sizes[0] : '', price: p?.price ?? '' }) }
  useEffect(() => { // fill the first line's defaults once
    if (!open) return
    setF((x) => ({ ...x, lines: x.lines.map((l) => { const p = products.find((y) => y.slug === l.slug); return p && !l.color ? { ...l, color: p.colors[0]?.id || '', size: p.sizes.length === 1 ? p.sizes[0] : '', price: p.price } : l }) }))
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const total = f.lines.reduce((s, l) => s + (Number(l.price) || 0) * (Number(l.qty) || 1), 0) - (Number(f.discount) || 0)
  const save = async () => {
    const items = f.lines.map((l) => {
      const p = products.find((x) => x.slug === l.slug); const c = p?.colors.find((x) => x.id === l.color) || p?.colors[0]
      return p ? { slug: p.slug, name: p.name, color: c?.id || '', colorLabel: c?.label || '', size: l.size || (p.sizes.length === 1 ? p.sizes[0] : ''), qty: Math.max(1, Number(l.qty) || 1), price: Math.max(0, Number(l.price) || 0), img: c?.images?.[0] || '' } : null
    }).filter(Boolean)
    if (!items.length) return toast('Add at least one item', 'bad')
    if (items.some((i) => !i.size && products.find((p) => p.slug === i.slug)?.sizes.length > 1)) return toast('Choose a size for every item', 'bad')
    setBusy(true)
    try {
      const o = await addOrder({ id: 'NOX-' + Math.random().toString(36).slice(2, 6).toUpperCase() + Date.now().toString().slice(-3), name: f.name.trim(), phone: f.phone.trim(), location: f.location.trim(), note: f.note.trim(), status: f.status, items, discount: Number(f.discount) || 0 }, cs.mode === 'remote')
      onAdd(o); toast('Order added'); onClose()
    } catch (e) { toast(e.message || 'Could not save', 'bad') }
    setBusy(false)
  }
  return (
    <Modal open={open} onClose={onClose} title="Add an order by hand" wide foot={<><span className="ad-tot">Total {kes(total)}</span><button className="ad-btn ghost" onClick={onClose}>Cancel</button><button className="ad-btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save order'}</button></>}>
      <p className="ad-p">For orders that came by phone call or chat instead of through the shop.</p>
      <div className="ad-grid2">
        <Field label="Customer name"><Text value={f.name} onChange={(v) => setF({ ...f, name: v })} autoComplete="off" /></Field>
        <Field label="Phone / WhatsApp"><Text value={f.phone} onChange={(v) => setF({ ...f, phone: v })} inputMode="tel" autoComplete="off" /></Field>
        <Field label="Deliver to"><Text value={f.location} onChange={(v) => setF({ ...f, location: v })} autoComplete="off" /></Field>
        <Field label="Status"><Sel value={f.status} onChange={(v) => setF({ ...f, status: v })} options={Object.entries(STATUS)} /></Field>
      </div>
      <h4 className="ad-h4">Items</h4>
      {f.lines.map((l, i) => {
        const p = products.find((x) => x.slug === l.slug)
        return (
          <div className="ad-line" key={i}>
            <Field label="Product"><Sel value={l.slug} onChange={(v) => pick(i, v)} options={products.map((x) => [x.slug, x.name])} /></Field>
            <Field label="Colour"><Sel value={l.color} onChange={(v) => line(i, { color: v })} options={(p?.colors || []).map((c) => [c.id, c.label])} /></Field>
            <Field label="Size"><Sel value={l.size} onChange={(v) => line(i, { size: v })} options={[['', 'Choose'], ...(p?.sizes || []).map((s) => [s, s])]} /></Field>
            <Field label="Qty"><Num value={l.qty} min={1} onChange={(v) => line(i, { qty: v })} /></Field>
            <Field label="Price each"><Num value={l.price} onChange={(v) => line(i, { price: v })} /></Field>
            <button className="ad-ib bad" disabled={f.lines.length < 2} onClick={() => setF({ ...f, lines: f.lines.filter((_, k) => k !== i) })} aria-label="Remove item"><AI n="trash" s={16} /></button>
          </div>
        )
      })}
      <button className="ad-btn ghost sm" onClick={() => setF({ ...f, lines: [...f.lines, { slug: products[0]?.slug || '', color: products[0]?.colors[0]?.id || '', size: '', qty: 1, price: products[0]?.price ?? '' }] })}><AI n="plus" s={15} /> Add another item</button>
      <div className="ad-grid2" style={{ marginTop: 14 }}>
        <Field label="Discount (KES)" hint="Optional"><Num value={f.discount} onChange={(v) => setF({ ...f, discount: v })} /></Field>
        <Field label="Note"><Text value={f.note} onChange={(v) => setF({ ...f, note: v })} /></Field>
      </div>
    </Modal>
  )
}

export default function Orders() {
  const live = cs.mode === 'remote' && !isLocalToken()
  const [list, setList] = useState(null)
  const [source, setSource] = useState('')
  const [err, setErr] = useState('')
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const dq = useDebounced(q, 150).trim().toLowerCase()
  const [params, setParams] = useSearchParams()
  const [adding, setAdding] = useState(false)
  const openId = params.get('open')
  const reload = useCallback(() => loadOrders(live).then((r) => { setList(r.items); setSource(r.source); setErr(r.error || '') }).catch(() => setList([])), [live])
  useEffect(() => { reload() }, [reload])
  const counts = useMemo(() => { const c = { all: (list || []).length }; Object.keys(STATUS).forEach((s) => { c[s] = (list || []).filter((o) => (o.status || 'new') === s).length }); return c }, [list])
  const shown = useMemo(() => (list || []).filter((o) => (filter === 'all' || (o.status || 'new') === filter) && (!dq || [o.id, o.name, o.phone, o.location, ...o.items.map((i) => i.name)].join(' ').toLowerCase().includes(dq))), [list, filter, dq])
  const open = (list || []).find((o) => o.id === openId)
  const setOpen = (id) => { const p = new URLSearchParams(params); id ? p.set('open', id) : p.delete('open'); setParams(p, { replace: true }) }
  const changed = (id, patch) => setList((l) => l.map((o) => (o.id === id ? { ...o, ...patch, ...(patch.status && patch.status !== o.status ? { history: [...(o.history || []), { at: Date.now(), status: patch.status }] } : {}) } : o)))
  const gone = (id) => { setList((l) => l.filter((o) => o.id !== id)); setOpen(null) }
  const csv = () => downloadCsv(`NOX-Studio-orders-${new Date().toISOString().slice(0, 10)}.csv`, [['Order', 'Date', 'Status', 'Customer', 'Phone', 'Deliver to', 'Items', 'Pieces', 'Subtotal', 'Discount', 'Total', 'Customer note', 'Your note'], ...shown.map((o) => [o.id, new Date(o.createdAt).toLocaleString('en-KE'), STATUS[o.status || 'new'], o.name, o.phone, o.location, o.items.map((i) => `${i.qty}x ${i.name}${variant(i) ? ' (' + variant(i) + ')' : ''}`).join('; '), pieces(o), o.subtotal, o.discount || 0, o.total, o.note || '', o.adminNote || ''])])
  return (
    <Page title="Orders" sub={list ? `${list.length} order${list.length === 1 ? '' : 's'} · ${source === 'live store' ? 'from your live store' : 'placed on this device'}` : 'Loading…'} wide actions={<><button className="ad-btn" onClick={() => setAdding(true)}><AI n="plus" s={16} /> Add order</button><button className="ad-btn ghost" onClick={csv} disabled={!shown.length}><AI n="download" s={16} /> Export CSV</button><button className="ad-btn ghost" onClick={reload}><AI n="undo" s={16} /> Refresh</button></>}>
      {err ? <div className="ad-banner bad">{err}</div> : null}
      {source === 'this device' ? <div className="ad-banner">Storage is not connected, so you only see orders placed on this device. Once it is connected, every customer's order shows up here.</div> : null}
      <div className="ad-filter">
        <div className="ad-search"><AI n="search" s={17} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, order number, item…" aria-label="Search orders" /></div>
        <div className="ad-tabs" role="tablist" aria-label="Order status">
          {['all', ...Object.keys(STATUS)].map((s) => <button key={s} role="tab" aria-selected={filter === s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>{s === 'all' ? 'All' : STATUS[s]}<em>{counts[s] || 0}</em></button>)}
        </div>
      </div>
      {list === null ? <p className="ad-mu">Loading orders…</p> : shown.length === 0 ? (
        <Empty icon="orders" title={list.length ? 'No orders match' : 'No orders yet'} text={list.length ? 'Try another status or search.' : 'When a customer places an order it appears here, and you also get it on WhatsApp and by email.'} />
      ) : (
        <div className="ad-tbl orders">
          <div className="ad-tr head"><span>Order</span><span>Customer</span><span>Items</span><span>Total</span><span>Status</span></div>
          {shown.map((o) => (
            <button key={o.id} className={'ad-tr' + (o.id === openId ? ' on' : '')} onClick={() => setOpen(o.id)}>
              <span><b className="ad-mono">{o.id}</b><small>{ago(o.createdAt)}</small></span>
              <span><b>{o.name || 'Customer'}</b><small>{o.location || o.phone}</small></span>
              <span className="its"><Thumb src={o.items[0]?.img} name="" /><small>{pieces(o)} piece{pieces(o) === 1 ? '' : 's'}{o.items.length > 1 ? ` · ${o.items.length} items` : ''}</small></span>
              <span><b>{kes(o.total)}</b></span>
              <span><Badge kind={statusKind(o.status)}>{STATUS[o.status || 'new']}</Badge></span>
            </button>
          ))}
        </div>
      )}
      {open ? <><div className="ad-ov-scrim" onClick={() => setOpen(null)} /><OrderView o={open} live={live} onChanged={changed} onGone={gone} onClose={() => setOpen(null)} /></> : null}
      <NewOrder open={adding} onClose={() => setAdding(false)} onAdd={(o) => { setList((l) => [o, ...(l || [])]); setOpen(o.id) }} />
    </Page>
  )
}
