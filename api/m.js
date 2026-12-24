// عدّاد يومي حسب المصدر للأرقام المهمة (بيكمّل العدّاد الإجمالي، مش بيحل محله)
// GET ?k=calc_dev&s=gads  -> +1 في يوم القاهرة النهارده
// GET ?a=days&n=14        -> أرقام آخر n يوم
const { send } = require("./_lib");
const { storeReady, run, cairoNow } = require("./_push");

const KEYS = new Set(["visit","visitor","calc","calc_dev","share","push_on_dev","a2hs_ok","a2hs_tap_dev","return","return_dev","buy_tap_dev","buy_send","buy_send_phone","day_dev","own_dev","back_show","link_open_dev","lang_en","open_dev","real_dev","u_money_dev","u_own_dev","u_cert_dev","u_zak_dev","shop_go","shop_go_dev","shop_go_buy","shop_go_sell","shop_view","shop_view_dev","shop_view_buy","shop_view_sell","shop_wa","shop_wa_dev","shop_wa_buy","shop_wa_sell","shop_wa_top","shop_go_top","shop_view_top","shop_top_more","pick_sell","pick_buy","buy_tap_own","buy_tap_dev_own","buy_send_own","shop_view_area","shop_wa_area","shop_go_area","shop_view_near","shop_wa_near","shop_go_near","near_open","near_open_dev","geo_far_dev","geo_cai_dev","geo_unk_dev","shop_go_ghorab","shop_go_dev_ghorab","shop_wa_ghorab","shop_wa_dev_ghorab","shop_first_ghorab","shop_go_arcelia","shop_go_dev_arcelia","shop_wa_arcelia","shop_wa_dev_arcelia","shop_first_arcelia","shop_go_durrah","shop_go_dev_durrah","shop_wa_durrah","shop_wa_dev_durrah","shop_first_durrah","shop_go_jodie","shop_go_dev_jodie","shop_wa_jodie","shop_wa_dev_jodie","shop_first_jodie","shop_go_rehan","shop_go_dev_rehan","shop_wa_rehan","shop_wa_dev_rehan","shop_first_rehan"]);
// qa = جهاز تجربة: بيتعد لوحده وما بيدخلش في «الكل»
const SRCS = new Set(["gads","fbg","fb","oth","qa"]);
// المناطق اللي الناس بتسيبها في «سيب منطقتك»، بعد ما نوحّد الكتابة (أ/إ/آ = ا، ة = ه، ى = ي)
function normArea(v) {
  return String(v || "").replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627").replace(/\u0629/g, "\u0647").replace(/\u0649/g, "\u064a").replace(/[\u064b-\u065f\u0640]/g, "")
    .replace(/[^\u0621-\u064a0-9a-zA-Z\u0660-\u0669 ]/g, " ").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 30);
}
const ip = req => String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim().slice(0, 60);
function dayMinus(day, i) { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - i); return d.toISOString().slice(0, 10); }

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  // ?a=geo: البلد والمحافظة من مكان النت (Vercel)، من غير ما نخزن حاجة. دقته على مستوى المحافظة بس، مش الحي
  if ((req.query || {}).a === "geo") {
    const h = req.headers || {}, clean = v => String(v || "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 8);
    return send(res, 200, { c: clean(h["x-vercel-ip-country"]), r: clean(h["x-vercel-ip-country-region"]) });
  }
  if (!storeReady()) return send(res, 200, { ready: false });
  const q = req.query || {};
  try {
    if (q.a === "days") {
      const n = Math.min(Math.max(parseInt(q.n, 10) || 14, 1), 60);
      const today = cairoNow().day, days = [];
      for (let i = 0; i < n; i++) days.push(dayMinus(today, i));
      const r = await run(days.map(d => ["HGETALL", "m:" + d]));
      const out = {};
      days.forEach((d, i) => { const o = {}, l = r[i] || []; for (let j = 0; j < l.length; j += 2) o[l[j]] = Number(l[j + 1]) || 0; out[d] = o; });
      const ar = await run([["HGETALL", "m:areas"]]); const areas = {}, al = ar[0] || [];
      for (let j = 0; j < al.length; j += 2) areas[al[j]] = Number(al[j + 1]) || 0;
      return send(res, 200, { ready: true, today, days: out, areas });
    }
    const k = String(q.k || ""), s = String(q.s || "");
    const area = q.a === "area" ? normArea(q.v) : "";
    if (q.a === "area" ? (area.length < 2 || !SRCS.has(s)) : (!KEYS.has(k) || !SRCS.has(s))) return send(res, 400, { ok: false });
    const rl = "m:rl:" + ip(req);
    const [c] = await run([["INCR", rl], ["EXPIRE", rl, 600]]);
    if (Number(c) > 300) return send(res, 429, { ok: false });
    if (q.a === "area") {
      // حد أقصى 3000 خانة عشان محدش يملا المخزن كلام
      const [n, ex] = await run([["HLEN", "m:areas"], ["HEXISTS", "m:areas", area + "__all"]]);
      if (Number(n) > 3000 && !Number(ex)) return send(res, 200, { ok: false, full: true });
      const cmds = [["HINCRBY", "m:areas", area + "__" + s, 1]];
      if (s !== "qa") cmds.push(["HINCRBY", "m:areas", area + "__all", 1]);
      await run(cmds);
      return send(res, 200, { ok: true });
    }
    const h = "m:" + cairoNow().day;
    const cmds = [["HINCRBY", h, k + "__" + s, 1], ["EXPIRE", h, 60 * 60 * 24 * 400]];
    if (s !== "qa") cmds.push(["HINCRBY", h, k + "__all", 1]);
    await run(cmds);
    return send(res, 200, { ok: true });
  } catch (e) { return send(res, 200, { ok: false, err: String((e && e.message) || e).replace(/[^A-Za-z0-9 _:-]/g, "").slice(0, 60) }); }
};
