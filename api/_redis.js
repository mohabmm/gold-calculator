// عميل ريديس صغير (من غير مكتبات) لمخزن Vercel اللي بيدي REDIS_URL.
// بيفتح اتصال واحد للطلب، يبعت كل الأوامر مرة واحدة، يقرا الردود ويقفل.
const net = require("net");
const tls = require("tls");

function enc(cmd) {
  let s = "*" + cmd.length + "\r\n";
  for (const a of cmd) { const b = Buffer.from(String(a)); s += "$" + b.length + "\r\n" + b.toString("binary") + "\r\n"; }
  return Buffer.from(s, "binary");
}

// بيقرا رد واحد من البافر، ويرجّع [القيمة, مكان النهاية] أو null لو الرد لسه ما كملش
function parse(buf, i) {
  if (i >= buf.length) return null;
  const t = String.fromCharCode(buf[i]);
  const e = buf.indexOf("\r\n", i);
  if (e < 0) return null;
  const line = buf.slice(i + 1, e).toString("utf8");
  if (t === "+") return [line, e + 2];
  if (t === "-") return [new Error(line), e + 2];
  if (t === ":") return [Number(line), e + 2];
  if (t === "$") {
    const n = Number(line); if (n < 0) return [null, e + 2];
    if (buf.length < e + 2 + n + 2) return null;
    return [buf.slice(e + 2, e + 2 + n).toString("utf8"), e + 2 + n + 2];
  }
  if (t === "*") {
    const n = Number(line); if (n < 0) return [null, e + 2];
    const out = []; let p = e + 2;
    for (let k = 0; k < n; k++) { const r = parse(buf, p); if (!r) return null; out.push(r[0]); p = r[1]; }
    return [out, p];
  }
  throw new Error("bad reply");
}

// لو الرابط اتلصق بمسافة أو علامات تنصيص أو بكلمة REDIS_URL= قدامه، بننضفه
function cleanUrl(v) {
  let x = String(v || "").trim();
  x = x.replace(/^export\s+/i, "").replace(/^REDIS_URL\s*=\s*/i, "").trim();
  if ((x[0] === '"' && x.slice(-1) === '"') || (x[0] === "'" && x.slice(-1) === "'")) x = x.slice(1, -1).trim();
  return x;
}
// وصف لشكل الرابط من غير ما نكشفه: بيبدأ بإيه وطوله وفيه مسافات ولا لأ
function shape(x) {
  const m = /^[a-z]+:\/\//i.exec(x);
  return "start " + (m ? m[0].replace(/[^a-z]/gi, "") : "none") + " len " + x.length + (/\s/.test(x) ? " space" : "");
}

function run(cmds) {
  const url = cleanUrl(process.env.REDIS_URL);
  if (!url) return Promise.reject(new Error("no store"));
  let u;
  try { u = new URL(url); } catch (e) { return Promise.reject(new Error("Invalid URL " + shape(url))); }
  const pre = [];
  if (u.password) pre.push(u.username && u.username !== "default" ? ["AUTH", decodeURIComponent(u.username), decodeURIComponent(u.password)] : ["AUTH", decodeURIComponent(u.password)]);
  const all = pre.concat(cmds);
  return new Promise((ok, bad) => {
    const opts = { host: u.hostname, port: Number(u.port || 6379), servername: u.hostname };
    const sock = u.protocol === "rediss:" ? tls.connect(opts) : net.connect(opts);
    let buf = Buffer.alloc(0), got = [], pos = 0, done = false;
    const fin = (err) => { if (done) return; done = true; clearTimeout(tm); try { sock.destroy(); } catch (e) {} err ? bad(err) : ok(got.slice(pre.length)); };
    const tm = setTimeout(() => fin(new Error("timeout")), 8000);
    sock.on(u.protocol === "rediss:" ? "secureConnect" : "connect", () => sock.write(Buffer.concat(all.map(enc))));
    sock.on("data", d => {
      buf = Buffer.concat([buf, d]);
      try {
        while (got.length < all.length) { const r = parse(buf, pos); if (!r) break; got.push(r[0]); pos = r[1]; }
      } catch (e) { return fin(e); }
      if (got.length === all.length) {
        const err = got.find(x => x instanceof Error);
        fin(err || null);
      }
    });
    sock.on("error", fin);
    sock.on("close", () => { if (!done) fin(new Error("closed")); });
  });
}

module.exports = { run, ready: () => !!cleanUrl(process.env.REDIS_URL) };
