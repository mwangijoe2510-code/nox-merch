// Saved pieces: a heart on any product keeps it for later (this device only). A saved piece remembers the colour you were looking at.
import { useSyncExternalStore } from 'react'
import { ls } from './store.js'

const KEY = 'nox-saved'
const read = () => { try { const v = JSON.parse(ls.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => x && x.slug) : [] } catch { return [] } }
let items = read()
let snap = items
const subs = new Set()
const emit = () => { snap = items.slice(); try { ls.setItem(KEY, JSON.stringify(items)) } catch { /* ignore */ } subs.forEach((f) => f()) }
export const saved = {
  has: (slug) => items.some((x) => x.slug === slug),
  toggle(slug, color) {
    const had = items.some((x) => x.slug === slug)
    items = had ? items.filter((x) => x.slug !== slug) : [{ slug, color: color || '', at: Date.now() }, ...items].slice(0, 60)
    emit()
    return !had
  },
  remove(slug) { items = items.filter((x) => x.slug !== slug); emit() },
  clear() { items = []; emit() },
}
export const useSaved = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => snap, () => snap)
