// بيبعت سعر الدهب لكل اللي فعّلوا التذكير، كل واحد في الساعة اللي اختارها (بتوقيت القاهرة)، مرة واحدة في اليوم.
// بيشغّله جدول Vercel 3 مرات في اليوم (الساعة 9 و1 و8 بتوقيت القاهرة، وممكن يتأخر لحد ساعة)، وجدول جيت هب لما يشتغل. لو حد فتحه بإيده مش بيبعت حاجة زيادة،
// لأن كل مشترك بيتعلّم عليه إنه استلم النهارده.
const { send } = require("./_lib");
const { storeReady, sendEmpty, hit, run, cairoNow, zMatch } = require("./_push");

module.exports = async (req, res) => {
  if (!storeReady()) return send(res, 200, { ok: false, why: "no store" });
  try {
    const now = cairoNow();
    const [all] = await run([["HGETALL", "push:subs"]]);
    const list = all || [];
    let sent = 0, fail = 0, zsent = 0; const gone = [], upd = [];
    for (let i = 0; i < list.length; i += 2) {
      let s; try { s = JSON.parse(list[i + 1]); } catch (e) { continue; }
      // بيتبعت 3 مرات في اليوم بس (9 الصبح و1 الضهر و8 بالليل بتوقيت القاهرة)، فكل وقت بيتحسب على أقرب مرة بعده
      let t = /^\d\d:\d\d$/.test(s.t || "") ? s.t : "09:00";
      t = t <= "09:00" ? "09:00" : t <= "13:00" ? "13:00" : t <= "20:00" ? "20:00" : "09:00";
      // السعر اليومي (إلا لو الزائر عايز الزكاة بس)، وتذكير الزكاة في اليوم اللي اختاره. إشارة واحدة بتكفي الاتنين، والموبايل بيعرض اللي عليه الدور
      const dOn = s.dl !== 0 && s.d !== now.day;
      const zOn = !!s.z && s.zd !== now.day && zMatch(s.z, new Date());
      if ((!dOn && !zOn) || t > now.hm) continue;
      try {
        const st = await sendEmpty(s.e);
        s.r = now.day + " " + now.hm + " " + st + (zOn ? " z" : "");
        if (st >= 200 && st < 300) { sent++; if (dOn) s.d = now.day; if (zOn) { s.zd = now.day; zsent++; } upd.push(list[i], JSON.stringify(s)); }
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
    for (let k = 0; k < zsent; k++) await hit("zak_sent");
    return send(res, 200, { ok: true, at: now.hm, sent, zak: zsent, gone: gone.length, fail });
  } catch (e) { return send(res, 500, { ok: false }); }
};
