/* حاسبة السبايك جوه الإضافة. نفس طريقة حساب الحاسبة على eldahab.org، بالعربي (الأساسي) والإنجليزي */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var SITE = "https://eldahab.org/";
var BRANDS = GOLD_BRANDS, BRAND = "btc", BARS = BRANDS[BRAND].bars;
var P = GOLD_FALLBACK, last = null, LANG = "ar", loadingNow = true;

/* ===== الكلام بالعربي والإنجليزي ===== */
var EN_BRANDS = {btc:"BTC", master:"Master Gold", era:"Gold Era", swiss:"Swiss Gold", nagm:"Nagm El Din", agyal:"Dahab El Agyal"};
var T = {
 ar:{h1:"سعر الدهب النهارده", sub:"في مصر، للجرام", k21:"عيار 21", k24:"عيار 24", q:"بفلوسك تجيب كام جرام سبايك؟", ph:"اكتب المبلغ بالجنيه", go:"احسب",
  c10:"10 آلاف", c50:"50 ألف", c100:"100 ألف", c250:"250 ألف", brand:"شركة السبايك:", open:"افتح الحاسبة كاملة على الموقع",
  foot:"الأسعار استرشادية من مواقع أسعار الصاغة، والسعر في المحل ممكن يفرق شوية. الحاسبة للمعرفة بس ومش نصيحة استثمار.",
  toggle:"English", cur:" ج", pound:" جنيه", sellTo:"تبيعه للصاغة بـ ",
  loading:"بنجيب سعر النهارده...", upd:"آخر تحديث للسعر: ", today:"النهارده", old1:"السعر ده من ", old2:"، ومقدرناش نجيب أحدث منه دلوقتي.", lastTime:"آخر مرة",
  vs:"عيار 24 مقارنة بآخر سعر ", yest:"امبارح", dayOf:"يوم ", same:"ما اتغيرش", down:"نزل ", up:"زاد ",
  none:"الفلوس دي ما تكفيش أصغر سبيكة (1 جرام).", need1:"ناقصك حوالي ", need2:" جنيه، سبيكة الجرام النهارده بـ ", need3:" جنيه بالمصنعية.",
  can1:"تقدر تجيب ", grams:" جرام", can2:" دهب عيار 24", bar:"سبيكة ", from:" من ", capped:" (حسبنا لحد 3 كيلو بس)",
  pay:"هتدفع", mk:"منهم مصنعية", mkAvg1:"متوسط ", mkAvg2:" ج للجرام", cb:"الكاش باك لما تبيعها", cbNote:"، والسبيكة في غلافها المقفول ومعاك الفاتورة",
  perG:" ج للجرام", perGw:" ج للجرام حسب الوزن", and:" و", left:"يفضل معاك", loss:"لو بعتها بكرة بنفس السعر هتخسر", lossNote:"الفرق بين سعر البيع والشرا والمصنعية اللي ما بترجعش",
  errNum:"اكتب المبلغ بالأرقام، مثلا 50000", errBig:"المبلغ كبير قوي، جرّب مبلغ أقل من 50 مليون."},
 en:{h1:"Today's gold price", sub:"Egypt, per gram", k21:"21 karat", k24:"24 karat", q:"How many grams of gold bars can your money buy?", ph:"Amount in EGP", go:"Calculate",
  c10:"10K", c50:"50K", c100:"100K", c250:"250K", brand:"Bar maker:", open:"Open the full calculator on the website",
  foot:"Prices are indicative, from Egyptian gold price sites; shop prices may differ slightly. For information only, not investment advice.",
  toggle:"عربي", cur:" EGP", pound:" EGP", sellTo:"Shops buy it back at ",
  loading:"Getting today's price...", upd:"Price updated: ", today:"today", old1:"This price is from ", old2:". We couldn't get a newer one right now.", lastTime:"the last update",
  vs:"24k compared with the last price ", yest:"yesterday", dayOf:"on ", same:"no change", down:"down ", up:"up ",
  none:"This amount isn't enough for the smallest bar (1 gram).", need1:"You need about ", need2:" EGP more. A 1 gram bar costs ", need3:" EGP today with making charges.",
  can1:"You can buy ", grams:" g", can2:" of 24k gold", bar:"", from:" from ", capped:" (calculated up to 3 kg only)",
  pay:"You pay", mk:"Making charges", mkAvg1:"Average ", mkAvg2:" EGP per gram", cb:"Cashback when you sell", cbNote:", bar in its sealed pack with the invoice",
  perG:" EGP per gram", perGw:" EGP per gram depending on weight", and:" and ", left:"Left over", loss:"If you sell tomorrow at the same price, you lose", lossNote:"The gap between buying and selling prices, plus making charges you don't get back",
  errNum:"Type the amount in numbers, e.g. 50000", errBig:"That amount is too large, try less than 50 million."}
};
function t(k){ return T[LANG][k]; }
function bn(k){ return LANG === "en" ? (EN_BRANDS[k] || BRANDS[k].n) : BRANDS[k].n; }
function applyLang(){
  var en = LANG === "en", root = $("root");
  root.lang = LANG; root.dir = en ? "ltr" : "rtl";
  Array.prototype.forEach.call(document.querySelectorAll("[data-t]"), function(e){ e.textContent = t(e.getAttribute("data-t")); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-tp]"), function(e){ e.placeholder = t(e.getAttribute("data-tp")); });
  var b = $("lang"); b.textContent = t("toggle"); b.lang = en ? "ar" : "en";
  fillBrands(); showPrice(); hint.textContent = ""; hint.className = "hint";
  if (last) calc(last.amount, true);
}

var AR = "٠١٢٣٤٥٦٧٨٩", FA = "۰۱۲۳۴۵۶۷۸۹";
function toNum(s){ s = String(s||"").replace(/[٠-٩]/g,function(d){return AR.indexOf(d)}).replace(/[۰-۹]/g,function(d){return FA.indexOf(d)}).replace(/[٫]/g,".").replace(/[^0-9.]/g,""); if (!s) return NaN; var n = Number(s); return isFinite(n) ? n : NaN; }
function fmt(n){ return Math.round(n).toLocaleString("en-US"); }
function g1(n){ return (Math.round(n*10)/10).toLocaleString("en-US"); }
function pct(n){ return (Math.round(n*1000)/10).toLocaleString("en-US") + "%"; }
function el(tag, cls, txt){ var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function dayKey(d){ d = d || new Date(); return d.getFullYear() + "-" + ("0"+(d.getMonth()+1)).slice(-2) + "-" + ("0"+d.getDate()).slice(-2); }

/* ===== السعر ===== */
var MONTHS = ["يناير","فبراير","مارس","ابريل","مايو","يونيو","يوليو","اغسطس","سبتمبر","اكتوبر","نوفمبر","ديسمبر"];
function normA(s){ return String(s||"").replace(/[إأآ]/g,"ا").trim(); }
function histDate(d){
  var m = String(d||"").match(/(\d{1,2})\s+(\S+)/); if (!m) return null;
  var mi = MONTHS.indexOf(normA(m[2])); if (mi < 0) return null;
  var now = new Date(), dt = new Date(now.getFullYear(), mi, +m[1]);
  if (dt - now > 2*864e5) dt = new Date(now.getFullYear()-1, mi, +m[1]);
  return dt;
}
function prevDay(){
  var h = P.hist || [], today = dayKey();
  for (var i=0;i<h.length;i++){ var dt = histDate(h[i].d); if (!dt || !(h[i].k24 > 1000)) continue; if (dayKey(dt) === today) continue;
    if (new Date() - dt > 5*864e5) return null;
    var y = new Date(); y.setDate(y.getDate()-1);
    return {d:h[i].d, dt:dt, k24:h[i].k24, yest: dayKey(dt) === dayKey(y)}; }
  return null;
}
function fresh(){ return P.got && !P.stale && (Date.now() - P.got) < 3*3600e3; }
/* وقت التحديث: بالعربي زي ما موقع الأسعار كاتبه، وبالإنجليزي من وقت ما جبناه */
function timeTxt(){
  if (LANG === "ar") return P.srcTime || "";
  var d = new Date(P.at || P.got || 0); if (!(d > 0)) return "";
  try{ return d.toLocaleString("en-US", {timeZone:"Africa/Cairo", weekday:"short", month:"short", day:"numeric", hour:"numeric", minute:"2-digit"}) + " Cairo"; }catch(e){ return d.toUTCString(); }
}
function showPrice(){
  $("p24s").textContent = fmt(P.k24.sell) + t("cur");
  $("p24b").textContent = t("sellTo") + fmt(P.k24.buy);
  if (P.k21) { $("p21s").textContent = fmt(P.k21.sell) + t("cur"); $("p21b").textContent = t("sellTo") + fmt(P.k21.buy); }
  var tt = $("ptime"), tm = timeTxt();
  tt.textContent = loadingNow ? t("loading") : fresh() ? (t("upd") + (tm || t("today"))) : (t("old1") + (tm || t("lastTime")) + t("old2"));
  tt.className = "ptime" + (loadingNow || fresh() ? "" : " old");
  var day = $("day"); day.textContent = "";
  var pd = prevDay();
  if (pd) {
    var ch = P.k24.sell - pd.k24;
    var when = pd.yest ? t("yest") : t("dayOf") + (LANG === "en" ? pd.dt.toLocaleDateString("en-US", {month:"short", day:"numeric"}) : pd.d);
    day.appendChild(document.createTextNode(t("vs") + when + ": "));
    if (Math.abs(ch) < 0.5) day.appendChild(document.createTextNode(t("same")));
    else day.appendChild(el("b", ch < 0 ? "down" : "up", (ch < 0 ? t("down") : t("up")) + fmt(Math.abs(ch)) + t("cur") + " (" + pct(Math.abs(ch)/pd.k24) + ")"));
  }
}

/* ===== الحساب: أكبر عدد جرامات بالفلوس دي، وبأقل مصنعية (بالـ 0.1 جرام) ===== */
function best(budget, bars){
  bars = bars || BARS;
  var s = P.k24.sell, units = bars.map(function(b){ return Math.round(b[0]*10); });
  var costs = bars.map(function(b){ return (s + b[1]) * b[0]; });
  var minMk = Math.min.apply(null, bars.map(function(b){ return b[1]; }));
  var maxU = Math.min(Math.floor(budget / (s + minMk) * 10), 30000);
  if (maxU < 10) return null;
  var cost = new Float64Array(maxU+1), pick = new Int8Array(maxU+1);
  for (var u=1; u<=maxU; u++){ cost[u] = Infinity; pick[u] = -1;
    for (var i=0;i<units.length;i++){ var w=units[i]; if (w<=u && cost[u-w]+costs[i] < cost[u]) { cost[u]=cost[u-w]+costs[i]; pick[u]=i; } } }
  for (var u2=maxU; u2>=10; u2--) if (cost[u2] <= budget + 0.001) {
    var cnt = bars.map(function(){return 0}), x=u2; while (x>0){ cnt[pick[x]]++; x -= units[pick[x]]; }
    return {cnt:cnt, cost:cost[u2], capped: maxU === 30000};
  }
  return null;
}
function cbTxt(cnt){
  var r = []; cnt.forEach(function(n,i){ if (n && r.indexOf(BARS[i][2]) < 0) r.push(BARS[i][2]); });
  return r.length === 1 ? (g1(r[0]) + t("perG")) : (r.map(g1).join(t("and")) + t("perGw"));
}
function line(label, note, val, cls){
  var tr = el("tr", cls || ""), a = el("td"), b = el("td");
  a.appendChild(document.createTextNode(label));
  if (note) { a.appendChild(document.createElement("br")); a.appendChild(el("span", "small", note)); }
  b.textContent = val;
  tr.appendChild(a); tr.appendChild(b); return tr;
}
function barName(w){ return LANG === "en" ? g1(w) + " g bar" : t("bar") + g1(w) + " جرام"; }
function calc(amount, quiet){
  var res = $("res"), box = $("rLines"), big = $("rBig");
  res.classList.remove("hide"); box.textContent = ""; big.textContent = "";
  var s = P.k24.sell, buy = P.k24.buy, b = best(amount);
  if (!b) {
    big.textContent = t("none");
    $("rCombo").textContent = t("need1") + fmt((s + BARS[0][1]) - amount) + t("need2") + fmt(s + BARS[0][1]) + t("need3");
    last = {amount:amount, none:true}; save(); return;
  }
  var g=0, mk=0, cb=0, parts=[];
  b.cnt.forEach(function(n,i){ if(!n) return; var w=BARS[i][0]; g+=n*w; mk+=n*w*BARS[i][1]; cb+=n*w*BARS[i][2]; parts.push((n>1? n+" × ":"") + barName(w)); });
  var cost = Math.round(b.cost); mk = Math.round(mk); cb = Math.round(cb);
  var resale = Math.round(buy*g + b.cnt.reduce(function(a,n,i){ return a + n*BARS[i][0]*BARS[i][2]; }, 0));
  var loss = cost - resale, left = Math.round(amount) - cost;
  last = {amount:amount, g:g};
  big.appendChild(document.createTextNode(t("can1")));
  big.appendChild(el("em", "", g1(g) + t("grams")));
  big.appendChild(document.createTextNode(t("can2")));
  $("rCombo").textContent = parts.join(" + ") + t("from") + bn(BRAND) + (b.capped ? t("capped") : "");
  box.appendChild(line(t("pay"), null, fmt(cost) + t("cur")));
  box.appendChild(line(t("mk"), t("mkAvg1") + fmt(mk/g) + t("mkAvg2"), fmt(mk) + t("cur")));
  box.appendChild(line(t("cb"), cbTxt(b.cnt) + t("cbNote"), fmt(cb) + t("cur"), "cb"));
  box.appendChild(line(t("left"), null, fmt(left) + t("cur")));
  box.appendChild(line(t("loss"), t("lossNote"), fmt(loss) + t("cur") + " (" + pct(loss/cost) + ")", "loss"));
  save();
  if (!quiet) setTimeout(function(){ try{ res.scrollIntoView({behavior:"smooth", block:"start"}); }catch(e){} }, 30);
}
function save(){ try{ chrome.storage.local.set({calc:{amount: last ? last.amount : 0, brand:BRAND}}); }catch(e){} }

/* ===== الإدخال ===== */
var amt = $("amt"), hint = $("hint");
function go(v){
  var n = toNum(v != null ? v : amt.value);
  if (!(n > 0)) { hint.textContent = t("errNum"); hint.className = "hint err"; amt.focus(); return; }
  if (n > 50000000) { hint.textContent = t("errBig"); hint.className = "hint err"; return; }
  hint.textContent = ""; hint.className = "hint";
  calc(Math.round(n));
}
amt.addEventListener("input", function(){
  var n = toNum(amt.value);
  hint.className = "hint"; hint.textContent = n > 0 ? fmt(n) + t("pound") : "";
});
amt.addEventListener("keydown", function(e){ if (e.key === "Enter") go(); });
$("go").addEventListener("click", function(){ go(); });
Array.prototype.forEach.call(document.querySelectorAll(".chip"), function(c){
  c.addEventListener("click", function(){ amt.value = c.getAttribute("data-v"); hint.textContent = fmt(+amt.value) + t("pound"); go(amt.value); });
});
function fillBrands(){
  var sel = $("brand"); sel.textContent = "";
  if (!BRANDS[BRAND]) BRAND = Object.keys(BRANDS)[0];
  Object.keys(BRANDS).forEach(function(k){ var o = el("option", "", bn(k)); o.value = k; sel.appendChild(o); });
  BARS = BRANDS[BRAND].bars; sel.value = BRAND;
}
$("brand").addEventListener("change", function(){
  BRAND = $("brand").value; BARS = BRANDS[BRAND].bars;
  if (last) calc(last.amount); else save();
});
$("lang").addEventListener("click", function(){
  document.body.classList.add("fade");
  setTimeout(function(){
    LANG = LANG === "ar" ? "en" : "ar";
    try{ chrome.storage.local.set({lang:LANG}); }catch(e){}
    applyLang();
    document.body.classList.remove("fade");
  }, 180);
});
$("open").addEventListener("click", function(){
  var u = SITE + "?src=ext" + (LANG === "en" ? "&lang=en" : "");
  if (last && last.amount && !last.none) u += "&m=" + last.amount + "&b=" + BRAND;
  chrome.tabs.create({url:u});
  window.close();
});

/* ===== البداية: آخر سعر محفوظ على الجهاز، وبعدين نجيب أحدث سعر ===== */
chrome.storage.local.get(["price","brands","calc","lang"]).then(function(st){
  if (st.lang === "en") LANG = "en";
  if (st.brands) BRANDS = st.brands;
  if (st.calc && st.calc.brand && BRANDS[st.calc.brand]) BRAND = st.calc.brand;
  if (st.price && st.price.k24) P = st.price;
  var recent = P.got && (Date.now() - P.got) < 10*60e3 && !P.stale;
  loadingNow = !recent;
  if (st.calc && st.calc.amount > 0) { amt.value = String(st.calc.amount); last = {amount:st.calc.amount}; }
  applyLang();
  amt.focus(); amt.select();
  if (recent) return;
  goldRefresh().then(function(r){
    if (r.brands) { BRANDS = r.brands; fillBrands(); }
    if (r.price) { P = r.price; goldBadge(P); }
    loadingNow = false;
    showPrice();
    if (last) calc(last.amount, true);
  });
});
})();
