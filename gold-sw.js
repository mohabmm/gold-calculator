// عامل الخدمة لحاسبة الدهب: بيخلي الحاسبة تتنزل كتطبيق، ولو النت قطع بيفتح آخر نسخة اتفتحت.
// الصفحات بتيجي من النت الأول دايما (عشان السعر يبقى جديد)، والنسخة المحفوظة للطوارئ بس.
var C = "gold-pages-v1"; // نسخة 2: إشعار سعر الدهب
self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k.indexOf("gold-pages-") === 0 && k !== C; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var r = e.request;
  if (r.method !== "GET" || r.mode !== "navigate") return;
  var key = r.url.split("#")[0].split("?")[0];
  e.respondWith(fetch(r).then(function(res){
    if (res && res.ok && res.type === "basic") { var cp = res.clone(); caches.open(C).then(function(c){ c.put(key, cp); }); }
    return res;
  }).catch(function(){
    return caches.match(key).then(function(m){ return m || caches.match(new URL("./", self.registration.scope).href) || Response.error(); });
  }));
});

// تذكير يومي بسعر الدهب: السيرفر بيبعت إشارة فاضية، والعامل بيجيب سعر النهارده ويعرضه
var NS = "gold_mm_2026";
function hit(k){ return fetch("https://abacus.jasoncameron.dev/hit/" + NS + "/" + k, {cache:"no-store"}).catch(function(){}); }
function fmtN(n){ try{ return Number(n).toLocaleString("en-US"); }catch(e){ return String(n); } }
self.addEventListener("push", function(e){
  var base = self.registration.scope.replace(/\/gold\/$/, "/");
  var got = Promise.race([fetch(base + "api/gold", {cache:"no-store"}).then(function(r){ return r.json(); }), new Promise(function(ok){ setTimeout(function(){ ok(null); }, 6000); })]);
  e.waitUntil(got.catch(function(){ return null; }).then(function(j){
    var body = "دوس تشوف سعر النهارده، وحسبتك وسبايكك بقت بكام.";
    if (j && j.ok && j.k24 && j.k21) body = "جرام عيار 21: " + fmtN(j.k21.sell) + " جنيه\nجرام عيار 24: " + fmtN(j.k24.sell) + " جنيه\nدوس تشوف حسبتك وسبايكك بقت بكام.";
    hit("push_shown");
    return self.registration.showNotification("سعر الدهب النهارده", {body: body, icon: "/gold/icon-192.png", badge: "/gold/icon-192.png", tag: "gold-daily", data: {url: self.registration.scope + "?src=push"}, dir: "rtl", lang: "ar"});
  }));
});
self.addEventListener("notificationclick", function(e){
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "/?src=push";
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(function(cs){
    for (var i = 0; i < cs.length; i++) { if (cs[i].url.indexOf(self.registration.scope) === 0 && "navigate" in cs[i]) { return cs[i].navigate(url).then(function(c){ return c && c.focus(); }); } }
    return self.clients.openWindow(url);
  }));
});
