// سعر الدهب في مصر لحاسبة السبايك (/gold/).
// بنقرا صفحة أسعار الصاغة من السيرفر (عشان المتصفح ما يقدرش يقراها مباشرة)، ونخزن الرد على Vercel ربع ساعة.
// لو القراية فشلت بنرجّع ok:false، والصفحة بتستخدم آخر سعر معروف وتقول إنه مش متحدث.

const SRC = "https://www.gold-price-today.com/egypt/";
let memo = null; // آخر سعر نجح، طول ما الفانكشن صاحية

// سعر الأونصة العالمي بالدولار (طلب مهاب 30 ديسمبر): مصدر عالمي مجاني من غير مفتاح ومسموح للمواقع التجارية، ومعاه احتياطي.
// xaus.com: «can be used in commercial websites and apps»، بيتحدث كل 30 ثانية. metalcharts.org: الاستخدام التجاري مسموح بشرط لينك للمصدر.
const OZ_SRC = [
  { name: "xaus.com", url: "https://xaus.com/api/v1/spot", pick: j => j && (j.spot_usd_oz ?? (j.data && j.data.spot_usd_oz)) },
  { name: "metalcharts.org", url: "https://api.metalcharts.org/v1/gold", pick: j => j && (j.price ?? j.spot ?? j.value ?? (j.data && (j.data.price ?? j.data.spot))) },
];
async function worldOz() {
  for (const s of OZ_SRC) {
    try {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 4000);
      const r = await fetch(s.url, { signal: c.signal, headers: { Accept: "application/json", "User-Agent": "eldahab.org price page" } });
      if (!r.ok) { clearTimeout(t); continue; }
      const j = await r.json(); clearTimeout(t);
      const v = Number(s.pick(j));
      if (v > 500 && v < 50000) return { v: Math.round(v * 100) / 100, src: s.name, at: new Date().toISOString() };
    } catch (e) {}
  }
  return null;
}

const AR = "٠١٢٣٤٥٦٧٨٩";
const digits = s => String(s).replace(/[٠-٩]/g, d => String(AR.indexOf(d)));
const num = s => Number(digits(s).replace(/[,٬\s]/g, ""));

function text(html) {
  return digits(html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/٬/g, ",")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ");
}

function parse(html) {
  const t = text(html);
  const row = k => {
    const m = t.match(new RegExp("عيار\\s*" + k + "\\s+([\\d,.]+)\\s*جنيه\\s+([\\d,.]+)\\s*جنيه"));
    if (!m) return null;
    const sell = num(m[1]), buy = num(m[2]);
    if (!(sell > 1000 && sell < 100000 && buy > 1000 && buy <= sell && sell - buy < sell * 0.05)) return null;
    return { sell, buy };
  };
  const k24 = row(24), k21 = row(21), k18 = row(18);
  if (!k24) return null;

  // وقت التحديث زي ما الموقع كاتبه
  let srcTime = "";
  const tm = digits(html).match(/<time[^>]*>([^<]{4,60})<\/time>/i);
  if (tm) srcTime = tm[1].replace(/\s+/g, " ").trim();

  // جدول الأيام اللي فاتت: اليوم، التاريخ، عيار 24، عيار 21
  const hist = [];
  const re = /(السبت|الأحد|الاحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس|الجمعة)\s+(\d{1,2})\s+([^\s\d]{3,10})\s+([\d,]{4,7})\s+([\d,]{4,7})/g;
  let m;
  while ((m = re.exec(t)) && hist.length < 12) {
    const a = num(m[4]), b = num(m[5]);
    if (a > 1000 && a < 100000 && b > 1000 && b < a) {
      const d = m[2] + " " + m[3];
      if (!hist.some(h => h.d === d)) hist.push({ d, k24: a, k21: b });
    }
  }
  // الدولار: سعر البنك و«دولار الصاغة» (الدولار المحسوب جوه سعر الدهب)، والأونصة بالدولار
  let usd = null, oz = null;
  const mu = t.match(/دولار الصاغة\s+([\d,.]+)\s*جنيه\s+مقابل\s+([\d,.]+)\s*جنيه\s+في البنك/);
  if (mu) { const g = num(mu[1]), b = num(mu[2]); if (g > 10 && g < 500 && b > 10 && b < 500) usd = { gold: g, bank: b }; }
  const mo = t.match(/الأونصة بالدولار\s+([\d,.]+)\s*دولار/);
  if (mo) { const v = num(mo[1]); if (v > 500 && v < 50000) oz = v; }
  // لو الموقع ما كتبش دولار الصاغة، نحسبه من سعر الأونصة بالجنيه والدولار
  if (usd && !usd.gold && oz) usd.gold = Math.round(k24.sell * 31.1035 / oz * 100) / 100;
  return { k24, k21, k18, usd, oz, srcTime, hist };
}

module.exports = async (req, res) => {
  const send = (code, body, cache) => {
    res.statusCode = code;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", cache);
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.end(JSON.stringify(body));
  };
  let wz = null;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    wz = Promise.race([worldOz(), new Promise(ok => setTimeout(ok, 4500, null))]); // بيشتغل في نفس الوقت مع قراية سعر الصاغة، وما يأخرش الرد أكتر من 4.5 ثانية
    const r = await fetch(SRC, {
      signal: ctl.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "ar-EG,ar;q=0.9,en;q=0.5",
      },
    });
    clearTimeout(timer);
    if (!r.ok) throw new Error("status " + r.status);
    const p = parse(await r.text());
    if (!p) throw new Error("parse");
    const w = await wz;
    // الأونصة اللي بتتعرض: العالمية لو وصلت ومش بعيدة أوي عن رقم موقع الصاغة، وإلا رقم موقع الصاغة نفسه
    let oz = p.oz, ozSrc = p.oz ? "gold-price-today.com" : null, ozAt = p.oz ? new Date().toISOString() : null;
    if (w && (!p.oz || Math.abs(w.v - p.oz) / p.oz < 0.05)) { oz = w.v; ozSrc = w.src; ozAt = w.at; }
    memo = { ok: true, ...p, oz, ozSrc, ozAt, ozLive: !!oz, src: "gold-price-today.com", at: new Date().toISOString() };
    // ?fresh=1 = الزائر داس «حدّث السعر دلوقتي»: نتخزن دقيقة بس عشان ما نضغطش على موقع السعر
    const fresh = req.query && req.query.fresh;
    return send(200, memo, fresh ? "public, s-maxage=60" : "public, s-maxage=120, stale-while-revalidate=180"); // أقصى عمر للسعر حوالي 5 دقايق، والصفحة بتسأل كل 4 دقايق
  } catch (e) {
    // سعر الصاغة فشل: نرجّع آخر سعر معروف على إنه قديم، والأونصة تفضل طازة بس لو المصدر العالمي رد دلوقتي
    const w = wz ? await wz : null;
    if (memo) return send(200, w ? { ...memo, oz: w.v, ozSrc: w.src, ozAt: w.at, ozLive: true, stale: true } : { ...memo, stale: true, ozLive: false }, "public, s-maxage=120");
    return send(200, { ok: false, why: String(e && e.message || e).slice(0, 60) }, "public, s-maxage=60");
  }
};

module.exports.parse = parse;
