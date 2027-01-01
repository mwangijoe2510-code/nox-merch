import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, LazyMotion, domMax, m as motion } from 'framer-motion'
import '../studio.css'
import '../extras.css'
import { products, shop, studio, looks } from '../merch.js'
import { settings } from '../settings.js'
import { cart, findProduct, findColor } from '../lib/cart.js'
import { kes } from '../lib/money.js'
import Price from '../components/Price.jsx'
import { typeName, isHead, thumb } from '../lib/merchTypes.js'
import { brand } from '../brand.js'
import { siteLink } from '../lib/site.js'
import { useContentVersion } from '../lib/content.js'
import { CartDrawer, BagDock } from '../components/Bag.jsx'
import { Pic, drop } from '../components/Pic.jsx'
import { Icon } from '../components/Icon.jsx'
import { ls, ss } from '../lib/store.js'
import { InstallCard, InstallSheet } from '../components/StudioInstall.jsx'
import { HeaderRight } from '../components/Chrome.jsx'
import Search from '../components/Search.jsx'
import Toasts from '../components/Toasts.jsx'
import Announce, { announcementShown } from '../components/Announce.jsx'
import Detail from './Detail.jsx'
const Pages = { saved: lazy(() => import('./Pages.jsx').then((m) => ({ default: m.SavedPage }))), orders: lazy(() => import('./Pages.jsx').then((m) => ({ default: m.OrdersPage }))), info: lazy(() => import('./Pages.jsx').then((m) => ({ default: m.InfoPage }))) }
import { isStandalone } from '../lib/pwa.js'

/* ───────── helpers ───────── */
const useVW = () => {
  const [w, setW] = useState(() => (typeof innerWidth === 'undefined' ? 1280 : innerWidth))
  useEffect(() => {
    const f = () => setW(innerWidth)
    addEventListener('resize', f)
    return () => removeEventListener('resize', f)
  }, [])
  return w
}
const variants = () => products.flatMap((p) => p.colors.map((c) => ({ key: p.slug + '|' + c.id, p, c })))
const pad = (n) => String(n).padStart(2, '0')
const wrapN = (n, i) => ((i % n) + n) % n
const defSize = (p) => {
  const ok = p.sizes.filter((s) => !(p.soldOutSizes || []).includes(s))
  return ok.includes('M') ? 'M' : ok[0] || p.sizes[0]
}
const soldV = (v) => v.p.inStock === false || !!v.c.soldOut

// wheel / drag / arrow keys → step(±1). Returns a ref holding the time of the last drag (to ignore the click that follows).
function useNav(ref, step) {
  const dragged = useRef(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let last = 0, sx = null
    const wheel = (e) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      const t = Date.now()
      if (Math.abs(d) < 10 || t - last < 520) return
      last = t
      step(d > 0 ? 1 : -1)
    }
    const down = (e) => { if (!e.target.closest('button,a,input,select')) sx = e.clientX }
    const up = (e) => {
      if (sx == null) return
      const dx = e.clientX - sx
      sx = null
      if (Math.abs(dx) > 55) { dragged.current = Date.now(); step(dx < 0 ? 1 : -1) }
    }
    const key = (e) => {
      if (e.target.closest?.('input,textarea,select')) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1)
    }
    el.addEventListener('wheel', wheel, { passive: true })
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('keydown', key)
    }
  }, [ref, step])
  return dragged
}

const wrap = (n, i) => (i + n) % n
const relOf = (k, i, n) => {
  let r = k - i
  if (r > n / 2) r -= n
  if (r < -n / 2) r += n
  return r
}

/* ───────── intro curtain ───────── */
function Intro({ onDone }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const a = setTimeout(() => setOpen(true), 1500)
    const b = setTimeout(onDone, 2450)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [onDone])
  return (
    <div className={'st-intro' + (open ? ' open' : '')} onClick={() => { setOpen(true); setTimeout(onDone, 700) }}>
      <i className="in-l" /><i className="in-r" />
      <div className="in-mid">
        <b>{[...'NOX'].map((c, i) => <span key={i} style={{ '--i': i }}>{c}</span>)}</b>
        <em className="mono">{studio.brand.replace('NOX ', '').toUpperCase()}</em>
        <span className="in-bar"><i /></span>
        <small className="mono">{studio.introLine}</small>
      </div>
    </div>
  )
}

/* ───────── scene 1: try the look ───────── */
// An outfit on display: garments hang from a short rail (the hook is part of each photo), headwear sits on a small shelf.
function LookScene({ vw }) {
  const n = looks.length
  const [i, setI] = useState(0)
  const [sizes, setSizes] = useState({})
  const [added, setAdded] = useState(false)
  const stage = useRef()
  const fig = useRef()
  const step = useCallback((d) => setI((x) => wrap(n, x + d)), [n])
  const dragged = useNav(stage, step)
  const look = looks[i] || looks[0]
  if (!look) return null
  const rows = look.items.map((it, j) => {
    const p = findProduct(it.slug)
    if (!p) return null
    const c = findColor(p, it.color)
    const k = look.id + ':' + j
    const size = sizes[k] || defSize(p)
    return { it, p, c, k, size, j }
  }).filter(Boolean)
  const sub = rows.reduce((s, r) => s + (Number(r.p.price) || 0), 0)
  const types = rows.map((r) => r.p.type)
  const bundle = types.some((t) => ['hoodie', 'sweat', 'zip', 'jacket'].includes(t)) && types.some((t) => ['tee', 'polo'].includes(t)) && types.some(isHead)
  const save = bundle ? Math.round((sub * (Number(shop.bundleDiscount) || 0)) / 100) : 0
  const addLook = () => {
    drop(fig.current, () => {})
    rows.forEach((r) => cart.add(r.p.slug, r.c.id, r.size, 1))
    setAdded(true)
    setTimeout(() => setAdded(false), 2200)
  }
  return (
    <div className="lk">
      <div className="st-head">
        <h1>{studio.lookTitle}</h1>
        <p>{studio.lookLede}</p>
      </div>
      <div className="lk-stage" ref={stage}>
        {looks.map((lk, k) => {
          const rel = relOf(k, i, n)
          const off = Math.abs(rel)
          if (off > 2) return null
          const items = lk.items.map((it) => ({ it, p: findProduct(it.slug) })).filter((x) => x.p)
          const wear = items.filter((x) => !isHead(x.p.type))
          const hats = items.filter((x) => isHead(x.p.type))
          return (
            <div
              key={lk.id}
              className={'lk-slide' + (rel === 0 ? ' on' : '') + (off > 1 ? ' far' : '')}
              style={{ '--rel': rel, '--off': Math.min(off, 3) }}
              onClick={() => rel && Date.now() - dragged.current > 300 && setI(k)}
              aria-hidden={rel !== 0}
            >
              <figure className={'lk-fig' + (hats.length ? ' has-hat' : '')} ref={rel === 0 ? fig : null} style={{ '--g': Math.max(1, wear.length) }}>
                <div className="lk-hang">
                  {wear.map((x, j) => (
                    <div className="lk-g" key={j} style={{ '--j': j }}>
                      <span className="lk-sway"><Pic product={x.p} colorId={x.it.color} eager={off < 2} sizes="(max-width: 700px) 32vw, 22vw" /></span>
                    </div>
                  ))}
                </div>
                {hats.length ? (
                  <div className="lk-shelf">
                    {hats.map((x, j) => <div className="lk-h" key={j}><Pic product={x.p} colorId={x.it.color} eager={off < 2} sizes="(max-width: 700px) 32vw, 22vw" /></div>)}
                  </div>
                ) : null}
              </figure>
            </div>
          )
        })}
      </div>

      <div className="lk-ctl">
        <button onClick={() => step(-1)} aria-label="Previous look"><Icon name="arrow" size={18} /></button>
        <div className="lk-track" role="tablist">
          {looks.map((lk, k) => <button key={lk.id} role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={lk.name} />)}
          <i style={{ '--p': n > 1 ? i / (n - 1) : 0, '--n': n }} />
        </div>
        <button onClick={() => step(1)} aria-label="Next look"><Icon name="arrow" size={18} /></button>
        <span className="mono lk-count">{pad(i + 1)} / {pad(n)}</span>
        <span className="mono lk-tag">{look.tag}</span>
      </div>

      <aside className="lk-panel" key={look.id}>
        <span className="mono lbl">In this look</span>
        <h2>{look.name}</h2>
        <p className="lk-note">{look.note}</p>
        <ul>
          {rows.map((r) => (
            <li key={r.k}>
              <Link to={`/p/${r.p.slug}?c=${r.c.id}`} className="lk-th"><Pic product={r.p} colorId={r.c.id} small /></Link>
              <div className="lk-tx">
                <b>{r.p.name}</b>
                <small className="mono"><i style={{ background: r.c.hex }} />{r.c.label} · {kes(r.p.price)}</small>
                {r.p.sizes.length > 1 ? (
                  <div className="sz">
                    {r.p.sizes.map((s) => <button key={s} className={s === r.size ? 'on' : ''} onClick={() => setSizes({ ...sizes, [r.k]: s })}>{s}</button>)}
                  </div>
                ) : <small className="mono one">One size</small>}
              </div>
            </li>
          ))}
        </ul>
        <div className="lk-tot">
          <span className="mono">Whole look</span>
          <b>{kes(sub - save)}</b>
          {save > 0 ? <s>{kes(sub)}</s> : null}
        </div>
        {save > 0 ? <p className="lk-save mono">{shop.bundleTitle}: you save {kes(save)}</p> : null}
        <button className={'st-btn' + (added ? ' ok' : '')} onClick={addLook}>{added ? <>Added to bag <Icon name="check" size={16} stroke={2.4} /></> : 'Add look to bag'}</button>
      </aside>
    </div>
  )
}

/* ───────── scene 2: the rail (garments only) ───────── */
function RailScene({ vw }) {
  const ver = useContentVersion()
  const list = useMemo(() => variants().filter((v) => !isHead(v.p.type)), [ver])
  const per = vw > 980 ? 4 : vw > 700 ? 3 : 2
  const rows = []
  for (let i = 0; i < list.length; i += per) rows.push(list.slice(i, i + per))
  const [open, setOpen] = useState(null)
  const [sizes, setSizes] = useState({})
  const [done, setDone] = useState(null)
  const imgRefs = useRef({})
  const addIt = (v) => {
    const size = sizes[v.key] || defSize(v.p)
    if (!cart.add(v.p.slug, v.c.id, size, 1)) return
    drop(imgRefs.current[v.key], () => {})
    setDone(v.key)
    setOpen(null)
    setTimeout(() => setDone(null), 1800)
  }
  let n = 0
  return (
    <div className="sh is-rail">
      <div className="sh-scroll">
        <div className="sh-head">
          <h1>{studio.railTitle}</h1>
          <p>{studio.railLede} <span className="sh-count mono">{list.length} pieces</span></p>
        </div>
        <div className="sh-rows">
          {rows.map((row, r) => (
            <div className="sh-row" key={r} style={{ '--n': per, '--miss': per - row.length }}>
              {row.map((v) => {
                const k = n++
                const isOpen = open === v.key
                const size = sizes[v.key] || defSize(v.p)
                return (
                  <div key={v.key} className={'sh-it rl-item' + (isOpen ? ' open' : '') + (done === v.key ? ' done' : '') + (soldV(v) ? ' sold' : '')} style={{ '--k': k, '--sw': 5 + (k % 4) + 's' }}>
                    <div className="rl-hang">
                      <span className="rl-sway">
                        <button className="rl-pic" ref={(el) => { imgRefs.current[v.key] = el }} onClick={() => setOpen(isOpen ? null : v.key)} aria-label={`${v.p.name}, ${v.c.label}`}>
                          <Pic product={v.p} colorId={v.c.id} eager={k < 4} sizes={per > 3 ? '25vw' : per > 2 ? '33vw' : '50vw'} />
                        </button>
                      </span>
                    </div>
                    <div className="sh-meta">
                      <b>{v.p.name}</b>
                      <small className="mono">{v.c.label} · <Price p={v.p} /></small>{soldV(v) ? <em className="sold-tag mono">Sold out</em> : null}
                    </div>
                    <div className="rl-pop" onClick={(e) => e.stopPropagation()}>
                      {v.p.sizes.length > 1 ? <div className="sz">{v.p.sizes.map((s) => <button key={s} className={(s === size ? 'on' : '') + ((v.p.soldOutSizes || []).includes(s) ? ' sold' : '')} disabled={(v.p.soldOutSizes || []).includes(s)} onClick={() => setSizes({ ...sizes, [v.key]: s })}>{s}</button>)}</div> : null}
                      <button className="st-btn sm" onClick={() => addIt(v)} disabled={soldV(v)}>{soldV(v) ? 'Sold out' : 'Drop in bag'}</button>
                      <Link className="rl-more mono" to={`/p/${v.p.slug}?c=${v.c.id}`}>Details</Link>
                    </div>
                    {done === v.key ? <span className="rl-ok mono">In your bag</span> : null}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ───────── scene 3: the shelf (headwear only; nothing here ever has a hanger) ───────── */
function ShelfScene({ vw }) {
  const ver = useContentVersion()
  const list = useMemo(() => variants().filter((v) => isHead(v.p.type)), [ver])
  const per = vw > 1280 ? 5 : vw > 980 ? 4 : vw > 700 ? 3 : 2
  const rows = []
  for (let i = 0; i < list.length; i += per) rows.push(list.slice(i, i + per))
  const [open, setOpen] = useState(null)
  const [done, setDone] = useState(null)
  const imgRefs = useRef({})
  const addIt = (v) => {
    if (!cart.add(v.p.slug, v.c.id, v.p.sizes.find((z) => !(v.p.soldOutSizes || []).includes(z)) || v.p.sizes[0] || 'One size', 1)) return
    drop(imgRefs.current[v.key], () => {})
    setDone(v.key)
    setOpen(null)
    setTimeout(() => setDone(null), 1800)
  }
  return (
    <div className="sh">
      <div className="sh-scroll">
        <div className="sh-head">
          <h1>{studio.shelfTitle}</h1>
          <p>{studio.shelfLede}</p>
        </div>
        <div className="sh-rows">
          {rows.map((row, r) => (
            <div className="sh-row" key={r} style={{ '--n': per, '--miss': per - row.length }}>
              {row.map((v) => {
                const isOpen = open === v.key
                return (
                  <div key={v.key} className={'sh-it' + (isOpen ? ' open' : '') + (done === v.key ? ' done' : '') + (soldV(v) ? ' sold' : '')}>
                    <button className="sh-pic" ref={(el) => { imgRefs.current[v.key] = el }} onClick={() => setOpen(isOpen ? null : v.key)} aria-label={`${v.p.name}, ${v.c.label}`}>
                      <Pic product={v.p} colorId={v.c.id} eager={rows[0].includes(v)} sizes={per > 3 ? '20vw' : per > 2 ? '33vw' : '50vw'} />
                    </button>
                    <div className="sh-meta">
                      <b>{v.p.name}</b>
                      <small className="mono">{v.c.label} · <Price p={v.p} /></small>{soldV(v) ? <em className="sold-tag mono">Sold out</em> : null}
                    </div>
                    <div className="sh-pop" onClick={(e) => e.stopPropagation()}>
                      <button className="st-btn sm" onClick={() => addIt(v)} disabled={soldV(v)}>{soldV(v) ? 'Sold out' : 'Drop in bag'}</button>
                      <Link className="rl-more mono" to={`/p/${v.p.slug}?c=${v.c.id}`}>Details</Link>
                    </div>
                    {done === v.key ? <span className="rl-ok mono">In your bag</span> : null}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ───────── scene 4: floating gallery ───────── */
function GalleryScene({ vw }) {
  const ver = useContentVersion()
  const list = useMemo(() => variants(), [ver])
  const n = list.length
  const nav = useNavigate()
  const [f, setF] = useState(0)
  const root = useRef()
  const step = useCallback((d) => setF((x) => wrap(n, x + d)), [n])
  const dragged = useNav(root, step)
  useEffect(() => {
    const el = root.current
    let raf = 0
    const mv = (e) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--px', ((e.clientX / innerWidth - 0.5) * 2).toFixed(3))
        el.style.setProperty('--py', ((e.clientY / innerHeight - 0.5) * 2).toFixed(3))
      })
    }
    window.addEventListener('pointermove', mv)
    return () => { window.removeEventListener('pointermove', mv); cancelAnimationFrame(raf) }
  }, [])
  const cur = list[f]
  if (!cur) return null
  const phone = vw < 760
  const gx = phone ? 150 : 270, gy = phone ? 120 : 175
  return (
    <div className="gl" ref={root}>
      <div className="gl-copy" key={cur.key}>
        <span className="mono">{cur.c.label} · {typeName(cur.p.type)}</span>
        <h1>{cur.p.name}</h1>
        <b className="pr"><Price p={cur.p} /></b>
        <Link to={`/p/${cur.p.slug}?c=${cur.c.id}`} className="st-link mono">View details <Icon name="arrow" size={14} /></Link>
      </div>
      <div className="gl-field">
        {list.map((v, k) => {
          const rel = relOf(k, f, n)
          const off = Math.abs(rel)
          if (off > 3) return null
          const head = isHead(v.p.type)
          return (
            <button
              key={v.key}
              className={'gl-item ' + (head ? 'is-head' : 'is-wear') + (rel === 0 ? ' on' : '')}
              style={{ '--ar': head ? 0.875 : 1.25, '--x': rel * gx + 'px', '--y': -rel * gy + (k % 2 ? 26 : -26) + 'px', '--s': Math.max(0.34, 1 - off * 0.21), '--o': off > 2 ? 0 : 1 - off * 0.22, '--z': 10 - off, '--d': (k % 5) * -1.1 + 's' }}
              onClick={() => { if (Date.now() - dragged.current < 300) return; rel === 0 ? nav(`/p/${v.p.slug}?c=${v.c.id}`) : setF(k) }}
              aria-label={`${v.p.name}, ${v.c.label}`}
              tabIndex={off > 1 ? -1 : 0}
            >
              <span className="gl-bob"><Pic product={v.p} colorId={v.c.id} eager={off < 2} sizes="(max-width: 700px) 80vw, 470px" /></span>
              <i className="gl-shadow" />
            </button>
          )
        })}
      </div>
      <div className="gl-ctl">
        <button onClick={() => step(-1)} aria-label="Previous"><Icon name="arrow" size={18} /></button>
        <span className="mono">{pad(f + 1)} / {pad(n)}</span>
        <button onClick={() => step(1)} aria-label="Next"><Icon name="arrow" size={18} /></button>
      </div>
    </div>
  )
}

/* ───────── shell ───────── */
const TABS = [['look', 'Try the look', 'Looks'], ['rail', 'The rail', 'Rail'], ['shelf', 'The shelf', 'Shelf'], ['gallery', 'Gallery', 'Gallery']]

export default function Studio() {
  const cver = useContentVersion()
  const { pathname, search } = useLocation()
  const nav = useNavigate()
  const vw = useVW()
  const root = useRef()
  const slug = (pathname.match(/^\/p\/([^/]+)/) || [])[1]
  const page = (pathname.match(/^\/(saved|orders|info)\/?$/) || [])[1]
  const v = new URLSearchParams(search).get('v') || ss.getItem('nox-studio-view') || 'look'
  const scene = slug ? 'p:' + slug : page ? 'page:' + page : TABS.some((t) => t[0] === v) ? v : 'look'
  const [intro, setIntro] = useState(() => {
    try { return !ss.getItem('nox-studio-seen') && !matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
  })
  const [guide, setGuide] = useState(false)
  const [find, setFind] = useState(false)
  const [, setAnnClosed] = useState(0)
  const showAnn = announcementShown()
  const asApp = isStandalone()
  const wantInstall = new URLSearchParams(search).get('install') === '1'
  const finishIntro = useCallback(() => { try { ss.setItem('nox-studio-seen', '1') } catch { /* ignore */ } setIntro(false) }, [])
  const closeFind = useCallback(() => setFind(false), [])
  useEffect(() => {
    const d = String(settings.seoDescription || '').trim()
    const m = document.querySelector('meta[name="description"]')
    if (m && d) m.setAttribute('content', d)
  }, [cver])
  useEffect(() => {
    document.documentElement.classList.add('is-studio')
    return () => document.documentElement.classList.remove('is-studio')
  }, [])
  useEffect(() => {
    if (slug) return // the product page sets its own title
    const names = { saved: 'Saved', orders: 'My orders', info: 'Delivery, sizing & care' }
    document.title = (page ? names[page] + ' · ' : '') + studio.brand + ' · merch by NOX Digital'
  }, [page, slug])
  useEffect(() => { if (!slug && !page) try { ss.setItem('nox-studio-view', scene) } catch { /* ignore */ } }, [scene, slug, page])
  useEffect(() => {
    const el = root.current
    let raf = 0
    const mv = (e) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => { el.style.setProperty('--mx', (e.clientX / innerWidth) * 100 + '%'); el.style.setProperty('--my', (e.clientY / innerHeight) * 100 + '%') })
    }
    window.addEventListener('pointermove', mv)
    return () => window.removeEventListener('pointermove', mv)
  }, [])
  // keyboard: "/" or Ctrl/Cmd+K searches, b opens the bag, s saved, 1-4 switch scenes
  useEffect(() => {
    const key = (e) => {
      if (e.altKey) return
      const t = e.target
      const typing = t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]')
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFind((f) => !f); return }
      if (typing || e.ctrlKey || e.metaKey) return
      if (e.key === '/') { e.preventDefault(); setFind(true) }
      else if (e.key === 'b' || e.key === 'B') cart.open()
      else if (e.key === 's' || e.key === 'S') nav('/saved')
      else if (/^[1-4]$/.test(e.key)) nav('/?v=' + TABS[Number(e.key) - 1][0])
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [nav])
  const ticker = [...studio.ticker, ...studio.ticker]
  const Page = page ? Pages[page] : null
  const onScenes = !slug && !page
  return (
    <LazyMotion features={domMax}>
    <div className={'studio' + (showAnn ? ' has-ann' : '')} ref={root} data-scene={slug ? 'detail' : page ? 'page' : scene}>
      <Announce onClose={() => setAnnClosed((n) => n + 1)} />
      <header className="st-bar">
        <div className="st-left">
          <a href={siteLink()} target={asApp ? '_blank' : undefined} rel="noopener" className="st-exit" aria-label="Go to the NOX Digital website"><Icon name={asApp ? 'arrowUR' : 'arrow'} size={16} /><span>NOX Digital</span></a>
          <Link to="/" className="st-mark mono" aria-label="NOX Studio home">{studio.brand}</Link>
        </div>
        <nav className="st-tabs" aria-label="Studio views">
          {TABS.map(([id, label, short]) => (
            <button key={id} className={onScenes && scene === id ? 'on' : ''} onClick={() => nav('/?v=' + id)}>
              {onScenes && scene === id ? <motion.i layoutId="st-pill" className="pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
              <span className="lg">{label}</span><span className="sm">{short}</span>
            </button>
          ))}
        </nav>
        <HeaderRight onGuide={() => setGuide(true)} onSearch={() => setFind(true)} />
      </header>

      <AnimatePresence mode="wait">
        <motion.main
          key={scene}
          className={'st-scene' + (slug ? ' scroll' : '')}
          initial={{ opacity: 0, y: 14, scale: 1.015 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.99 }}
          transition={{ duration: 0.38, ease: [0.2, 0.7, 0.2, 1] }}
        >
          {slug ? <Detail slug={slug} /> : Page ? <Suspense fallback={<div className="pg" />}><Page /></Suspense> : scene === 'rail' ? <RailScene vw={vw} /> : scene === 'shelf' ? <ShelfScene vw={vw} /> : scene === 'gallery' ? <GalleryScene vw={vw} /> : <LookScene vw={vw} />}
        </motion.main>
      </AnimatePresence>

      {onScenes ? <BagDock side /> : null}
      <div className="st-ticker" aria-hidden="true"><div>{ticker.map((t, i) => <span key={i} className="mono">{t}<i /></span>)}</div></div>
      <CartDrawer />
      <Search open={find} onClose={closeFind} />
      <Toasts />
      <InstallCard onGuide={() => setGuide(true)} intro={intro} force={wantInstall} />
      <InstallSheet open={guide} onClose={() => setGuide(false)} />
      {intro ? <Intro onDone={finishIntro} /> : null}
    </div>
    </LazyMotion>
  )
}
