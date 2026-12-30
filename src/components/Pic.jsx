import { findColor } from '../lib/cart.js'
import { isHead, thumb } from '../lib/merchTypes.js'
import { flyToBag } from './Bag.jsx'

// A real product photo. Garments (4:5) carry their own hanger hook; headwear (8:7) never does.
export function Pic({ product, colorId, small = false, eager = false, sizes = '(max-width: 700px) 50vw, 25vw' }) {
  const c = findColor(product, colorId)
  const src = c?.images?.[0]
  if (!src) return <span className="pic none" aria-hidden="true" />
  const th = thumb(src)
  // small thumbs only for tiny UI; everywhere else the browser picks the 360w or the full 720w file for the screen, so photos are never stretched
  const retry = (e) => { const im = e.currentTarget; if (im.dataset.r) return; im.dataset.r = '1'; im.removeAttribute('srcset'); im.src = src + '?r=' + Date.now() }
  return (
    <img
      className="pic"
      src={small ? th : src}
      srcSet={small || th === src ? undefined : `${th} 360w, ${src} 720w`}
      sizes={small ? undefined : sizes}
      alt={`${product.name}, ${c.label}`}
      width={720}
      height={isHead(product.type) ? 630 : 900}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : 'auto'}
      draggable="false"
      onError={retry}
    />
  )
}

// Lift a copy of a product picture off the stage and drop it into the bag.
export function drop(el, done) {
  if (!el) return flyToBag(null, { onLand: done })
  const r = el.getBoundingClientRect()
  const w = document.createElement('div')
  Object.assign(w.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', pointerEvents: 'none', zIndex: '399' })
  const src = el.querySelector('img')
  if (src) {
    const c = src.cloneNode(true)
    Object.assign(c.style, { width: '100%', height: '100%', objectFit: 'contain', display: 'block' })
    w.appendChild(c)
  }
  document.body.appendChild(w)
  flyToBag(w, { onLand: done })
  w.remove()
}
