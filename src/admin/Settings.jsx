import { useEffect, useRef, useState } from 'react'
import { state as cs, KEYS, full, exportJSON, importAll, resetAll, previousVersion, remoteStatus, useContentVersion } from '../lib/content.js'
import { changeLogin, isLocalToken, mailStatus, sendTestEmail, adminUser, download, downloadCsv } from './adminApi.js'
import { typeLabel } from '../lib/merchTypes.js'
import { AI, Badge, Card, Field, Note, Page, Text, confirmBox, toast } from './ui.jsx'

const today = () => new Date().toISOString().slice(0, 10)
const sumOf = (ov) => {
  const c = (ov && ov.collections) || {}
  return [c.products ? `${c.products.length} products` : null, c.looks ? `${c.looks.length} looks` : null, ...['studio', 'shop', 'info', 'brand', 'settings'].filter((k) => c[k]).map((k) => ({ studio: 'shop words', shop: 'store lines', info: 'delivery and sizes', brand: 'contact details', settings: 'store settings' }[k]))].filter(Boolean).join(', ') || 'nothing'
}
function parseBackup(text) {
  let j
  try { j = JSON.parse(text) } catch { throw new Error('That file is not a NOX Studio backup (it could not be read).') }
  if (!j || typeof j !== 'object' || typeof j.collections !== 'object') throw new Error('That file is not a NOX Studio backup.')
  const cols = {}
  for (const k of KEYS) if (j.collections[k] !== undefined) cols[k] = j.collections[k]
  if (cols.products && (!Array.isArray(cols.products) || cols.products.some((p) => !p || typeof p.slug !== 'string' || typeof p.name !== 'string' || !Array.isArray(p.colors) || !p.colors.length || !Array.isArray(p.sizes)))) throw new Error('The products in that file are not complete, so it was not loaded.')
  if (cols.looks && !Array.isArray(cols.looks)) throw new Error('The looks in that file are not valid.')
  return { v: 1, collections: cols, updatedAt: Date.now() }
}

export function Backup() {
  useContentVersion()
  const file = useRef()
  const [busy, setBusy] = useState(false)
  const live = cs.mode === 'remote' && !isLocalToken()
  const restore = async (ov, label) => {
    if (!(await confirmBox({ title: `Replace the shop with ${label}?`, text: `This loads ${sumOf(ov)} and replaces what you have now. Download a backup first if you might want today's version back.`, yes: 'Replace', danger: true }))) return
    importAll(ov); toast('Restored')
  }
  const onFile = async (e) => {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    try { await restore(parseBackup(await f.text()), 'this backup') } catch (x) { toast(x.message, 'bad') }
  }
  const prev = async () => {
    setBusy(true)
    try {
      const c = await previousVersion()
      if (!c) toast('There is no earlier published version yet.', 'bad'); else await restore(parseBackup(JSON.stringify(c)), 'the previous published version')
    } catch (x) { toast(x.message, 'bad') }
    setBusy(false)
  }
  const sheet = () => downloadCsv(`NOX-Studio-products-${today()}.csv`, [['Name', 'Type', 'Price KES', 'Old price', 'Status', 'In stock', 'Sizes', 'Sold out sizes', 'Colours', 'Photos', 'Link'], ...full('products').map((p) => [p.name, typeLabel[p.type] || p.type, p.price, p.wasPrice || '', p.status === 'hidden' ? 'Hidden' : 'On sale', p.inStock === false ? 'No' : 'Yes', p.sizes.join(' '), (p.soldOutSizes || []).join(' '), p.colors.map((c) => c.label + (c.soldOut ? ' (sold out)' : '')).join('; '), p.colors.reduce((n, c) => n + (c.images || []).length, 0), location.origin + '/p/' + p.slug])])
  return (
    <Page title="Backup & restore" sub="Keep a copy of your whole shop, or move it to another place.">
      <Card title="Download a backup" sub="Products, looks, all text, delivery and sizes, contact details and store settings in one file. Uploaded photos are not inside it (they stay in your photo library).">
        <div className="ad-acts wrap"><button className="ad-btn" onClick={() => download(`NOX-Studio-backup-${today()}.json`, exportJSON(), 'application/json')}><AI n="download" s={16} /> Download backup</button><button className="ad-btn ghost" onClick={sheet}><AI n="list" s={16} /> Products as a spreadsheet</button></div>
      </Card>
      <Card title="Restore" sub="Load a backup file you saved earlier.">
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={onFile} />
        <div className="ad-acts wrap"><button className="ad-btn ghost" onClick={() => file.current.click()}><AI n="upload" s={16} /> Load a backup file</button><button className="ad-btn ghost" onClick={prev} disabled={!live || busy} title={live ? '' : 'Needs connected storage'}><AI n="undo" s={16} /> Go back one published version</button></div>
        {!live ? <p className="ad-hint">Going back a version needs connected storage, because that is where earlier versions are kept.</p> : <p className="ad-hint">Each time you publish, the version before it is kept, so you can step back once.</p>}
      </Card>
      <Card title="Start over" sub="Puts every page back to the text and products that came with the shop.">
        <button className="ad-btn danger ghost" onClick={async () => { if (await confirmBox({ title: 'Reset the whole shop?', text: 'All your product, text and setting changes are removed and the original shop comes back. Your orders and uploaded photos are not touched.', yes: 'Reset everything', danger: true })) { resetAll(); toast('Back to the original shop') } }}><AI n="trash" s={16} /> Reset everything</button>
      </Card>
    </Page>
  )
}

const Step = ({ n, children }) => <li><i>{n}</i><span>{children}</span></li>

export function Settings({ onLogout }) {
  useContentVersion()
  const live = cs.mode === 'remote' && !isLocalToken()
  const [f, setF] = useState({ cu: adminUser() || '', cp: '', nu: '', np: '', np2: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [mail, setMail] = useState(undefined)
  const [mailBusy, setMailBusy] = useState(false)
  const [probe, setProbe] = useState(null)
  useEffect(() => { mailStatus().then(setMail); remoteStatus().then(setProbe) }, [])
  useEffect(() => { const h = location.hash.slice(1); if (h) setTimeout(() => document.getElementById(h)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 80) }, [])
  const change = async (e) => {
    e.preventDefault(); setErr('')
    if (f.np !== f.np2) return setErr('The two new passwords are not the same.')
    setBusy(true)
    try { await changeLogin({ currentUser: f.cu, currentPassword: f.cp, newUser: f.nu || f.cu, newPassword: f.np }); toast('Login changed'); setF({ cu: f.nu || f.cu, cp: '', nu: '', np: '', np2: '' }) } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  const test = async () => {
    setMailBusy(true)
    try { const r = await sendTestEmail(); r.ok ? toast('Test email sent to ' + r.to) : toast(r.error || 'The test email failed', 'bad') } catch { toast('The test email failed', 'bad') }
    setMailBusy(false)
  }
  return (
    <Page title="Settings & login" sub="Your login, storage and email.">
      <Card title="Storage" className="ad-anchor" sub="Where your edits, orders and uploaded photos are kept.">
        <div id="connect" />
        <p className="ad-row"><Badge kind={live ? 'ok' : 'warn'}>{live ? 'Connected' : 'Not connected'}</Badge><span className="ad-mu">{live ? 'Edits go live for every customer, and every order arrives in Orders.' : probe && probe.available && !probe.configured ? 'The server is running but no database is attached.' : 'Edits stay in this browser and customers do not see them.'}</span></p>
        {!live ? (
          <>
            <p className="ad-p">The shop needs a small database to publish changes, receive orders and host photos. It is free to start:</p>
            <ol className="ad-steps">
              <Step n="1">Open your project on <b>Vercel</b> and go to <b>Storage</b>.</Step>
              <Step n="2">Create an <b>Upstash for Redis</b> database (the free plan is enough) and connect it to this shop project.</Step>
              <Step n="3">Vercel adds <code>KV_REST_API_URL</code> and <code>KV_REST_API_TOKEN</code> for you. <b>Redeploy</b> the project once.</Step>
              <Step n="4">Open this admin again and sign in. The badge above turns green. You will be asked to choose your own login the first time.</Step>
            </ol>
            <Note>Use a database of its own for the shop. Sharing one with another project shares nothing by mistake, because every shop key starts with <code>studio:</code>, but a separate one is the cleanest.</Note>
          </>
        ) : null}
      </Card>
      <Card title="Your login" className="ad-anchor">
        <div id="login" />
        <form onSubmit={change} className="ad-form">
          <div className="ad-grid2"><Field label="Current username"><Text value={f.cu} onChange={(v) => setF({ ...f, cu: v })} autoComplete="username" autoCapitalize="none" /></Field><Field label="Current password"><Text type="password" value={f.cp} onChange={(v) => setF({ ...f, cp: v })} autoComplete="current-password" /></Field></div>
          <div className="ad-grid2"><Field label="New username" hint="Leave empty to keep the same"><Text value={f.nu} onChange={(v) => setF({ ...f, nu: v })} autoComplete="off" autoCapitalize="none" /></Field><span /></div>
          <div className="ad-grid2"><Field label="New password" hint="6 or more characters"><Text type="password" value={f.np} onChange={(v) => setF({ ...f, np: v })} autoComplete="new-password" /></Field><Field label="New password again"><Text type="password" value={f.np2} onChange={(v) => setF({ ...f, np2: v })} autoComplete="new-password" /></Field></div>
          {err ? <p className="ad-err" role="alert">{err}</p> : null}
          <div className="ad-acts"><button className="ad-btn" disabled={busy || !f.cp || !f.np}>{busy ? 'Saving…' : 'Change login'}</button></div>
        </form>
        {!live ? <p className="ad-hint">Without storage connected this login only locks the admin screen in this browser. It is not real security. Connect storage for a proper server-checked login.</p> : null}
      </Card>
      <Card title="Order emails" className="ad-anchor" sub="Each order is also emailed to you, with its PDF attached.">
        <div id="mail" />
        {!live ? <p className="ad-mu">Connect storage first.</p> : mail === undefined ? <p className="ad-mu">Checking…</p> : mail && mail.emailConfigured ? (
          <><p className="ad-row"><Badge kind="ok">On</Badge><span className="ad-mu">Orders are emailed to <b>{mail.to}</b>.</span></p><button className="ad-btn ghost sm" onClick={test} disabled={mailBusy}><AI n="send" s={15} /> {mailBusy ? 'Sending…' : 'Send a test email'}</button></>
        ) : (
          <><p className="ad-row"><Badge kind="warn">Off</Badge><span className="ad-mu">No email service is connected, so orders reach you on WhatsApp and in Orders only.</span></p>
            <ol className="ad-steps"><Step n="1">Make a free account at <b>resend.com</b> and create an API key.</Step><Step n="2">In Vercel, add <code>RESEND_API_KEY</code>. Optional: <code>MAIL_TO</code> (where orders go) and <code>MAIL_FROM</code> (a sender on a domain you verified).</Step><Step n="3">Redeploy, then press the test button here.</Step></ol></>
        )}
      </Card>
      <Card title="The app"><p className="ad-p">Customers are offered the shop as an app on their home screen. Open the shop with <code>?install=1</code> to preview the pop-up, or change it under Store settings.</p><div className="ad-acts wrap"><a className="ad-btn ghost sm" href="/?install=1" target="_blank" rel="noreferrer"><AI n="ext" s={15} /> Preview the install pop-up</a></div></Card>
      <Card title="Sign out"><button className="ad-btn ghost" onClick={onLogout}><AI n="out" s={16} /> Sign out of this device</button></Card>
    </Page>
  )
}
