// NOX Studio is an installable app on its own.
// - the browser's install prompt is captured once and handed to the Install button
// - iPhone/iPad Safari has no install prompt, so it gets a short "Add to Home Screen" guide instead
import { useEffect, useState } from 'react'
import { ls } from './store.js'

let deferred = null
let installed = false
const subs = new Set()
const emit = () => subs.forEach((f) => f())

export const isStandalone = () => {
  try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true } catch { return false }
}
export const isIOS = () => {
  try { const ua = navigator.userAgent; return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) } catch { return false }
}
const isSafariLike = () => { try { return /^((?!chrome|android|crios|fxios|edgios).)*safari/i.test(navigator.userAgent) || isIOS() } catch { return false } }

export function initPwa() {
  if (typeof window === 'undefined' || initPwa.done) return
  initPwa.done = true
  installed = isStandalone()
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; emit() })
  window.addEventListener('appinstalled', () => { installed = true; deferred = null; ls.setItem('nox-studio-installed', '1'); emit() })
  try { matchMedia('(display-mode: standalone)').addEventListener('change', () => { installed = isStandalone(); emit() }) } catch { /* ignore */ }
}

export const DISMISS_KEY = 'nox-studio-install-no'
export const dismissedRecently = (days = 14) => { const t = Number(ls.getItem(DISMISS_KEY) || 0); return !!t && Date.now() - t < days * 864e5 }
export const dismissInstall = () => { ls.setItem(DISMISS_KEY, String(Date.now())); emit() }

export async function promptInstall() {
  if (!deferred) return 'unavailable'
  try {
    deferred.prompt()
    const r = await deferred.userChoice
    deferred = null; emit()
    return r && r.outcome === 'accepted' ? 'accepted' : 'dismissed'
  } catch { return 'unavailable' }
}

// what the Studio's install UI should show right now
export function useInstall() {
  const [, tick] = useState(0)
  useEffect(() => { initPwa(); const f = () => tick((n) => n + 1); subs.add(f); return () => { subs.delete(f) } }, [])
  const standalone = installed || isStandalone()
  const ios = !standalone && isIOS() && isSafariLike()
  const canPrompt = !standalone && !!deferred
  const staleOffer = false
  return { standalone, ios, canPrompt, staleOffer, available: canPrompt || ios || staleOffer, prompt: promptInstall }
}
