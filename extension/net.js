/* بيجيب سعر الدهب وجدول الشركات من eldahab.org ويحفظهم على الجهاز. بيقرا أرقام بس، وما بيبعتش أي حاجة عن المستخدم */
var GOLD_API = "https://eldahab.org/api/gold";
var GOLD_BRANDS_URL = "https://eldahab.org/gold/brands.json";

function goldNum(x, lo, hi){ var n = Number(x); return isFinite(n) && n >= lo && n <= hi ? n : null; }
function goldStr(x, max){ return String(x == null ? "" : x).replace(/[<>]/g, "").slice(0, max); }

/* بنقبل الرد بس لو أرقامه منطقية، وبناخد منه أرقام ونصوص قصيرة بس */
function goldCleanPrice(j){
  if (!j || !j.ok || !j.k24) return null;
  var s24 = goldNum(j.k24.sell, 1000, 100000), b24 = goldNum(j.k24.buy, 1000, 100000);
  if (!s24 || !b24 || b24 > s24) return null;
  var k21 = null;
  if (j.k21) { var s21 = goldNum(j.k21.sell, 1000, 100000), b21 = goldNum(j.k21.buy, 1000, 100000); if (s21 && b21 && b21 <= s21) k21 = {sell:s21, buy:b21}; }
  var hist = [];
  (Array.isArray(j.hist) ? j.hist : []).slice(0, 12).forEach(function(h){
    var v = h && goldNum(h.k24, 1000, 100000); if (v) hist.push({d:goldStr(h.d, 20), k24:v});
  });
  return {k24:{sell:s24, buy:b24}, k21:k21, srcTime:goldStr(j.srcTime, 60), at:goldStr(j.at, 30), hist:hist, stale:!!j.stale, got:Date.now()};
}
function goldCleanBrands(j){
  if (!j || typeof j !== "object") return null;
  var out = {}, n = 0;
  Object.keys(j).slice(0, 20).forEach(function(k){
    var b = j[k]; if (!/^[a-z]{2,12}$/.test(k) || !b || !Array.isArray(b.bars) || !b.bars.length) return;
    var bars = [];
    for (var i = 0; i < b.bars.length && i < 30; i++) {
      var r = b.bars[i], w = r && goldNum(r[0], 0.1, 5000), m = r && goldNum(r[1], 0, 2000), c = r && goldNum(r[2], 0, 2000);
      if (w === null || m === null || c === null) return;
      bars.push([w, m, c]);
    }
    bars.sort(function(x, y){ return x[0] - y[0]; });
    if (bars[0][0] !== 1) return;
    out[k] = {n:goldStr(b.n, 30) || k, bars:bars}; n++;
  });
  return n ? out : null;
}
function goldFetchJSON(url){
  var ctl = new AbortController(), t = setTimeout(function(){ ctl.abort(); }, 9000);
  return fetch(url, {cache:"no-store", signal:ctl.signal, credentials:"omit"}).then(function(r){ clearTimeout(t); return r.json(); });
}
/* بيرجّع {price, brands} اللي اتجابوا (أو null لو فشل)، وبيحفظهم */
function goldRefresh(){
  var p = goldFetchJSON(GOLD_API).then(goldCleanPrice).catch(function(){ return null; });
  var b = goldFetchJSON(GOLD_BRANDS_URL).then(goldCleanBrands).catch(function(){ return null; });
  return Promise.all([p, b]).then(function(r){
    var save = {};
    if (r[0]) save.price = r[0];
    if (r[1]) save.brands = r[1];
    return (Object.keys(save).length ? chrome.storage.local.set(save) : Promise.resolve()).then(function(){ return {price:r[0], brands:r[1]}; });
  });
}
/* الرقم الصغير على أيقونة الإضافة = سعر جرام عيار 21 النهارده */
function goldBadge(P){
  try{
    var k = P && (P.k21 || P.k24); if (!k) return;
    var v = Math.round(k.sell), t = v < 10000 ? String(v) : (Math.round(v / 100) / 10) + "k";
    var old = !P.got || P.stale || (Date.now() - P.got) > 3*3600e3;
    chrome.action.setBadgeText({text:t});
    chrome.action.setBadgeBackgroundColor({color: old ? "#777777" : "#7a4f00"});
    if (chrome.action.setBadgeTextColor) chrome.action.setBadgeTextColor({color:"#ffffff"});
    chrome.action.setTitle({title:(old ? "آخر سعر معروف، " : "") + (P.k21 ? "عيار 21" : "عيار 24") + (old ? "" : " النهارده") + ": " + v.toLocaleString("en-US") + " جنيه للجرام"});
  }catch(e){}
}
