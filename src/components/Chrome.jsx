import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, m as motion } from 'framer-motion'
import { Icon } from './Icon.jsx'
import { NavBag } from './Bag.jsx'
import { InstallButton, InstallMenuItem } from './StudioInstall.jsx'
import { useSaved } from '../lib/saved.js'
import { brand } from '../brand.js'
import { siteLink } from '../lib/site.js'
import Credit from './Credit.jsx'

// Right side of the top bar: search, saved, install, more, bag.
export function HeaderRight({ onGuide, onSearch }) {
  const saved = useSaved()
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const box = useRef()
  useEffect(() => setMenu(false), [pathname])
  useEffect(() => {
    if (!menu) return
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setMenu(false) }
    const esc = (e) => e.key === 'Escape' && setMenu(false)
    document.addEventListener('pointerdown', away)
    window.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); window.removeEventListener('keydown', esc) }
  }, [menu])
  return (
    <div className="st-right">
      <button type="button" className="st-ic st-search" onClick={onSearch} aria-label="Search the shop (press /)"><Icon name="search" size={18} /><span>Search</span><kbd className="mono">/</kbd></button>
      <Link to="/saved" className="st-ic st-heart" aria-label={`Saved pieces, ${saved.length}`}>
        <Icon name="heart" size={18} />
        {saved.length ? <b className="st-badge" key={saved.length}>{saved.length}</b> : null}
      </Link>
      <InstallButton onGuide={onGuide} />
      <div className="st-more" ref={box}>
        <button type="button" className={'st-ic' + (menu ? ' on' : '')} onClick={() => setMenu((m) => !m)} aria-label="More" aria-expanded={menu} aria-haspopup="menu"><Icon name="more" size={20} stroke={2.4} /></button>
        <AnimatePresence>
          {menu ? (
            <motion.div className="st-menu" role="menu" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.2 }}>
              <InstallMenuItem onGuide={() => { setMenu(false); onGuide() }} />
              <Link role="menuitem" to="/saved"><Icon name="heart" size={17} /> Saved pieces {saved.length ? <em className="mono">{saved.length}</em> : null}</Link>
              <Link role="menuitem" to="/orders"><Icon name="orders" size={17} /> My orders</Link>
              <Link role="menuitem" to="/info"><Icon name="truck" size={17} /> Delivery &amp; payment</Link>
              <Link role="menuitem" to="/info#size"><Icon name="ruler" size={17} /> Size guide</Link>
              <a role="menuitem" href={`https://wa.me/${brand.whatsapp}`} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={17} /> Chat on WhatsApp</a>
              <a role="menuitem" href={siteLink()} rel="noopener"><Icon name="globe" size={17} /> NOX Digital website</a>
              <div className="st-menu-credit"><Credit /></div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
      <NavBag />
    </div>
  )
}
