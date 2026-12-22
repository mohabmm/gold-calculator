/* بيحدّث السعر كل نص ساعة عشان الرقم اللي على الأيقونة يفضل جديد */
importScripts("net.js");
function tick(){ return goldRefresh().then(function(r){ if (r.price) goldBadge(r.price); else chrome.storage.local.get("price").then(function(s){ goldBadge(s.price); }); }); }
chrome.runtime.onInstalled.addListener(function(){ chrome.alarms.create("price", {periodInMinutes:30}); tick(); });
chrome.runtime.onStartup.addListener(function(){ chrome.alarms.create("price", {periodInMinutes:30}); tick(); });
chrome.alarms.get("price").then(function(a){ if (!a) chrome.alarms.create("price", {periodInMinutes:30}); });
chrome.alarms.onAlarm.addListener(function(a){ if (a.name === "price") tick(); });
