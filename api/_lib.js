// منشورات الأحمدي — أدوات مشتركة (نفس نمط موقع التحديثات ahmadi-updates).
// Supabase عبر REST بمفتاح service_role (السيرفر فقط)؛ الجلسة بتوقيع HMAC
// بمفتاح SESSION_SECRET؛ كلمة سر الأدمن هي نفس قيمة SESSION_SECRET
// (تُقارن مقارنة ثابتة الزمن ولا تُطبع أو تُرسل للعميل أبداً).
const crypto = require('crypto');
const SB = () => process.env.SUPABASE_URL;
const KEY = () => process.env.SUPABASE_SERVICE_KEY;
const sbHeaders = (extra = {}) => ({ apikey: KEY(), Authorization: 'Bearer ' + KEY(), ...extra });

exports.sb = async (path, opts = {}) => {
  const r = await fetch(SB() + path, { ...opts, headers: sbHeaders(opts.headers) });
  return r;
};

const sign = (p) => crypto.createHmac('sha256', process.env.SESSION_SECRET).update(p).digest('hex');
exports.makeToken = () => { const exp = Date.now() + 12 * 3600e3; return exp + '.' + sign(String(exp)); };
exports.checkToken = (req) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  const [exp, sig] = t.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = sign(exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
};
// كلمة السر = SESSION_SECRET نفسه (env var على Vercel فقط).
exports.passwordOk = (pw) => {
  const secret = process.env.SESSION_SECRET || '';
  if (!secret || !pw) return false;
  const a = Buffer.from(String(pw)), b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
exports.readBody = (req) => new Promise((res, rej) => {
  const c = []; req.on('data', d => c.push(d)); req.on('end', () => res(Buffer.concat(c))); req.on('error', rej);
});
