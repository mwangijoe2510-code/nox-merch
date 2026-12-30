// NOX Studio · the two addresses this app needs. Both can be set in Vercel (Settings → Environment Variables) without touching code.
//   VITE_SITE_URL  where the NOX Digital website lives (the "NOX Digital" link in the Studio header goes there)
// The Studio is a complete app on its own: it works without the website being online.
const clean = (u) => String(u || '').replace(/\/+$/, '')
export const SITE_URL = clean(import.meta.env.VITE_SITE_URL) || 'https://nox-digital-woad.vercel.app'
export const siteHost = SITE_URL.replace(/^https?:\/\//, '')
