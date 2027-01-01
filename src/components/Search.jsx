import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, m as motion } from 'framer-motion'
import { products } from '../merch.js'
import { kes } from '../lib/money.js'
import Price from './Price.jsx'
import { typeName, isHead } from '../lib/merchTypes.js'
import { Pic } from './Pic.jsx'
import { HeartButton } from './Heart.jsx'
import { Icon } from './Icon.jsx'

const GROUPS = [['all', 'Everything', null], ['wear', 'Hoodies & tops', (p) => !isHead(p.type)], ['head', 'Hats & caps', (p) => isHead(p.type)]]
const SORTS = [['feat', 'Featured'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['az', 'Name A to Z']]

export function matches(p, q) {
  const hay = [p.name, typeName(p.type), p.badge, p.blurb, ...p.colors.map((c) => c.label), ...(p.details || [])].join(' ').toLowerCase()
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((t) => hay.includes(t))
}

// Search + filter + sort, in one sheet. Opens with "/" or Ctrl/Cmd + K.
export default function Search({ open, onClose }) {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('all')
  const [sort, setSort] = useState('feat')
  const [colour, setColour] = useState('')
  const input = useRef()
  const nav = useNavigate()
  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => input.current && input.current.focus(), 60)
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => { clearTimeout(t); window.removeEventListener('keydown', esc) }
  }, [open, onClose])
  const colours = useMemo(() => {
    const m = new Map()
    products.forEach((p) => p.colors.forEach((c) => { if (!m.has(c.label)) m.set(c.label, c.hex) }))
    return [...m.entries()].slice(0, 12)
  }, [open])
  const list = useMemo(() => {
    const g = GROUPS.find((x) => x[0] === group)[2]
    let out = products.filter((p) => (!g || g(p)) && (!q.trim() || matches(p, q)) && (!colour || p.colors.some((c) => c.label === colour)))
    if (sort === 'low') out = out.slice().sort((a, b) => a.price - b.price)
    else if (sort === 'high') out = out.slice().sort((a, b) => b.price - a.price)
    else if (sort === 'az') out = out.slice().sort((a, b) => a.name.localeCompare(b.name))
    return out
  }, [q, group, sort, colour, open])
  const colourOf = (p) => (colour && p.colors.find((c) => c.label === colour)) || p.colors[0]
  const go = (p) => { nav(`/p/${p.slug}?c=${colourOf(p).id}`); onClose() }
  const reset = () => { setQ(''); setGroup('all'); setSort('feat'); setColour('') }
  return (
    <AnimatePresence>
      {open ? (
        <motion.div className="sx" role="dialog" aria-modal="true" aria-label="Search the shop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <div className="sx-scrim" onClick={onClose} />
          <motion.div className="sx-box" initial={{ y: -18, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -10, scale: 0.985 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
            <form className="sx-top" onSubmit={(e) => { e.preventDefault(); if (list[0]) go(list[0]) }} role="search">
              <Icon name="search" size={20} />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search hoodies, caps, colours…" aria-label="Search the shop" autoComplete="off" enterKeyHint="search" />
              {q ? <button type="button" className="sx-clear" onClick={() => setQ('')} aria-label="Clear search"><Icon name="close" size={16} /></button> : null}
              <button type="button" className="sx-x" onClick={onClose} aria-label="Close search"><span className="mono">Esc</span><Icon name="close" size={20} /></button>
            </form>
            <div className="sx-filters">
              <div className="sx-chips" role="group" aria-label="Type">
                {GROUPS.map(([id, label]) => <button key={id} type="button" className={group === id ? 'on' : ''} onClick={() => setGroup(id)}>{label}</button>)}
              </div>
              <label className="sx-sort"><Icon name="sort" size={15} /><span className="sr">Sort by</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>{SORTS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
              </label>
            </div>
            <div className="sx-cols" role="group" aria-label="Colour">
              <button type="button" className={!colour ? 'on' : ''} onClick={() => setColour('')}>Any colour</button>
              {colours.map(([label, hex]) => <button key={label} type="button" className={colour === label ? 'on' : ''} onClick={() => setColour(colour === label ? '' : label)}><i style={{ '--c': hex }} />{label}</button>)}
            </div>
            <div className="sx-count mono">{list.length} {list.length === 1 ? 'piece' : 'pieces'}{q || group !== 'all' || colour ? <button type="button" onClick={reset}>Reset</button> : null}</div>
            <div className="sx-res">
              {list.length ? (
                <ul>
                  {list.map((p) => { const c = colourOf(p); return (
                    <li key={p.slug} className="sc">
                      <Link to={`/p/${p.slug}?c=${c.id}`} onClick={onClose} className="sc-in">
                        <span className={'sc-pic ' + (isHead(p.type) ? 'is-head' : 'is-wear')}><Pic product={p} colorId={c.id} small /></span>
                        <b>{p.name.replace('NOX ', '')}</b>
                        <small className="mono"><Price p={p} /></small>
                        <span className="sc-dots" aria-label={p.colors.map((x) => x.label).join(', ')}>{p.colors.map((x) => <i key={x.id} style={{ '--c': x.hex }} />)}</span>
                        {p.inStock === false ? <em className="sc-tag mono">Sold out</em> : p.badge ? <em className="sc-tag mono">{p.badge}</em> : null}
                      </Link>
                      <HeartButton slug={p.slug} color={c.id} className="sc-heart" label={false} />
                    </li>
                  ) })}
                </ul>
              ) : (
                <div className="sx-none">
                  <b>Nothing matches that.</b>
                  <p>Try a different word, or <button type="button" onClick={reset}>clear the filters</button>.</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
