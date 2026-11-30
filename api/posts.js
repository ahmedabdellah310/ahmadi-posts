const { sb } = require('./_lib');
// Public. Lists every post, newest first, with like_count + comment_count.
async function countByPost(table) {
  const counts = {};
  try {
    const r = await sb(`/rest/v1/${table}?select=post_id&limit=10000`);
    if (!r.ok) return counts;
    const rows = await r.json();
    for (const x of rows || []) counts[x.post_id] = (counts[x.post_id] || 0) + 1;
  } catch (e) { /* counts stay 0 on error */ }
  return counts;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const r = await sb('/rest/v1/alahmady_posts?select=id,title,body,media_url,media_type,created_at&order=created_at.desc');
    if (!r.ok) return res.status(500).json({ error: 'قاعدة البيانات رفضت' });
    const rows = await r.json();
    const [likes, comments] = await Promise.all([countByPost('post_likes'), countByPost('post_comments')]);
    res.status(200).json((rows || []).map(x => ({
      id: x.id, title: x.title, body: x.body,
      media_url: x.media_url, media_type: x.media_type,
      created_at: x.created_at,
      like_count: likes[x.id] || 0,
      comment_count: comments[x.id] || 0,
    })));
  } catch (e) { res.status(500).json({ error: 'خطأ: ' + e.message }); }
};
