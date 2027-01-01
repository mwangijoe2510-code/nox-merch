// The website address used by every "NOX Digital" link. It follows the "Website address" set in the admin (Contact & brand),
// and falls back to the address the app was built with.
import { brand } from '../brand.js'
import { SITE_URL } from '../config.js'
export function siteLink() {
  const u = String(brand.siteUrl || '').trim().replace(/\/+$/, '')
  if (!u) return SITE_URL
  return /^https?:\/\//i.test(u) ? u : 'https://' + u
}
