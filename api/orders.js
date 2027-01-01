import { configured, getJSON, setJSON, requireAdmin, verifyToken, body, send, limited, K } from './_lib.js'
const clean = (s, n = 200) => String(s ?? '').slice(0, n)
export const STATUSES = ['new', 'confirmed', 'paid', 'packed', 'shipped', 'delivered', 'cancelled']

const item = (i) => ({
  slug: clean(i.slug, 60), name: clean(i.name, 100), colorLabel: clean(i.colorLabel, 40), color: clean(i.color, 30), size: clean(i.size, 20),
  qty: Math.min(99, Math.max(1, Math.round(+i.qty || 1))), price: Math.max(0, Math.round(+i.price || 0)),
  img: typeof i.img === 'string' && /^(\/|https?:\/\/)/.test(i.img) ? i.img.slice(0, 300) : '',
})

export default async function handler(req, res) {
  if (!configured()) return send(res, 200, { configured: false, orders: [] })
  try {
    if (req.method === 'POST') {
      const o = body(req)
      const admin = !!verifyToken(req) // an order typed in by the owner (a WhatsApp or phone order)
      if (admin && !(await requireAdmin(req, res))) return
      if (!admin && limited((req.headers['x-forwarded-for'] || '').split(',')[0] || 'x')) return send(res, 429, { error: 'Too many requests, please wait a minute.' })
      if (!Array.isArray(o.items) || !o.items.length || o.items.length > 40) return send(res, 400, { error: 'Bad order' })
      const items = o.items.map(item)
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
      const discount = Math.min(subtotal, Math.max(0, Math.round(+o.discount || 0)))
      const order = {
        id: clean(o.id, 24).replace(/[^\w-]/g, '') || 'NOX-' + Date.now(),
        createdAt: Date.now(),
        status: admin && STATUSES.includes(o.status) ? o.status : 'new',
        source: admin ? 'admin' : 'shop',
        name: clean(o.name, 80), phone: clean(o.phone, 30), location: clean(o.location, 160), note: clean(o.note, 400),
        items,
        // totals are worked out here from the lines, so a tampered request cannot lie about the total
        subtotal, discount, total: subtotal - discount,
        history: [{ at: Date.now(), status: 'new' }],
      }
      const list = (await getJSON(K.orders, [])) || []
      if (list.some((x) => x.id === order.id)) return send(res, 200, { ok: true, id: order.id, duplicate: true })
      await setJSON(K.orders, [order, ...list].slice(0, 2000))
      return send(res, 200, { ok: true, id: order.id })
    }
    if (!(await requireAdmin(req, res))) return
    if (req.method === 'GET') return send(res, 200, { configured: true, orders: (await getJSON(K.orders, [])) || [] })
    if (req.method === 'PATCH') {
      const b = body(req)
      const list = (await getJSON(K.orders, [])) || []
      let found = false
      const next = list.map((o) => {
        if (o.id !== b.id) return o
        found = true
        const n = { ...o }
        if (b.status !== undefined && STATUSES.includes(b.status) && b.status !== o.status) { n.status = b.status; n.history = [...(o.history || []), { at: Date.now(), status: b.status }].slice(-30) }
        if (b.adminNote !== undefined) n.adminNote = clean(b.adminNote, 600)
        for (const [k, len] of [['name', 80], ['phone', 30], ['location', 160], ['note', 400]]) if (b[k] !== undefined) n[k] = clean(b[k], len)
        return n
      })
      if (!found) return send(res, 404, { error: 'Order not found' })
      await setJSON(K.orders, next)
      return send(res, 200, { ok: true })
    }
    if (req.method === 'DELETE') {
      const { id } = body(req)
      const list = (await getJSON(K.orders, [])) || []
      await setJSON(K.orders, list.filter((o) => o.id !== id))
      return send(res, 200, { ok: true })
    }
    return send(res, 405, { error: 'Method not allowed' })
  } catch (e) {
    return send(res, 500, { error: String(e.message || e) })
  }
}
