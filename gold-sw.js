// عامل الخدمة لحاسبة الدهب: بيخلي الحاسبة تتنزل كتطبيق، ولو النت قطع بيفتح آخر نسخة اتفتحت.
// الصفحات بتيجي من النت الأول دايما (عشان السعر يبقى جديد)، والنسخة المحفوظة للطوارئ بس.
var C = "gold-pages-v1";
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
