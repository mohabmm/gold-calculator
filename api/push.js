// تسجيل ووقف التذكير اليومي بسعر الدهب.
// GET ?a=key  -> جاهز ولا لأ + المفتاح العام
// POST {a:"sub", sub} / {a:"unsub", endpoint}
const { redis, body, send, tooMany, countFail } = require("./_lib");
const { storeReady, vapid, goodEndpoint, subKey } = require("./_push");

module.exports = async (req, res) => {
  if (!storeReady()) return send(res, 200, { ready: false });
  try {
    if (req.method === "GET") { const v = await vapid(); return send(res, 200, { ready: true, key: v.pub }); }
    if (req.method !== "POST") return send(res, 405, { ok: false });
    if (await tooMany("push", req, 30)) return send(res, 429, { ok: false });
    await countFail("push", req);
    const b = await body(req);
    if (b.a === "sub") {
      const s = b.sub || {};
      if (!goodEndpoint(s.endpoint) || String(s.endpoint).length > 800) return send(res, 400, { ok: false });
      const src = String(b.src || "").replace(/[^a-z]/g, "").slice(0, 6);
      await redis(["HSET", "push:subs", subKey(s.endpoint), JSON.stringify({ e: s.endpoint, src, at: Date.now() })]);
      return send(res, 200, { ok: true });
    }
    if (b.a === "unsub") {
      if (b.endpoint) await redis(["HDEL", "push:subs", subKey(String(b.endpoint))]);
      return send(res, 200, { ok: true });
    }
    return send(res, 400, { ok: false });
  } catch (e) { return send(res, 500, { ok: false }); }
};
