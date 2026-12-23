// تنظيف لمرة واحدة: بيشيل صفوف التجربة اللي اسمها «تست» واتسجلت بعد ربط التخزين النهارده من فصل مستر صلاح. بيقفل لوحده بعد الساعة ١٢ الضهر UTC
const crypto = require("crypto");
const R = require("./_redis");
const L = require("./_lib");
module.exports = async (req, res) => {
  if (Date.now() > Date.UTC(2026, 11, 23, 12) || String((req.query || {}).k || "") !== "ddcf63447a638c58c0cac23a") return L.send(res, 404, { ok: false });
  const norm = "صلاح بهزاد";
  const tk = crypto.createHash("sha256").update("st|" + norm).digest("hex").slice(0, 20);
  const key = "sg:sr:" + tk;
  const [arr] = await R.run([["HGETALL", key]]);
  const drop = [];
  for (let i = 0; i < (arr || []).length; i += 2) { try { const o = JSON.parse(arr[i + 1]); if (o.name === "تست" && o.first >= Date.UTC(2026, 11, 23, 9)) drop.push(arr[i]); } catch (e) {} }
  if (drop.length) await R.run([["HDEL", key].concat(drop)]);
  const [left] = await R.run([["HLEN", key]]);
  return L.send(res, 200, { ok: true, removed: drop.length, left });
};
