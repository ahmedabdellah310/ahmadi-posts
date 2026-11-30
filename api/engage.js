const { sb, readBody } = require('./_lib');
// Public, anonymous. Action "unlike": removes this device's like for a post.
// Anon cannot delete (post_likes has no delete policy), so unliking goes
// through the service key here. No auth needed — a like is anonymous.
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    const m = JSON.parse((await readBody(req)).toString() || '{}');
    if (m.action !== 'unlike') return res.status(400).json({ error: 'action غير معروف' });
    const post_id = Number(m.post_id);
    const device_id = String(m.device_id || '').trim();
    if (!Number.isInteger(post_id) || post_id < 1) return res.status(400).json({ error: 'post_id غلط' });
    if (!device_id || device_id.length > 128) return res.status(400).json({ error: 'device_id غلط' });
    const del = await sb(`/rest/v1/post_likes?post_id=eq.${post_id}&device_id=eq.${encodeURIComponent(device_id)}`, { method: 'DELETE' });
    if (!del.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
    return res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: 'خطأ: ' + e.message }); }
};
