import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { state as cs, useContentVersion, full } from '../lib/content.js'
import { loadOrders, mailStatus, isLocalToken, lsGet } from './adminApi.js'
import { AI, Badge, Card, Page, ago, kes, toast } from './ui.jsx'
import { STATUS, statusKind } from './Orders.jsx'

const DAY = 864e5
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

export default function Dashboard() {
  useContentVersion()
  const live = cs.mode === 'remote' && !isLocalToken()
  const [orders, setOrders] = useState(null)
  const [src, setSrc] = useState('')
  const [mail, setMail] = useState(undefined)
  useEffect(() => {
    let off = false
    loadOrders(live).then((r) => { if (!off) { setOrders(r.items); setSrc(r.source) } }).catch(() => !off && setOrders([]))
    mailStatus().then((m) => !off && setMail(m))
    return () => { off = true }
  }, [live])
  const products = full('products'), brand = full('brand'), settings = full('settings')
  const stats = useMemo(() => {
    const o = (orders || []).filter((x) => x.status !== 'cancelled')
    const since = Date.now() - 30 * DAY
    const m = o.filter((x) => x.createdAt >= since)
    const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - i)); return { t: +d, n: 0 } })
    ;(orders || []).forEach((x) => { const d = new Date(x.createdAt); d.setHours(0, 0, 0, 0); const k = days.find((y) => y.t === +d); if (k) k.n++ })
    const top = new Map()
    o.forEach((x) => x.items.forEach((i) => top.set(i.name, (top.get(i.name) || 0) + (i.qty || 1))))
    return {
      fresh: (orders || []).filter((x) => (x.status || 'new') === 'new').length,
      month: m.length,
      value: m.reduce((s, x) => s + (x.total || 0), 0),
      days, max: Math.max(1, ...days.map((d) => d.n)),
      top: [...top.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
      todo: (orders || []).filter((x) => ['new', 'confirmed'].includes(x.status || 'new')).slice(0, 6),
    }
  }, [orders])
  const shown = products.filter((p) => p.status !== 'hidden').length
  const sold = products.filter((p) => p.inStock === false).length
  const noPhoto = products.filter((p) => !p.colors.some((c) => (c.images || []).length)).length
  const ownLogin = live || !!lsGet('nox-shop-admin-auth')
  const checks = [
    { ok: live, t: 'Connect storage', d: 'So customers see your edits and every order arrives here.', to: '/admin/settings#connect' },
    { ok: ownLogin, t: 'Choose your own login', d: 'The starter login is written in the README.', to: '/admin/settings#login' },
    { ok: mail ? !!mail.emailConfigured : false, t: 'Turn on order emails', d: live ? 'Add RESEND_API_KEY so each order is also emailed to you.' : 'Needs storage first.', to: '/admin/settings#mail' },
    { ok: noPhoto === 0 && products.length > 0, t: 'A photo on every product', d: noPhoto ? `${noPhoto} product${noPhoto === 1 ? ' has' : 's have'} no photo yet.` : 'All products have photos.', to: '/admin/products' },
    { ok: String(brand.whatsapp || '').replace(/\D/g, '').length >= 11, t: 'Your WhatsApp number', d: 'Customers send their order PDF to it.', to: '/admin/brand' },
    { ok: settings.storeOpen !== false, t: 'Shop is taking orders', d: settings.storeOpen === false ? 'Orders are paused right now.' : 'Open for orders.', to: '/admin/store' },
  ]
  const left = checks.filter((c) => !c.ok).length
  const copy = async () => { try { await navigator.clipboard.writeText(location.origin + '/'); toast('Shop link copied') } catch { toast(location.origin + '/') } }
  return (
    <Page title={`${greet()}, ${brand.studioName || 'NOX Studio'}`} sub={new Date().toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long' })} actions={<><Link className="ad-btn" to="/admin/products/new"><AI n="plus" s={16} /> Add product</Link><button className="ad-btn ghost" onClick={copy}><AI n="copy" s={16} /> Copy shop link</button></>}>
      {src === 'this device' ? <div className="ad-banner">Orders shown here are only the ones placed on this device. Connect storage and every customer's order will show up here.</div> : null}
      <div className="ad-stats">
        <Link to="/admin/orders" className="ad-stat"><span>New orders</span><b>{orders ? stats.fresh : '…'}</b><small>waiting for you</small></Link>
        <Link to="/admin/orders" className="ad-stat"><span>Orders, last 30 days</span><b>{orders ? stats.month : '…'}</b><small>{orders ? kes(stats.value) + ' in total' : ''}</small></Link>
        <Link to="/admin/products" className="ad-stat"><span>Products on sale</span><b>{shown}</b><small>{products.length - shown} hidden{sold ? ` · ${sold} sold out` : ''}</small></Link>
        <Link to="/admin/settings#connect" className="ad-stat"><span>Storage</span><b className="sm">{live ? 'Connected' : 'This device'}</b><small>{live ? 'Edits go live for everyone' : 'Edits stay in this browser'}</small></Link>
      </div>
      <div className="ad-cols">
        <Card title="Orders, last 14 days" className="grow">
          <div className="ad-bars" role="img" aria-label="Orders per day over the last 14 days">
            {stats.days.map((d) => <div key={d.t} title={`${d.n} on ${new Date(d.t).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' })}`}><i style={{ height: Math.max(4, (d.n / stats.max) * 100) + '%' }} className={d.n ? 'on' : ''} /><small>{new Date(d.t).getDate()}</small></div>)}
          </div>
        </Card>
        <Card title="Best sellers" sub="By pieces ordered">
          {stats.top.length ? <ol className="ad-top5">{stats.top.map(([n, q]) => <li key={n}><span>{n}</span><b>{q}</b></li>)}</ol> : <p className="ad-mu">Nothing ordered yet.</p>}
        </Card>
      </div>
      <div className="ad-cols">
        <Card title="Needs your attention" actions={<Link className="ad-link" to="/admin/orders">All orders</Link>} className="grow">
          {stats.todo.length ? (
            <ul className="ad-rows">
              {stats.todo.map((o) => (
                <li key={o.id}><Link to={`/admin/orders?open=${encodeURIComponent(o.id)}`}>
                  <b>{o.name || 'Customer'}</b><span>{o.items.reduce((n, i) => n + (i.qty || 1), 0)} piece(s) · {kes(o.total)}</span><small>{ago(o.createdAt)}</small><Badge kind={statusKind(o.status)}>{STATUS[o.status || 'new']}</Badge>
                </Link></li>
              ))}
            </ul>
          ) : <p className="ad-mu">{orders ? 'You are all caught up. New orders will appear here.' : 'Loading…'}</p>}
        </Card>
        <Card title="Setup checklist" sub={left ? `${left} thing${left === 1 ? '' : 's'} left` : 'Everything is set up'}>
          <ul className="ad-check">
            {checks.map((c) => <li key={c.t} className={c.ok ? 'ok' : ''}><Link to={c.to}><i>{c.ok ? <AI n="check" s={14} w={2.6} /> : null}</i><span><b>{c.t}</b><small>{c.d}</small></span></Link></li>)}
          </ul>
        </Card>
      </div>
    </Page>
  )
}
