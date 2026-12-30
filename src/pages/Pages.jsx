import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { products, info, shop } from '../merch.js'
import { cart, findColor, findProduct } from '../lib/cart.js'
import { saved, useSaved } from '../lib/saved.js'
import { kes } from '../lib/money.js'
import { typeName, isHead } from '../lib/merchTypes.js'
import { brand } from '../brand.js'
import { ls } from '../lib/store.js'
import { toast } from '../lib/toast.js'
import { specs } from '../lib/requests.js'
import { buildPdf, downloadDoc, saveBlob, fmtDate } from '../lib/docs.js'
import { canShareFiles, sendPdfToWhatsApp } from '../lib/wa.js'
import { Pic } from '../components/Pic.jsx'
import { HeartButton } from '../components/Heart.jsx'
import { SizeTable } from '../components/SizeTable.jsx'
import { Icon } from '../components/Icon.jsx'
import Credit from '../components/Credit.jsx'

function Frame({ kicker, title, lede, children, actions }) {
  return (
    <div className="pg">
      <div className="pg-in">
        <header className="pg-h">
          <span className="mono eb">{kicker}</span>
          <h1>{title}</h1>
          {lede ? <p>{lede}</p> : null}
          {actions ? <div className="pg-act">{actions}</div> : null}
        </header>
        {children}
      </div>
    </div>
  )
}
const Empty = ({ icon, title, text, to, cta }) => (
  <div className="pg-empty">
    <span className="pg-eico"><Icon name={icon} size={30} /></span>
    <h2>{title}</h2>
    <p>{text}</p>
    <Link className="st-btn" to={to}>{cta} <Icon name="arrow" size={16} /></Link>
  </div>
)

/* ───────── saved ───────── */
export function SavedPage() {
  const list = useSaved()
  const rows = useMemo(() => list.map((s) => ({ s, p: findProduct(s.slug) })).filter((x) => x.p), [list])
  const share = async () => {
    const text = ['My NOX Studio list:', ...rows.map(({ s, p }) => `• ${p.name} (${findColor(p, s.color).label}), ${kes(p.price)}\n  ${location.origin}/p/${p.slug}?c=${findColor(p, s.color).id}`)].join('\n')
    try { if (navigator.share) { await navigator.share({ title: 'My NOX Studio list', text }); return } } catch (e) { if (e && e.name === 'AbortError') return }
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener')
  }
  const clear = () => { const was = list.slice(); saved.clear(); toast('Saved list cleared', { action: 'Undo', onAction: () => was.slice().reverse().forEach((x) => saved.toggle(x.slug, x.color)) }) }
  return (
    <Frame kicker="Saved" title="Your saved pieces." lede={rows.length ? 'Kept on this device. Tap a piece to choose a size and add it to your bag.' : null}
      actions={rows.length ? <><button type="button" className="st-link mono" onClick={share}><Icon name="share" size={14} /> Share this list</button><button type="button" className="st-link mono" onClick={clear}>Clear all</button></> : null}>
      {rows.length ? (
        <ul className="pg-grid">
          {rows.map(({ s, p }) => { const c = findColor(p, s.color); return (
            <li key={p.slug} className="sc">
              <Link to={`/p/${p.slug}?c=${c.id}`} className="sc-in">
                <span className={'sc-pic ' + (isHead(p.type) ? 'is-head' : 'is-wear')}><Pic product={p} colorId={c.id} small /></span>
                <b>{p.name.replace('NOX ', '')}</b>
                <small className="mono">{c.label} · {kes(p.price)}</small>
                {p.inStock === false ? <em className="sc-tag mono">Sold out</em> : null}
              </Link>
              <HeartButton slug={p.slug} color={c.id} className="sc-heart" label={false} />
            </li>
          ) })}
        </ul>
      ) : <Empty icon="heart" title="Nothing saved yet" text="Tap the heart on any piece to keep it here for later." to="/?v=rail" cta="Browse the rail" />}
      <Credit />
    </Frame>
  )
}

/* ───────── my orders ───────── */
const readOrders = () => { try { const v = JSON.parse(ls.getItem('nox-orders-local') || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }

function OrderCard({ o }) {
  const [busy, setBusy] = useState('')
  const [said, setSaid] = useState('')
  const nav = useNavigate()
  const spec = () => specs.order(o)
  const wa = async () => {
    setBusy('wa')
    try {
      const out = await sendPdfToWhatsApp(spec(), await buildPdf(spec()), saveBlob)
      setSaid(out === 'shared' ? 'Choose WhatsApp, then our chat. The PDF is attached.' : out === 'downloaded' ? 'PDF saved and our WhatsApp chat opened. Attach the PDF there.' : '')
    } finally { setBusy('') }
  }
  const dl = async () => { setBusy('dl'); try { await downloadDoc(spec()) } finally { setBusy('') } }
  const again = () => {
    let n = 0
    o.items.forEach((i) => { if (findProduct(i.slug)) { cart.add(i.slug, i.color, i.size, i.qty || 1); n++ } })
    if (n) { toast(`${n} ${n === 1 ? 'piece' : 'pieces'} added to your bag`, { action: 'View bag', onAction: () => cart.open() }); cart.open() } else toast('Those pieces are not in the shop any more')
  }
  const pieces = o.items.reduce((s, i) => s + (i.qty || 1), 0)
  return (
    <li className="od">
      <div className="od-h">
        <div><b className="mono">{o.id}</b><span className="mono">{fmtDate(o.createdAt)}</span></div>
        <em className="mono">Awaiting confirmation</em>
      </div>
      <ul className="od-l">
        {o.items.map((i, k) => {
          const p = findProduct(i.slug)
          return (
            <li key={k}>
              <span className={'od-th ' + (p && isHead(p.type) ? 'is-head' : 'is-wear')}>{p ? <Pic product={p} colorId={i.color} small /> : null}</span>
              <span className="od-t"><b>{i.qty}× {i.name}</b><small className="mono">{[i.colorLabel, i.size && i.size !== 'One size' ? 'Size ' + i.size : ''].filter(Boolean).join(' · ')}</small></span>
              <span className="od-p mono">{kes(i.price * i.qty)}</span>
            </li>
          )
        })}
      </ul>
      <div className="od-f">
        <span className="mono">{pieces} {pieces === 1 ? 'piece' : 'pieces'}{o.discount ? ` · saved ${kes(o.discount)}` : ''}</span>
        <b>{kes(o.total)}</b>
      </div>
      <div className="od-a">
        <button type="button" className="st-btn sm" onClick={wa} disabled={!!busy}><Icon name="whatsapp" size={15} /> {busy === 'wa' ? 'Opening…' : 'Send PDF on WhatsApp'}</button>
        <button type="button" className="st-ghost" onClick={dl} disabled={!!busy}><Icon name="download" size={15} /> {busy === 'dl' ? 'Preparing…' : 'PDF'}</button>
        <button type="button" className="st-ghost" onClick={again}><Icon name="plus" size={15} /> Order again</button>
      </div>
      {said ? <p className="od-note mono">{said}</p> : null}
    </li>
  )
}

export function OrdersPage() {
  const [orders] = useState(readOrders)
  return (
    <Frame kicker="Orders" title="My orders." lede={orders.length ? 'Orders you placed on this device. Send the PDF again, download it, or order the same pieces again.' : null}>
      {orders.length ? <ul className="od-list">{orders.map((o) => <OrderCard key={o.id} o={o} />)}</ul>
        : <Empty icon="orders" title="No orders yet" text="When you place an order it is kept here, so you can send its PDF again any time." to="/?v=rail" cta="Start shopping" />}
      {orders.length ? <p className="pg-foot mono">Orders are kept on this device only. Questions about an order? Message us on WhatsApp with its number.</p> : null}
      <Credit />
    </Frame>
  )
}

/* ───────── info ───────── */
const Rows = ({ rows }) => <dl className="inf-rows">{rows.map((r, i) => <div key={i}><dt>{r.q}</dt><dd>{r.a}</dd></div>)}</dl>

export function InfoPage() {
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    const t = setTimeout(() => { try { document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) } catch { /* ignore */ } }, 120)
    return () => clearTimeout(t)
  }, [hash])
  const wa = `https://wa.me/${brand.whatsapp}`
  return (
    <Frame kicker="Info" title={info.title} lede={info.lede}>
      <div className="inf-grid">
        <section className="inf-card" id="delivery"><h2><Icon name="truck" size={20} /> Delivery</h2><Rows rows={info.delivery} /><p className="inf-n mono">{shop.deliveryNote}</p></section>
        <section className="inf-card" id="payment"><h2><Icon name="orders" size={20} /> Payment &amp; your order</h2><Rows rows={info.payment} /></section>
        <section className="inf-card" id="returns"><h2><Icon name="undo" size={20} /> Wrong size or a problem</h2><Rows rows={info.returns} /></section>
        <section className="inf-card" id="care"><h2><Icon name="star" size={20} /> Looking after your piece</h2><ul className="inf-care">{info.care.map((c) => <li key={c}>{c}</li>)}</ul></section>
        <section className="inf-card wide" id="size"><h2><Icon name="ruler" size={20} /> Size guide</h2><SizeTable /></section>
        <section className="inf-card wide" id="faq"><h2><Icon name="info" size={20} /> Questions</h2>
          <div className="inf-faq">{info.faq.map((f, i) => <details key={i}><summary>{f.q}<Icon name="chevron" size={18} /></summary><p>{f.a}</p></details>)}</div>
        </section>
      </div>
      <div className="inf-cta">
        <div><b>Still not sure?</b><p>Message us and we will help you choose.</p></div>
        <a className="st-btn" href={wa} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={17} /> Chat on WhatsApp</a>
      </div>
      <Credit variant="card" />
    </Frame>
  )
}
