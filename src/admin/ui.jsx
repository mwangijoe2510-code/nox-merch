// Small building blocks shared by every admin screen.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

const P = {
  dash: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  looks: 'M12 3l2.5 5 5.5.8-4 3.9.9 5.6L12 15.6 7.1 18.300l.9-5.600-4-3.900 5.500-.800z',
  text: 'M5 6h14M12 6v13M9 19h6',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.500h.01',
  store: 'M4 9l1.500-5h13L20 9M4 9v11h16V9M4 9c0 1.700 1.300 3 3 3s3-1.300 3-3c0 1.700 1.300 3 3 3s3-1.300 3-3c0 1.700 1.300 3 3 3M10 20v-5h4v5',
  phone: 'M7 3h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.500h.01',
  disk: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  cog: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1.200l2-1.500-2-3.400-2.300.9a7 7 0 00-2-1.200L14.300 3h-4l-.4 2.600a7 7 0 00-2 1.200l-2.300-.9-2 3.400 2 1.500A7 7 0 005 12c0 .4 0 .8.100 1.200l-2 1.500 2 3.400 2.300-.9a7 7 0 002 1.200l.4 2.600h4l.4-2.600a7 7 0 002-1.200l2.300.9 2-3.400-2-1.500c.1-.4.1-.8.1-1.200z',
  out: 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l5 5 9-10',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  edit: 'M4 20l4-1 11-11a2.100 2.100 0 00-3-3L5 16zM14 6l3 3',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  eyeoff: 'M3 3l18 18M10.600 6.100A9 9 0 0112 6c6 0 10 6 10 6a17 17 0 01-3 3.600M6.600 6.600A17 17 0 002 12s4 7 10 7a9 9 0 004-1M9.900 9.900a3 3 0 004.200 4.200',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  ext: 'M7 17L17 7M8 7h9v9',
  upload: 'M12 16V5M7 9l5-5 5 5M5 20h14',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',
  menu: 'M4 7h16M4 12h16M4 17h16',
  wa: 'M21 12a9 9 0 01-13.400 7.800L3 21l1.300-4.400A9 9 0 1121 12zM9 9c0 3 3 6 6 6l1-1.500-2-1-1 .8c-.8-.4-1.600-1.200-2-2l.8-1-1-2L9 9z',
  call: 'M5 4h4l2 5-2.500 1.500a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  warn: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  drag: 'M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  tag: 'M3 12V4h8l10 10-8 8zM8 8h.01',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.500-6 8-6s8 2 8 6',
  bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0',
  chart: 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
}
export const AI = ({ n, s = 18, w = 1.8, className = '' }) => (
  <svg className={className} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
)

// ── toasts ──
let tlist = []
let tsnap = tlist
const tsubs = new Set()
let tn = 0
const temit = () => { tsnap = tlist.slice(); tsubs.forEach((f) => f()) }
export function toast(text, kind = 'ok') {
  const id = ++tn
  tlist = [...tlist.slice(-2), { id, text, kind }]
  temit()
  setTimeout(() => { tlist = tlist.filter((t) => t.id !== id); temit() }, kind === 'bad' ? 5200 : 2600)
}
export function ToastHost() {
  const list = useSyncExternalStore((f) => (tsubs.add(f), () => tsubs.delete(f)), () => tsnap)
  return <div className="ad-toasts" role="status" aria-live="polite">{list.map((t) => <div key={t.id} className={'ad-toast ' + t.kind}><AI n={t.kind === 'bad' ? 'warn' : 'check'} s={16} w={2.2} />{t.text}</div>)}</div>
}

// ── confirm box (promise based) ──
let cfn = null
export const confirmBox = (opts) => new Promise((resolve) => cfn && cfn({ ...opts, resolve }))
export function ConfirmHost() {
  const [c, setC] = useState(null)
  useEffect(() => { cfn = setC; return () => { cfn = null } }, [])
  if (!c) return null
  const done = (v) => { c.resolve(v); setC(null) }
  return (
    <Modal open onClose={() => done(false)} title={c.title || 'Are you sure?'} narrow>
      <p className="ad-p">{c.text}</p>
      <div className="ad-row end">
        <button className="ad-btn ghost" onClick={() => done(false)}>{c.no || 'Cancel'}</button>
        <button className={'ad-btn ' + (c.danger ? 'danger' : '')} autoFocus onClick={() => done(true)}>{c.yes || 'Yes'}</button>
      </div>
    </Modal>
  )
}

export function Modal({ open, onClose, title, children, narrow, wide, foot }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="ad-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'ad-dialog' + (narrow ? ' narrow' : '') + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <header><h3>{title}</h3><button className="ad-x" onClick={onClose} aria-label="Close"><AI n="close" s={18} /></button></header>
        <div className="ad-dbody">{children}</div>
        {foot ? <footer>{foot}</footer> : null}
      </div>
    </div>
  )
}

// ── layout ──
export const Page = ({ title, sub, actions, children, wide }) => (
  <div className={'ad-page' + (wide ? ' wide' : '')}>
    <div className="ad-page-h"><div><h1>{title}</h1>{sub ? <p>{sub}</p> : null}</div>{actions ? <div className="ad-acts">{actions}</div> : null}</div>
    {children}
  </div>
)
export const Card = ({ title, sub, actions, children, className = '' }) => (
  <section className={'ad-card ' + className}>
    {title || actions ? <div className="ad-card-h"><div>{title ? <h3>{title}</h3> : null}{sub ? <p>{sub}</p> : null}</div>{actions}</div> : null}
    {children}
  </section>
)
export const Empty = ({ icon = 'box', title, text, children }) => (
  <div className="ad-empty"><AI n={icon} s={30} w={1.5} /><b>{title}</b>{text ? <p>{text}</p> : null}{children}</div>
)
export const Badge = ({ kind = '', children }) => <span className={'ad-badge ' + kind}>{children}</span>
export const Note = ({ kind = '', children }) => <div className={'ad-note ' + kind}>{children}</div>

// ── form fields ──
export const Field = ({ label, hint, error, children, className = '' }) => (
  <label className={'ad-field ' + className}>
    {label ? <span className="ad-lbl">{label}</span> : null}
    {children}
    {error ? <small className="ad-ferr">{error}</small> : hint ? <small className="ad-hint">{hint}</small> : null}
  </label>
)
export const Text = ({ value, onChange, ...r }) => <input className="ad-in" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...r} />
export const Area = ({ value, onChange, rows = 3, ...r }) => <textarea className="ad-in" rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...r} />
export const Num = ({ value, onChange, min = 0, ...r }) => <input className="ad-in" type="number" inputMode="decimal" min={min} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} {...r} />
export const Sel = ({ value, onChange, options, ...r }) => (
  <select className="ad-in" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...r}>
    {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
  </select>
)
export const Switch = ({ on, onChange, label, hint, disabled }) => (
  <div className={'ad-switch' + (disabled ? ' dis' : '')}>
    <button type="button" role="switch" aria-checked={!!on} aria-label={label} disabled={disabled} className={'ad-sw' + (on ? ' on' : '')} onClick={() => onChange(!on)}><i /></button>
    <div><b>{label}</b>{hint ? <small>{hint}</small> : null}</div>
  </div>
)
export function Chips({ options, value, onChange, multi = true, allowNew, placeholder = 'Add…' }) {
  const [draft, setDraft] = useState('')
  const set = new Set(value || [])
  const toggle = (o) => { if (multi) { set.has(o) ? set.delete(o) : set.add(o); onChange(options.concat((value || []).filter((v) => !options.includes(v))).filter((x) => set.has(x))) } else onChange(o) }
  const all = [...options, ...(value || []).filter((v) => !options.includes(v))]
  return (
    <div className="ad-chips">
      {all.map((o) => <button type="button" key={o} className={'ad-chip' + (set.has(o) ? ' on' : '')} aria-pressed={set.has(o)} onClick={() => toggle(o)}>{o}</button>)}
      {allowNew ? (
        <form className="ad-chip-new" onSubmit={(e) => { e.preventDefault(); const v = draft.trim(); if (v && !all.includes(v)) onChange([...(value || []), v]); setDraft('') }}>
          <input className="ad-in" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} aria-label={placeholder} maxLength={14} />
          <button type="submit" className="ad-btn sm" disabled={!draft.trim()}><AI n="plus" s={14} /></button>
        </form>
      ) : null}
    </div>
  )
}

// a re-orderable list of plain strings
const move = (arr, i, d) => { const a = arr.slice(), j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a }
export function StrList({ value = [], onChange, placeholder = 'Type here…', add = 'Add', area, max }) {
  return (
    <div className="ad-list">
      {value.map((v, i) => (
        <div className="ad-li" key={i}>
          {area ? <Area rows={2} value={v} onChange={(x) => onChange(value.map((y, k) => (k === i ? x : y)))} placeholder={placeholder} /> : <Text value={v} onChange={(x) => onChange(value.map((y, k) => (k === i ? x : y)))} placeholder={placeholder} />}
          <Mover i={i} n={value.length} onMove={(d) => onChange(move(value, i, d))} onDel={() => onChange(value.filter((_, k) => k !== i))} />
        </div>
      ))}
      <button type="button" className="ad-btn ghost sm" disabled={max && value.length >= max} onClick={() => onChange([...value, ''])}><AI n="plus" s={15} /> {add}</button>
    </div>
  )
}
export function QAList({ value = [], onChange, qLabel = 'Question', aLabel = 'Answer', add = 'Add' }) {
  const upd = (i, k, x) => onChange(value.map((y, j) => (j === i ? { ...y, [k]: x } : y)))
  return (
    <div className="ad-list">
      {value.map((v, i) => (
        <div className="ad-li qa" key={i}>
          <div className="ad-qa"><Text value={v.q} onChange={(x) => upd(i, 'q', x)} placeholder={qLabel} aria-label={qLabel} /><Area rows={2} value={v.a} onChange={(x) => upd(i, 'a', x)} placeholder={aLabel} aria-label={aLabel} /></div>
          <Mover i={i} n={value.length} onMove={(d) => onChange(move(value, i, d))} onDel={() => onChange(value.filter((_, k) => k !== i))} />
        </div>
      ))}
      <button type="button" className="ad-btn ghost sm" onClick={() => onChange([...value, { q: '', a: '' }])}><AI n="plus" s={15} /> {add}</button>
    </div>
  )
}
export const Mover = ({ i, n, onMove, onDel, extra }) => (
  <div className="ad-mv">
    <button type="button" className="ad-ib" disabled={i === 0} onClick={() => onMove(-1)} aria-label="Move up"><AI n="up" s={16} /></button>
    <button type="button" className="ad-ib" disabled={i === n - 1} onClick={() => onMove(1)} aria-label="Move down"><AI n="down" s={16} /></button>
    {extra}
    {onDel ? <button type="button" className="ad-ib bad" onClick={onDel} aria-label="Remove"><AI n="trash" s={16} /></button> : null}
  </div>
)
export { move }

// ── misc ──
export const kes = (n) => 'KES ' + Math.round(Number(n) || 0).toLocaleString('en-KE')
export const when = (t) => (t ? new Date(t).toLocaleString('en-KE', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '')
export const dayOf = (t) => (t ? new Date(t).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
export const ago = (t) => {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60); if (m < 60) return m + ' min ago'
  const h = Math.round(m / 60); if (h < 24) return h + ' hr ago'
  const d = Math.round(h / 24); if (d < 30) return d + (d === 1 ? ' day ago' : ' days ago')
  return dayOf(t)
}
export const slugify = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48)
export function useDebounced(v, ms = 200) {
  const [x, setX] = useState(v)
  useEffect(() => { const t = setTimeout(() => setX(v), ms); return () => clearTimeout(t) }, [v, ms])
  return x
}
export function useOutside(cb) {
  const ref = useRef()
  useEffect(() => {
    const f = (e) => ref.current && !ref.current.contains(e.target) && cb()
    document.addEventListener('pointerdown', f)
    return () => document.removeEventListener('pointerdown', f)
  }, [cb])
  return ref
}
