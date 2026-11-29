// POST /api/upload-media — رفع صور المنشورات فقط (أدمن فقط).
// الصور: مسار سيرفر إلى imgbb (المفتاح من env var IMGBB_API_KEY فقط).
// الصوت والفيديو: يُرفعان مباشرة من المتصفح إلى Cloudinary
// (unsigned preset alahmady_voice) — هذا المسار يرفضهما برسالة واضحة.
// لا ملفات على Supabase أبداً. Plain Node, no dependencies (Vercel serverless, CommonJS).
const { checkToken } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!checkToken(req)) return res.status(401).json({ error: 'سجّل الدخول' });

  const chunks = [];
  let size = 0;
  try {
    for await (const c of req) {
      size += c.length;
      if (size > 32 * 1024 * 1024) return res.status(413).json({ error: 'File too large' });
      chunks.push(c);
    }
  } catch (e) {
    return res.status(400).json({ error: 'Could not read upload body' });
  }
  const body = Buffer.concat(chunks);
  const contentType = req.headers['content-type'] || '';
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!boundaryMatch) return res.status(400).json({ error: 'No file uploaded' });
  const boundary = Buffer.from('--' + (boundaryMatch[1] || boundaryMatch[2]).trim());

  let file = null;
  let start = body.indexOf(boundary);
  while (start !== -1) {
    const next = body.indexOf(boundary, start + boundary.length);
    if (next === -1) break;
    let part = body.subarray(start + boundary.length, next);
    if (part.subarray(0, 2).toString() === '\r\n') part = part.subarray(2);
    if (part.subarray(part.length - 2).toString() === '\r\n') part = part.subarray(0, part.length - 2);
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd !== -1) {
      const headers = part.subarray(0, headerEnd).toString('latin1');
      const nameMatch = headers.match(/name="(fileToUpload|file)"/);
      if (nameMatch) {
        const filenameMatch = headers.match(/filename="([^"]*)"/);
        const typeMatch = headers.match(/Content-Type:\s*([^\r\n]+)/i);
        file = {
          originalname: (filenameMatch && filenameMatch[1]) || 'upload',
          mimetype: (typeMatch && typeMatch[1].trim()) || 'application/octet-stream',
          buffer: part.subarray(headerEnd + 4),
        };
        break;
      }
    }
    start = next;
  }
  if (!file || !file.buffer.length) return res.status(400).json({ error: 'No file uploaded' });
  if (!file.mimetype.startsWith('image/')) {
    return res.status(400).json({ error: 'هذا المسار للصور فقط — الصوت والفيديو يُرفعان مباشرة إلى Cloudinary من صفحة النشر' });
  }

  const imgbbKey = (process.env.IMGBB_API_KEY || '').trim();
  if (!imgbbKey) return res.status(500).json({ error: 'IMGBB_API_KEY غير مضبوط على السيرفر' });
  try {
    const imgbbForm = new FormData();
    imgbbForm.append('image', file.buffer.toString('base64'));
    const imgbbRes = await fetch(
      'https://api.imgbb.com/1/upload?key=' + encodeURIComponent(imgbbKey),
      { method: 'POST', body: imgbbForm, signal: AbortSignal.timeout(120000) }
    );
    const imgbbJson = await imgbbRes.json().catch(() => null);
    const imgbbUrl = imgbbJson && imgbbJson.data && (imgbbJson.data.display_url || imgbbJson.data.url);
    if (imgbbJson && imgbbJson.success && imgbbUrl) return res.json({ success: true, url: imgbbUrl });
    return res.status(500).json({ error: 'imgbb رفض الصورة' });
  } catch (e) {
    return res.status(500).json({ error: 'فشل رفع الصورة', details: e.message });
  }
};
