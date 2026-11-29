const { sb, makeToken, checkToken, passwordOk, readBody } = require('./_lib');

// Admin only. Login password = SESSION_SECRET (env var).
// Actions: login | list | create | update | delete
module.exports = async (req, res) => {
  const action = req.query.action;
  try {
    if (action === 'login') {
      const body = JSON.parse((await readBody(req)).toString() || '{}');
      if (!passwordOk(body.password)) { await new Promise(r => setTimeout(r, 800)); return res.status(401).json({ error: 'كلمة السر غلط' }); }
      return res.json({ token: makeToken() });
    }
    if (!checkToken(req)) return res.status(401).json({ error: 'سجّل الدخول' });

    if (action === 'list') {
      const r = await sb('/rest/v1/alahmady_posts?select=*&order=created_at.desc');
      if (!r.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
      return res.json(await r.json());
    }
    if (action === 'create') {
      const m = JSON.parse((await readBody(req)).toString() || '{}');
      const title = String(m.title || '').trim();
      const body = String(m.body || '').trim();
      const media_url = String(m.media_url || '').trim() || null;
      const media_type = ['none', 'image', 'audio', 'video'].includes(m.media_type) ? m.media_type : (media_url ? 'image' : 'none');
      if (!title) return res.status(400).json({ error: 'العنوان مطلوب' });
      if (media_url && !/^https:\/\//.test(media_url)) return res.status(400).json({ error: 'رابط الوسائط لازم يبدأ بـ https://' });
      const ins = await sb('/rest/v1/alahmady_posts', { method: 'POST',
        body: JSON.stringify({ title, body, media_url, media_type }),
        headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' } });
      if (!ins.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
      const rows = await ins.json();
      return res.json({ ok: true, post: rows[0] || null });
    }
    if (action === 'update') {
      const m = JSON.parse((await readBody(req)).toString() || '{}');
      const id = Number(m.id);
      if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'معرّف غلط' });
      const patch = {};
      if (typeof m.title === 'string' && m.title.trim()) patch.title = m.title.trim();
      if (typeof m.body === 'string') patch.body = m.body;
      if (typeof m.media_url === 'string') patch.media_url = m.media_url.trim() || null;
      if (['none', 'image', 'audio', 'video'].includes(m.media_type)) patch.media_type = m.media_type;
      if (!Object.keys(patch).length) return res.status(400).json({ error: 'مفيش حاجة تتعدل' });
      const up = await sb(`/rest/v1/alahmady_posts?id=eq.${id}`, { method: 'PATCH',
        body: JSON.stringify(patch),
        headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' } });
      if (!up.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
      return res.json({ ok: true });
    }
    if (action === 'delete') {
      const id = Number(req.query.id);
      if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'معرّف غلط' });
      const del = await sb(`/rest/v1/alahmady_posts?id=eq.${id}`, { method: 'DELETE' });
      if (!del.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
      return res.json({ ok: true });
    }
    res.status(404).json({ error: 'unknown' });
  } catch (e) { res.status(500).json({ error: 'خطأ: ' + e.message }); }
};
