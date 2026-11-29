const { sb } = require('./_lib');
// Public. Lists every post, newest first.
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const r = await sb('/rest/v1/alahmady_posts?select=id,title,body,media_url,media_type,created_at&order=created_at.desc');
    if (!r.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
    const rows = await r.json();
    res.status(200).json((rows || []).map(x => ({
      id: x.id, title: x.title, body: x.body,
      media_url: x.media_url, media_type: x.media_type,
      created_at: x.created_at,
    })));
  } catch (e) { res.status(500).json({ error: 'خطأ: ' + e.message }); }
};
