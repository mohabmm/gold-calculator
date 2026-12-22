// أدوات التذكير اليومي بسعر الدهب (إشعارات الموبايل). فايل _ ما بيتنشرش كرابط.
// المخزن هو Redis بتاع Vercel (REDIS_URL). المخزن ده في الذاكرة بس وممكن يتمسح،
// عشان كده المفتاح بيتحسب من REDIS_URL نفسه (ثابت طول ما المخزن هو هو)، والموبايلات بتسجّل نفسها تاني كل يوم.
const crypto = require("crypto");
const R = require("./_redis");

const b64u = buf => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const storeReady = () => R.ready();

let V = null;
function vapid() {
  if (V) return V;
  const d = crypto.createHash("sha256").update("eldahab-vapid|" + process.env.REDIS_URL).digest();
  const ecdh = crypto.createECDH("prime256v1"); ecdh.setPrivateKey(d);
  const pubRaw = ecdh.getPublicKey(); // 65 بايت: 04 + x + y
  const jwk = { kty: "EC", crv: "P-256", d: b64u(d), x: b64u(pubRaw.slice(1, 33)), y: b64u(pubRaw.slice(33, 65)) };
  V = { jwk, pub: b64u(pubRaw), key: crypto.createPrivateKey({ key: jwk, format: "jwk" }) };
  return V;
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
async function sendEmpty(endpoint) {
  const v = vapid();
  const aud = new URL(endpoint).origin;
  const head = b64u(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const claims = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "https://eldahab.org" }));
  const sig = b64u(crypto.sign("sha256", Buffer.from(head + "." + claims), { key: v.key, dsaEncoding: "ieee-p1363" }));
  const r = await fetch(endpoint, { method: "POST", body: "", headers: { TTL: "43200", Urgency: "high", Authorization: "vapid t=" + head + "." + claims + "." + sig + ", k=" + v.pub } });
  return r.status;
}

// الوقت والتاريخ بتوقيت القاهرة (بيراعي التوقيت الصيفي)
function cairoNow() {
  const p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
  return { day: p.year + "-" + p.month + "-" + p.day, hm: p.hour + ":" + p.minute };
}

// تذكير الزكاة: الزائر بيختار يوم وشهر بالهجري (أم القرى) أو الميلادي، والتذكير بيوصله في اليوم ده كل سنة بتوقيت القاهرة.
// لو اليوم مش موجود في الشهر (زي 30 في شهر 29 يوم)، بيوصله آخر يوم في الشهر.
function calParts(date, c) {
  const p = {};
  new Intl.DateTimeFormat("en-u-ca-" + (c === "h" ? "islamic-umalqura" : "gregory"), { timeZone: "Africa/Cairo", month: "numeric", day: "numeric" }).formatToParts(date).forEach(x => { p[x.type] = x.value; });
  return { m: Number(p.month), d: Number(p.day) };
}
const goodZ = z => !!z && (z.c === "h" || z.c === "g") && Number.isInteger(z.m) && z.m >= 1 && z.m <= 12 && Number.isInteger(z.d) && z.d >= 1 && z.d <= (z.c === "h" ? 30 : 31);
function zMatch(z, date) {
  if (!goodZ(z)) return false;
  const a = calParts(date, z.c);
  if (a.m !== z.m) return false;
  if (a.d === z.d) return true;
  return z.d > a.d && calParts(new Date(date.getTime() + 864e5), z.c).m !== a.m;
}

function hit(k, n) { return fetch("https://abacus.jasoncameron.dev/hit/gold_mm_2026/" + k).catch(() => {}); }

module.exports = { storeReady, vapid, goodEndpoint, subKey, sendEmpty, hit, cairoNow, goodZ, zMatch, run: R.run };
