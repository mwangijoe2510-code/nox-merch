import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { state as cs, defaults, full, useContentVersion } from '../lib/content.js'
import { thumb } from '../lib/merchTypes.js'
import { deleteMedia, isLocalToken, listMedia, uploadImage } from './adminApi.js'
import { AI, Card, Empty, Modal, Note, Page, confirmBox, toast } from './ui.jsx'

// every photo a product already uses, and where
function usage() {
  const m = new Map()
  for (const p of full('products')) for (const c of p.colors || []) for (const u of c.images || []) m.set(u, [...(m.get(u) || []), `${p.name} (${c.label})`])
  return m
}
const builtIn = () => {
  const seen = new Set(), out = []
  for (const p of defaults.products) for (const c of p.colors) for (const u of c.images || []) if (!seen.has(u)) { seen.add(u); out.push({ url: u, name: `${p.name}, ${c.label}` }) }
  return out
}

// drop a file or tap to choose; uploads one by one and reports each
export function Uploader({ onUploaded, compact }) {
  const input = useRef()
  const [busy, setBusy] = useState(0)
  const [over, setOver] = useState(false)
  const go = async (files) => {
    const list = [...files].filter((f) => f.type.startsWith('image/'))
    if (!list.length) return toast('Choose an image file (jpg, png or webp)', 'bad')
    setBusy((n) => n + list.length)
    for (const f of list) {
      try { const r = await uploadImage(f); onUploaded(r.url, f.name) } catch (e) { toast(e.message || 'Upload failed', 'bad') }
      setBusy((n) => n - 1)
    }
  }
  return (
    <div className={'ad-drop' + (over ? ' over' : '') + (compact ? ' compact' : '')} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); go(e.dataTransfer.files) }}>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { go(e.target.files); e.target.value = '' }} />
      <button type="button" className="ad-btn" onClick={() => input.current.click()} disabled={busy > 0}><AI n="upload" s={16} /> {busy ? `Uploading ${busy}…` : 'Upload photos'}</button>
      {!compact ? <p>or drop them here. Photos are shrunk automatically to load fast.</p> : null}
    </div>
  )
}

function Tile({ url, name, uses, onClick, onDelete, selected, pick }) {
  const copy = async (e) => { e.stopPropagation(); try { await navigator.clipboard.writeText(url.startsWith('data:') ? '(photo kept inside this browser)' : location.origin + url); toast('Link copied') } catch { toast('Could not copy', 'bad') } }
  return (
    <div className={'ad-tile' + (selected ? ' sel' : '')}>
      <button type="button" className="ad-tile-img" onClick={onClick} aria-label={pick ? 'Use this photo' : 'Photo ' + (name || '')}><img src={thumb(url)} alt={name || ''} loading="lazy" decoding="async" /></button>
      <div className="ad-tile-m"><small title={name}>{name || 'Photo'}</small>{uses && uses.length ? <em title={uses.join(', ')}>used {uses.length}×</em> : <em className="free">not used</em>}</div>
      {!pick ? <div className="ad-tile-a"><button type="button" className="ad-ib" onClick={copy} aria-label="Copy link"><AI n="copy" s={15} /></button>{onDelete ? <button type="button" className="ad-ib bad" onClick={onDelete} aria-label="Delete photo"><AI n="trash" s={15} /></button> : null}</div> : null}
    </div>
  )
}

function Library({ pick, onPick, multi }) {
  useContentVersion()
  const [tab, setTab] = useState('mine')
  const [mine, setMine] = useState(null)
  const [live, setLive] = useState(false)
  const [sel, setSel] = useState([])
  const reload = useCallback(() => listMedia().then((r) => { setMine(r.items); setLive(r.live) }), [])
  useEffect(() => { reload() }, [reload])
  const used = useMemo(usage, [cs.version]) // eslint-disable-line react-hooks/exhaustive-deps
  const bi = useMemo(builtIn, [])
  const del = async (m) => {
    const u = used.get(m.url)
    if (!(await confirmBox({ title: 'Delete this photo?', text: u ? `It is used by ${u.join(', ')}. Those products will show no photo until you choose another.` : 'It is not used by any product.', yes: 'Delete photo', danger: true }))) return
    try { await deleteMedia(m.url); setMine((l) => l.filter((x) => x.url !== m.url)); toast('Photo deleted') } catch (e) { toast(e.message, 'bad') }
  }
  const choose = (url) => { if (multi) setSel((s) => (s.includes(url) ? s.filter((x) => x !== url) : [...s, url])); else onPick([url]) }
  const items = tab === 'mine' ? mine : bi
  return (
    <>
      {!pick && !isLocalToken() && !live && mine ? <Note kind="warn">The server's photo list could not be loaded, so only photos uploaded from this browser are shown.</Note> : null}
      {isLocalToken() || cs.mode !== 'remote' ? <Note kind="warn">Storage is not connected: photos you upload are kept inside this browser only (about 5 MB) and customers will not see them. Connect storage to host photos properly.</Note> : null}
      <Uploader onUploaded={(url, name) => { setMine((l) => [{ url, name, at: Date.now() }, ...(l || [])]); if (pick) choose(url) }} />
      <div className="ad-tabs sm" role="tablist"><button role="tab" aria-selected={tab === 'mine'} className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>Your uploads<em>{mine ? mine.length : '…'}</em></button><button role="tab" aria-selected={tab === 'built'} className={tab === 'built' ? 'on' : ''} onClick={() => setTab('built')}>Built-in shop photos<em>{bi.length}</em></button></div>
      {items === null ? <p className="ad-mu">Loading…</p> : items.length === 0 ? <Empty icon="image" title="No uploads yet" text="Upload product photos above. Use clean photos on a plain background, shot from the front." /> : (
        <div className="ad-tiles">{items.map((m) => <Tile key={m.url} url={m.url} name={m.name} uses={used.get(m.url)} pick={pick} selected={sel.includes(m.url)} onClick={() => (pick ? choose(m.url) : null)} onDelete={tab === 'mine' && !pick ? () => del(m) : null} />)}</div>
      )}
      {pick && multi ? <div className="ad-acts end sticky"><span className="ad-mu">{sel.length} selected</span><button className="ad-btn" disabled={!sel.length} onClick={() => onPick(sel)}>Use {sel.length || ''} photo{sel.length === 1 ? '' : 's'}</button></div> : null}
    </>
  )
}

export const PhotoPicker = ({ open, onClose, onPick, multi }) => (
  <Modal open={open} onClose={onClose} title="Choose a photo" wide>{open ? <Library pick multi={multi} onPick={(u) => { onPick(u); onClose() }} /> : null}</Modal>
)

// one colour's photos: the first one is the main photo, extra ones become a swipe-through
export function ImageSlots({ value = [], onChange }) {
  const [pick, setPick] = useState(false)
  const [link, setLink] = useState('')
  const add = (urls) => onChange([...value, ...urls.filter((u) => !value.includes(u))])
  return (
    <div className="ad-slots">
      <div className="ad-slot-row">
        {value.map((u, i) => (
          <div className="ad-slot" key={u + i}>
            <img src={thumb(u)} alt="" loading="lazy" decoding="async" />
            {i === 0 ? <em>Main</em> : null}
            <div>
              <button type="button" className="ad-ib" disabled={i === 0} onClick={() => { const a = value.slice(); [a[i - 1], a[i]] = [a[i], a[i - 1]]; onChange(a) }} aria-label="Move earlier"><AI n="left" s={14} /></button>
              <button type="button" className="ad-ib bad" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label="Remove photo"><AI n="close" s={14} /></button>
            </div>
          </div>
        ))}
        <button type="button" className="ad-slot add" onClick={() => setPick(true)}><AI n="plus" s={22} /><span>Add photo</span></button>
      </div>
      <details className="ad-more"><summary>Paste a link instead</summary>
        <form className="ad-row" onSubmit={(e) => { e.preventDefault(); const l = link.trim(); if (/^(\/|https?:\/\/)/.test(l)) { add([l]); setLink('') } else toast('A photo link starts with https:// or /', 'bad') }}>
          <input className="ad-in" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" aria-label="Photo link" /><button className="ad-btn sm">Add</button>
        </form>
      </details>
      <PhotoPicker open={pick} onClose={() => setPick(false)} multi onPick={add} />
    </div>
  )
}

export function Photos() {
  return (
    <Page title="Photos" sub="Everything you have uploaded, and the photos that came with the shop." wide>
      <Card><Library /></Card>
    </Page>
  )
}
