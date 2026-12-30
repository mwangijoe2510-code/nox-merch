import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource/instrument-sans/400.css'
import '@fontsource/instrument-sans/500.css'
import '@fontsource/instrument-sans/600.css'
import '@fontsource/space-mono/400.css'
import './base.css'
import App from './App.jsx'
import { boot } from './lib/content.js'
import { initPwa } from './lib/pwa.js'

// bold mono is decoration: load it once the page is up so it never competes with the first paint
window.addEventListener('load', () => ((window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => import('@fontsource/space-mono/700.css'), { timeout: 2500 })), { once: true })

const start = () =>
  createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  )

initPwa() // catch the browser's install offer as early as possible
// Live catalogue edits load first (250 ms at most for a brand-new visitor; returning visitors never wait).
const booted = boot()
Promise.race([booted, new Promise((r) => setTimeout(r, booted.cached ? 0 : 250))]).then(start, start)
if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
