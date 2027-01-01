// "Get NOX Studio as an app" for every device:
//  - InstallButton: always in the top bar until the app is installed
//  - InstallCard:   the pop-up (timing, wording and on/off come from the admin's Store settings)
//  - InstallSheet:  the guide, tailored to the device in use, with Install now / Copy link where they apply
import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon.jsx'
import { FAMILIES, copyShopLink, dismissedRecently, leaveAppSteps, snoozeInstall, stepsFor, useInstall } from '../lib/pwa.js'
import { settings } from '../settings.js'

/** One tap: the browser's own prompt when it gave us one, otherwise the guide for this device. */
async function startInstall(i, openGuide) {
  if (i.canPrompt) { const r = await i.prompt(); if (r !== 'unavailable') return r }
  openGuide()
  return 'guide'
}

export function InstallButton({ onGuide }) {
  const i = useInstall()
  if (i.hide) return null
  return (
    <button type="button" className="st-install" onClick={() => startInstall(i, onGuide)} aria-label="Install the NOX Studio app">
      <Icon name="download" size={16} stroke={1.9} />
      <span>Install app</span>
    </button>
  )
}

export function InstallMenuItem({ onGuide }) {
  const i = useInstall()
  if (i.hide) return null
  return <button type="button" role="menuitem" className="st-menu-btn" onClick={() => startInstall(i, onGuide)}><Icon name="download" size={17} /> Install the app</button>
}

export function InstallCard({ onGuide, intro, force }) {
  const i = useInstall()
  const [ready, setReady] = useState(false)
  const [gone, setGone] = useState(false)
  const delay = force ? 0.6 : Math.min(60, Math.max(2, Number(settings.installDelay) || 6))
  useEffect(() => {
    if (intro) return
    const t = setTimeout(() => setReady(true), delay * 1000)
    return () => clearTimeout(t)
  }, [intro, delay])
  const off = !force && (settings.installPopup === false || i.hide || dismissedRecently())
  if (off || gone || !ready || (i.standalone && !force)) return null
  const close = () => { snoozeInstall(); setGone(true) }
  const native = i.canPrompt
  const title = String(settings.installTitle || '').trim() || 'Get NOX Studio as an app'
  const text = String(settings.installText || '').trim() || 'Opens straight to the merch, full screen, one tap from your home screen.'
  return (
    <aside className="st-icard" role="dialog" aria-label={title}>
      <img src="/icons/icon-192.png" alt="" width="56" height="56" decoding="async" />
      <div>
        <b>{title}</b>
        <p>{text}</p>
        <div className="st-icard-go">
          <button type="button" className="st-ibtn" onClick={async () => { const r = await startInstall(i, onGuide); if (r === 'accepted' || r === 'guide') { snoozeInstall(); setGone(true) } }}>{native ? 'Install' : 'Show me how'}</button>
          <button type="button" className="st-igho" onClick={close}>Not now</button>
        </div>
      </div>
      <button type="button" className="st-iclose" onClick={close} aria-label="Close"><Icon name="close" size={16} /></button>
    </aside>
  )
}

const G = {
  share: <path d="M12 15V3M8 7l4-4 4 4M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1" />,
  plus: <><rect x="4" y="4" width="16" height="16" rx="3.5" /><path d="M12 8.5v7M8.5 12h7" /></>,
  dots: <><circle cx="12" cy="5" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="19" r="1.3" fill="currentColor" /></>,
  lines: <path d="M4 7h16M4 12h16M4 17h16" />,
  install: <><rect x="3" y="4" width="18" height="13" rx="2.5" /><path d="M12 7.5v5.5M9.5 10.800l2.500 2.500 2.500-2.500M8 21h8" /></>,
}
const Glyph = ({ k }) => <span className="st-glyph"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{G[k]}</svg></span>
const Part = ({ p }) => (typeof p === 'string' ? p : p.b ? <b>{p.b}</b> : p.g ? <Glyph k={p.g} /> : null)

export function InstallSheet({ open, onClose }) {
  const i = useInstall()
  const { env } = i
  const [fam, setFam] = useState(env.family)
  const [copied, setCopied] = useState(false)
  const box = useRef()
  useEffect(() => { if (open) { setFam(env.family); setCopied(false) } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    const prev = document.activeElement
    setTimeout(() => box.current?.querySelector('button.st-ibtn, button')?.focus?.(), 60)
    return () => { window.removeEventListener('keydown', esc); prev?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  const stuck = !!env.inApp || !!env.unsupported
  const plan = env.inApp ? leaveAppSteps(env) : stepsFor(fam, env)
  const copy = async () => { const ok = await copyShopLink(); setCopied(ok ? 'yes' : 'no'); setTimeout(() => setCopied(false), 2400) }
  const title = fam === 'desktop' && !env.inApp ? 'Install NOX Studio on your computer' : 'Add NOX Studio to your home screen'
  return (
    <div className="st-isheet" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="st-isheet-box" ref={box} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="st-iclose" onClick={onClose} aria-label="Close"><Icon name="close" size={16} /></button>
        <img src="/icons/icon-192.png" alt="" width="72" height="72" decoding="async" />
        <h3>{env.inApp ? 'Open NOX Studio in your browser' : title}</h3>
        {i.canPrompt ? (
          <>
            <p>One tap and it is on your {env.family === 'desktop' ? 'computer' : 'home screen'}.</p>
            <button type="button" className="st-ibtn wide" onClick={async () => { const r = await i.prompt(); if (r === 'accepted') onClose() }}>Install now</button>
          </>
        ) : (
          <>
            {!env.inApp ? (
              <div className="st-itabs" role="tablist" aria-label="Your device">
                {FAMILIES.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={fam === k} className={fam === k ? 'on' : ''} onClick={() => setFam(k)}>{l}</button>)}
              </div>
            ) : null}
            <p className="st-ilead">{plan.lead}</p>
            <ol>
              {plan.steps.map((s, n) => <li key={n}><span className="n">{n + 1}</span><span>{s.map((p, k) => <Part key={k} p={p} />)}</span></li>)}
            </ol>
            {plan.tip ? <p className="st-itip">{plan.tip}</p> : null}
            {(stuck || fam !== env.family) ? <button type="button" className="st-ibtn wide ghost" onClick={copy}>{copied === 'yes' ? 'Link copied' : copied === 'no' ? 'Press and hold the address bar to copy' : 'Copy link'}</button> : null}
          </>
        )}
        <button type="button" className={'st-ibtn wide' + (i.canPrompt ? ' ghost' : '')} onClick={onClose}>{i.canPrompt ? 'Not now' : 'Got it'}</button>
      </div>
    </div>
  )
}
