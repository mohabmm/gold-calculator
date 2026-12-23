// نتايج طلبة لعبة الاستاتيكا لكل مدرس، ولوحة المدرس بتقراها برقم سري المدرس بيختاره أول مرة
// التخزين: Upstash لو متوصل (KV_REST_API_URL و KV_REST_API_TOKEN)، وإلا مخزن Vercel اللي بيدي REDIS_URL (نفس مخزن الحاسبة، ومفاتيح اللعبة كلها تحت sg: فمابتلمسش مفاتيحها). لو مفيش ولا واحد، اللعبة شغالة عادي واللوحة بتقول كده.
const crypto = require("crypto");
const L = require("./_lib");
const R = require("./_redis");

const up = () => { const e = L.env(); return !!(e.url && e.token); };
const on = () => up() || R.ready();
// كل أمر مفتاحه في الخانة التانية؛ على مخزن REDIS_URL بنحط قبله sg: علشان مفاتيح اللعبة تفضل لوحدها
const pk = c => (up() ? c : [c[0], "sg:" + c[1]].concat(c.slice(2)));
async function db(c) { if (up()) return L.redis(c); return (await R.run([pk(c)]))[0]; }
async function dbp(cs) { if (!cs.length) return []; if (up()) return L.pipe(cs); return R.run(cs.map(pk)); }
const ipOf = req => String(req.headers["x-forwarded-for"] || (req.socket && req.socket.remoteAddress) || "x").split(",")[0].trim();
async function tooMany(kind, req, limit) { try { return Number((await db(["GET", "rl:" + kind + ":" + ipOf(req)])) || 0) >= limit; } catch (e) { return false; } }
async function hit(kind, req) { try { const k = "rl:" + kind + ":" + ipOf(req); await dbp([["INCR", k], ["EXPIRE", k, 900]]); } catch (e) {} }
const salt = () => up() ? L.env().token.slice(0, 12) : crypto.createHash("sha256").update("salt|" + (process.env.REDIS_URL || "")).digest("hex").slice(0, 12);
const clean = (s, n) => String(s || "").replace(/[\u0000-\u001f<>&"'`\\]/g, "").trim().replace(/\s+/g, " ").slice(0, n);
// اسم المدرس من اللينك: من غير ألقاب، والهمزات والتاء المربوطة متوحدة، علشان «أحمد» و«احمد» يبقوا نفس المدرس
function normT(s) {
  return clean(s, 60).toLowerCase()
    .replace(/^(مستر|مستر\.|مس|ميس|الأستاذ|الاستاذ|أستاذ|استاذ|أ\/|ا\/|أ\.|mr\.?|mrs\.?|ms\.?|miss)\s*/i, "")
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\u064B-\u0652]/g, "").trim().slice(0, 40);
}
const tkey = t => crypto.createHash("sha256").update("st|" + normT(t)).digest("hex").slice(0, 20);
const pinHash = (tk, pin) => crypto.createHash("sha256").update("pin|" + tk + "|" + pin + "|" + salt()).digest("hex");
const goodDev = d => typeof d === "string" && /^[a-z0-9]{6,40}$/i.test(d);
const int = (v, max) => { const x = Math.floor(Number(v)); return isFinite(x) && x >= 0 ? Math.min(x, max) : 0; };
const half = (v, max) => { const x = Math.floor(Number(v) * 2) / 2; return isFinite(x) && x >= 0 ? Math.min(x, max) : 0; }; // exam marks come in halves

// أسبوع التحدي بيبدأ السبت ١٢ بالليل بتوقيت القاهرة
function weekStart(now) { const c = 2 * 3600e3, t = (now || Date.now()) + c, d = new Date(t), since = (d.getUTCDay() + 1) % 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - since * 86400e3 - c; }
const weekRight = (x, ws) => Object.values(x.runs || {}).reduce((a, r) => a + ((r[4] || 0) >= ws ? (r[1] || 0) : 0), 0) + ((x.exam && x.exam.at >= ws) ? (x.exam.ok || 0) : 0);
const first = n => String(n || "").split(" ")[0].slice(0, 16);
function board(all, ws, meDev) {
  const rows = all.map(x => ({ n: first(x.name), r: weekRight(x, ws), me: x.dev === String(meDev || "").slice(0, 6) })).filter(x => x.r > 0).sort((a, b) => b.r - a.r);
  const mi = rows.findIndex(x => x.me);
  return { top: rows.slice(0, 5).map((x, i) => ({ i: i + 1, n: x.n, r: x.r, me: x.me })), me: mi >= 0 ? { i: mi + 1, r: rows[mi].r } : null, of: rows.length };
}
async function students(tk) {
  const arr = (await db(["HGETALL", "sr:" + tk])) || [];
  const out = [];
  for (let i = 0; i < arr.length; i += 2) {
    try { const o = JSON.parse(arr[i + 1]); o.dev = String(arr[i]).slice(0, 6); out.push(o); } catch (e) {}
  }
  return out;
}

module.exports = async (req, res) => {
  if (req.method === "GET") return L.send(res, 200, { ok: true, on: on() });
  if (req.method !== "POST") return L.send(res, 405, { ok: false });
  if (!on()) return L.send(res, 200, { ok: false, why: "setup" });
  const b = await L.body(req);
  const name = normT(b.t);
  if (!name) return L.send(res, 200, { ok: false, why: "teacher" });
  const tk = tkey(name);
  try {
    if (b.action === "put") {
      if (await tooMany("sres", req, 200)) return L.send(res, 429, { ok: false });
      const dev = String(b.dev || ""), r = b.run || {};
      if (!goodDev(dev) || !/^[a-z0-9]{4,20}$/i.test(String(r.id || ""))) return L.send(res, 200, { ok: false, why: "bad" });
      const n = int(r.n, 60), ok = Math.min(int(r.ok, 60), n), si = int(r.si, 5);
      const old = await db(["HGET", "sr:" + tk, dev]);
      let s = {}; try { s = JSON.parse(old || "{}") || {}; } catch (e) { s = {}; }
      const now = Date.now();
      s.name = clean(b.name, 30) || s.name || "";
      s.first = s.first || now; s.last = now;
      s.runs = s.runs && typeof s.runs === "object" ? s.runs : {};
      if (r.exam) { const ex = r.exam, les = Array.isArray(ex.les) ? ex.les.slice(0, 6).map(v => [half(v && v[0], 20), half(v && v[1], 20)]) : [];
        const en = half(ex.n, 40), eo = Math.min(half(ex.ok, 40), en); s.exam = { ok: eo, n: en, les, at: now, sec: int(ex.sec, 7200), best: Math.max(eo, (s.exam && s.exam.best) || 0) }; }
      else s.runs[String(r.id)] = [si, ok, n, r.won ? 1 : 0, now, int(r.coins, 5000)];
      if (b.streak != null) s.streak = int(b.streak, 999);
      const ids = Object.keys(s.runs).sort((x, y) => s.runs[y][4] - s.runs[x][4]);
      ids.slice(60).forEach(k => delete s.runs[k]);
      await dbp([["HSET", "sr:" + tk, dev, JSON.stringify(s)], ["SADD", "srt", tk], ["HSETNX", "srn", tk, clean(b.t, 40)]]);
      // ترتيب الطالب بين طلبة نفس المدرس: بعدد الإجابات الصح كلها
      const all = await students(tk), score = x => Object.values(x.runs || {}).reduce((a, r) => a + (r[1] || 0), 0);
      const mine = score(s), rank = 1 + all.filter(x => score(x) > mine).length;
      const ws = weekStart(now), bd = board(all, ws, dev);
      return L.send(res, 200, { ok: true, rank, of: all.length, right: mine, week: bd });
    }
    if (b.action === "board") { // تحدي الأسبوع: أسماء أولى بس، من غير أرقام ولا تفاصيل
      if (await tooMany("sboard", req, 60)) return L.send(res, 429, { ok: false });
      const all = await students(tk); return L.send(res, 200, { ok: true, week: board(all, weekStart(), b.dev) });
    }
    if (b.action === "claim") {
      const pin = String(b.pin || "").replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
      if (!/^\d{4,8}$/.test(pin)) return L.send(res, 200, { ok: false, why: "pin" });
      const set = await db(["SETNX", "sp:" + tk, pinHash(tk, pin)]);
      if (set !== 1) return L.send(res, 200, { ok: false, why: "taken" });
      return L.send(res, 200, { ok: true, students: await students(tk) });
    }
    if (b.action === "view") {
      if (await tooMany("sview", req, 20)) return L.send(res, 429, { ok: false, why: "slow" });
      const stored = await db(["GET", "sp:" + tk]);
      if (!stored) return L.send(res, 200, { ok: true, claim: true, count: int(await db(["HLEN", "sr:" + tk]), 100000) });
      const pin = String(b.pin || "").replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
      if (!pin || !L.same(stored, pinHash(tk, pin))) { await hit("sview", req); return L.send(res, 200, { ok: false, why: "pin" }); }
      return L.send(res, 200, { ok: true, students: await students(tk) });
    }
    if (b.action === "reset") { // صاحب الموقع بس: لو مدرس نسي رقمه
      const key = req.headers["x-admin-key"] || "";
      if (!L.env().admin || !key || !L.same(key, L.env().admin)) return L.send(res, 401, { ok: false });
      await db(["DEL", "sp:" + tk]);
      return L.send(res, 200, { ok: true });
    }
    return L.send(res, 400, { ok: false });
  } catch (e) {
    return L.send(res, 200, { ok: false, why: "store" });
  }
};
module.exports.normT = normT;
