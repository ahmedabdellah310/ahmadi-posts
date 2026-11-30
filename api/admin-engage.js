const { sb, checkToken, readBody } = require('./_lib');

// Admin only (same HMAC token as /api/admin — checkToken from _lib.js).
// GET  ?action=list&post_id=<id>            — list that post's comments
// POST ?action=pin|unpin|delete  {comment_id, post_id}
//   pin: unpins any other pinned comment on the post first, then pins this one.
// All writes go through the service key (bypasses RLS — anon has no
// update/delete policies on post_comments).
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!checkToken(req)) return res.status(401).json({ error: 'سجّل الدخول' });
    const action = req.query.action;

    if (action === 'list') {
      const post_id = Number(req.query.post_id);
      if (!Number.isInteger(post_id) || post_id < 1) return res.status(400).json({ error: 'post_id غلط' });
      const r = await sb(`/rest/v1/post_comments?post_id=eq.${post_id}&select=id,post_id,author_name,body,pinned,device_id,created_at&order=pinned.desc,created_at.asc`);
      if (!r.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
      return res.json(await r.json());
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
    const m = JSON.parse((await readBody(req)).toString() || '{}');
    const comment_id = Number(m.comment_id);
    const post_id = Number(m.post_id);
    if (!Number.isInteger(comment_id) || comment_id < 1) return res.status(400).json({ error: 'comment_id غلط' });
    if (!Number.isInteger(post_id) || post_id < 1) return res.status(400).json({ error: 'post_id غلط' });

    if (action === 'pin') {
      const un = await sb(`/rest/v1/post_comments?post_id=eq.${post_id}&pinned=eq.true`, { method: 'PATCH',
        body: JSON.stringify({ pinned: false }),
        headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' } });
      if (!un.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
      const pin = await sb(`/rest/v1/post_comments?id=eq.${comment_id}&post_id=eq.${post_id}`, { method: 'PATCH',
        body: JSON.stringify({ pinned: true }),
        headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' } });
      if (!pin.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
      return res.json({ ok: true });
    }
    if (action === 'unpin') {
      const up = await sb(`/rest/v1/post_comments?id=eq.${comment_id}&post_id=eq.${post_id}`, { method: 'PATCH',
        body: JSON.stringify({ pinned: false }),
        headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' } });
      if (!up.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
      return res.json({ ok: true });
    }
    if (action === 'delete') {
      const del = await sb(`/rest/v1/post_comments?id=eq.${comment_id}&post_id=eq.${post_id}`, { method: 'DELETE' });
      if (!del.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
      return res.json({ ok: true });
    }
    res.status(404).json({ error: 'unknown' });
  } catch (e) { res.status(500).json({ error: 'خطأ: ' + e.message }); }
};
