import { configured, getJSON, setJSON, requireAdmin, body, send, K } from './_lib.js'

// the only collections the shop knows about
const KEEP = ['products', 'looks', 'studio', 'shop', 'info', 'brand', 'settings']

export default async function handler(req, res) {
  if (!configured()) return send(res, 200, { configured: false })
  try {
    if (req.method === 'GET') {
      // the previous published copy, for "Restore the previous version" (admin only)
      if (new URL(req.url, 'http://x').searchParams.get('prev')) {
        if (!(await requireAdmin(req, res))) return
        return send(res, 200, { configured: true, content: await getJSON(K.prev) })
      }
      res.setHeader('cache-control', 'public, s-maxage=5, stale-while-revalidate=30')
      res.statusCode = 200
      res.setHeader('content-type', 'application/json')
      return res.end(JSON.stringify({ configured: true, content: await getJSON(K.content) }))
    }
    if (req.method === 'PUT') {
      if (!(await requireAdmin(req, res))) return
      const b = body(req)
      const cols = {}
      for (const k of KEEP) if (b.collections && b.collections[k] !== undefined) cols[k] = b.collections[k]
      const out = { v: 1, collections: cols, updatedAt: Date.now() }
      const s = JSON.stringify(out)
      if (s.length > 950000) return send(res, 413, { error: 'Content is too large. Use Photos uploads instead of pasting images.' })
      const cur = await getJSON(K.content)
      if (cur) await setJSON(K.prev, cur)
      await setJSON(K.content, out)
      return send(res, 200, { ok: true, bytes: s.length, updatedAt: out.updatedAt })
    }
    return send(res, 405, { error: 'Method not allowed' })
  } catch (e) {
    return send(res, 500, { error: String(e.message || e) })
  }
}
