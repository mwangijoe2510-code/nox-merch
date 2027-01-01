import crypto from 'node:crypto'
import { configured, kv, requireAdmin, body, send, K } from './_lib.js'
export default async function handler(req, res) {
  if (!configured()) return send(res, 200, { configured: false })
  try {
    if (req.method === 'GET') {
      const sp = new URL(req.url, 'http://x').searchParams
      // admin: list every uploaded photo
      if (sp.get('list')) {
        if (!(await requireAdmin(req, res))) return
        const ids = (await kv(['SMEMBERS', K.mediaIndex])) || []
        return send(res, 200, { configured: true, items: ids.map((id) => ({ id, url: '/api/media?id=' + id })) })
      }
      const id = String((req.query && req.query.id) || sp.get('id') || '').replace(/[^a-z0-9]/gi, '')
      const v = id && (await kv(['GET', K.media + id]))
      const m = v && /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(v)
      if (!m) return send(res, 404, { error: 'Not found' })
      res.statusCode = 200
      res.setHeader('content-type', m[1])
      res.setHeader('cache-control', 'public, max-age=31536000, immutable')
      return res.end(Buffer.from(m[2], 'base64'))
    }
    if (!(await requireAdmin(req, res))) return
    if (req.method === 'POST') {
      const { dataUrl } = body(req)
      if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(dataUrl || '')) return send(res, 400, { error: 'Images only (png, jpg, webp, gif)' })
      if (dataUrl.length > 900000) return send(res, 413, { error: 'Image too large after compression (max ~650KB)' })
      const id = crypto.randomBytes(8).toString('hex')
      await kv(['SET', K.media + id, dataUrl])
      await kv(['SADD', K.mediaIndex, id])
      return send(res, 200, { id, url: '/api/media?id=' + id })
    }
    if (req.method === 'DELETE') {
      const { id } = body(req)
      const clean = String(id || '').replace(/[^a-z0-9]/gi, '')
      await kv(['DEL', K.media + clean])
      await kv(['SREM', K.mediaIndex, clean])
      return send(res, 200, { ok: true })
    }
    return send(res, 405, { error: 'Method not allowed' })
  } catch (e) {
    return send(res, 500, { error: String(e.message || e) })
  }
}
