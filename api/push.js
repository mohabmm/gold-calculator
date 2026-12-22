// تسجيل ووقف التذكير اليومي بسعر الدهب.
// GET ?a=key  -> جاهز ولا لأ + المفتاح العام
// POST {a:"sub", sub, src} / {a:"unsub", endpoint}
const { body, send } = require("./_lib");
const { storeReady, vapid, goodEndpoint, subKey, run, sendEmpty } = require("./_push");

const ip = req => String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim().slice(0, 60);

module.exports = async (req, res) => {
  if (!storeReady()) return send(res, 200, { ready: false });
  try {
    if (req.method === "GET") return send(res, 200, { ready: true, key: vapid().pub });
    if (req.method !== "POST") return send(res, 405, { ok: false });
    const b = await body(req);
    const rl = "push:rl:" + ip(req);
    if (b.a === "sub") {
      const s = b.sub || {};
      if (!goodEndpoint(s.endpoint) || String(s.endpoint).length > 800) return send(res, 400, { ok: false });
      const src = String(b.src || "").replace(/[^a-z]/g, "").slice(0, 6);
      const out = await run([["INCR", rl], ["EXPIRE", rl, 900], ["HSET", "push:subs", subKey(s.endpoint), JSON.stringify({ e: s.endpoint, src, at: Date.now() })]]);
      if (Number(out[0]) > 40) await run([["HDEL", "push:subs", subKey(s.endpoint)]]);
      // أول مرة يفعّل: نبعتله إشعار سعر النهارده على طول، عشان يتأكد إنه شغال
      else if (b.first === true && Number(out[2]) === 1) { try { await sendEmpty(s.endpoint); } catch (e) {} }
      return send(res, Number(out[0]) > 40 ? 429 : 200, { ok: Number(out[0]) <= 40 });
    }
    if (b.a === "unsub") {
      if (b.endpoint) await run([["HDEL", "push:subs", subKey(String(b.endpoint))]]);
      return send(res, 200, { ok: true });
    }
    return send(res, 400, { ok: false });
  } catch (e) { return send(res, 500, { ok: false }); }
};
