// NOX Studio · live content.
// The catalogue, looks and Studio text ship inside the app (merch.js). When the NOX admin panel is connected to the same
// storage (Vercel KV / Upstash), anything edited there is loaded on top of them, so product changes appear here without a redeploy.
// If nothing is connected, the Studio simply uses what is built in.
import { useSyncExternalStore } from 'react'
import * as merchMod from '../merch.js'
import * as brandMod from '../brand.js'

export const registry = {}
for (const mod of [merchMod, brandMod]) for (const [k, v] of Object.entries(mod)) if (v && typeof v === 'object') registry[k] = v
const clone = (v) => JSON.parse(JSON.stringify(v))
export const defaults = {}
for (const [k, v] of Object.entries(registry)) defaults[k] = clone(v)

export const state = { mode: 'local', version: 0, ready: false }
const subs = new Set()
const emit = () => { state.version++; subs.forEach((f) => f()) }
export const subscribe = (f) => (subs.add(f), () => subs.delete(f))
export const useContentVersion = () => useSyncExternalStore(subscribe, () => state.version)

function replaceInPlace(target, src) {
  if (Array.isArray(target)) target.splice(0, target.length, ...clone(src))
  else { Object.keys(target).forEach((k) => delete target[k]); Object.assign(target, clone(src)) }
}
export function applyOverrides(ov) {
  const cols = (ov && ov.collections) || {}
  for (const [k, live] of Object.entries(registry)) {
    const next = cols[k] !== undefined ? cols[k] : defaults[k]
    if (JSON.stringify(live) !== JSON.stringify(next)) replaceInPlace(live, next)
  }
}

const LS_KEY = 'nox-shop-content'
const readCache = () => { try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null') } catch { return null } }
const writeCache = (c) => { try { localStorage.setItem(LS_KEY, JSON.stringify({ collections: { products: c.collections?.products, shop: c.collections?.shop, studio: c.collections?.studio, looks: c.collections?.looks, info: c.collections?.info, brand: c.collections?.brand }, at: Date.now() })) } catch { /* full or blocked */ } }

export function boot() {
  const cached = readCache()
  if (cached) applyOverrides(cached) // returning visitors see the latest catalogue instantly
  state.ready = true
  const run = (async () => {
    try {
      const r = await fetch('/api/content', { cache: 'no-store' })
      if (!r.ok) return
      const j = await r.json()
      if (j.configured) {
        state.mode = 'remote'
        if (j.content) { applyOverrides(j.content); writeCache(j.content) }
        emit()
      }
    } catch { /* offline or no API: the built-in catalogue is used */ }
  })()
  run.cached = !!cached
  return run
}

// anonymous page-view beacon (only when the shared storage is connected)
export function track(path) {
  if (state.mode !== 'remote') return
  try { navigator.sendBeacon('/api/track', JSON.stringify({ p: '/shop' + (path === '/' ? '' : path) })) } catch { /* ignore */ }
}
