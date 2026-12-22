// بيتشغّل مرة كل يوم الصبح من جدول Vercel (vercel.json). بيبعت لكل اللي فعّلوا التذكير مرة واحدة في اليوم بس،
// حتى لو حد فتح الرابط ده بإيده كذا مرة.
const { send } = require("./_lib");
const { storeReady, sendEmpty, hit, run } = require("./_push");

module.exports = async (req, res) => {
  if (!storeReady()) return send(res, 200, { ok: false, why: "no store" });
  try {
    const day = new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 10); // يوم القاهرة
    const [first, all] = await run([["SET", "push:day:" + day, "1", "NX", "EX", 172800], ["HGETALL", "push:subs"]]);
    if (!first) return send(res, 200, { ok: true, already: true });
    const list = all || [];
    let sent = 0, fail = 0; const gone = [];
    for (let i = 0; i < list.length; i += 2) {
      let s; try { s = JSON.parse(list[i + 1]); } catch (e) { continue; }
      try {
        const st = await sendEmpty(s.e);
        if (st >= 200 && st < 300) sent++;
        else if (st === 404 || st === 410) gone.push(list[i]);
        else fail++;
      } catch (e) { fail++; }
    }
    if (gone.length) await run([["HDEL", "push:subs"].concat(gone)]);
    for (let k = 0; k < sent; k++) await hit("push_sent");
    for (let k = 0; k < gone.length; k++) await hit("push_gone");
    return send(res, 200, { ok: true, sent, gone: gone.length, fail });
  } catch (e) { return send(res, 500, { ok: false }); }
};
