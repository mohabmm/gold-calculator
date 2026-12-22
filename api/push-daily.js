// بيبعت سعر الدهب لكل اللي فعّلوا التذكير، كل واحد في الساعة اللي اختارها (بتوقيت القاهرة)، مرة واحدة في اليوم.
// بيشغّله جدول جيت هب كل 5 دقايق، وجدول Vercel مرة في اليوم كاحتياطي. لو حد فتحه بإيده مش بيبعت حاجة زيادة،
// لأن كل مشترك بيتعلّم عليه إنه استلم النهارده.
const { send } = require("./_lib");
const { storeReady, sendEmpty, hit, run, cairoNow } = require("./_push");

module.exports = async (req, res) => {
  if (!storeReady()) return send(res, 200, { ok: false, why: "no store" });
  try {
    const now = cairoNow();
    const [all] = await run([["HGETALL", "push:subs"]]);
    const list = all || [];
    let sent = 0, fail = 0; const gone = [], upd = [];
    for (let i = 0; i < list.length; i += 2) {
      let s; try { s = JSON.parse(list[i + 1]); } catch (e) { continue; }
      const t = /^\d\d:\d\d$/.test(s.t || "") ? s.t : "09:00";
      if (s.d === now.day || t > now.hm) continue;
      try {
        const st = await sendEmpty(s.e);
        s.r = now.day + " " + now.hm + " " + st;
        if (st >= 200 && st < 300) { sent++; s.d = now.day; upd.push(list[i], JSON.stringify(s)); }
        else if (st === 404 || st === 410) gone.push(list[i]);
        else { fail++; upd.push(list[i], JSON.stringify(s)); }
      } catch (e) { fail++; }
    }
    const cmds = [];
    if (upd.length) cmds.push(["HSET", "push:subs"].concat(upd));
    if (gone.length) cmds.push(["HDEL", "push:subs"].concat(gone));
    if (cmds.length) await run(cmds);
    for (let k = 0; k < sent; k++) await hit("push_sent");
    for (let k = 0; k < gone.length; k++) await hit("push_gone");
    return send(res, 200, { ok: true, at: now.hm, sent, gone: gone.length, fail });
  } catch (e) { return send(res, 500, { ok: false }); }
};
