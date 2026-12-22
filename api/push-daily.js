// بيتشغّل مرة كل يوم الصبح من جدول Vercel (vercel.json). بيبعت لكل اللي فعّلوا التذكير مرة واحدة في اليوم بس،
// حتى لو حد فتح الرابط ده بإيده كذا مرة.
const { redis, send } = require("./_lib");
const { storeReady, vapid, sendEmpty, hit } = require("./_push");

module.exports = async (req, res) => {
  if (!storeReady()) return send(res, 200, { ok: false, why: "no store" });
  try {
    const day = new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 10); // يوم القاهرة
    const first = await redis(["SET", "push:day:" + day, "1", "NX", "EX", 172800]);
    if (!first) return send(res, 200, { ok: true, already: true });
    const v = await vapid();
    const all = (await redis(["HGETALL", "push:subs"])) || [];
    let sent = 0, gone = 0, fail = 0;
    for (let i = 0; i < all.length; i += 2) {
      let s; try { s = JSON.parse(all[i + 1]); } catch (e) { continue; }
      try {
        const st = await sendEmpty(s.e, v);
        if (st >= 200 && st < 300) sent++;
        else if (st === 404 || st === 410) { gone++; await redis(["HDEL", "push:subs", all[i]]); }
        else fail++;
      } catch (e) { fail++; }
    }
    for (let k = 0; k < sent; k++) await hit("push_sent");
    if (gone) for (let k = 0; k < gone; k++) await hit("push_gone");
    return send(res, 200, { ok: true, sent, gone, fail });
  } catch (e) { return send(res, 500, { ok: false }); }
};
