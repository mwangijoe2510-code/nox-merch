import { brand } from '../brand.js'
import { SITE_URL } from '../config.js'
import { Icon } from './Icon.jsx'

// Developer credit. "line" is the small one-line version; "card" is the full one at the end of the Info page.
export default function Credit({ variant = 'line' }) {
  const text = brand.devCredit || 'Designed & built by NOX Digital'
  if (variant === 'card') {
    return (
      <aside className="credit-card" aria-label="Developer credit">
        <span className="mono eb">{text}</span>
        <h2>Websites, shops and apps, made in Eldoret.</h2>
        <p>This whole shop was designed and built by NOX Digital. Want something like it for your business?</p>
        <div className="credit-act">
          <a className="st-btn" href={SITE_URL} rel="noopener"><Icon name="globe" size={16} /> See NOX Digital</a>
          <a className="st-ghost" href={SITE_URL + '/contact'} rel="noopener">Start a project <Icon name="arrowUR" size={14} /></a>
        </div>
      </aside>
    )
  }
  return (
    <p className="credit-line mono">
      <a href={SITE_URL} rel="noopener">{text} <Icon name="arrowUR" size={12} /></a>
    </p>
  )
}
