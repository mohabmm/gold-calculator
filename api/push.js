// تسجيل ووقف التذكير اليومي بسعر الدهب، واختيار ساعته، وتجربته.
// GET ?a=key  -> جاهز ولا لأ + المفتاح العام
// POST {a:"sub", sub, src, t, first} / {a:"time", endpoint, t} / {a:"test", endpoint} / {a:"unsub", endpoint}
const { body, send } = require("./_lib");
const { storeReady, vapid, goodEndpoint, subKey, run, sendEmpty, cairoNow } = require("./_push");

const ip = req => String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim().slice(0, 60);
const goodTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || ""));

module.exports = async (req, res) => {
  if (!storeReady()) return send(res, 200, { ready: false });
  try {
    if (req.method === "GET" && req.query && req.query.a === "subs") {
      // ملخص بس (من غير عناوين): عدد المشتركين حسب خدمة الإشعارات والساعة
      const [all] = await run([["HGETALL", "push:subs"]]);
      const out = []; const list = all || [];
      for (let i = 0; i < list.length; i += 2) { try { const o = JSON.parse(list[i + 1]); out.push({ host: new URL(o.e).hostname, t: o.t || "", d: o.d || "", src: o.src || "", at: o.at || 0, last: o.r || "" }); } catch (e) {} }
      return send(res, 200, { n: out.length, subs: out });
    }
    if (req.method === "GET") return send(res, 200, { ready: true, key: vapid().pub });
    if (req.method !== "POST") return send(res, 405, { ok: false });
    const b = await body(req);
    const rl = "push:rl:" + ip(req);
    const [n] = await run([["INCR", rl], ["EXPIRE", rl, 900]]);
    if (Number(n) > 60) return send(res, 429, { ok: false });

    if (b.a === "sub") {
      const s = b.sub || {};
      if (!goodEndpoint(s.endpoint) || String(s.endpoint).length > 800) return send(res, 400, { ok: false });
      const k = subKey(s.endpoint);
      const [old] = await run([["HGET", "push:subs", k]]);
      let o = {}; try { o = JSON.parse(old || "{}"); } catch (e) {}
      const src = String(b.src || "").replace(/[^a-z]/g, "").slice(0, 6) || o.src || "";
      const t = goodTime(b.t) ? b.t : (o.t || "09:00");
      // أول مرة: الإشعار التجريبي اللي بنبعته دلوقتي بيتحسب بتاع النهارده لو ميعاده عدّى
      const now = cairoNow();
      const d = o.d || (b.first === true && t <= now.hm ? now.day : "");
      await run([["HSET", "push:subs", k, JSON.stringify({ e: s.endpoint, src, t, d, at: o.at || Date.now() })]]);
      if (b.first === true && !old) {
        let st = "err"; try { st = await sendEmpty(s.endpoint); } catch (e) {}
        try { const o2 = JSON.parse((await run([["HGET", "push:subs", k]]))[0]); const n2 = cairoNow(); o2.r = n2.day + " " + n2.hm + " first " + st; await run([["HSET", "push:subs", k, JSON.stringify(o2)]]); } catch (e) {}
      }
      return send(res, 200, { ok: true, t });
    }
    if (b.a === "time") {
      if (!goodTime(b.t) || !b.endpoint) return send(res, 400, { ok: false });
      const k = subKey(String(b.endpoint));
      const [old] = await run([["HGET", "push:subs", k]]);
      if (!old) return send(res, 404, { ok: false });
      const o = JSON.parse(old); o.t = b.t;
      // لو اختار ساعة لسه ما جتش النهارده، يوصله النهارده كمان
      if (o.d === cairoNow().day && b.t > cairoNow().hm) o.d = "";
      await run([["HSET", "push:subs", k, JSON.stringify(o)]]);
      return send(res, 200, { ok: true, t: b.t });
    }
    if (b.a === "test") {
      if (!goodEndpoint(b.endpoint)) return send(res, 400, { ok: false });
      const k = subKey(String(b.endpoint));
      const [has, free] = await run([["HEXISTS", "push:subs", k], ["SET", "push:test:" + k, "1", "NX", "EX", 30]]);
      if (!has) return send(res, 404, { ok: false });
      if (!free) return send(res, 429, { ok: false, wait: true });
      const st = await sendEmpty(String(b.endpoint));
      try { const [cur] = await run([["HGET", "push:subs", k]]); const o = JSON.parse(cur); const n = cairoNow(); o.r = n.day + " " + n.hm + " test " + st; await run([["HSET", "push:subs", k, JSON.stringify(o)]]); } catch (e) {}
      return send(res, 200, { ok: st >= 200 && st < 300, st });
    }
    if (b.a === "unsub") {
      if (b.endpoint) await run([["HDEL", "push:subs", subKey(String(b.endpoint))]]);
      return send(res, 200, { ok: true });
    }
    return send(res, 400, { ok: false });
  } catch (e) { return send(res, 500, { ok: false }); }
};
