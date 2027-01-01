// NOX Studio is an installable app on its own, and the offer reaches every visitor on every device.
//  - Chrome / Edge / Brave / Opera / Samsung Internet hand us a real install prompt: one tap, done.
//  - Everywhere else (iPhone, iPad, Safari on Mac, Android browsers that hold the prompt back) we show the exact steps for that device.
//  - Browsers that cannot install at all (in-app browsers such as Instagram or Facebook, Firefox on a computer) are told how to open the page in one that can.
import { useEffect, useState } from 'react'
import { ls } from './store.js'

let deferred = null
let installed = false
const subs = new Set()
const emit = () => subs.forEach((f) => f())

const APPS = [
  [/Messenger/, 'Messenger'], [/Instagram/, 'Instagram'], [/FBAN|FBAV|FB_IAB|FBIOS/, 'Facebook'], [/TikTok|musical_ly|Bytedance/i, 'TikTok'],
  [/Snapchat/, 'Snapchat'], [/Twitter/, 'X'], [/LinkedInApp/, 'LinkedIn'], [/Pinterest/, 'Pinterest'], [/MicroMessenger/, 'WeChat'],
  [/Line\//, 'LINE'], [/KAKAOTALK/i, 'KakaoTalk'], [/GSA\//, 'the Google app'], [/WhatsApp/, 'WhatsApp'], [/Telegram/, 'Telegram'],
]

/** Works out what the visitor is using from the browser's own description. Pure, so it can be tested with any user-agent string. */
export function detect(ua = '', platform = '', touch = 0) {
  const U = String(ua || '')
  const ipadOS = platform === 'MacIntel' && touch > 1
  const ios = /iPhone|iPod|iPad/.test(U) || ipadOS
  const ipad = /iPad/.test(U) || ipadOS
  const android = /Android/i.test(U)
  const family = ios ? 'ios' : android ? 'android' : 'desktop'
  const os = ios ? 'ios' : android ? 'android' : /Macintosh|Mac OS X/.test(U) ? 'mac' : /Windows/.test(U) ? 'windows' : /CrOS/.test(U) ? 'chromeos' : 'linux'
  const browser = /EdgA|EdgiOS|Edg\//.test(U) ? 'edge' : /OPR\/|OPT\/|Opera/.test(U) ? 'opera' : /SamsungBrowser/.test(U) ? 'samsung' : /FxiOS|Firefox\//.test(U) ? 'firefox' : /CriOS|Chrome\//.test(U) ? 'chrome' : /Safari\//.test(U) ? 'safari' : 'other'
  let inApp = null
  for (const [re, name] of APPS) if (re.test(U)) { inApp = name; break }
  if (!inApp && android && /; wv\)/.test(U)) inApp = 'this app'
  if (!inApp && ios && !/Safari\//.test(U) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(U)) inApp = 'this app'
  const iosV = (U.match(/OS (\d+)[_.](\d+)/) || []).slice(1).map(Number)
  const safariV = Number((U.match(/Version\/(\d+)/) || [])[1]) || 0
  let unsupported = null
  if (!inApp) {
    if (family === 'desktop' && browser === 'firefox') unsupported = 'firefox'
    else if (family === 'desktop' && browser === 'safari' && safariV && safariV < 17) unsupported = 'safari-old'
    else if (ios && browser !== 'safari' && iosV.length && (iosV[0] < 16 || (iosV[0] === 16 && iosV[1] < 4))) unsupported = 'ios-old'
  }
  return { os, family, browser, ipad, inApp, unsupported, phone: family !== 'desktop' && !ipad }
}

const snapshot = () => {
  try { return detect(navigator.userAgent, navigator.platform, navigator.maxTouchPoints) } catch { return detect('') }
}

export const isStandalone = () => {
  try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true } catch { return false }
}

export const INSTALLED_KEY = 'nox-studio-installed'
export const wasInstalledHere = () => ls.getItem(INSTALLED_KEY) === '1'

export function initPwa() {
  if (typeof window === 'undefined' || initPwa.done) return
  initPwa.done = true
  installed = isStandalone()
  if (installed) ls.setItem(INSTALLED_KEY, '1')
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; ls.removeItem(INSTALLED_KEY); emit() }) // the browser only offers it when the app is not installed
  window.addEventListener('appinstalled', () => { installed = true; deferred = null; ls.setItem(INSTALLED_KEY, '1'); emit() })
  try { matchMedia('(display-mode: standalone)').addEventListener('change', () => { installed = isStandalone(); emit() }) } catch { /* ignore */ }
}

export const DISMISS_KEY = 'nox-studio-install-no'
export const dismissedRecently = (days = 7) => { const t = Number(ls.getItem(DISMISS_KEY) || 0); return !!t && Date.now() - t < days * 864e5 }
export const snoozeInstall = () => { ls.setItem(DISMISS_KEY, String(Date.now())); emit() }
export const dismissInstall = snoozeInstall

export async function promptInstall() {
  if (!deferred) return 'unavailable'
  try {
    deferred.prompt()
    const r = await deferred.userChoice
    deferred = null; emit()
    if (r && r.outcome === 'accepted') { ls.setItem(INSTALLED_KEY, '1'); return 'accepted' }
    return 'dismissed'
  } catch { return 'unavailable' }
}

/** Copies the shop address. Falls back to the old method on browsers without the clipboard API. */
export async function copyShopLink() {
  const url = location.origin + '/'
  try { await navigator.clipboard.writeText(url); return true } catch { /* try the fallback */ }
  try {
    const t = document.createElement('textarea')
    t.value = url; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
    document.body.appendChild(t); t.select(); t.setSelectionRange(0, 999)
    const ok = document.execCommand('copy'); t.remove(); return ok
  } catch { return false }
}

// ── the steps ────────────────────────────────────────────────
// A step is a list of parts: plain text, {b:'bold'} or {g:'glyph'} (a small drawing of the button to look for).
const T = (...p) => p
export const FAMILIES = [['ios', 'iPhone & iPad'], ['android', 'Android'], ['desktop', 'Computer']]

/** The steps for one family of device. `env` decides which browser's wording is used when it belongs to that family. */
export function stepsFor(family, env) {
  const mine = env.family === family ? env.browser : null
  if (family === 'ios') {
    if (env.unsupported === 'ios-old') return { lead: 'This browser cannot add apps on your version of iOS.', steps: [T('Open this page in ', { b: 'Safari' }, '. Tap ', { b: 'Copy link' }, ' below and paste it in Safari\'s address bar.'), T('Then tap ', { b: 'Share' }, ' ', { g: 'share' }, ', choose ', { b: 'Add to Home Screen' }, ' and tap ', { b: 'Add' }, '.')] }
    if (mine && mine !== 'safari') return {
      lead: 'On iPhone and iPad every browser can add apps to the Home Screen.',
      steps: [T('Tap the ', { b: 'Share' }, ' button ', { g: 'share' }, ' in the address bar or the browser menu.'), T('Scroll down and choose ', { b: 'Add to Home Screen' }, ' ', { g: 'plus' }, '.'), T('Tap ', { b: 'Add' }, '. NOX Studio appears with its own icon.')],
      tip: 'Cannot see it? Open this page in Safari and try again.',
    }
    return {
      lead: 'It takes about ten seconds and works like any other app on your phone.',
      steps: [env.ipad ? T('Tap the ', { b: 'Share' }, ' button ', { g: 'share' }, ' at the top of Safari, next to the address.') : T('Tap the ', { b: 'Share' }, ' button ', { g: 'share' }, ' in Safari\'s toolbar (if you only see ', { b: '•••' }, ', tap it and choose Share).'), T('Scroll down and choose ', { b: 'Add to Home Screen' }, ' ', { g: 'plus' }, '.'), T('Tap ', { b: 'Add' }, '. NOX Studio appears with its own icon.')],
    }
  }
  if (family === 'android') {
    const b = mine || 'chrome'
    if (b === 'samsung') return { lead: 'In Samsung Internet:', steps: [T('Tap the menu ', { g: 'lines' }, ' at the bottom right.'), T('Choose ', { b: 'Add page to' }, ', then ', { b: 'Home screen' }, '. (Some versions show an install icon ', { g: 'install' }, ' in the address bar. Tap that instead.)'), T('Tap ', { b: 'Add' }, '.')] }
    if (b === 'firefox') return { lead: 'In Firefox:', steps: [T('Tap the menu ', { g: 'dots' }, ' at the top or bottom right.'), T('Tap ', { b: 'Install' }, '.'), T('Tap ', { b: 'Add' }, ' to put it on your home screen.')] }
    if (b === 'edge') return { lead: 'In Edge:', steps: [T('Tap the menu ', { g: 'dots' }, ' at the bottom.'), T('Choose ', { b: 'Add to phone' }, ' (or Add to Home screen).'), T('Tap ', { b: 'Install' }, ' or ', { b: 'Add' }, '.')] }
    return { lead: b === 'chrome' ? 'In Chrome:' : 'In your browser:', steps: [T('Tap the menu ', { g: 'dots' }, ' at the top right.'), T('Choose ', { b: 'Install app' }, ' (on some phones it says ', { b: 'Add to Home screen' }, ').'), T('Tap ', { b: 'Install' }, '. NOX Studio appears with the rest of your apps.')] }
  }
  const b = mine || 'chrome'
  if (b === 'firefox') return { lead: 'Firefox on a computer cannot install web apps yet.', steps: [T('Open this page in ', { b: 'Chrome' }, ' or ', { b: 'Edge' }, '. Tap ', { b: 'Copy link' }, ' below and paste it in the address bar.'), T('Or open it on your phone, where Firefox can install it.')] }
  if (b === 'safari') {
    if (env.unsupported === 'safari-old') return { lead: 'This version of Safari cannot install web apps.', steps: [T('Update Safari, or open this page in ', { b: 'Chrome' }, ' or ', { b: 'Edge' }, '. Tap ', { b: 'Copy link' }, ' below.')] }
    return { lead: 'In Safari on a Mac:', steps: [T('Click the ', { b: 'Share' }, ' button ', { g: 'share' }, ' in the toolbar (or open the ', { b: 'File' }, ' menu).'), T('Choose ', { b: 'Add to Dock' }, '.'), T('Click ', { b: 'Add' }, '. NOX Studio opens in its own window.')] }
  }
  return {
    lead: b === 'edge' ? 'In Microsoft Edge:' : 'In Chrome, Edge or Brave:',
    steps: [T('Look for the install icon ', { g: 'install' }, ' at the right end of the address bar and click it.'), T('Click ', { b: 'Install' }, '. (Or open the menu ', { g: 'dots' }, ' and choose ', { b: b === 'edge' ? 'Apps, Install this site as an app' : 'Install NOX Studio' }, '.)'), T('NOX Studio opens in its own window. Pin it to your taskbar or dock to keep it close.')],
  }
}

/** What to show the visitor inside an in-app browser: how to get out of it. */
export function leaveAppSteps(env) {
  const target = env.family === 'ios' ? 'Safari' : 'Chrome'
  return {
    lead: `${env.inApp === 'this app' ? 'This app\'s' : env.inApp + '\'s'} built-in browser cannot install apps, so open the page in ${target} first.`,
    steps: [T('Tap the menu ', { g: 'dots' }, ' (or the ', { b: 'Share' }, ' button) at the top or bottom of this screen.'), T('Choose ', { b: 'Open in ' + target }, ' (it may say Open in browser).'), T('Then tap ', { b: 'Install' }, ' again. Or tap ', { b: 'Copy link' }, ' below and paste it in ' + target + '.')],
  }
}

// What the install UI should show right now.
export function useInstall() {
  const [, tick] = useState(0)
  useEffect(() => { initPwa(); const f = () => tick((n) => n + 1); subs.add(f); return () => { subs.delete(f) } }, [])
  const standalone = installed || isStandalone()
  const env = snapshot()
  const canPrompt = !standalone && !!deferred
  return { standalone, env, canPrompt, prompt: promptInstall, hide: standalone || wasInstalledHere() }
}
