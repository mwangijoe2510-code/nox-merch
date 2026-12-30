import { useNavigate } from 'react-router-dom'
import { saved, useSaved } from '../lib/saved.js'
import { toast } from '../lib/toast.js'
import { Icon } from './Icon.jsx'

// A heart that keeps a piece in the Saved list. Works anywhere inside a card or on the product page.
export function HeartButton({ slug, color, className = '', label = true }) {
  const list = useSaved()
  const nav = useNavigate()
  const on = list.some((x) => x.slug === slug)
  const click = (e) => {
    e.preventDefault(); e.stopPropagation()
    const now = saved.toggle(slug, color)
    toast(now ? 'Saved for later' : 'Removed from saved', now ? { action: 'View list', onAction: () => nav('/saved') } : { action: 'Undo', onAction: () => saved.toggle(slug, color) })
  }
  return (
    <button type="button" className={'heart ' + className + (on ? ' on' : '')} aria-pressed={on} aria-label={on ? 'Remove from saved' : 'Save for later'} onClick={click}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0112 7.300a4.300 4.300 0 017.500 2.500C19.500 15.400 12 20 12 20z" /></svg>
      {label ? <span>{on ? 'Saved' : 'Save'}</span> : null}
    </button>
  )
}
