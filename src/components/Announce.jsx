// The slim announcement line across the top of the shop. Text, link and on/off are set in the admin (Settings -> Store).
import { useState } from 'react'
import { settings } from '../settings.js'
import { Icon } from './Icon.jsx'
import { ss } from '../lib/store.js'

export const announcementShown = () => !!(settings.announcementOn && String(settings.announcement || '').trim()) && ss.getItem('nox-ann-x') !== String(settings.announcement)

export default function Announce({ onClose }) {
  const [, tick] = useState(0)
  if (!announcementShown()) return null
  const link = String(settings.announcementLink || '').trim()
  const ext = /^https?:\/\//i.test(link)
  const close = () => { ss.setItem('nox-ann-x', String(settings.announcement)); tick((n) => n + 1); onClose && onClose() }
  return (
    <div className="st-ann" role="region" aria-label="Announcement">
      <p>
        <span>{settings.announcement}</span>
        {link ? <a href={link} {...(ext ? { target: '_blank', rel: 'noreferrer' } : {})}>{settings.announcementLinkLabel || 'Details'} <Icon name="arrowUR" size={12} /></a> : null}
      </p>
      <button type="button" onClick={close} aria-label="Close announcement"><Icon name="close" size={14} /></button>
    </div>
  )
}
