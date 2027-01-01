// Admin sign-in, photo uploads and orders for the NOX Studio shop. Works in two modes:
//  • live   - the /api functions + Redis/KV are connected: real server login, one shared catalogue, every customer's order arrives here
//  • local  - nothing connected: the login is checked in this browser only (a screen lock, not security) and everything stays on this device
import { ls as lsRaw, ss as ssRaw } from '../lib/store.js'

const AUTH_KEY = 'nox-shop-admin-auth'
const TOKEN_KEY = 'nox-shop-token'
const USER_KEY = 'nox-shop-user'
const STARTER_USER = 'MyAdminNox'
const STARTER_PASS = 'mwangi25'
export const STARTER = { user: STARTER_USER, pass: STARTER_PASS }
const enc = new TextEncoder()
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
async function sha(s) {
  if (typeof crypto !== 'undefined' && crypto.subtle) return hex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
  let h = 5381
  for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) | 0
  return 'x' + h
}
const ss = {
  get: (k) => { try { return ssRaw.getItem(k) || '' } catch { return '' } },
  set: (k, v) => { try { ssRaw.setItem(k, v) } catch { /* ignore */ } },
  del: (k) => { try { ssRaw.removeItem(k) } catch { /* ignore */ } },
}
export const lsGet = (k) => { try { return JSON.parse(lsRaw.getItem(k) || 'null') } catch { return null } }
export const lsSet = (k, v) => { try { lsRaw.setItem(k, JSON.stringify(v)); return true } catch { return false } }

export const getToken = () => ss.get(TOKEN_KEY)
export const isLocalToken = (t = getToken()) => t.startsWith('local:')
export function sessionValid() {
  const t = getToken()
  if (!t) return false
  if (isLocalToken(t)) return Date.now() - +t.slice(6) < 12 * 3600e3
  return true
}
export const logout = () => { ss.del(TOKEN_KEY); ss.del(USER_KEY) }
export const adminUser = () => ss.get(USER_KEY)

const authH = () => ({ 'content-type': 'application/json', authorization: 'Bearer ' + getToken() })
async function post(path, data, token) {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(data) })
  const ct = r.headers.get('content-type') || ''
  if (!ct.includes('json')) return { unavailable: true }
  return { status: r.status, ...(await r.json()) }
}

const localCreds = async () => lsGet(AUTH_KEY) || { user: STARTER_USER, salt: '', hash: await sha(STARTER_PASS), isDefault: true }

// → { mode: 'live' | 'local', defaultLogin }
export async function login(username, password) {
  try {
    const j = await post('/api/auth', { action: 'login', username, password })
    if (!j.unavailable && j.configured !== false) {
      if (j.token) { ss.set(TOKEN_KEY, j.token); ss.set(USER_KEY, username); return { mode: 'live', defaultLogin: !!j.defaultLogin } }
      throw new Error(j.error || 'Could not sign in')
    }
  } catch (e) {
    if (e.message && !/fetch|network|Failed|JSON/i.test(e.message)) throw e
  }
  const c = await localCreds()
  const ok = username === c.user && (await sha((c.salt || '') + password)) === c.hash
  if (!ok) throw new Error('Wrong username or password')
  ss.set(TOKEN_KEY, 'local:' + Date.now()); ss.set(USER_KEY, username)
  return { mode: 'local', defaultLogin: !!c.isDefault }
}

export async function changeLogin({ currentUser, currentPassword, newUser, newPassword }) {
  if (newUser.trim().length < 3 || newPassword.length < 6) throw new Error('Username needs 3+ characters and password 6+')
  if (newUser.trim() === STARTER_USER && newPassword === STARTER_PASS) throw new Error('Pick a username and password of your own, not the starter ones.')
  if (!isLocalToken()) {
    const j = await post('/api/auth', { action: 'change', currentUser, currentPassword, newUser: newUser.trim(), newPassword }, getToken())
    if (j.error) throw new Error(j.error)
    if (j.token) { ss.set(TOKEN_KEY, j.token); ss.set(USER_KEY, newUser.trim()) }
    return
  }
  const c = await localCreds()
  if (currentUser !== c.user || (await sha((c.salt || '') + currentPassword)) !== c.hash) throw new Error('Current username or password is wrong')
  const salt = Math.random().toString(36).slice(2)
  if (!lsSet(AUTH_KEY, { user: newUser.trim(), salt, hash: await sha(salt + newPassword) })) throw new Error('Could not save in this browser')
  ss.set(USER_KEY, newUser.trim())
}

export async function authStatus() {
  if (isLocalToken()) return null
  try { const j = await post('/api/auth', { action: 'status' }, getToken()); return j.status === 401 ? { expired: true } : j } catch { return null }
}

// ── photos: shrink in the browser, then upload (live) or keep inline (local) ──
export function compress(file, max = 1400, limit = 640000) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      let dim = max, q = 0.86, out = ''
      for (let i = 0; i < 9; i++) {
        const s = Math.min(1, dim / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s))
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
        out = c.toDataURL('image/webp', q)
        if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', q)
        if (out.length <= limit) break
        q = Math.max(0.5, q - 0.08); dim = Math.round(dim * 0.86)
      }
      URL.revokeObjectURL(url)
      out.length <= 900000 ? resolve({ dataUrl: out, w: img.width, h: img.height }) : reject(new Error('That photo is too big even after shrinking. Try a smaller one.'))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not an image')) }
    img.src = url
  })
}
const MEDIA = 'nox-shop-media'
export const localMedia = () => lsGet(MEDIA) || []
export async function uploadImage(file) {
  const { dataUrl } = await compress(file)
  if (!isLocalToken()) {
    const r = await fetch('/api/media', { method: 'POST', headers: authH(), body: JSON.stringify({ dataUrl }) })
    const j = await r.json().catch(() => ({}))
    if (j.url) { lsSet(MEDIA, [{ url: j.url, name: file.name, at: Date.now() }, ...localMedia()].slice(0, 400)); return { url: j.url, live: true } }
    throw new Error(j.error || 'Upload failed')
  }
  const lib = [{ url: dataUrl, name: file.name, at: Date.now() }, ...localMedia()]
  if (!lsSet(MEDIA, lib.slice(0, 40))) throw new Error('This browser is out of room for photos. Connect storage (see Settings) to host photos properly.')
  return { url: dataUrl, live: false }
}
// every photo the owner has uploaded: the server's list when connected, plus this browser's memory of them
export async function listMedia() {
  const local = localMedia()
  if (isLocalToken()) return { items: local, live: false }
  try {
    const r = await fetch('/api/media?list=1', { headers: authH(), cache: 'no-store' })
    const j = await r.json()
    if (r.ok && j.items) {
      const names = new Map(local.map((m) => [m.url, m]))
      return { items: j.items.map((m) => ({ url: m.url, name: names.get(m.url)?.name || '', at: names.get(m.url)?.at || 0 })), live: true }
    }
  } catch { /* fall back */ }
  return { items: local, live: false }
}
export async function deleteMedia(url) {
  const id = url.startsWith('/api/media') ? new URL(url, location.origin).searchParams.get('id') : null
  if (id && !isLocalToken()) {
    const r = await fetch('/api/media', { method: 'DELETE', headers: authH(), body: JSON.stringify({ id }) })
    if (!r.ok) throw new Error('Could not delete that photo')
  }
  lsSet(MEDIA, localMedia().filter((m) => m.url !== url))
}

// ── orders ──
const LOCAL_ORDERS = 'nox-orders-local' // the same list the customer's "My orders" page reads on this device
const localOrders = () => lsGet(LOCAL_ORDERS) || []
export async function loadOrders(live) {
  const local = localOrders()
  if (!live || isLocalToken()) return { items: local.map((o) => ({ ...o, _local: true })), source: 'this device' }
  try {
    const r = await fetch('/api/orders', { headers: authH(), cache: 'no-store' })
    const j = await r.json()
    if (r.ok && j.configured !== false) {
      const seen = new Set((j.orders || []).map((x) => x.id))
      return { items: [...(j.orders || []), ...local.filter((x) => !seen.has(x.id)).map((o) => ({ ...o, _local: true }))].sort((a, b) => b.createdAt - a.createdAt), source: 'live store' }
    }
    if (j.defaultLogin) return { items: [], source: 'locked', error: j.error }
  } catch { /* fall through */ }
  return { items: local.map((o) => ({ ...o, _local: true })), source: 'this device' }
}
export async function patchOrder(id, patch, live) {
  lsSet(LOCAL_ORDERS, localOrders().map((o) => (o.id === id ? { ...o, ...patch, ...(patch.status && patch.status !== o.status ? { history: [...(o.history || []), { at: Date.now(), status: patch.status }] } : {}) } : o)))
  if (live && !isLocalToken()) {
    const r = await fetch('/api/orders', { method: 'PATCH', headers: authH(), body: JSON.stringify({ id, ...patch }) })
    if (!r.ok && r.status !== 404) throw new Error((await r.json().catch(() => ({}))).error || 'Could not save')
  }
}
export async function removeOrder(id, live) {
  lsSet(LOCAL_ORDERS, localOrders().filter((o) => o.id !== id))
  if (live && !isLocalToken()) {
    const r = await fetch('/api/orders', { method: 'DELETE', headers: authH(), body: JSON.stringify({ id }) })
    if (!r.ok) throw new Error('Could not delete')
  }
}
export async function addOrder(order, live) {
  const o = { ...order, createdAt: Date.now(), source: 'admin', history: [{ at: Date.now(), status: 'new' }] }
  o.subtotal = o.items.reduce((s, i) => s + i.price * i.qty, 0)
  o.total = o.subtotal - (o.discount || 0)
  if (live && !isLocalToken()) {
    const r = await fetch('/api/orders', { method: 'POST', headers: authH(), body: JSON.stringify(o) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.error || 'Could not save the order')
    return o
  }
  lsSet(LOCAL_ORDERS, [o, ...localOrders()].slice(0, 300))
  return o
}

export async function mailStatus() {
  if (isLocalToken()) return null
  try { const r = await fetch('/api/send', { headers: authH(), cache: 'no-store' }); return r.ok ? await r.json() : null } catch { return null }
}
export async function sendTestEmail() {
  const r = await fetch('/api/send', { method: 'POST', headers: authH(), body: JSON.stringify({ action: 'test' }) })
  return r.json().catch(() => ({ error: 'No response' }))
}

// ── files ──
export function download(name, text, type = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
export function downloadCsv(name, rows) {
  const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"'
  download(name, '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\r\n'), 'text/csv;charset=utf-8')
}
// Kenyan numbers: 0712 345 678, +254 712 345 678 and 254712345678 all become 254712345678 for wa.me links
export function waNumber(phone) {
  const d = String(phone || '').replace(/[^\d]/g, '')
  if (!d) return ''
  if (d.startsWith('254')) return d
  if (d.startsWith('0')) return '254' + d.slice(1)
  if (d.length === 9) return '254' + d
  return d
}
