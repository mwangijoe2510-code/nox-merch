// Small messages that slide up from the bottom: "Saved", "Link copied", "Removed from bag · Undo".
import { useSyncExternalStore } from 'react'
let list = []
let snap = list
let n = 0
const subs = new Set()
const emit = () => { snap = list.slice(); subs.forEach((f) => f()) }
export function toast(text, opts = {}) {
  const id = ++n
  list = [...list.filter((t) => t.text !== text), { id, text, action: opts.action || null, onAction: opts.onAction || null }].slice(-3)
  emit()
  setTimeout(() => dismiss(id), opts.action ? 5200 : 2600)
  return id
}
export function dismiss(id) { list = list.filter((t) => t.id !== id); emit() }
export const useToasts = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => snap, () => snap)
