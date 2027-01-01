import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import './admin.css'
import { state as cs, useContentVersion, schedulePublish, publish, full } from '../lib/content.js'
import { login, logout, sessionValid, adminUser, isLocalToken, authStatus, changeLogin, loadOrders, STARTER } from './adminApi.js'
import { AI, ToastHost, ConfirmHost, Field, Text, toast } from './ui.jsx'
import Dashboard from './Dashboard.jsx'
import { Products, ProductEditor } from './Products.jsx'
import Orders from './Orders.jsx'
import { Looks, Words, InfoPage, StorePage, BrandPage } from './Content.jsx'
import { Photos } from './Photos.jsx'
import { Backup, Settings } from './Settings.jsx'

function Logo() { return <div className="ad-logo"><img src="/brand/logo-white.png" alt="" width="36" height="36" /><b>NOX Studio</b><i>admin</i></div> }

function Login({ onDone }) {
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { onDone(await login(u.trim(), p)) } catch (x) { setErr(x.message || 'Could not sign in') }
    setBusy(false)
  }
  return (
    <div className="ad-login">
      <form className="ad-login-card" onSubmit={go}>
        <Logo />
        <h1>Welcome back</h1>
        <p>Sign in to manage the shop.</p>
        <Field label="Username"><Text value={u} onChange={setU} autoComplete="username" autoFocus autoCapitalize="none" spellCheck={false} /></Field>
        <Field label="Password">
          <div className="ad-pw"><Text type={show ? 'text' : 'password'} value={p} onChange={setP} autoComplete="current-password" /><button type="button" className="ad-ib" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}><AI n={show ? 'eyeoff' : 'eye'} s={18} /></button></div>
        </Field>
        {err ? <p className="ad-err" role="alert">{err}</p> : null}
        <button className="ad-btn big" disabled={busy || !u || !p}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/" className="ad-back">← Back to the shop</Link>
      </form>
    </div>
  )
}

// First sign-in with the starter login: it is written in the README, so before anything else the owner picks their own.
function FirstRun({ forced, onDone, onSkip }) {
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [p2, setP2] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (u.trim().length < 3) return setErr('Username needs at least 3 characters.')
    if (p.length < 6) return setErr('Password needs at least 6 characters.')
    if (p !== p2) return setErr('The two passwords are not the same.')
    setBusy(true)
    try { await changeLogin({ currentUser: STARTER.user, currentPassword: STARTER.pass, newUser: u, newPassword: p }); toast('Your login is saved'); onDone() } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  return (
    <div className="ad-login">
      <form className="ad-login-card" onSubmit={submit}>
        <Logo />
        <h1>Set your own login</h1>
        <p>{forced ? 'The starter login is written in the README, so anyone could use it. Choose your own before you manage orders, prices and photos.' : 'You are using the starter login. Choose your own to keep this device locked properly.'}</p>
        <Field label="New username"><Text value={u} onChange={setU} autoComplete="username" autoFocus autoCapitalize="none" spellCheck={false} /></Field>
        <Field label="New password" hint="6 or more characters"><Text type="password" value={p} onChange={setP} autoComplete="new-password" /></Field>
        <Field label="New password again"><Text type="password" value={p2} onChange={setP2} autoComplete="new-password" /></Field>
        {err ? <p className="ad-err" role="alert">{err}</p> : null}
        <button className="ad-btn big" disabled={busy}>{busy ? 'Saving…' : 'Save and continue'}</button>
        {!forced ? <button type="button" className="ad-back btn" onClick={onSkip}>Not now</button> : null}
      </form>
    </div>
  )
}

function Palette({ close, go }) {
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const pages = [['Dashboard', '/admin'], ['Orders', '/admin/orders'], ['Products', '/admin/products'], ['Add a product', '/admin/products/new'], ['Looks', '/admin/looks'], ['Shop words', '/admin/words'], ['Delivery, sizes and questions', '/admin/info'], ['Store settings', '/admin/store'], ['Contact and brand', '/admin/brand'], ['Photos', '/admin/photos'], ['Backup and restore', '/admin/backup'], ['Settings and login', '/admin/settings']]
  const prods = full('products').map((p) => ['Edit: ' + p.name, '/admin/products/' + p.slug])
  const items = [...pages, ...prods].filter((x) => x[0].toLowerCase().includes(q.toLowerCase())).slice(0, 10)
  useEffect(() => { setI(0) }, [q])
  const key = (e) => {
    if (e.key === 'Escape') close()
    else if (e.key === 'ArrowDown') { e.preventDefault(); setI((n) => Math.min(items.length - 1, n + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI((n) => Math.max(0, n - 1)) }
    else if (e.key === 'Enter' && items[i]) go(items[i][1])
  }
  return (
    <div className="ad-pal" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div>
        <input autoFocus placeholder="Jump to… (orders, hoodie, photos)" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} aria-label="Jump to" />
        <ul>{items.map((x, n) => <li key={x[1]} className={n === i ? 'on' : ''}><button onMouseEnter={() => setI(n)} onClick={() => go(x[1])}>{x[0]}</button></li>)}{items.length ? null : <li className="none">Nothing found</li>}</ul>
      </div>
    </div>
  )
}

const NAV = [
  ['Overview', [['/admin', 'Dashboard', 'dash']]],
  ['Sell', [['/admin/orders', 'Orders', 'orders'], ['/admin/products', 'Products', 'box'], ['/admin/looks', 'Looks', 'looks']]],
  ['Shop content', [['/admin/words', 'Shop words', 'text'], ['/admin/info', 'Delivery & sizes', 'info'], ['/admin/photos', 'Photos', 'image']]],
  ['Setup', [['/admin/store', 'Store settings', 'store'], ['/admin/brand', 'Contact & brand', 'phone'], ['/admin/backup', 'Backup', 'disk'], ['/admin/settings', 'Settings & login', 'cog']]],
]

export default function Admin() {
  const [authed, setAuthed] = useState(sessionValid())
  const [forced, setForced] = useState(false) // live store + starter login: must change before anything else
  const [softAsk, setSoftAsk] = useState(false) // local mode + starter login: gentle reminder
  const [menu, setMenu] = useState(false)
  const [pal, setPal] = useState(false)
  const [save, setSave] = useState('')
  const [newOrders, setNewOrders] = useState(0)
  const ver = useContentVersion()
  const { pathname } = useLocation()
  const nav = useNavigate()
  const first = useRef(true)
  const html = document.documentElement

  useEffect(() => {
    document.title = 'NOX Studio admin'
    html.classList.add('is-admin')
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m)
    return () => { html.classList.remove('is-admin'); m.remove() }
  }, [html])
  useEffect(() => {
    const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal((v) => !v) } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  useEffect(() => { setMenu(false) }, [pathname])

  const out = useCallback(() => { logout(); setAuthed(false); setForced(false); nav('/admin') }, [nav])

  // on open: is a saved session still good, and is it still the starter login?
  useEffect(() => {
    if (!authed || isLocalToken()) return
    authStatus().then((j) => { if (!j) return; if (j.expired) { toast('Your session ended. Please sign in again.', 'bad'); out() } else if (j.defaultLogin) setForced(true) })
  }, [authed, out])

  // keep a badge of new orders
  useEffect(() => {
    if (!authed) return
    loadOrders(cs.mode === 'remote').then((r) => setNewOrders(r.items.filter((x) => (x.status || 'new') === 'new').length)).catch(() => {})
  }, [authed, pathname, forced])

  // every change is published as it is made (live) or kept on this device (local)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (!authed) return
    if (cs.mode === 'remote' && !isLocalToken()) {
      setSave('saving')
      schedulePublish((e) => {
        if (!e) return setSave('live')
        if (e.defaultLogin) { setForced(true); setSave('error:Set your own login first') } else if (e.status === 401) { toast('Your session ended. Please sign in again.', 'bad'); out() } else setSave('error:' + e.message)
      })
    } else setSave('local')
  }, [ver]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!authed) return <><Login onDone={(r) => { setAuthed(true); if (r.defaultLogin) { r.mode === 'live' ? setForced(true) : setSoftAsk(true) } }} /><ToastHost /></>
  if (forced) return <><FirstRun forced onDone={() => setForced(false)} /><ToastHost /></>
  if (softAsk) return <><FirstRun onDone={() => setSoftAsk(false)} onSkip={() => setSoftAsk(false)} /><ToastHost /></>

  const parts = pathname.replace(/^\/admin\/?/, '').split('/').filter(Boolean)
  const view = parts[0] || 'dashboard'
  let body
  if (view === 'orders') body = <Orders />
  else if (view === 'products') body = parts[1] ? <ProductEditor key={parts[1]} slug={parts[1]} /> : <Products />
  else if (view === 'looks') body = <Looks />
  else if (view === 'words') body = <Words />
  else if (view === 'info') body = <InfoPage />
  else if (view === 'store') body = <StorePage />
  else if (view === 'brand') body = <BrandPage />
  else if (view === 'photos') body = <Photos />
  else if (view === 'backup') body = <Backup />
  else if (view === 'settings') body = <Settings onLogout={out} />
  else body = <Dashboard />

  const live = cs.mode === 'remote' && !isLocalToken()
  const saveTxt = save === 'saving' ? 'Publishing…' : save === 'live' ? 'Live ✓' : save.startsWith('error') ? 'Not published' : save === 'local' ? 'Saved on this device' : live ? 'Live storage on' : 'This device only'
  const link = (to, label, ico) => {
    const active = to === '/admin' ? pathname === '/admin' || pathname === '/admin/' : pathname === to || pathname.startsWith(to + '/')
    return (
      <Link key={to} to={to} className={'ad-nav' + (active ? ' on' : '')} aria-current={active ? 'page' : undefined}>
        <AI n={ico} s={18} /><span>{label}</span>
        {to === '/admin/orders' && newOrders ? <em className="ad-dot n">{newOrders}</em> : null}
      </Link>
    )
  }
  return (
    <div className="ad-app">
      <div className={'ad-scrim' + (menu ? ' on' : '')} onClick={() => setMenu(false)} />
      <aside className={'ad-side' + (menu ? ' open' : '')} aria-label="Admin menu">
        <Logo />
        <nav className="ad-navlist">
          {NAV.map(([g, items]) => (
            <div className="ad-grp" key={g}><span>{g}</span>{items.map(([to, l, i]) => link(to, l, i))}</div>
          ))}
        </nav>
        <button className="ad-logout" onClick={out}><AI n="out" s={17} /> Sign out</button>
      </aside>
      <main className="ad-main">
        <header className="ad-top">
          <button className="ad-burger" onClick={() => setMenu(true)} aria-label="Open menu"><AI n="menu" s={20} /></button>
          <div className={'ad-save ' + (save.startsWith('error') ? 'err' : save === 'live' ? 'ok' : '')} title={save.startsWith('error') ? save.slice(6) : ''} role="status"><i />{saveTxt}</div>
          <div className="ad-top-r">
            <button className="ad-btn sm ghost" onClick={() => setPal(true)} title="Search and jump (Ctrl+K)"><AI n="search" s={16} /><span className="lbl-k">Search</span></button>
            <a className="ad-btn sm" href="/" target="_blank" rel="noreferrer"><AI n="ext" s={15} /><span className="lbl">View shop</span></a>
            <span className="ad-user" title="Signed in">{adminUser() || 'Admin'}</span>
          </div>
        </header>
        {save.startsWith('error') ? <div className="ad-banner bad" role="alert">Your last change is not live yet: {save.slice(6)}. <button className="ad-btn sm" onClick={() => { setSave('saving'); publish().then(() => setSave('live'), (e) => setSave('error:' + e.message)) }}>Try again</button></div> : null}
        {!live ? <div className="ad-banner">Storage is not connected, so changes are kept in this browser only and customers will not see them. <Link to="/admin/settings#connect">See how to connect it</Link></div> : null}
        <div className="ad-body" key={pathname}>{body}</div>
      </main>
      {pal ? <Palette close={() => setPal(false)} go={(to) => { setPal(false); nav(to) }} /> : null}
      <ConfirmHost />
      <ToastHost />
    </div>
  )
}
