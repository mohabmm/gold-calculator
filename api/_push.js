// أدوات التذكير اليومي بسعر الدهب (إشعارات الموبايل). فايل _ ما بيتنشرش كرابط.
// المفاتيح بتتعمل لوحدها أول مرة وبتتحفظ في نفس المخزن، فمحتاجين بس المخزن يبقى متوصل بالمشروع.
const crypto = require("crypto");
const { env, redis } = require("./_lib");

const b64u = buf => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = s => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");
const storeReady = () => { const c = env(); return !!(c.url && c.token); };

async function vapid() {
  let j = await redis(["GET", "push:vapid"]);
  if (!j) {
    const { privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    await redis(["SET", "push:vapid", JSON.stringify(privateKey.export({ format: "jwk" })), "NX"]);
    j = await redis(["GET", "push:vapid"]);
  }
  const jwk = JSON.parse(j);
  const pub = b64u(Buffer.concat([Buffer.from([4]), fromB64u(jwk.x), fromB64u(jwk.y)]));
  return { jwk, pub };
}

// خدمات الإشعارات المعروفة بس (جوجل، موزيلا، أبل، مايكروسوفت)، عشان محدش يخلي السيرفر يكلّم أي حتة
function goodEndpoint(u) {
  try {
    const x = new URL(u);
    if (x.protocol !== "https:") return false;
    return /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/i.test(x.hostname);
  } catch (e) { return false; }
}
const subKey = ep => crypto.createHash("sha256").update(ep).digest("hex").slice(0, 32);

// إشارة فاضية (من غير محتوى)، والعامل على الموبايل بيجيب السعر بنفسه
async function sendEmpty(endpoint, v) {
  const aud = new URL(endpoint).origin;
  const head = b64u(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const claims = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "https://eldahab.org" }));
  const key = crypto.createPrivateKey({ key: v.jwk, format: "jwk" });
  const sig = b64u(crypto.sign("sha256", Buffer.from(head + "." + claims), { key, dsaEncoding: "ieee-p1363" }));
  const r = await fetch(endpoint, { method: "POST", headers: { TTL: "43200", Urgency: "normal", "Content-Length": "0", Authorization: "vapid t=" + head + "." + claims + "." + sig + ", k=" + v.pub } });
  return r.status;
}

function hit(k) { return fetch("https://abacus.jasoncameron.dev/hit/gold_mm_2026/" + k).catch(() => {}); }

module.exports = { storeReady, vapid, goodEndpoint, subKey, sendEmpty, hit };
