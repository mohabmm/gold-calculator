// عدّاد يومي حسب المصدر للأرقام المهمة (بيكمّل العدّاد الإجمالي، مش بيحل محله)
// GET ?k=calc_dev&s=gads  -> +1 في يوم القاهرة النهارده
// GET ?a=days&n=14        -> أرقام آخر n يوم
const { send } = require("./_lib");
const { storeReady, run, cairoNow } = require("./_push");

const KEYS = new Set(["visit","visitor","calc","calc_dev","share","push_on_dev","a2hs_ok","a2hs_tap_dev","return","return_dev","buy_tap_dev","buy_send","own_dev","back_show","link_open_dev","lang_en"]);
const SRCS = new Set(["gads","fbg","fb","oth"]);
const ip = req => String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim().slice(0, 60);
function dayMinus(day, i) { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - i); return d.toISOString().slice(0, 10); }

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!storeReady()) return send(res, 200, { ready: false });
  const q = req.query || {};
  try {
    if (q.a === "days") {
      const n = Math.min(Math.max(parseInt(q.n, 10) || 14, 1), 60);
      const today = cairoNow().day, days = [];
      for (let i = 0; i < n; i++) days.push(dayMinus(today, i));
      const r = await run(days.map(d => ["HGETALL", "m:" + d]));
      const out = {};
      days.forEach((d, i) => { const o = {}, l = r[i] || []; for (let j = 0; j < l.length; j += 2) o[l[j]] = Number(l[j + 1]) || 0; out[d] = o; });
      return send(res, 200, { ready: true, today, days: out });
    }
    const k = String(q.k || ""), s = String(q.s || "");
    if (!KEYS.has(k) || !SRCS.has(s)) return send(res, 400, { ok: false });
    const rl = "m:rl:" + ip(req);
    const [c] = await run([["INCR", rl], ["EXPIRE", rl, 600]]);
    if (Number(c) > 300) return send(res, 429, { ok: false });
    const h = "m:" + cairoNow().day;
    await run([["HINCRBY", h, k + "__" + s, 1], ["HINCRBY", h, k + "__all", 1], ["EXPIRE", h, 60 * 60 * 24 * 400]]);
    return send(res, 200, { ok: true });
  } catch (e) { return send(res, 200, { ok: false }); }
};
