/* حاسبة السبايك جوه الإضافة. نفس طريقة حساب الحاسبة على eldahab.org */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var SITE = "https://eldahab.org/";
var BRANDS = GOLD_BRANDS, BRAND = "btc", BARS = BRANDS[BRAND].bars;
var P = GOLD_FALLBACK, last = null;

var AR = "٠١٢٣٤٥٦٧٨٩";
var FA = "۰۱۲۳۴۵۶۷۸۹";
function toNum(s){ s = String(s||"").replace(/[٠-٩]/g,function(d){return AR.indexOf(d)}).replace(/[۰-۹]/g,function(d){return FA.indexOf(d)}).replace(/[٫]/g,".").replace(/[^0-9.]/g,""); if (!s) return NaN; var n = Number(s); return isFinite(n) ? n : NaN; }
function fmt(n){ return Math.round(n).toLocaleString("en-US"); }
function g1(n){ return (Math.round(n*10)/10).toLocaleString("en-US"); }
function pct(n){ return (Math.round(n*1000)/10).toLocaleString("en-US") + "%"; }
function el(tag, cls, txt){ var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function dayKey(d){ d = d || new Date(); return d.getFullYear() + "-" + ("0"+(d.getMonth()+1)).slice(-2) + "-" + ("0"+d.getDate()).slice(-2); }

/* ===== السعر ===== */
var MONTHS = ["يناير","فبراير","مارس","ابريل","مايو","يونيو","يوليو","اغسطس","سبتمبر","اكتوبر","نوفمبر","ديسمبر"];
function normA(t){ return String(t||"").replace(/[إأآ]/g,"ا").trim(); }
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
    return {d:h[i].d, k24:h[i].k24, yest: dayKey(dt) === dayKey(y)}; }
  return null;
}
function fresh(){ return P.got && !P.stale && (Date.now() - P.got) < 3*3600e3; }
function showPrice(loading){
  $("p24s").textContent = fmt(P.k24.sell) + " ج";
  $("p24b").textContent = "تبيعه للصاغة بـ " + fmt(P.k24.buy);
  if (P.k21) { $("p21s").textContent = fmt(P.k21.sell) + " ج"; $("p21b").textContent = "تبيعه للصاغة بـ " + fmt(P.k21.buy); }
  var t = $("ptime");
  t.textContent = loading ? "بنجيب سعر النهارده..." : fresh() ? ("آخر تحديث للسعر: " + (P.srcTime || "النهارده")) : ("السعر ده من " + (P.srcTime || "آخر مرة") + "، ومقدرناش نجيب أحدث منه دلوقتي.");
  t.className = "ptime" + (loading || fresh() ? "" : " old");
  var day = $("day"); day.textContent = "";
  var pd = prevDay();
  if (pd) {
    var ch = P.k24.sell - pd.k24;
    day.appendChild(document.createTextNode("عيار 24 مقارنة بآخر سعر " + (pd.yest ? "امبارح" : "يوم " + pd.d) + ": "));
    if (Math.abs(ch) < 0.5) day.appendChild(document.createTextNode("ما اتغيرش"));
    else day.appendChild(el("b", ch < 0 ? "down" : "up", (ch < 0 ? "نزل " : "زاد ") + fmt(Math.abs(ch)) + " ج (" + pct(Math.abs(ch)/pd.k24) + ")"));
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
  return r.length === 1 ? (g1(r[0]) + " ج للجرام") : (r.map(g1).join(" و") + " ج للجرام حسب الوزن");
}
function line(label, note, val, cls){
  var tr = el("tr", cls || ""), a = el("td"), b = el("td");
  a.appendChild(document.createTextNode(label));
  if (note) { a.appendChild(document.createElement("br")); a.appendChild(el("span", "small", note)); }
  b.textContent = val;
  tr.appendChild(a); tr.appendChild(b); return tr;
}
function calc(amount, quiet){
  var res = $("res"), box = $("rLines"), big = $("rBig");
  res.classList.remove("hide"); box.textContent = ""; big.textContent = "";
  var s = P.k24.sell, buy = P.k24.buy, b = best(amount);
  if (!b) {
    big.textContent = "الفلوس دي ما تكفيش أصغر سبيكة (1 جرام).";
    $("rCombo").textContent = "ناقصك حوالي " + fmt((s + BARS[0][1]) - amount) + " جنيه، سبيكة الجرام النهارده بـ " + fmt(s + BARS[0][1]) + " جنيه بالمصنعية.";
    last = {amount:amount, none:true}; save(); return;
  }
  var g=0, mk=0, cb=0, parts=[];
  b.cnt.forEach(function(n,i){ if(!n) return; var w=BARS[i][0]; g+=n*w; mk+=n*w*BARS[i][1]; cb+=n*w*BARS[i][2]; parts.push((n>1? n+" × ":"") + "سبيكة " + g1(w) + " جرام"); });
  var cost = Math.round(b.cost); mk = Math.round(mk); cb = Math.round(cb);
  var resale = Math.round(buy*g + b.cnt.reduce(function(a,n,i){ return a + n*BARS[i][0]*BARS[i][2]; }, 0));
  var loss = cost - resale, left = Math.round(amount) - cost;
  last = {amount:amount, g:g};
  big.appendChild(document.createTextNode("تقدر تجيب "));
  big.appendChild(el("em", "", g1(g) + " جرام"));
  big.appendChild(document.createTextNode(" دهب عيار 24"));
  $("rCombo").textContent = parts.join(" + ") + " من " + BRANDS[BRAND].n + (b.capped ? " (حسبنا لحد 3 كيلو بس)" : "");
  box.appendChild(line("هتدفع", null, fmt(cost) + " ج"));
  box.appendChild(line("منهم مصنعية", "متوسط " + fmt(mk/g) + " ج للجرام", fmt(mk) + " ج"));
  box.appendChild(line("الكاش باك لما تبيعها", cbTxt(b.cnt) + "، والسبيكة في غلافها المقفول ومعاك الفاتورة", fmt(cb) + " ج", "cb"));
  box.appendChild(line("يفضل معاك", null, fmt(left) + " ج"));
  box.appendChild(line("لو بعتها بكرة بنفس السعر هتخسر", "الفرق بين سعر البيع والشرا والمصنعية اللي ما بترجعش", fmt(loss) + " ج (" + pct(loss/cost) + ")", "loss"));
  save();
  if (!quiet) setTimeout(function(){ try{ res.scrollIntoView({behavior:"smooth", block:"start"}); }catch(e){} }, 30);
}
function save(){ try{ chrome.storage.local.set({calc:{amount: last ? last.amount : 0, brand:BRAND}}); }catch(e){} }

/* ===== الإدخال ===== */
var amt = $("amt"), hint = $("hint");
function go(v){
  var n = toNum(v != null ? v : amt.value);
  if (!(n > 0)) { hint.textContent = "اكتب المبلغ بالأرقام، مثلا 50000"; hint.className = "hint err"; amt.focus(); return; }
  if (n > 50000000) { hint.textContent = "المبلغ كبير قوي، جرّب مبلغ أقل من 50 مليون."; hint.className = "hint err"; return; }
  hint.textContent = ""; hint.className = "hint";
  calc(Math.round(n));
}
amt.addEventListener("input", function(){
  var n = toNum(amt.value);
  hint.className = "hint"; hint.textContent = n > 0 ? fmt(n) + " جنيه" : "";
});
amt.addEventListener("keydown", function(e){ if (e.key === "Enter") go(); });
$("go").addEventListener("click", function(){ go(); });
Array.prototype.forEach.call(document.querySelectorAll(".chip"), function(c){
  c.addEventListener("click", function(){ amt.value = c.getAttribute("data-v"); hint.textContent = fmt(+amt.value) + " جنيه"; go(amt.value); });
});
function fillBrands(){
  var sel = $("brand"); sel.textContent = "";
  Object.keys(BRANDS).forEach(function(k){ var o = el("option", "", BRANDS[k].n); o.value = k; sel.appendChild(o); });
  if (!BRANDS[BRAND]) BRAND = Object.keys(BRANDS)[0];
  BARS = BRANDS[BRAND].bars; sel.value = BRAND;
}
$("brand").addEventListener("change", function(){
  BRAND = $("brand").value; BARS = BRANDS[BRAND].bars;
  if (last) calc(last.amount); else save();
});
$("open").addEventListener("click", function(){
  var u = SITE + "?src=ext";
  if (last && last.amount && !last.none) u += "&m=" + last.amount + "&b=" + BRAND;
  chrome.tabs.create({url:u});
  window.close();
});

/* ===== البداية: آخر سعر محفوظ على الجهاز، وبعدين نجيب أحدث سعر ===== */
chrome.storage.local.get(["price","brands","calc"]).then(function(st){
  if (st.brands) BRANDS = st.brands;
  if (st.calc && st.calc.brand && BRANDS[st.calc.brand]) BRAND = st.calc.brand;
  fillBrands();
  if (st.price && st.price.k24) P = st.price;
  var recent = P.got && (Date.now() - P.got) < 10*60e3 && !P.stale;
  showPrice(!recent);
  if (st.calc && st.calc.amount > 0) { amt.value = String(st.calc.amount); calc(st.calc.amount, true); }
  amt.focus(); amt.select();
  if (recent) return;
  goldRefresh().then(function(r){
    if (r.brands) { BRANDS = r.brands; fillBrands(); }
    if (r.price) { P = r.price; goldBadge(P); }
    showPrice(false);
    if (last) calc(last.amount, true);
  });
});
})();
