// NOX Studio · content engine.
// The catalogue, looks, texts, delivery info, contact details and store settings ship inside the app (merch.js, brand.js, settings.js).
// Anything saved in the admin panel is stored as "overrides" and applied IN PLACE onto those same arrays and objects, so every
// part of the shop keeps working unchanged and edits show up immediately.
//
// Where overrides come from, in order:
//   1. the live API (/api/content, shared by every visitor; needs storage connected)
//   2. this browser's last copy of it (so returning visitors never wait)
//   3. this browser's own draft (the admin, when no storage is connected: it only affects this browser)
//
// The admin edits the FULL lists (including hidden products). The storefront only ever sees the visible ones.
import { useSyncExternalStore } from 'react'
import * as merchMod from '../merch.js'
import * as brandMod from '../brand.js'
import * as settingsMod from '../settings.js'
import { ls, ss } from './store.js'

export const KEYS = ['products', 'looks', 'studio', 'shop', 'info', 'brand', 'settings']
export const registry = {}
for (const mod of [merchMod, brandMod, settingsMod]) for (const [k, v] of Object.entries(mod)) if (v && typeof v === 'object' && KEYS.includes(k)) registry[k] = v
const clone = (v) => JSON.parse(JSON.stringify(v))
export const defaults = {}
for (const [k, v] of Object.entries(registry)) defaults[k] = clone(v)

const emptyOv = () => ({ v: 1, collections: {}, updatedAt: 0 })
export const state = { ov: emptyOv(), mode: 'local', version: 0, ready: false, lastError: '', dirty: false }
const subs = new Set()
const emit = () => { state.version++; subs.forEach((f) => f()) }
export const subscribe = (f) => (subs.add(f), () => subs.delete(f))
export const useContentVersion = () => useSyncExternalStore(subscribe, () => state.version)

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
// The full value of a collection: the saved copy, or the built-in one. Objects are merged over the built-in values, so a field added
// in a later version of the shop is never missing from older saved content.
export function full(k) {
  const saved = state.ov.collections[k]
  if (saved === undefined) return clone(defaults[k])
  return isObj(defaults[k]) && isObj(saved) ? { ...clone(defaults[k]), ...clone(saved) } : clone(saved)
}
const visible = (p) => p && p.status !== 'hidden'
// What the storefront shows for a collection.
function liveOf(k) {
  if (k === 'products') return full('products').filter(visible)
  if (k === 'looks') {
    const slugs = new Set(full('products').filter(visible).map((p) => p.slug))
    return full('looks').map((l) => ({ ...l, items: (l.items || []).filter((i) => slugs.has(i.slug)) })).filter((l) => l.items.length)
  }
  return full(k)
}

function replaceInPlace(target, src) {
  if (Array.isArray(target)) target.splice(0, target.length, ...clone(src))
  else { Object.keys(target).forEach((x) => delete target[x]); Object.assign(target, clone(src)) }
}
export function applyOverrides(ov) {
  const cols = {}
  for (const k of KEYS) if (ov && ov.collections && ov.collections[k] !== undefined) cols[k] = ov.collections[k]
  state.ov = { v: 1, collections: cols, updatedAt: (ov && ov.updatedAt) || 0 }
  for (const [k, live] of Object.entries(registry)) {
    const next = liveOf(k)
    if (JSON.stringify(live) !== JSON.stringify(next)) replaceInPlace(live, next)
  }
}

// ── this browser's storage ──
const CACHE = 'nox-shop-content' // last copy of what the live API returned
const DRAFT = 'nox-shop-draft' //   the admin's own edits
const read = (k) => { try { return JSON.parse(ls.getItem(k) || 'null') } catch { return null } }
const write = (k, v) => { try { ls.setItem(k, JSON.stringify(v)); return true } catch { return false } }
const inAdmin = () => typeof location !== 'undefined' && /^\/admin(\/|$)/.test(location.pathname)

export async function remoteStatus() {
  try {
    const r = await fetch('/api/content', { cache: 'no-store' })
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return { available: false }
    const j = await r.json()
    return { available: true, configured: !!j.configured, content: j.content || null }
  } catch { return { available: false } }
}

export function boot() {
  const cache = read(CACHE)
  const draft = read(DRAFT)
  const admin = inAdmin()
  state.dirty = !!(draft && draft.dirty)
  const first = admin && draft ? draft : cache || draft
  if (first) applyOverrides(first) // returning visitors (and the owner) see the latest copy instantly
  state.ready = true
  const run = (async () => {
    const rs = await remoteStatus()
    if (rs.available && rs.configured) {
      state.mode = 'remote'
      // unsaved edits made in the admin win over the server copy until they are published
      if (!(admin && draft && draft.dirty)) {
        applyOverrides(rs.content || emptyOv())
        write(CACHE, state.ov)
        if (draft && !draft.dirty) write(DRAFT, state.ov)
      }
      emit()
    } else if (rs.available) {
      state.mode = 'local'
      if (cache) { applyOverrides(draft || emptyOv()); emit() } // storage was disconnected: drop the old live copy
    }
  })()
  run.cached = !!first
  return run
}

// ── admin: editing ──
let timer
function touch() {
  state.ov.updatedAt = Date.now()
  state.dirty = true
  if (!write(DRAFT, { ...state.ov, dirty: true })) state.lastError = 'This browser is out of room for drafts. Remove some pasted images or connect live storage.'
  else state.lastError = ''
  emit()
}
export function setCollection(key, value) {
  state.ov.collections[key] = clone(value)
  applyOverrides(state.ov)
  touch()
}
export function resetCollection(key) {
  delete state.ov.collections[key]
  applyOverrides(state.ov)
  touch()
}
export const isModified = (k) => state.ov.collections[k] !== undefined
export const modifiedKeys = () => KEYS.filter(isModified)
export function importAll(ov) {
  applyOverrides(ov)
  touch()
}
export function resetAll() {
  applyOverrides(emptyOv())
  touch()
}
export const exportJSON = () => JSON.stringify({ v: 1, collections: state.ov.collections, updatedAt: Date.now() }, null, 2)

// ── admin: publishing (needs the API + a signed-in session) ──
const token = () => { try { return ss.getItem('nox-shop-token') || '' } catch { return '' } }
export async function publish() {
  const r = await fetch('/api/content', { method: 'PUT', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() }, body: JSON.stringify(state.ov) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) { const e = new Error(j.error || 'Could not publish (' + r.status + ')'); e.defaultLogin = !!j.defaultLogin; e.status = r.status; throw e }
  state.ov.updatedAt = j.updatedAt || state.ov.updatedAt
  state.dirty = false
  write(CACHE, state.ov)
  write(DRAFT, state.ov)
  return true
}
export function schedulePublish(onDone, delay = 700) {
  if (state.mode !== 'remote') return
  clearTimeout(timer)
  timer = setTimeout(async () => {
    try { await publish(); onDone?.(null) } catch (e) { onDone?.(e) }
  }, delay)
}
export async function previousVersion() {
  const r = await fetch('/api/content?prev=1', { headers: { authorization: 'Bearer ' + token() }, cache: 'no-store' })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'Could not load the previous version')
  return j.content || null
}
