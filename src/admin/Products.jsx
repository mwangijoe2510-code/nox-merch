import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { state as cs, full, setCollection, useContentVersion } from '../lib/content.js'
import { typeLabel, isHead, thumb } from '../lib/merchTypes.js'
import { AI, Area, Badge, Card, Chips, Empty, Field, Mover, Num, Page, Sel, StrList, Switch, Text, confirmBox, kes, move, slugify, toast, useDebounced } from './ui.jsx'
import { ImageSlots } from './Photos.jsx'

const SIZE_SETS = { 'Clothing': ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'], 'One size': ['One size'] }
const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'One size']
const TYPES = Object.entries(typeLabel)
const BADGES = ['New', 'Bestseller', 'Limited', 'Sale', 'Back in stock']
const firstPhoto = (p) => p.colors.flatMap((c) => c.images || [])[0]

const blank = () => ({ slug: '', name: '', type: 'hoodie', price: '', wasPrice: '', badge: '', blurb: '', details: [''], sizes: ['S', 'M', 'L', 'XL'], soldOutSizes: [], colors: [{ id: 'black', label: 'Black', hex: '#111111', images: [], _fresh: true }], inStock: true, status: 'live' })

function save(list) { setCollection('products', list) }

export function Products() {
  useContentVersion()
  const nav = useNavigate()
  const list = full('products')
  const [q, setQ] = useState('')
  const dq = useDebounced(q, 120).trim().toLowerCase()
  const [type, setType] = useState('all')
  const [tab, setTab] = useState('all')
  const filtered = !!dq || type !== 'all' || tab !== 'all'
  const rows = list.filter((p) => (type === 'all' || p.type === type) && (tab === 'all' || (tab === 'live' && p.status !== 'hidden') || (tab === 'hidden' && p.status === 'hidden') || (tab === 'sold' && (p.inStock === false || p.colors.some((c) => c.soldOut) || (p.soldOutSizes || []).length))) && (!dq || [p.name, p.slug, typeLabel[p.type], p.badge].join(' ').toLowerCase().includes(dq)))
  const patch = (slug, f) => save(list.map((p) => (p.slug === slug ? { ...p, ...f } : p)))
  const mv = (slug, d) => { const i = list.findIndex((p) => p.slug === slug); save(move(list, i, d)) }
  const dup = (p) => {
    let n = 2, slug = p.slug + '-copy'
    while (list.some((x) => x.slug === slug)) slug = `${p.slug}-copy-${n++}`
    save([...list.slice(0, list.indexOf(p) + 1), { ...JSON.parse(JSON.stringify(p)), slug, name: p.name + ' (copy)', status: 'hidden' }, ...list.slice(list.indexOf(p) + 1)])
    toast('Copied. The copy is hidden until you publish it.')
    nav('/admin/products/' + slug)
  }
  const del = async (p) => {
    if (!(await confirmBox({ title: `Delete ${p.name}?`, text: 'It disappears from the shop and from any look that uses it. Hide it instead if you might bring it back.', yes: 'Delete product', danger: true }))) return
    save(list.filter((x) => x.slug !== p.slug))
    // looks that used it just lose that piece
    const looks = full('looks'); if (looks.some((l) => l.items.some((i) => i.slug === p.slug))) setCollection('looks', looks.map((l) => ({ ...l, items: l.items.filter((i) => i.slug !== p.slug) })))
    toast('Product deleted')
  }
  const sold = (p) => p.inStock === false
  return (
    <Page title="Products" sub={`${list.length} product${list.length === 1 ? '' : 's'} · ${list.filter((p) => p.status !== 'hidden').length} showing in the shop`} wide actions={<Link className="ad-btn" to="/admin/products/new"><AI n="plus" s={16} /> Add product</Link>}>
      <div className="ad-filter">
        <div className="ad-search"><AI n="search" s={17} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" aria-label="Search products" /></div>
        <Sel value={type} onChange={setType} options={[['all', 'All types'], ...TYPES]} aria-label="Type" />
        <div className="ad-tabs" role="tablist" aria-label="Show">
          {[['all', 'All'], ['live', 'On sale'], ['hidden', 'Hidden'], ['sold', 'Sold out']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
        </div>
      </div>
      {rows.length === 0 ? <Empty icon="box" title={list.length ? 'Nothing matches' : 'No products yet'} text={list.length ? 'Try another search or filter.' : 'Add your first product.'}>{!list.length ? <Link className="ad-btn" to="/admin/products/new">Add product</Link> : null}</Empty> : (
        <div className="ad-tbl products">
          <div className="ad-tr head"><span>Product</span><span>Price</span><span>Colours</span><span>Status</span><span /></div>
          {rows.map((p) => {
            const idx = list.indexOf(p)
            return (
              <div className={'ad-tr' + (p.status === 'hidden' ? ' dim' : '')} key={p.slug}>
                <Link to={'/admin/products/' + p.slug} className="ad-pn"><span className="ad-th lg">{firstPhoto(p) ? <img src={thumb(firstPhoto(p))} alt="" loading="lazy" decoding="async" /> : <AI n="image" s={20} w={1.4} />}</span><span><b>{p.name}</b><small>{typeLabel[p.type] || p.type}{p.badge ? ` · ${p.badge}` : ''}</small></span></Link>
                <span><b>{kes(p.price)}</b>{p.wasPrice ? <small className="was">{kes(p.wasPrice)}</small> : null}</span>
                <span className="ad-dots">{p.colors.slice(0, 5).map((c) => <i key={c.id} className={c.soldOut ? 'x' : ''} style={{ background: c.hex }} title={c.label + (c.soldOut ? ' (sold out)' : '')} />)}{p.colors.length > 5 ? <em title={p.colors.slice(5).map((c) => c.label).join(', ')}>+{p.colors.length - 5}</em> : null}</span>
                <span className="ad-bd">{p.status === 'hidden' ? <Badge kind="mute">Hidden</Badge> : <Badge kind="ok">On sale</Badge>}{sold(p) ? <Badge kind="bad">Sold out</Badge> : null}{!firstPhoto(p) ? <Badge kind="warn">No photo</Badge> : null}</span>
                <span className="ad-ra">
                  <button className="ad-ib" onClick={() => patch(p.slug, { status: p.status === 'hidden' ? 'live' : 'hidden' })} aria-label={p.status === 'hidden' ? 'Show in shop' : 'Hide from shop'} title={p.status === 'hidden' ? 'Show in shop' : 'Hide from shop'}><AI n={p.status === 'hidden' ? 'eyeoff' : 'eye'} s={17} /></button>
                  <button className="ad-ib" onClick={() => patch(p.slug, { inStock: sold(p) })} aria-label={sold(p) ? 'Mark back in stock' : 'Mark sold out'} title={sold(p) ? 'Mark back in stock' : 'Mark sold out'}><AI n="tag" s={17} /></button>
                  {!filtered ? <><button className="ad-ib" disabled={idx === 0} onClick={() => mv(p.slug, -1)} aria-label="Move up"><AI n="up" s={17} /></button><button className="ad-ib" disabled={idx === list.length - 1} onClick={() => mv(p.slug, 1)} aria-label="Move down"><AI n="down" s={17} /></button></> : null}
                  <button className="ad-ib" onClick={() => dup(p)} aria-label="Duplicate" title="Duplicate"><AI n="copy" s={17} /></button>
                  <Link className="ad-ib" to={'/admin/products/' + p.slug} aria-label="Edit" title="Edit"><AI n="edit" s={17} /></Link>
                  <button className="ad-ib bad" onClick={() => del(p)} aria-label="Delete" title="Delete"><AI n="trash" s={17} /></button>
                </span>
              </div>
            )
          })}
        </div>
      )}
      {!filtered && list.length > 1 ? <p className="ad-hint pad">The order here is the order customers see on the rail, shelf and gallery.</p> : null}
    </Page>
  )
}

// ── hex helpers: a colour is either one solid hex or a two-tone split (the same "white + colour" look the shop uses) ──
const GRAD = /linear-gradient\(\s*[^,]+,\s*(#[0-9a-f]{3,8})\s+\d+%\s*,\s*(#[0-9a-f]{3,8})\s+\d+%\s*\)/i
const parseHex = (h) => { const m = GRAD.exec(h || ''); return m ? { two: true, a: m[1], b: m[2] } : { two: false, a: /^#[0-9a-f]{6}$/i.test(h) ? h : '#111111', b: '#ffffff' } }
const buildHex = (two, a, b) => (two ? `linear-gradient(135deg, ${a} 50%, ${b} 50%)` : a)
const uniqueId = (base, colors, self) => { let id = base || 'colour', n = 2; while (colors.some((c, i) => i !== self && c.id === id)) id = `${base}-${n++}`; return id }

function ColourCard({ c, i, n, all, onChange, onDelete, onMove, p }) {
  const h = parseHex(c.hex)
  const setHex = (two, a, b) => onChange({ ...c, hex: buildHex(two, a, b) })
  return (
    <div className={'ad-colour' + (c.soldOut ? ' so' : '')}>
      <div className="ad-colour-h">
        <span className="ad-sw-prev" style={{ background: c.hex }} />
        <Text value={c.label} onChange={(v) => onChange({ ...c, label: v, ...(c._fresh ? { id: uniqueId(slugify(v), all, i) } : {}) })} placeholder="Colour name, e.g. Sand" aria-label="Colour name" />
        <Mover i={i} n={n} onMove={onMove} onDel={n > 1 ? onDelete : null} />
      </div>
      <div className="ad-colour-b">
        <div className="ad-grid3">
          <Field label="Colour style"><Sel value={h.two ? 'two' : 'one'} onChange={(v) => setHex(v === 'two', h.a, h.b)} options={[['one', 'One colour'], ['two', 'Two-tone (split)']]} /></Field>
          <Field label={h.two ? 'Colour 1' : 'Colour'}><span className="ad-colorin"><input type="color" value={/^#[0-9a-f]{6}$/i.test(h.a) ? h.a : '#111111'} onChange={(e) => setHex(h.two, e.target.value, h.b)} aria-label="Pick colour" /><code>{h.a}</code></span></Field>
          {h.two ? <Field label="Colour 2"><span className="ad-colorin"><input type="color" value={/^#[0-9a-f]{6}$/i.test(h.b) ? h.b : '#ffffff'} onChange={(e) => setHex(true, h.a, e.target.value)} aria-label="Pick second colour" /><code>{h.b}</code></span></Field> : <span />}
        </div>
        <Field label={`Photos of the ${c.label || 'colour'}`} hint={isHead(p.type) ? 'Headwear sits on the shelf, shown in a wide frame. No hanger.' : 'Clothing hangs on the rail, shown in a tall frame. The hanger is part of the photo.'}>
          <ImageSlots value={c.images || []} onChange={(images) => onChange({ ...c, images })} />
        </Field>
        <Switch on={!!c.soldOut} onChange={(v) => onChange({ ...c, soldOut: v })} label="Sold out in this colour" hint="Customers can still see it but cannot add it to the bag." />
      </div>
    </div>
  )
}

export function ProductEditor({ slug }) {
  useContentVersion()
  const nav = useNavigate()
  const isNew = slug === 'new'
  const list = full('products')
  const orig = useMemo(() => (isNew ? blank() : list.find((p) => p.slug === slug)), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [d, setD] = useState(() => (orig ? JSON.parse(JSON.stringify(orig)) : null))
  const [errs, setErrs] = useState({})
  const dirty = useMemo(() => JSON.stringify(d) !== JSON.stringify(orig), [d, orig])
  useEffect(() => {
    if (!dirty) return
    const f = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f)
  }, [dirty])
  if (!d) return <Page title="Product not found"><Empty icon="box" title="That product does not exist" text="It may have been deleted."><Link className="ad-btn" to="/admin/products">Back to products</Link></Empty></Page>
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }))
  const sizes = d.sizes
  const back = async () => { if (!dirty || (await confirmBox({ title: 'Leave without saving?', text: 'Your changes to this product have not been saved.', yes: 'Leave', no: 'Keep editing', danger: true }))) nav('/admin/products') }

  const validate = () => {
    const e = {}
    if (!d.name.trim()) e.name = 'Give the product a name.'
    const price = Number(d.price)
    if (!(price > 0)) e.price = 'Enter the price in KES.'
    if (d.wasPrice !== '' && d.wasPrice != null && !(Number(d.wasPrice) > price)) e.wasPrice = 'The old price should be higher than the price.'
    const slugv = isNew ? slugify(d.name) : d.slug
    if (!slugv) e.name = 'Use letters or numbers in the name.'
    else if (isNew && list.some((p) => p.slug === slugv)) e.name = 'A product with this name already exists. Make the name different.'
    if (!sizes.length) e.sizes = 'Choose at least one size.'
    if (d.colors.some((c) => !c.label.trim())) e.colors = 'Every colour needs a name.'
    if (!d.colors.length) e.colors = 'Add at least one colour.'
    return { e, slugv }
  }
  const submit = async () => {
    const { e, slugv } = validate()
    setErrs(e)
    if (Object.keys(e).length) { toast(Object.values(e)[0], 'bad'); document.querySelector('.ad-ferr')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return }
    if (d.colors.some((c) => !(c.images || []).length) && !(await confirmBox({ title: 'Save without photos?', text: 'Some colours have no photo, so the shop will show an empty frame for them.', yes: 'Save anyway', no: 'Add photos' }))) return
    const clean = {
      ...d, slug: slugv, name: d.name.trim(), price: Math.round(Number(d.price)), blurb: d.blurb.trim(), badge: d.badge.trim(),
      wasPrice: d.wasPrice === '' || d.wasPrice == null ? undefined : Math.round(Number(d.wasPrice)),
      details: d.details.map((x) => x.trim()).filter(Boolean),
      soldOutSizes: (d.soldOutSizes || []).filter((s) => sizes.includes(s)),
      colors: d.colors.map(({ _fresh, ...c }, i, a) => ({ ...c, label: c.label.trim(), id: c.id || uniqueId(slugify(c.label), a, i), images: (c.images || []).filter(Boolean) })),
    }
    if (clean.wasPrice === undefined) delete clean.wasPrice
    if (!clean.soldOutSizes.length) delete clean.soldOutSizes
    if (!clean.badge) delete clean.badge
    if (isNew) { save([...list, clean]); toast('Product added'); nav('/admin/products/' + slugv, { replace: true }) } else { save(list.map((p) => (p.slug === slug ? clean : p))); toast('Saved'); setD(JSON.parse(JSON.stringify(clean))) }
  }
  const col = (i, c) => set('colors', d.colors.map((x, k) => (k === i ? c : x)))
  const toggleSize = (arr) => { set('sizes', SIZE_OPTIONS.concat(arr.filter((s) => !SIZE_OPTIONS.includes(s))).filter((s) => arr.includes(s))) }
  const main = d.colors.flatMap((c) => c.images || [])[0]
  const frame = isHead(d.type) ? 'wide' : 'tall'
  const live = !isNew && d.status !== 'hidden'
  return (
    <Page title={isNew ? 'Add a product' : d.name || 'Product'} sub={isNew ? 'Fill in the basics, add photos, then save.' : `/p/${d.slug}`} wide actions={<><button className="ad-btn ghost" onClick={back}><AI n="left" s={16} /> Products</button>{live ? <a className="ad-btn ghost" href={'/p/' + d.slug} target="_blank" rel="noreferrer"><AI n="ext" s={15} /> View in shop</a> : null}<button className="ad-btn" onClick={submit} disabled={!dirty && !isNew}>{isNew ? 'Add product' : dirty ? 'Save changes' : 'Saved'}</button></>}>
      <div className="ad-edit">
        <div className="ad-edit-main">
          <Card title="Basics">
            <div className="ad-grid2">
              <Field label="Name" error={errs.name}><Text value={d.name} onChange={(v) => set('name', v)} placeholder="NOX Signature Hoodie" /></Field>
              <Field label="Type" hint={isHead(d.type) ? 'Shown on The Shelf (wide photos, no hanger).' : 'Shown on The Rail (tall photos, on a hanger).'}><Sel value={d.type} onChange={(v) => set('type', v)} options={TYPES} /></Field>
              <Field label="Price (KES)" error={errs.price}><Num value={d.price} onChange={(v) => set('price', v)} placeholder="4200" /></Field>
              <Field label="Old price (KES)" hint="Optional. Shows crossed out next to the price for a sale." error={errs.wasPrice}><Num value={d.wasPrice ?? ''} onChange={(v) => set('wasPrice', v)} /></Field>
            </div>
            <Field label="Label" hint="A small tag on the product. Pick one, write your own, or leave it empty."><Chips multi={false} options={BADGES} value={d.badge ? [d.badge] : []} onChange={(v) => set('badge', d.badge === v ? '' : v)} /><div style={{ marginTop: 10 }}><Text value={BADGES.includes(d.badge) ? '' : d.badge} onChange={(v) => set('badge', v.slice(0, 18))} placeholder="Or write your own, e.g. Eldoret edition" /></div></Field>
            <Field label="Description"><Area rows={4} value={d.blurb} onChange={(v) => set('blurb', v)} placeholder="Fabric, fit and what makes it special. Plain words, no delivery promises." /></Field>
            <Field label="Key details" hint="Short bullet points shown under the description."><StrList value={d.details} onChange={(v) => set('details', v)} placeholder="e.g. Brushed cotton fleece" add="Add a detail" /></Field>
          </Card>
          <Card title="Sizes" sub="Tap to choose which sizes you make.">
            <Chips options={SIZE_OPTIONS} value={sizes} onChange={toggleSize} allowNew placeholder="Custom size" />
            {errs.sizes ? <small className="ad-ferr">{errs.sizes}</small> : null}
            {sizes.length > 1 ? <Field label="Sold out sizes" hint="Tap a size that you have run out of. Customers cannot pick it."><Chips options={sizes} value={(d.soldOutSizes || []).filter((s) => sizes.includes(s))} onChange={(v) => set('soldOutSizes', v)} /></Field> : null}
          </Card>
          <Card title="Colours and photos" sub="Each colour has its own photos. The first photo is the main one." actions={<button className="ad-btn ghost sm" onClick={() => set('colors', [...d.colors, { id: uniqueId('colour', d.colors, -1), label: '', hex: '#888888', images: [], _fresh: true }])}><AI n="plus" s={15} /> Add colour</button>}>
            {errs.colors ? <small className="ad-ferr">{errs.colors}</small> : null}
            {d.colors.map((c, i) => <ColourCard key={i} c={c} i={i} n={d.colors.length} all={d.colors} p={d} onChange={(x) => col(i, x)} onDelete={() => set('colors', d.colors.filter((_, k) => k !== i))} onMove={(dir) => set('colors', move(d.colors, i, dir))} />)}
          </Card>
          <Card title="Availability">
            <Switch on={d.status !== 'hidden'} onChange={(v) => set('status', v ? 'live' : 'hidden')} label="Show in the shop" hint="Turn off to hide it everywhere (rail, shelf, gallery, looks and search) without deleting it." />
            <Switch on={d.inStock !== false} onChange={(v) => set('inStock', v)} label="In stock" hint="Turn off to mark the whole product as sold out." />
          </Card>
        </div>
        <aside className="ad-edit-side">
          <Card title="Preview" sub={frame === 'tall' ? 'Tall frame, hangs on the rail' : 'Wide frame, sits on the shelf'}>
            <div className={'ad-prev ' + frame}>
              {main ? <img src={main} alt="" /> : <span><AI n="image" s={28} w={1.4} />No photo yet</span>}
              {d.badge ? <em>{d.badge}</em> : null}
            </div>
            <div className="ad-prev-m"><b>{d.name || 'Product name'}</b><small>{d.colors[0]?.label || 'Colour'} · {d.price ? kes(d.price) : 'KES —'}{d.wasPrice ? <s> {kes(d.wasPrice)}</s> : null}</small></div>
            <div className="ad-dots">{d.colors.map((c, i) => <i key={i} style={{ background: c.hex }} title={c.label} />)}</div>
          </Card>
          {!isNew ? <Card title="Danger zone"><button className="ad-btn danger ghost" onClick={async () => { if (await confirmBox({ title: `Delete ${d.name}?`, text: 'This removes it from the shop and from any look that uses it.', yes: 'Delete product', danger: true })) { save(list.filter((p) => p.slug !== slug)); const looks = full('looks'); setCollection('looks', looks.map((l) => ({ ...l, items: l.items.filter((i) => i.slug !== slug) }))); toast('Product deleted'); nav('/admin/products', { replace: true }) } }}><AI n="trash" s={16} /> Delete product</button></Card> : null}
        </aside>
      </div>
      <div className="ad-savebar" role="region" aria-label="Save">
        <span>{dirty ? 'You have unsaved changes' : 'No changes'}</span>
        <button className="ad-btn ghost" onClick={() => setD(JSON.parse(JSON.stringify(orig)))} disabled={!dirty}>Discard</button>
        <button className="ad-btn" onClick={submit} disabled={!dirty && !isNew}>{isNew ? 'Add product' : 'Save changes'}</button>
      </div>
    </Page>
  )
}
