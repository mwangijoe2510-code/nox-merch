import { AnimatePresence, m as motion } from 'framer-motion'
import { dismiss, useToasts } from '../lib/toast.js'

export default function Toasts() {
  const list = useToasts()
  return (
    <div className="st-toasts" role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {list.map((t) => (
          <motion.div key={t.id} className="st-toast" layout initial={{ opacity: 0, y: 18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }} transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}>
            <span>{t.text}</span>
            {t.action ? <button type="button" onClick={() => { t.onAction && t.onAction(); dismiss(t.id) }}>{t.action}</button> : null}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
