import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, m as motion } from 'framer-motion'
import { products, shop, info } from '../merch.js'
import { cart, findProduct, findColor, isSoldOut } from '../lib/cart.js'
import { kes } from '../lib/money.js'
import Price from '../components/Price.jsx'
import { typeName, isHead } from '../lib/merchTypes.js'
import { brand } from '../brand.js'
import { ss } from '../lib/store.js'
import { pushRecent, recentList } from '../lib/recent.js'
import { toast } from '../lib/toast.js'
import { Icon } from '../components/Icon.jsx'
import { Pic, drop } from '../components/Pic.jsx'
import { HeartButton } from '../components/Heart.jsx'
import { SizeTable } from '../components/SizeTable.jsx'

const pad = (n) => String(n).padStart(2, '0')
const wrapN = (n, i) => ((i % n) + n) % n
const FAMILIES = [['hoodie', 'sweat', 'zip', 'jacket'], ['tee', 'polo'], ['cap', 'hat', 'beanie', 'bucket', 'accessory']]

// full-screen photo: tap to zoom in, scroll / drag to look around
function Lightbox({ p, c, onClose }) {
  const [z, setZ] = useState(false)
  const box = useRef()
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  useEffect(() => { const el = box.current; if (el && z) { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; el.scrollTop = (el.scrollHeight - el.clientHeight) / 2 } }, [z])
  const src = c.images[0]
  return (
    <motion.div className="lbx" role="dialog" aria-modal="true" aria-label={`${p.name} photo`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <div className="lbx-top">
        <span className="mono">{p.name} · {c.label}</span>
        <button type="button" className="st-ic" onClick={() => setZ((v) => !v)} aria-label={z ? 'Zoom out' : 'Zoom in'}><Icon name="zoom" size={18} /></button>
        <button type="button" className="st-ic" onClick={onClose} aria-label="Close photo"><Icon name="close" size={20} /></button>
      </div>
      <div className={'lbx-sc' + (z ? ' z' : '')} ref={box} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
        <img src={src} alt={`${p.name}, ${c.label}`} onClick={() => setZ((v) => !v)} draggable="false" />
      </div>
      <p className="lbx-h mono">{z ? 'Scroll or drag to look closer · tap to zoom out' : 'Tap the photo to zoom in'}</p>
    </motion.div>
  )
}

function SizeSheet({ p, onClose, onPick, size }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  const head = isHead(p.type)
  return (
    <motion.div className="sg" role="dialog" aria-modal="true" aria-label="Size guide" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <div className="sg-scrim" onClick={onClose} />
      <motion.div className="sg-box" initial={{ y: 30, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
        <button type="button" className="st-ic sg-x" onClick={onClose} aria-label="Close size guide"><Icon name="close" size={20} /></button>
        <span className="mono eb">Size guide</span>
        <h3>{head ? 'One size fits all.' : p.name}</h3>
        {head ? <p className="szt-n">{info.headNote}</p> : <SizeTable />}
        {!head ? <div className="sg-pick"><span className="mono">Choose your size</span><div className="szg">{p.sizes.map((s) => <button key={s} type="button" className={s === size ? 'on' : ''} onClick={() => { onPick(s); onClose() }}>{s}</button>)}</div></div> : null}
        <a className="st-link mono" href={`https://wa.me/${brand.whatsapp}`} target="_blank" rel="noreferrer">Not sure? Ask us on WhatsApp</a>
      </motion.div>
    </motion.div>
  )
}

function Acc({ title, icon, children, open }) {
  return (
    <details className="acc" open={open}>
      <summary><Icon name={icon} size={17} /><span>{title}</span><Icon name="chevron" size={18} className="ch" /></summary>
      <div className="acc-b">{children}</div>
    </details>
  )
}

export default function Detail({ slug }) {
  const p = findProduct(slug)
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const [size, setSize] = useState('')
  const [shake, setShake] = useState(false)
  const [added, setAdded] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [guide, setGuide] = useState(false)
  const [stuck, setStuck] = useState(false)
  const stage = useRef()
  const addBtn = useRef()
  const idx = products.findIndex((x) => x.slug === slug)
  const c = findColor(p, sp.get('c'))
  useEffect(() => { setSize(p && p.sizes.length === 1 && !(p.soldOutSizes || []).includes(p.sizes[0]) ? p.sizes[0] : ''); setStuck(false) }, [slug])
  useEffect(() => { if (p) { pushRecent(p.slug, c.id); document.title = `${p.name} · NOX Studio` } }, [slug, c && c.id])
  // warm up the neighbours so the arrows feel instant
  useEffect(() => {
    if (idx < 0) return
    const t = setTimeout(() => [1, -1].forEach((d) => { const n = products[wrapN(products.length, idx + d)]; const im = new Image(); im.src = n.colors[0].images[0] }), 600)
    return () => clearTimeout(t)
  }, [idx])
  // the sticky "Add to bag" bar (phones) appears once the real button scrolls out of view
  useEffect(() => {
    const el = addBtn.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const root = el.closest('.pd-scroll')
    const io = new IntersectionObserver(([e]) => setStuck(e.intersectionRatio < 1 && e.boundingClientRect.top < (e.rootBounds ? e.rootBounds.top : 0)), { root, threshold: [0, 0.2, 0.4, 0.6, 0.8, 0.95, 1] })
    io.observe(el)
    return () => io.disconnect()
  }, [slug])
  const go = useCallback((d) => { nav(`/p/${products[wrapN(products.length, idx + d)].slug}`) }, [idx, nav])
  useEffect(() => {
    const k = (e) => { if (e.target.closest?.('input,textarea,select') || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [go])
  if (!p) return <Navigate to="/" replace />
  const head = isHead(p.type)
  const out = isSoldOut(p, c.id, size)
  const soldSize = (s) => (p.soldOutSizes || []).includes(s)
  const add = () => {
    if (out) return
    if (!size) { setShake(true); setTimeout(() => setShake(false), 600); toast('Choose a size first'); return }
    drop(stage.current, () => {})
    cart.add(p.slug, c.id, size, 1)
    setAdded(true)
    toast(`${p.name.replace('NOX ', '')} added to your bag`, { action: 'View bag', onAction: () => cart.open() })
    setTimeout(() => setAdded(false), 2200)
  }
  const share = async () => {
    const url = `${location.origin}/p/${p.slug}?c=${c.id}`
    try { if (navigator.share) { await navigator.share({ title: `${p.name} · NOX Studio`, text: `${p.name}, ${c.label}`, url }); return } } catch (e) { if (e && e.name === 'AbortError') return }
    try { await navigator.clipboard.writeText(url); toast('Link copied') } catch { toast(url) }
  }
  const others = FAMILIES.filter((f) => !f.includes(p.type)).map((f) => products.find((x) => f.includes(x.type) && x.inStock !== false)).filter(Boolean).slice(0, 3)
  const recent = recentList().filter((r) => r.slug !== slug).map((r) => ({ p: findProduct(r.slug), c: r.color })).filter((r) => r.p).slice(0, 6)
  const wa = `https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(`Hi NOX Digital! I have a question about the ${p.name} (${c.label}).`)}`
  const label = out ? 'Sold out' : added ? <>Added to bag <Icon name="check" size={16} stroke={2.4} /></> : 'Add to bag'
  return (
    <div className={'pd' + (stuck ? ' sticky-on' : '')}>
      <div className="pd-scroll">
        <Link className="pd-back mono" to={`/?v=${ss.getItem('nox-studio-view') || 'look'}`}><Icon name="arrow" size={14} /> Back</Link>
        <div className="pd-main">
          <div className={'pd-stage ' + (head ? 'is-head' : 'is-wear')} ref={stage} style={{ '--ar': head ? '8 / 7' : '4 / 5', '--arn': head ? 1.1428 : 0.8 }}>
            <span className="pd-glow" />
            <i className="pd-bar" />
            <div className="pd-ph">
              <div className="pd-sway" key={c.id}><Pic product={p} colorId={c.id} eager sizes="(max-width: 900px) 90vw, 560px" /></div>
            </div>
            <button type="button" className="pd-zoom" onClick={() => setZoom(true)} aria-label="View the photo full screen and zoom"><Icon name="zoom" size={18} /></button>
          </div>
          <div className="pd-info" key={slug}>
            <span className="mono eb">{typeName(p.type)}{p.badge ? ` · ${p.badge}` : ''}</span>
            <h1>{p.name}</h1>
            <div className="pd-pr"><b className="pr"><Price p={p} /></b>
              <span className="pd-tools"><HeartButton slug={p.slug} color={c.id} /><button type="button" className="heart" onClick={share} aria-label="Share this piece"><Icon name="share" size={19} /><span>Share</span></button></span>
            </div>
            <p className="bl">{p.blurb}</p>
            <div className="row"><span className="mono">Colour</span><em>{c.label}</em></div>
            <div className="sw">{p.colors.map((x) => <button key={x.id} className={(x.id === c.id ? 'on' : '') + (x.soldOut ? ' sold' : '')} style={{ '--c': x.hex }} onClick={() => setSp({ c: x.id }, { replace: true })} aria-label={x.label + (x.soldOut ? ' (sold out)' : '')} title={x.label + (x.soldOut ? ' (sold out)' : '')} />)}</div>
            <div className="row"><span className="mono">Size</span>{p.sizes.length === 1 ? <em>{p.sizes[0]}</em> : <button type="button" className="st-link mono" onClick={() => setGuide(true)}><Icon name="ruler" size={14} /> Size guide</button>}</div>
            <div className={'szg' + (shake ? ' shake' : '')}>{p.sizes.map((s) => <button key={s} className={(s === size ? 'on' : '') + (soldSize(s) ? ' sold' : '')} disabled={soldSize(s)} onClick={() => setSize(s)} title={soldSize(s) ? 'Sold out' : undefined}>{s}</button>)}</div>
            {shake ? <small className="err mono">Choose a size first</small> : null}
            <button ref={addBtn} className={'st-btn big' + (added ? ' ok' : '')} onClick={add} disabled={out}>{label}</button>
            <div className="alt">
              <button className="st-link mono" onClick={() => cart.open()}>View bag</button>
              <a className="st-link mono" href={wa} target="_blank" rel="noreferrer">Ask about this piece</a>
            </div>
            <ul className="det">{(p.details || []).map((d) => <li key={d}>{d}</li>)}</ul>
            <div className="accs">
              <Acc title="Delivery & payment" icon="truck">
                <p>{shop.deliveryNote}.</p>
                <p>{info.delivery[1] ? info.delivery[1].a : ''}</p>
              </Acc>
              <Acc title="Wrong size or a problem" icon="undo"><p>{info.returns[0] ? info.returns[0].a : ''}</p></Acc>
              <Acc title="Looking after it" icon="star"><ul>{info.care.map((x) => <li key={x}>{x}</li>)}</ul></Acc>
            </div>
            <div className="cl">
              <span className="mono">{shop.bundleTitle}</span>
              <div>{others.map((o) => { const oc = findColor(o, c.id); return <Link key={o.slug} to={`/p/${o.slug}?c=${oc.id}`}><span className={'cl-pic ' + (isHead(o.type) ? 'is-head' : 'is-wear')}><Pic product={o} colorId={oc.id} small /></span><b>{o.name.replace('NOX ', '')}</b><small className="mono"><Price p={o} /></small></Link> })}</div>
            </div>
          </div>
        </div>
        {recent.length ? (
          <div className="rv">
            <span className="mono">Recently viewed</span>
            <div>{recent.map(({ p: o, c: oc }) => { const cc = findColor(o, oc); return <Link key={o.slug} to={`/p/${o.slug}?c=${cc.id}`}><span className={'cl-pic ' + (isHead(o.type) ? 'is-head' : 'is-wear')}><Pic product={o} colorId={cc.id} small /></span><b>{o.name.replace('NOX ', '')}</b></Link> })}</div>
          </div>
        ) : null}
      </div>
      <div className="pd-strip">
        <button onClick={() => go(-1)} aria-label="Previous product"><Icon name="arrow" size={16} /></button>
        <div className="th">{products.map((x, k) => <Link key={x.slug} to={`/p/${x.slug}`} className={k === idx ? 'on' : ''} aria-label={x.name}><Pic product={x} colorId={x.colors[0].id} small /></Link>)}</div>
        <button onClick={() => go(1)} aria-label="Next product"><Icon name="arrow" size={16} /></button>
        <span className="mono cnt">{pad(idx + 1)} / {pad(products.length)}</span>
      </div>
      <div className="pd-sticky" aria-hidden={!stuck}>
        <div className="pd-sticky-t"><b>{p.name.replace('NOX ', '')}</b><small className="mono">{c.label}{size && size !== 'One size' ? ` · ${size}` : ''} · {kes(p.price)}</small></div>
        <button type="button" className="st-btn sm" onClick={add} disabled={out} tabIndex={stuck ? 0 : -1}>{out ? 'Sold out' : size || p.sizes.length === 1 ? 'Add to bag' : 'Pick a size'}</button>
      </div>
      <AnimatePresence>
        {zoom ? <Lightbox p={p} c={c} onClose={() => setZoom(false)} /> : null}
        {guide ? <SizeSheet p={p} size={size} onPick={setSize} onClose={() => setGuide(false)} /> : null}
      </AnimatePresence>
    </div>
  )
}
