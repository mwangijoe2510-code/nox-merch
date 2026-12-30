// The last few pieces someone looked at (this device only), newest first.
import { ls } from './store.js'
const KEY = 'nox-recent'
export const recentList = () => { try { const v = JSON.parse(ls.getItem(KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }
export function pushRecent(slug, color) {
  try { ls.setItem(KEY, JSON.stringify([{ slug, color: color || '' }, ...recentList().filter((x) => x.slug !== slug)].slice(0, 10))) } catch { /* ignore */ }
}
