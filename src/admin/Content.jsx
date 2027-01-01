import { useState } from 'react'
import { Link } from 'react-router-dom'
import { full, setCollection, resetCollection, isModified, useContentVersion, defaults } from '../lib/content.js'
import { thumb } from '../lib/merchTypes.js'
import { AI, Area, Card, Chips, Empty, Field, Mover, Num, Page, QAList, Sel, StrList, Switch, Text, Note, confirmBox, kes, move, slugify, toast } from './ui.jsx'
import { waNumber } from './adminApi.js'

// edit one collection live: every keystroke is saved (and published when storage is connected)
function useColl(key) {
  useContentVersion()
  const v = full(key)
  const set = (patch) => setCollection(key, { ...v, ...patch })
  return [v, set]
}
const ResetBtn = ({ keys, label = 'Reset to the original' }) => {
  const any = keys.some(isModified)
  return <button className="ad-btn ghost sm" disabled={!any} onClick={async () => { if (await confirmBox({ title: 'Reset this page?', text: 'Everything you changed on this page goes back to the text that came with the shop.', yes: 'Reset', danger: true })) { keys.forEach(resetCollection); toast('Back to the original') } }}><AI n="undo" s={15} /> {label}</button>
}

// ───────────── Looks ─────────────
export function Looks() {
  useContentVersion()
  const looks = full('looks'), products = full('products')
  const save = (l) => setCollection('looks', l)
  const upd = (i, patch) => save(looks.map((l, k) => (k === i ? { ...l, ...patch } : l)))
  const addLook = () => {
    let id = 'new-look', n = 2
    while (looks.some((l) => l.id === id)) id = `new-look-${n++}`
    save([...looks, { id, name: 'New look', tag: '', note: '', items: products.slice(0, 2).map((p) => ({ slug: p.slug, color: p.colors[0]?.id })) }])
  }
  const img = (it) => { const p = products.find((x) => x.slug === it.slug); const c = p?.colors.find((x) => x.id === it.color) || p?.colors[0]; return c?.images?.[0] }
  return (
    <Page title="Looks" sub="Outfits made from your products. They appear in the first scene of the shop, with a one-tap 'take the whole look'." wide actions={<><button className="ad-btn" onClick={addLook}><AI n="plus" s={16} /> Add look</button><ResetBtn keys={['looks']} /></>}>
      {looks.length === 0 ? <Empty icon="looks" title="No looks yet" text="Build an outfit from two or three pieces."><button className="ad-btn" onClick={addLook}>Add look</button></Empty> : (
        <div className="ad-looks">
          {looks.map((l, i) => (
            <Card key={l.id + i} className="ad-look" title={l.name || 'Look'} actions={<Mover i={i} n={looks.length} onMove={(d) => save(move(looks, i, d))} onDel={async () => { if (await confirmBox({ title: `Delete ${l.name}?`, text: 'This look disappears from the shop.', yes: 'Delete look', danger: true })) save(looks.filter((_, k) => k !== i)) }} />}>
              <div className="ad-thumbs">{l.items.map((it, k) => <span className="ad-th lg" key={k}>{img(it) ? <img src={thumb(img(it))} alt="" loading="lazy" decoding="async" /> : <AI n="image" s={18} w={1.4} />}</span>)}</div>
              <div className="ad-grid2">
                <Field label="Name"><Text value={l.name} onChange={(v) => upd(i, { name: v })} /></Field>
                <Field label="Short tag" hint="e.g. Late-night builds"><Text value={l.tag} onChange={(v) => upd(i, { tag: v })} /></Field>
              </div>
              <Field label="One line about it"><Text value={l.note} onChange={(v) => upd(i, { note: v })} /></Field>
              <span className="ad-lbl">Pieces in this look</span>
              {l.items.map((it, k) => {
                const p = products.find((x) => x.slug === it.slug)
                return (
                  <div className="ad-li piece" key={k}>
                    <Sel value={it.slug} onChange={(v) => { const np = products.find((x) => x.slug === v); upd(i, { items: l.items.map((y, j) => (j === k ? { slug: v, color: np?.colors[0]?.id } : y)) }) }} options={[...(p ? [] : [[it.slug, it.slug + ' (missing)']]), ...products.map((x) => [x.slug, x.name + (x.status === 'hidden' ? ' (hidden)' : '')])]} aria-label="Product" />
                    <Sel value={it.color} onChange={(v) => upd(i, { items: l.items.map((y, j) => (j === k ? { ...y, color: v } : y)) })} options={(p?.colors || []).map((c) => [c.id, c.label])} aria-label="Colour" />
                    <Mover i={k} n={l.items.length} onMove={(d) => upd(i, { items: move(l.items, k, d) })} onDel={l.items.length > 1 ? () => upd(i, { items: l.items.filter((_, j) => j !== k) }) : null} />
                  </div>
                )
              })}
              <button className="ad-btn ghost sm" disabled={l.items.length >= 5} onClick={() => upd(i, { items: [...l.items, { slug: products[0]?.slug, color: products[0]?.colors[0]?.id }] })}><AI n="plus" s={15} /> Add a piece</button>
              {l.items.length < 2 ? <p className="ad-hint">Looks work best with two or more pieces.</p> : null}
            </Card>
          ))}
        </div>
      )}
    </Page>
  )
}

// ───────────── Shop words ─────────────
export function Words() {
  const [s, set] = useColl('studio')
  const T = (k, label, hint) => <Field label={label} hint={hint}><Text value={s[k]} onChange={(v) => set({ [k]: v })} /></Field>
  return (
    <Page title="Shop words" sub="The headings and lines customers read as they move around the shop." actions={<ResetBtn keys={['studio']} />}>
      <Card title="Opening screen"><div className="ad-grid2">{T('brand', 'Shop name', 'Top left of every screen')}{T('introLine', 'Welcome line')}</div>{T('introHint', 'Hint under it')}</Card>
      <Card title="Try the Look"><div className="ad-grid2">{T('lookTitle', 'Heading')}{T('lookLede', 'Line under it')}</div></Card>
      <Card title="The Rail (clothing)"><div className="ad-grid2">{T('railTitle', 'Heading')}{T('railLede', 'Line under it')}</div></Card>
      <Card title="The Shelf (caps, hats, beanies)"><div className="ad-grid2">{T('shelfTitle', 'Heading')}{T('shelfLede', 'Line under it')}</div></Card>
      <Card title="The Gallery">{T('galleryTitle', 'Heading')}</Card>
      <Card title="Scrolling line" sub="The short messages that drift across the bottom of the shop."><StrList value={s.ticker || []} onChange={(v) => set({ ticker: v })} placeholder="e.g. Delivery across Kenya" add="Add a message" /></Card>
    </Page>
  )
}

// ───────────── Delivery, sizes and questions ─────────────
export function InfoPage() {
  const [s, set] = useColl('info')
  const sizes = s.sizes || []
  const row = (i, patch) => set({ sizes: sizes.map((r, k) => (k === i ? { ...r, ...patch } : r)) })
  return (
    <Page title="Delivery, sizes & questions" sub="The Info page. Write only what is true: do not promise prices or delivery times you cannot keep." actions={<ResetBtn keys={['info']} />}>
      <Card title="Top of the page"><Field label="Heading"><Text value={s.title} onChange={(v) => set({ title: v })} /></Field><Field label="Line under it"><Area rows={2} value={s.lede} onChange={(v) => set({ lede: v })} /></Field></Card>
      <Card title="Delivery" sub="Question and answer pairs."><QAList value={s.delivery} onChange={(v) => set({ delivery: v })} add="Add a delivery question" /></Card>
      <Card title="Payment"><QAList value={s.payment} onChange={(v) => set({ payment: v })} add="Add a payment question" /></Card>
      <Card title="Returns and changes"><QAList value={s.returns} onChange={(v) => set({ returns: v })} add="Add a returns question" /></Card>
      <Card title="Size guide" sub="Measurements laid flat, in centimetres. Replace these with your real garment measurements.">
        <Note kind="warn">The numbers that came with the shop are placeholders. Measure your own pieces and enter them here.</Note>
        <div className="ad-sizes">
          <div className="ad-sz head"><span>Size</span><span>Chest</span><span>Length</span><span>Sleeve</span><span /></div>
          {sizes.map((r, i) => (
            <div className="ad-sz" key={i}>
              <Text value={r.size} onChange={(v) => row(i, { size: v })} aria-label="Size" /><Text value={r.chest} onChange={(v) => row(i, { chest: v })} inputMode="decimal" aria-label="Chest" /><Text value={r.length} onChange={(v) => row(i, { length: v })} inputMode="decimal" aria-label="Length" /><Text value={r.sleeve} onChange={(v) => row(i, { sleeve: v })} inputMode="decimal" aria-label="Sleeve" />
              <Mover i={i} n={sizes.length} onMove={(d) => set({ sizes: move(sizes, i, d) })} onDel={() => set({ sizes: sizes.filter((_, k) => k !== i) })} />
            </div>
          ))}
        </div>
        <button className="ad-btn ghost sm" onClick={() => set({ sizes: [...sizes, { size: '', chest: '', length: '', sleeve: '' }] })}><AI n="plus" s={15} /> Add a size</button>
        <Field label="Note under the table"><Area rows={3} value={s.sizeNote} onChange={(v) => set({ sizeNote: v })} /></Field>
        <Field label="Note about caps, hats and beanies"><Text value={s.headNote} onChange={(v) => set({ headNote: v })} /></Field>
      </Card>
      <Card title="Care"><StrList value={s.care || []} onChange={(v) => set({ care: v })} area placeholder="e.g. Wash inside out, in cool water." add="Add a care tip" /></Card>
      <Card title="Common questions"><QAList value={s.faq} onChange={(v) => set({ faq: v })} add="Add a question" /></Card>
    </Page>
  )
}

// ───────────── Store settings ─────────────
export function StorePage() {
  const [st, setSt] = useColl('settings')
  const [sh, setSh] = useColl('shop')
  return (
    <Page title="Store settings" sub="How the shop behaves. Changes go live as you make them." actions={<ResetBtn keys={['settings', 'shop']} />}>
      <Card title="Orders">
        <Switch on={st.storeOpen !== false} onChange={(v) => setSt({ storeOpen: v })} label="Taking orders" hint="Turn off when you are away or sold out. People can still look around, but the Place order button is replaced by your message." />
        {st.storeOpen === false ? <Field label="Message shown when orders are paused"><Area rows={3} value={st.pausedMessage} onChange={(v) => setSt({ pausedMessage: v })} /></Field> : null}
        <Field label="WhatsApp opening line" hint="Typed into the chat when a customer sends their order PDF. {id} becomes the order number."><Text value={st.waGreeting} onChange={(v) => setSt({ waGreeting: v })} /></Field>
        <Field label="Hint in the order note box"><Text value={st.orderNoteHint} onChange={(v) => setSt({ orderNoteHint: v })} /></Field>
        <Field label="Delivery line" hint="Shown near the bag and on products."><Text value={sh.deliveryNote} onChange={(v) => setSh({ deliveryNote: v })} /></Field>
      </Card>
      <Card title="Bundle offer" sub="Customers who add a hoodie, a tee and a cap together get a saving.">
        <div className="ad-grid3">
          <Field label="Discount (%)" hint="0 turns the offer off"><Num value={sh.bundleDiscount} onChange={(v) => setSh({ bundleDiscount: Math.min(60, Math.max(0, v || 0)) })} /></Field>
          <Field label="Offer heading"><Text value={sh.bundleTitle} onChange={(v) => setSh({ bundleTitle: v })} /></Field>
          <Field label="Offer line"><Text value={sh.bundleNote} onChange={(v) => setSh({ bundleNote: v })} /></Field>
        </div>
      </Card>
      <Card title="Announcement bar" sub="A slim line across the top of the shop, for a sale, a holiday or news.">
        <Switch on={!!st.announcementOn} onChange={(v) => setSt({ announcementOn: v })} label="Show the announcement" />
        <Field label="Message"><Text value={st.announcement} onChange={(v) => setSt({ announcement: v })} placeholder="Free engraving this week…" maxLength={120} /></Field>
        <div className="ad-grid2"><Field label="Link (optional)" hint="https://… or /info"><Text value={st.announcementLink} onChange={(v) => setSt({ announcementLink: v })} autoCapitalize="none" /></Field><Field label="Link label"><Text value={st.announcementLinkLabel} onChange={(v) => setSt({ announcementLinkLabel: v })} /></Field></div>
        {st.announcement ? <div className="ad-annprev"><span>{st.announcement}</span>{st.announcementLink ? <u>{st.announcementLinkLabel || 'Details'}</u> : null}</div> : null}
      </Card>
      <Card title="Install pop-up" sub="Offers customers the shop as an app on their home screen. It shows on every kind of phone, tablet and computer with the right steps.">
        <Switch on={st.installPopup !== false} onChange={(v) => setSt({ installPopup: v })} label="Show the install pop-up" hint="The Install button in the menu is always there either way." />
        <div className="ad-grid2"><Field label="Title"><Text value={st.installTitle} onChange={(v) => setSt({ installTitle: v })} /></Field><Field label="Show after (seconds)"><Num value={st.installDelay} min={2} onChange={(v) => setSt({ installDelay: Math.min(60, Math.max(2, v || 6)) })} /></Field></div>
        <Field label="Text"><Text value={st.installText} onChange={(v) => setSt({ installText: v })} /></Field>
        <a className="ad-btn ghost sm" href="/?install=1" target="_blank" rel="noreferrer"><AI n="ext" s={15} /> Preview the pop-up</a>
      </Card>
      <Card title="Search engines and link previews">
        <Field label="Short description of the shop" hint={`${(st.seoDescription || '').length} characters. Around 150 reads best in Google.`}><Area rows={3} value={st.seoDescription} onChange={(v) => setSt({ seoDescription: v })} /></Field>
      </Card>
    </Page>
  )
}

// ───────────── Contact and brand ─────────────
export function BrandPage() {
  const [b, set] = useColl('brand')
  const wa = waNumber(b.whatsapp)
  return (
    <Page title="Contact & brand" sub="Printed on every order PDF and used for the WhatsApp and email links." actions={<ResetBtn keys={['brand']} />}>
      <Card title="Who you are">
        <div className="ad-grid2">
          <Field label="Business name" hint="On order PDFs"><Text value={b.name} onChange={(v) => set({ name: v })} /></Field>
          <Field label="Shop name"><Text value={b.studioName} onChange={(v) => set({ studioName: v })} /></Field>
        </div>
        <Field label="Developer credit line" hint="Shown at the bottom of the Info page and in the menu."><Text value={b.devCredit} onChange={(v) => set({ devCredit: v })} /></Field>
      </Card>
      <Card title="How customers reach you">
        <div className="ad-grid2">
          <Field label="Phone (as printed)"><Text value={b.phone} onChange={(v) => set({ phone: v })} inputMode="tel" /></Field>
          <Field label="WhatsApp number" hint={wa ? `Opens wa.me/${wa}` : 'Digits with country code, e.g. 254789716065'}><Text value={b.whatsapp} onChange={(v) => set({ whatsapp: v.replace(/[^\d]/g, '') })} inputMode="numeric" /></Field>
          <Field label="Email" hint="Order emails go to the address set in your hosting (MAIL_TO), else to this one."><Text value={b.email} onChange={(v) => set({ email: v })} inputMode="email" autoCapitalize="none" /></Field>
          <Field label="Location"><Text value={b.location} onChange={(v) => set({ location: v })} /></Field>
        </div>
        {wa ? <a className="ad-btn ghost sm" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer"><AI n="wa" s={15} /> Test the WhatsApp link</a> : <Note kind="warn">Add a WhatsApp number so customers can send you their orders.</Note>}
      </Card>
      <Card title="Your website"><Field label="Website address" hint="Used by the 'NOX Digital' link and the 'Start a project' button. Include https://"><Text value={b.siteUrl} onChange={(v) => set({ siteUrl: v })} autoCapitalize="none" /></Field></Card>
    </Page>
  )
}
