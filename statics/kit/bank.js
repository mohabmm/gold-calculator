/* Statics question generator: templates whose numbers change every time, in the ministry exam's wording.
   Lessons 1-1 to 1-6 (unit 1, friction included). Every question: {id, key, lv, t:'mc'|'tf'|'steps', q:{ar,en}, o:{ar:[right,...],en:[...]}, exp:{ar,en}, fig}
   Choice 0 is always the right one; the screen shuffles them. 'steps' questions build a written solution line by line. */
(function(){
'use strict';
const pick = a => a[Math.floor(Math.random()*a.length)];
const ri = (a,b) => a+Math.floor(Math.random()*(b-a+1));
const M = s => `<bdi dir="ltr" class="m">\u2066${s}\u2069</bdi>`; // math kept left to right inside Arabic
const N = v => ({ar:M(v)+' نيوتن', en:M(v)+' N'});
const KW = v => ({ar:M(v)+' ث كجم', en:M(v)+' kg.wt'});
const DEG = v => ({ar:M(v+'°'), en:M(v+'°')});
const RAW = v => ({ar:M(v), en:M(v)});
function sq(n){ let k = 1, r = n; for(let i=2;i*i<=r;i++){ while(r%(i*i)===0){ r /= i*i; k *= i; } } return [k,r]; }
function S(k, r){ if(!r || r===1) return String(k); if(k===0) return '0'; return (k===1?'':String(k))+'√'+r; }
const root = n => { const [k,r] = sq(n); return S(k,r); };
const T = (ar, en) => ({ar, en});

// keep the right answer first and fill three different wrong ones
// a wrong choice tagged with the slip behind it, so a miss can say why
function w(v, k){ return {v, k}; }
const WHY = {
 sum:{ar:'جمعت المقدارين على طول، وده يصح بس لو القوتين في نفس الاتجاه. هنا في زاوية بينهم.', en:'You added the magnitudes. That only works when both forces point the same way.'},
 diff:{ar:'طرحت المقدارين، وده يصح بس لو القوتين عكس بعض تمامًا.', en:'You subtracted the magnitudes. That only works when the forces are exactly opposite.'},
 nosqrt:{ar:'ده مربع المحصلة. فاضل تاخد الجذر.', en:'That is the resultant squared. Take the square root.'},
 swap:{ar:'بدّلت جا وجتا. المركبة اللي على الضلع اللي جنب الزاوية بتاخد جتا.', en:'You swapped sin and cos. The component next to the angle uses cos.'},
 whole:{ar:'ده مقدار القوة كلها، والمطلوب مركبة واحدة منها بس.', en:'That is the whole force. The question asks for one component.'},
 sign:{ar:'الرقم مظبوط بس الإشارة لأ. شوف القوة رايحة ناحية أنهي ربع.', en:'Right size, wrong sign. Check which quadrant the force points into.'},
 compsum:{ar:'جمعت المركبتين على طول، بس هما متعامدين، فالمحصلة = جذر مجموع مربعاتهم.', en:'You added the components, but they are at right angles: take the root of the sum of squares.'},
 incline:{ar:'على المستوى المائل: المركبة على المستوى بتاخد جا هـ، والعمودية عليه بتاخد جتا هـ.', en:'On an incline: the component along the plane uses sin θ, the one perpendicular to it uses cos θ.'},
 cossign:{ar:'استخدمت إشارة جتا الزاوية غلط. جتا الزاوية المنفرجة سالبة، والحادة موجبة.', en:'Check the sign of cos θ: it is negative for an obtuse angle and positive for an acute one.'},
 noangle:{ar:'كده اعتبرت الزاوية قايمة. لازم تحط الحد ٢ ق١ ق٢ جتا هـ.', en:'That treats the angle as a right angle. Keep the 2F₁F₂ cos θ term.'},
 perp:{ar:'القوتين متعامدين، فمحصلتهم = جذر مجموع مربعاتهم مش مجموعهم.', en:'The two forces are at right angles, so the resultant is the root of the sum of squares, not the sum.'},
 weight:{ar:'ده الوزن نفسه. ارسم القوى الأول وطبّق شرط الاتزان أو قاعدة لامي.', en:'That is the weight itself. Draw the forces, then use equilibrium or Lami.'}
};
function opts(right, wrongs, unit){
 const u = unit || RAW, seen = new Set([right]), out = [right], why = [null];
 for(const x of wrongs){ const tg = x && typeof x === 'object', s = String(tg ? x.v : x); if(out.length>=4) break; if(!seen.has(s) && s!=='NaN' && s!=='undefined'){ seen.add(s); out.push(s); why.push(tg ? x.k : null); } }
 let n = 1; const mm = /^(−?)(\d+)(√\d+)?$/.exec(right);
 while(out.length<4 && n<40){ let v; if(Number.isFinite(+right)) v = String(+right + n*(n%2?1:-1)*2); else if(mm){ const k = +mm[2], f = [2, .5, 3, 4][(n-1)%4]*(n>4?2:1); v = mm[1] + (k*f%1 ? k+n : k*f) + (mm[3]||''); } else v = String(n*2); if(!seen.has(v) && !(+v<0)){ seen.add(v); out.push(v); } n++; }
 while(why.length < out.length) why.push(null);
 return {ar:out.map(x=>u(x).ar), en:out.map(x=>u(x).en), why};
}

/* ---------- figures (small SVGs, no images) ---------- */
const COLS = ['#2747E8','#E4412E','#0E7C72','#B7791F','#17140F'];
function arrow(x1,y1,x2,y2,c,w){ const a = Math.atan2(y2-y1,x2-x1), h = 9;
 return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w||3}" stroke-linecap="round"/><path d="M${x2} ${y2}L${(x2-h*Math.cos(a-.42)).toFixed(1)} ${(y2-h*Math.sin(a-.42)).toFixed(1)}L${(x2-h*Math.cos(a+.42)).toFixed(1)} ${(y2-h*Math.sin(a+.42)).toFixed(1)}Z" fill="${c}"/>`; }
function lab(x,y,s,c){ return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${c||'#17140F'}" font-size="13" font-weight="700" font-family="Readex Pro,system-ui" text-anchor="middle" dominant-baseline="middle" direction="ltr">${s}</text>`; }
// forces from one point; ang in degrees from +x, anticlockwise
function figForces(fs, arcs, axes){
 const ox = 120, oy = 84, R = 62; let s = '';
 if(axes!==false) s += `<path d="M14 ${oy}H226M${ox} 10V158" stroke="#cfc4ad" stroke-width="1.5" stroke-dasharray="4 4"/>`;
 (arcs||[]).forEach(a=>{ const r = a.r||24, a1 = -a.a1*Math.PI/180, a2 = -a.a2*Math.PI/180, big = Math.abs(a.a2-a.a1)>180?1:0;
  s += `<path d="M${(ox+r*Math.cos(a1)).toFixed(1)} ${(oy+r*Math.sin(a1)).toFixed(1)}A${r} ${r} 0 ${big} 0 ${(ox+r*Math.cos(a2)).toFixed(1)} ${(oy+r*Math.sin(a2)).toFixed(1)}" fill="none" stroke="#5C5345" stroke-width="1.6"/>`;
  const m = -((a.a1+a.a2)/2)*Math.PI/180; s += lab(ox+(r+13)*Math.cos(m), oy+(r+13)*Math.sin(m), a.t, '#5C5345'); });
 fs.forEach((f,i)=>{ const a = -f.a*Math.PI/180, L = R*(f.l||1), x = ox+L*Math.cos(a), y = oy+L*Math.sin(a), c = f.c||COLS[i%COLS.length];
  s += arrow(ox,oy,x,y,c,f.w); s += lab(ox+(L+14)*Math.cos(a), oy+(L+14)*Math.sin(a), f.t, c); });
 s += `<circle cx="${ox}" cy="${oy}" r="4" fill="#17140F"/>`;
 return `<svg viewBox="0 0 240 168" class="qfig" role="img">${s}</svg>`;
}
function figIncline(th, wl, extra, lbl){
 const x0 = 20, y0 = 148, L = 200, a = th*Math.PI/180, x1 = x0+L, y1 = y0-L*Math.tan(a)*.9;
 const bx = x0+L*.55, by = y0-L*.55*Math.tan(a)*.9; let s = `<path d="M${x0} ${y0}L${x1} ${y0}L${x1} ${y1.toFixed(1)}Z" fill="#F2E8D5" stroke="#17140F" stroke-width="2.4" stroke-linejoin="round"/>`;
 s += `<g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${-th})"><rect x="-17" y="-30" width="34" height="30" rx="3" fill="#F5B301" stroke="#17140F" stroke-width="2.2"/></g>`;
 const cx = bx - 15*Math.sin(a), cy = by - 15*Math.cos(a);
 s += arrow(cx, cy, cx, cy+46, '#E4412E'); s += lab(cx+14, cy+50, wl, '#E4412E');
 if(extra) s += extra(cx, cy, a);
 s += `<path d="M${x0+34} ${y0}A34 34 0 0 0 ${(x0+34*Math.cos(a)).toFixed(1)} ${(y0-34*Math.sin(a)).toFixed(1)}" fill="none" stroke="#5C5345" stroke-width="1.6"/>` + lab(x0+50, y0-9, lbl || th+'°', '#5C5345');
 return `<svg viewBox="0 0 240 168" class="qfig" role="img">${s}</svg>`;
}
function figHang(a1, a2, wl, t1, t2, pull){ // strings at a1 (left) and a2 (right) from the vertical
 const px = 120, py = 92, L = 78, r1 = a1*Math.PI/180, r2 = a2*Math.PI/180;
 const lx = px - L*Math.sin(r1), ly = py - L*Math.cos(r1), rx = px + L*Math.sin(r2), ry = py - L*Math.cos(r2), top = pull ? ly : Math.min(ly, ry);
 let s = `<path d="M10 ${top-2}H230" stroke="#17140F" stroke-width="3"/><path d="M${lx.toFixed(1)} ${ly.toFixed(1)}L${px} ${py}${pull?'':`L${rx.toFixed(1)} ${ry.toFixed(1)}`}" fill="none" stroke="#5C5345" stroke-width="2.2"/>`;
 if(Math.abs(ly-top)>1) s += `<path d="M${lx.toFixed(1)} ${ly.toFixed(1)}V${top}" stroke="#17140F" stroke-width="2"/>`;
 if(Math.abs(ry-top)>1 && !pull) s += `<path d="M${rx.toFixed(1)} ${ry.toFixed(1)}V${top}" stroke="#17140F" stroke-width="2"/>`;
 s += `<path d="M${px} ${py-40}V${py}" stroke="#cfc4ad" stroke-width="1.5" stroke-dasharray="4 4"/>`;
 s += lab(px-20, py-30, a1+'°', '#5C5345') + (pull ? '' : lab(px+20, py-30, a2+'°', '#5C5345'));
 s += arrow(px,py,px+(lx-px)*.55,py+(ly-py)*.55,'#2747E8') + lab(px+(lx-px)*.55-12, py+(ly-py)*.55+10, t1||'T₁', '#2747E8');
 s += arrow(px,py,px+(rx-px)*.55,py+(ry-py)*.55,'#0E7C72') + lab(px+(rx-px)*.55+12, py+(ry-py)*.55+10, t2||'T₂', '#0E7C72');
 s += `<rect x="${px-14}" y="${py+4}" width="28" height="24" rx="3" fill="#F5B301" stroke="#17140F" stroke-width="2.2"/>` + arrow(px, py+28, px, py+62, '#E4412E') + lab(px+20, py+58, wl, '#E4412E');
 return `<svg viewBox="0 0 240 168" class="qfig" role="img">${s}</svg>`;
}

/* ---------- trig as exact strings (k√r / d) for special angles ---------- */
// value of F*cos(θ) for F a multiple of 2, as a string, and its square for checks
function fcos(F, th){ const t = ((th%360)+360)%360; const m = {0:[1,1,1],30:[1,3,2],45:[1,2,2],60:[1,1,2],90:[0,1,1],120:[-1,1,2],135:[-1,2,2],150:[-1,3,2],180:[-1,1,1],210:[-1,3,2],225:[-1,2,2],240:[-1,1,2],270:[0,1,1],300:[1,1,2],315:[1,2,2],330:[1,3,2]}[t];
 if(!m) return null; const [sg, r, d] = m; if(sg===0) return '0'; const k = F/d; const [kk, rr] = sq(r); const s = S(k*kk, rr); return (sg<0?'−':'')+s; }
const fsin = (F, th) => fcos(F, 90-th);
const neg = s => s.startsWith('−') ? s.slice(1) : (s==='0' ? '0' : '−'+s);

/* ================= lesson 1-1: the resultant of two forces ================= */
const L1 = [
 // perpendicular forces, Pythagorean triples
 lv=>{ const [a,b,c] = pick([[3,4,5],[6,8,10],[5,12,13],[8,15,17],[9,12,15],[12,16,20],[7,24,25]]), k = lv>1 ? pick([1,2]) : 1, A = a*k, B = b*k, C = c*k;
  return {lv:1, t:'mc', q:T(`قوتان مقدارهما ${M(A)} ، ${M(B)} نيوتن تؤثران في نقطة مادية وقياس الزاوية بينهما ${M('90°')} فإن مقدار محصلتهما = ........ نيوتن`, `Two forces of ${A} N and ${B} N act at a particle at right angles. The magnitude of their resultant = ........ N`),
   o:opts(String(C), [w(A+B,'sum'), w(Math.abs(B-A),'diff'), w(A*A+B*B,'nosqrt'), root(B*B-A*A)]), exp:T(`${M(`R = √(${A}² + ${B}²) = √${A*A+B*B} = ${C}`)} نيوتن. الزاوية قائمة فـ ${M('cos 90° = 0')}.`, `R = √(${A}² + ${B}²) = √${A*A+B*B} = ${C} N, because cos 90° = 0.`),
   fig:figForces([{a:0,l:.8,t:A+' N'},{a:90,l:.8,t:B+' N'}],[{a1:0,a2:90,t:'90°',r:18}])}; },
 // two equal forces
 lv=>{ const F = pick([4,6,8,10,12]), th = pick([60,90,120]); const R = th===60 ? S(F,3) : th===90 ? S(F,2) : String(F);
  const ws = [w(String(2*F),'sum'), th===60?S(F,2):S(F,3), th===120?S(F,2):String(F), '0'];
  return {lv:2, t:'mc', q:T(`قوتان متساويتان مقدار كل منهما ${M(F)} نيوتن تؤثران في نقطة مادية وقياس الزاوية بينهما ${M(th+'°')} فإن مقدار محصلتهما = ........ نيوتن`, `Two equal forces of ${F} N each act at a particle with ${th}° between them. The magnitude of their resultant = ........ N`),
   o:opts(R, ws), exp:T(`للقوتين المتساويتين: ${M(`R = 2F cos(θ/2) = 2 × ${F} × cos ${th/2}° = ${R}`)} نيوتن، والمحصلة بتنصّف الزاوية.`, `For two equal forces: R = 2F cos(θ/2) = 2 × ${F} × cos ${th/2}° = ${R} N, and R bisects the angle.`),
   fig:figForces([{a:0,l:.8,t:F+' N'},{a:th,l:.8,t:F+' N'}],[{a1:0,a2:th,t:th+'°',r:20}])}; },
 // general angle with whole-number resultant
 lv=>{ const [a,b,th,c] = pick([[3,5,60,7],[7,8,60,13],[5,16,60,19],[3,8,120,7],[5,8,120,7],[7,15,120,13],[5,21,120,19]]), k = pick([1,2]), A = a*k, B = b*k, C = c*k;
  const other = th===60 ? root(A*A+B*B-A*B) : root(A*A+B*B+A*B);
  return {lv:2, t:'mc', q:T(`قوتان مقدارهما ${M(A)} ، ${M(B)} نيوتن تؤثران في نقطة مادية وقياس الزاوية بينهما ${M(th+'°')} فإن مقدار محصلتهما = ........ نيوتن`, `Two forces of ${A} N and ${B} N act at a particle with ${th}° between them. The magnitude of their resultant = ........ N`),
   o:opts(String(C), [w(other,'cossign'), w(A+B,'sum'), w(root(A*A+B*B),'noangle'), w(Math.abs(B-A),'diff')]),
   exp:T(`${M(`R² = ${A}² + ${B}² + 2(${A})(${B}) cos ${th}° = ${C*C}`)}، إذن ${M('R = '+C)} نيوتن. لو طلعت ${M(other)} تبقى غلطت في إشارة ${M('cos '+th+'°')}.`, `R² = ${A}² + ${B}² + 2(${A})(${B}) cos ${th}° = ${C*C}, so R = ${C} N. If you got ${other}, check the sign of cos ${th}°.`),
   fig:figForces([{a:0,l:.75,t:A+' N'},{a:th,l:.85,t:B+' N'}],[{a1:0,a2:th,t:th+'°',r:20}])}; },
 // greatest and least resultant
 lv=>{ const P = ri(5,14), Q = ri(2,P-1), mx = P+Q, mn = P-Q;
  return {lv:2, t:'mc', q:T(`إذا كان أكبر مقدار لمحصلة قوتين ${M(mx)} نيوتن وأصغر مقدار لمحصلتهما ${M(mn)} نيوتن فإن مقداري القوتين = ........ نيوتن`, `If the greatest resultant of two forces is ${mx} N and the least is ${mn} N, then the two forces = ........ N`),
   o:opts(`${P} , ${Q}`, [`${mx} , ${mn}`, `${mx/2} , ${mn/2}`, `${P+1} , ${Q-1}`, `${mx-1} , 1`]),
   exp:T(`${M(`F₁ + F₂ = ${mx}`)} و ${M(`F₁ − F₂ = ${mn}`)}، بالجمع ${M(`2F₁ = ${mx+mn}`)} إذن ${M(`F₁ = ${P} , F₂ = ${Q}`)}.`, `F₁ + F₂ = ${mx} and F₁ − F₂ = ${mn}. Adding: 2F₁ = ${mx+mn}, so F₁ = ${P} N and F₂ = ${Q} N.`)}; },
 // which value cannot be a resultant
 lv=>{ const A = ri(3,9), B = A+ri(2,8), lo = B-A, hi = A+B, bad = pick([hi+ri(1,3), Math.max(0,lo-ri(1,lo))]);
  const inside = [lo, hi, ri(lo+1,hi-1), Math.round((lo+hi)/2)];
  return {lv:1, t:'mc', q:T(`قوتان مقدارهما ${M(A)} ، ${M(B)} نيوتن تؤثران في نقطة مادية فإن مقدار محصلتهما لا يمكن أن يساوي ........ نيوتن`, `Two forces of ${A} N and ${B} N act at a particle. Their resultant cannot be ........ N`),
   o:opts(String(bad), inside), exp:T(`المحصلة دايمًا بين ${M(B+' − '+A+' = '+lo)} و ${M(A+' + '+B+' = '+hi)}. أي رقم برّه الفترة دي مستحيل.`, `The resultant always lies between ${B} − ${A} = ${lo} and ${A} + ${B} = ${hi}. Anything outside is impossible.`)}; },
 // direction of the resultant of perpendicular forces
 lv=>{ const k = pick([2,3,4,5,6]), c = pick([[k, S(k,3), 60], [S(k,3), k, 30], [k, k, 45]]);
  return {lv:2, t:'mc', q:T(`قوتان متعامدتان مقدارهما ${M(c[0])} ، ${M(c[1])} نيوتن تؤثران في نقطة مادية فإن قياس الزاوية التي تصنعها محصلتهما مع القوة التي مقدارها ${M(c[0])} نيوتن = ........`, `Two perpendicular forces of ${c[0]} N and ${c[1]} N act at a particle. The angle between their resultant and the ${c[0]} N force = ........`),
   o:opts(String(c[2]), [90-c[2]===c[2]?60:90-c[2], 90, 120, 15], DEG),
   exp:T(`${M(`tan α = F₂ / F₁ = ${c[1]} / ${c[0]}`)} إذن ${M(`α = ${c[2]}°`)}.`, `tan α = F₂ / F₁ = ${c[1]} / ${c[0]}, so α = ${c[2]}°.`),
   fig:figForces([{a:0,l:.8,t:c[0]+''},{a:90,l:.8,t:c[1]+''},{a:c[2],l:1,t:'R',c:'#17140F'}],[{a1:0,a2:c[2],t:'α',r:26}])}; },
 // F and 2F, find the angle
 lv=>{ const c = pick([[7,60],[3,120],[5,90]]);
  return {lv:3, t:'mc', q:T(`قوتان مقدارهما ${M('F')} ، ${M('2F')} تؤثران في نقطة مادية ومقدار محصلتهما ${M(c[0]===5?'√5 F':'√'+c[0]+' F')} فإن قياس الزاوية بينهما = ........`, `Two forces F and 2F act at a particle and their resultant is √${c[0]} F. The angle between them = ........`),
   o:opts(String(c[1]), [60,90,120,150].filter(x=>x!==c[1]), DEG),
   exp:T(`${M(`${c[0]}F² = F² + 4F² + 4F² cos θ`)} إذن ${M(`cos θ = ${c[0]===7?'1/2':c[0]===3?'−1/2':'0'}`)} و ${M(`θ = ${c[1]}°`)}.`, `${c[0]}F² = F² + 4F² + 4F² cos θ, so cos θ = ${c[0]===7?'1/2':c[0]===3?'−1/2':'0'} and θ = ${c[1]}°.`)}; },
 // units
 lv=>{ const n = pick([2,3,5]), c = pick([
   [T(`${M(n)} ث كجم = ........ نيوتن`, `${n} kg.wt = ........ N`), (9.8*n).toFixed(1).replace(/\.0$/,''), [n, 9.8, 98*n], T(`${M('1 ث كجم = 9.8')} نيوتن، إذن ${M(n+' × 9.8 = '+(9.8*n).toFixed(1).replace(/\.0$/,''))} نيوتن.`, `1 kg.wt = 9.8 N, so ${n} × 9.8 = ${(9.8*n).toFixed(1).replace(/\.0$/,'')} N.`)],
   [T(`${M(n)} نيوتن = ........ داين`, `${n} N = ........ dyne`), `${n} × 10⁵`, [`${n} × 10³`, `${n} × 10⁷`, `${n} × 980`], T(`${M('1 نيوتن = 10⁵')} داين، إذن ${M(n+' نيوتن = '+n+' × 10⁵')} داين.`, `1 N = 10⁵ dyne, so ${n} N = ${n} × 10⁵ dyne.`)],
   [T(`${M(n)} ث جم = ........ داين`, `${n} gm.wt = ........ dyne`), String(980*n), [+(n*9.8).toFixed(1), n*1000, n*98], T(`${M('1 ث جم = 980')} داين، إذن ${M(n+' × 980 = '+980*n)} داين.`, `1 gm.wt = 980 dyne, so ${n} × 980 = ${980*n} dyne.`)]]);
  return {lv:1, t:'mc', q:c[0], o:opts(c[1], c[2]), exp:c[3]}; },
 // true / false
 lv=>{ const c = pick([
   [T('مقدار محصلة قوتين يكون أكبر ما يمكن عندما تكونان في اتجاه واحد','The resultant of two forces is greatest when they act in the same direction'), true, T(`عند ${M('θ = 0°')}: ${M('R = F₁ + F₂')}.`, 'At θ = 0°: R = F₁ + F₂.')],
   [T('مقدار محصلة قوتين يكون دائمًا أكبر من مقدار كل منهما','The resultant of two forces is always greater than each of them'), false, T(`لأ: قوتين متساويتين بينهم ${M('120°')} محصلتهم تساوي كل واحدة.`, 'No: two equal forces at 120° have a resultant equal to each.')],
   [T('محصلة قوتين متساويتين تنصّف الزاوية بينهما','The resultant of two equal forces bisects the angle between them'), true, T(`لأن ${M('F₁ = F₂')} فالشكل معيّن وقطره بينصّف الزاوية.`, 'F₁ = F₂ makes a rhombus, and its diagonal bisects the angle.')],
   [T('إذا كانت محصلة قوتين صفرًا فإن القوتين متساويتان في المقدار ومتضادتان في الاتجاه','If the resultant of two forces is zero, they are equal and opposite'), true, T(`${M('R = 0')} بس لما ${M('θ = 180°')} و ${M('F₁ = F₂')}.`, 'R = 0 only when θ = 180° and F₁ = F₂.')]]);
  return {lv:1, t:'tf', a:c[1], q:c[0], exp:c[2]}; }
];

/* ================= lesson 1-2: resolution of forces ================= */
const L2 = [
 // component on an axis, first quadrant
 lv=>{ const F = pick([4,6,8,10,12,16,20]), th = pick([30,45,60]), ax = pick(['x','y']);
  const right = ax==='x' ? fcos(F,th) : fsin(F,th), swap = ax==='x' ? fsin(F,th) : fcos(F,th);
  return {lv:1, t:'mc', q:T(`قوة مقدارها ${M(F)} نيوتن تصنع زاوية قياسها ${M(th+'°')} مع الاتجاه الموجب لمحور السينات فإن مركبتها في اتجاه محور ${ax==='x'?'السينات':'الصادات'} = ........ نيوتن`, `A force of ${F} N makes ${th}° with the positive x-axis. Its component along the ${ax}-axis = ........ N`),
   o:opts(right, [w(swap,'swap'), w(String(F),'whole'), String(F/2), S(F,2)]), exp:T(ax==='x' ? `${M(`X = F cos θ = ${F} cos ${th}° = ${right}`)}` : `${M(`Y = F sin θ = ${F} sin ${th}° = ${right}`)}`, ax==='x' ? `X = F cos θ = ${F} cos ${th}° = ${right} N.` : `Y = F sin θ = ${F} sin ${th}° = ${right} N.`),
   fig:figForces([{a:th,l:1,t:F+' N'}],[{a1:0,a2:th,t:th+'°',r:22}])}; },
 // component with a sign (other quadrants)
 lv=>{ const F = pick([4,6,8,10,12,20]), th = pick([120,135,150,210,240,300,330]);
  const right = fcos(F,th);
  return {lv:2, t:'mc', q:T(`قوة مقدارها ${M(F)} نيوتن تصنع زاوية قياسها ${M(th+'°')} مع الاتجاه الموجب لمحور السينات فإن مركبتها في الاتجاه الموجب لمحور السينات = ........ نيوتن`, `A force of ${F} N makes ${th}° with the positive x-axis. Its x-component = ........ N`),
   o:opts(right, [w(neg(right),'sign'), fsin(F,th), neg(fsin(F,th)), String(F)]),
   exp:T(`${M(`X = ${F} cos ${th}° = ${right}`)}. الإشارة من الربع اللي فيه القوة، مش بنكتبها موجبة على طول.`, `X = ${F} cos ${th}° = ${right} N. The sign comes from the quadrant the force is in.`),
   fig:figForces([{a:th,l:1,t:F+' N'}],[{a1:0,a2:th,t:th+'°',r:20}])}; },
 // weight on a smooth inclined plane
 lv=>{ const W = pick([10,20,30,40,50,60,80]), th = pick([30,45,60]), along = pick([true,false]);
  const right = along ? fsin(W,th) : fcos(W,th), swap = along ? fcos(W,th) : fsin(W,th);
  return {lv:2, t:'mc', q:T(`جسم وزنه ${M(W)} نيوتن موضوع على مستوى أملس يميل على الأفقي بزاوية قياسها ${M(th+'°')} فإن مركبة وزنه ${along?'في اتجاه خط أكبر ميل للمستوى':'في الاتجاه العمودي على المستوى'} = ........ نيوتن`, `A body of weight ${W} N rests on a smooth plane inclined at ${th}°. The component of its weight ${along?'along the line of greatest slope':'perpendicular to the plane'} = ........ N`),
   o:opts(right, [w(swap,'incline'), w(String(W),'whole'), String(W/2), S(W,3)]), exp:T(`على المستوى ${M(`W sin θ = ${fsin(W,th)}`)} وعمودي عليه ${M(`W cos θ = ${fcos(W,th)}`)}. زاوية المستوى هي نفسها الزاوية بين الوزن والعمودي على المستوى.`, `Along the plane: W sin θ = ${fsin(W,th)} N. Perpendicular: W cos θ = ${fcos(W,th)} N. The plane's angle is also the angle between the weight and the normal.`),
   fig:figIncline(th, W+' N')}; },
 // back from components to the force
 lv=>{ const c = pick([[3,4,5],[6,8,10],[5,12,13],[8,6,10],[12,5,13]]), sx = pick([1,-1]), sy = pick([1,-1]), X = c[0]*sx, Y = c[1]*sy;
  const f = v => v<0 ? '−'+(-v) : String(v);
  return {lv:1, t:'mc', q:T(`قوة مركبتاها ${M(`X = ${f(X)}`)} نيوتن ، ${M(`Y = ${f(Y)}`)} نيوتن فإن مقدارها = ........ نيوتن`, `A force has components X = ${f(X)} N and Y = ${f(Y)} N. Its magnitude = ........ N`),
   o:opts(String(c[2]), [w(c[0]+c[1],'compsum'), Math.abs(c[0]-c[1]), w(c[0]*c[0]+c[1]*c[1],'nosqrt'), c[2]+1]), exp:T(`${M(`F = √(X² + Y²) = √(${c[0]*c[0]} + ${c[1]*c[1]}) = ${c[2]}`)} نيوتن. الإشارة بتحدد الاتجاه بس، مش المقدار.`, `F = √(X² + Y²) = √(${c[0]*c[0]} + ${c[1]*c[1]}) = ${c[2]} N. Signs only set the direction.`)}; },
 // compass directions
 lv=>{ const F = pick([10,20,30,40]), c = pick([['الشمال الشرقي','north-east',45,'الشرق','east'],['الشمال الغربي','north-west',135,'الغرب','west'],['30° شمال الشرق','30° north of east',30,'الشرق','east'],['60° شمال الشرق','60° north of east',60,'الشمال','north']]);
  const ang = c[4]==='north' ? 90-c[2] : c[4]==='west' ? 180-c[2] : c[2], right = fcos(F, ang).replace('−','');
  return {lv:2, t:'mc', q:T(`قوة مقدارها ${M(F)} نيوتن تؤثر في اتجاه ${c[0].replace(/(\d+°)/, M('$1'))} فإن مركبتها في اتجاه ${c[3]} = ........ نيوتن`, `A force of ${F} N acts towards ${c[1]}. Its component towards the ${c[4]} = ........ N`),
   o:opts(right, [fsin(F,ang).replace('−',''), w(String(F),'whole'), String(F/2), S(F,2)]),
   exp:T(`الزاوية بين القوة و${c[3]} ${M(ang+'°')}، يعني المركبة ${M(`${F} cos ${ang}° = ${right}`)} نيوتن.`, `The angle between the force and the ${c[4]} is ${ang}°, so the component is ${F} cos ${ang}° = ${right} N.`)}; },
 // resolve into two components at given angles with the force (ask for one of them)
 lv=>{ const F = pick([12,18,24,30]), c = pick([[60,60],[30,60],[45,45]]), one = c[0]===30 ? pick([30,60]) : c[0];
  const val = c[0]===60 ? String(F) : c[0]===45 ? S(F/2,2) : (one===30 ? S(F/2,3) : String(F/2));
  const other = c[0]===30 ? (one===30 ? String(F/2) : S(F/2,3)) : String(F/2);
  return {lv:3, t:'mc', q:T(`إذا حُللت قوة مقدارها ${M(F)} نيوتن إلى مركبتين تصنعان معها زاويتين قياساهما ${M(c[0]+'°')} ، ${M(c[1]+'°')} في جهتين مختلفتين منها فإن مقدار المركبة التي تصنع مع القوة زاوية قياسها ${M(one+'°')} = ........ نيوتن`, `A force of ${F} N is resolved into two components making ${c[0]}° and ${c[1]}° with it, on opposite sides. The component making ${one}° with the force = ........ N`),
   o:opts(val, [other, w(String(F),'whole'), S(F,3), String(F/2), S(F,2)]),
   exp:T(`${M(`F₁ = F sin β / sin(α + β)`)}: المركبة اللي بتعمل زاوية ${M(one+'°')} بتاخد جيب الزاوية التانية في البسط، وفي المقام ${M(`sin(${c[0]+c[1]}°)`)}.`, `F₁ = F sin β / sin(α + β): the component at ${one}° takes the sine of the other angle on top, and sin(${c[0]+c[1]}°) underneath.`)}; },
 lv=>{ const c = pick([
   [T('مركبة قوة في اتجاه عمودي عليها تساوي صفرًا','The component of a force in a direction perpendicular to it is zero'), true, T(`${M('F cos 90° = 0')}.`, 'F cos 90° = 0.')],
   [T('يمكن أن تكون إحدى المركبتين المتعامدتين لقوة أكبر من القوة نفسها','One of the two perpendicular components of a force can be bigger than the force'), false, T(`كل مركبة ${M('F cos θ')} أو ${M('F sin θ')}، ولأن ${M('|cos θ| ≤ 1')} و ${M('|sin θ| ≤ 1')} فالمركبة عمرها ما تزيد عن ${M('F')}.`, 'Each component is F cos θ or F sin θ, never more than F.')],
   [T('القوة المؤثرة في اتجاه الغرب مركبتها في اتجاه محور السينات سالبة','A force acting due west has a negative x-component'), true, T(`الغرب ${M('180°')}: ${M('F cos 180° = −F')}.`, 'West is 180°: F cos 180° = −F.')]]);
  return {lv:1, t:'tf', a:c[1], q:c[0], exp:c[2]}; }
];

/* ================= lesson 1-3: resultant of forces meeting at a point ================= */
const L3 = [
 // forces along the four directions
 lv=>{ const [x,y,r] = pick([[3,4,5],[6,8,10],[5,12,13],[4,3,5],[8,6,10],[12,5,13]]), w = ri(1,6), s = ri(1,6), E = x+w, Nn = y+s;
  return {lv:2, t:'mc', q:T(`قوى مقاديرها ${M(E)} ، ${M(Nn)} ، ${M(w)} ، ${M(s)} نيوتن تؤثر في نقطة مادية في اتجاهات الشرق والشمال والغرب والجنوب على الترتيب فإن مقدار محصلتها = ........ نيوتن`, `Forces of ${E}, ${Nn}, ${w} and ${s} N act at a particle towards east, north, west and south. The magnitude of their resultant = ........ N`),
   o:opts(String(r), [E+Nn+w+s, x+y, E+Nn, root(E*E+Nn*Nn)]),
   exp:T(`${M(`X = ${E} − ${w} = ${x}`)} و ${M(`Y = ${Nn} − ${s} = ${y}`)}، إذن ${M(`R = √(${x}² + ${y}²) = ${r}`)} نيوتن.`, `X = ${E} − ${w} = ${x}, Y = ${Nn} − ${s} = ${y}, so R = √(${x}² + ${y}²) = ${r} N.`),
   fig:figForces([{a:0,l:.85,t:E+''},{a:90,l:.85,t:Nn+''},{a:180,l:.55,t:w+''},{a:270,l:.55,t:s+''}],[],true)}; },
 // ΣX, ΣY with signs: magnitude and direction
 lv=>{ const k = pick([1,2,3]), c = pick([[1,1,45,2],[1,-1,315,2],[-1,1,135,2],[-1,-1,225,2],[1,3,60,3],[-1,3,120,3],[3,1,30,3]]);
  const big = c[3]===3; // X:Y = 1:√3 or √3:1 when big
  const X = big ? (Math.abs(c[0])===3 ? S(k,3) : String(k)) : String(k), Y = big ? (Math.abs(c[1])===3 ? S(k,3) : String(k)) : String(k);
  const sx = c[0]<0?'−':'', sy = c[1]<0?'−':'', R = big ? String(2*k) : S(k,2);
  return {lv:3, t:'mc', q:T(`مجموعة قوى مستوية متلاقية في نقطة فيها ${M(`ΣX = ${sx}${X}`)} نيوتن ، ${M(`ΣY = ${sy}${Y}`)} نيوتن فإن قياس الزاوية التي تصنعها المحصلة مع الاتجاه الموجب لمحور السينات = ........`, `For coplanar forces meeting at a point, ΣX = ${sx}${X} N and ΣY = ${sy}${Y} N. The angle the resultant makes with the positive x-axis = ........`),
   o:opts(String(c[2]), [c[2]%90===0?c[2]+45:(c[2]<90?180-c[2]:c[2]>270?360-c[2]+0:c[2]-90), (c[2]+180)%360, c[2]<180?360-c[2]:c[2]-180, 90].map(v=>v===c[2]?(v+90)%360:v), DEG),
   exp:T(`${M(`tan α = ΣY / ΣX`)} بتدي الزاوية الحادة، وبعدين إشارة ${M('ΣX')} و ${M('ΣY')} تحدد الربع: ${M(c[2]+'°')}. والمقدار ${M('R = '+R)} نيوتن.`, `tan α = ΣY / ΣX gives the acute angle; the signs of ΣX and ΣY give the quadrant: ${c[2]}°. Magnitude R = ${R} N.`)}; },
 // magnitude from ΣX ΣY
 lv=>{ const [x,y,r] = pick([[3,4,5],[6,8,10],[5,12,13],[9,12,15],[8,15,17]]), sx = pick(['','−']), sy = pick(['','−']);
  return {lv:1, t:'mc', q:T(`مجموعة قوى مستوية متلاقية في نقطة فيها ${M(`ΣX = ${sx}${x}`)} نيوتن ، ${M(`ΣY = ${sy}${y}`)} نيوتن فإن مقدار محصلتها = ........ نيوتن`, `For forces meeting at a point, ΣX = ${sx}${x} N and ΣY = ${sy}${y} N. The magnitude of the resultant = ........ N`),
   o:opts(String(r), [w(x+y,'compsum'), Math.abs(x-y), w(x*x+y*y,'nosqrt'), r+2]), exp:T(`${M(`R = √(ΣX² + ΣY²) = √(${x*x} + ${y*y}) = ${r}`)} نيوتن.`, `R = √(ΣX² + ΣY²) = √(${x*x} + ${y*y}) = ${r} N.`)}; },
 // the force that balances (equilibrant)
 lv=>{ const [x,y,r] = pick([[6,8,10],[3,4,5],[5,12,13],[9,12,15]]);
  return {lv:2, t:'mc', q:T(`قوتان مقدارهما ${M(x)} نيوتن في اتجاه الشرق ، ${M(y)} نيوتن في اتجاه الشمال تؤثران في نقطة مادية فإن مقدار القوة الواحدة التي تتزن معهما = ........ نيوتن`, `Forces of ${x} N east and ${y} N north act at a particle. The force that keeps them in equilibrium = ........ N`),
   o:opts(String(r), [w(x+y,'perp'), Math.abs(y-x), 0, r*2]), exp:T(`القوة اللي بتتزن معاهم بتساوي المحصلة ${M(`√(${x}² + ${y}²) = ${r}`)} وعكسها في الاتجاه.`, `The balancing force equals the resultant √(${x}² + ${y}²) = ${r} N, in the opposite direction.`),
   fig:figForces([{a:0,l:.8,t:x+''},{a:90,l:.8,t:y+''},{a:180+Math.atan2(y,x)*180/Math.PI,l:.9,t:'?',c:'#E4412E'}],[],true)}; },
 // unknown P so the resultant is due north
 lv=>{ const d = pick([2,3,4,5]), up = d+ri(2,6);
  return {lv:3, t:'mc', q:T(`قوى مقاديرها ${M('P')} نيوتن في اتجاه الشرق ، ${M(up)} نيوتن في اتجاه الشمال ، ${M(S(d,2))} نيوتن في اتجاه الجنوب الغربي تؤثر في نقطة مادية، فإذا كانت محصلتها ${M('R')} في اتجاه الشمال فإن ${M('P , R')} = ........ نيوتن`, `Forces of P N east, ${up} N north and ${S(d,2)} N south-west act at a particle. If the resultant R is due north, then P , R = ........ N`),
   o:opts(`${d} , ${up-d}`, [`${d} , ${up+d}`, `${S(d,2)} , ${up-d}`, `${up-d} , ${d}`, `${2*d} , ${up}`], RAW),
   exp:T(`مركبتا ${M(S(d,2))} الجنوب غربي: ${M(`${d}`)} غرب و ${M(`${d}`)} جنوب. المحصلة شمال فـ ${M(`ΣX = P − ${d} = 0`)} يعني ${M(`P = ${d}`)}، و ${M(`R = ΣY = ${up} − ${d} = ${up-d}`)}.`, `${S(d,2)} N south-west gives ${d} west and ${d} south. Due north means ΣX = P − ${d} = 0, so P = ${d}, and R = ΣY = ${up} − ${d} = ${up-d} N.`)}; },
 // three equal forces at 120°
 lv=>{ const F = pick([5,8,10,12]), extra = pick([0,1]);
  return {lv:2, t:'mc', q:extra ? T(`ثلاث قوى مقاديرها ${M(F)} ، ${M(F)} ، ${M(2*F)} نيوتن تؤثر في نقطة وقياس الزاوية بين كل قوتين متتاليتين ${M('120°')} فإن مقدار محصلتها = ........ نيوتن`, `Forces of ${F}, ${F} and ${2*F} N act at a point with 120° between each two consecutive forces. Their resultant = ........ N`) : T(`ثلاث قوى متساوية مقدار كل منها ${M(F)} نيوتن تؤثر في نقطة وقياس الزاوية بين كل قوتين متتاليتين ${M('120°')} فإن مقدار محصلتها = ........ نيوتن`, `Three equal forces of ${F} N act at a point with 120° between each two consecutive forces. Their resultant = ........ N`),
   o:opts(extra ? String(F) : '0', extra ? ['0', 4*F, 2*F, S(F,3)] : [3*F, F, S(F,3)]),
   exp:extra ? T(`التلاتة المتساوية (${M(F)}) بيلغوا بعض، ويفضل ${M(F)} نيوتن زيادة في اتجاه القوة الكبيرة.`, `Three equal ${F} N forces cancel, leaving ${F} N extra along the big force.`) : T(`بالتماثل ${M('ΣX = 0')} و ${M('ΣY = 0')} يعني ${M('R = 0')}.`, 'By symmetry ΣX = 0 and ΣY = 0, so R = 0.'),
   fig:figForces([{a:90,l:extra?.95:.7,t:(extra?2*F:F)+''},{a:210,l:.7,t:F+''},{a:330,l:.7,t:F+''}],[],true)}; },
 lv=>{ const c = pick([
   [T(`إذا كان ${M('ΣX = 0')} ، ${M('ΣY = 0')} لمجموعة قوى متلاقية في نقطة فإن محصلتها صفر`, 'If ΣX = 0 and ΣY = 0 for forces meeting at a point, their resultant is zero'), true, T(`${M('R = √(0 + 0) = 0')}، ودي بالظبط شرط الاتزان.`, 'R = √(0 + 0) = 0, which is exactly the equilibrium condition.')],
   [T(`إذا كانت ${M('ΣX')} سالبة و ${M('ΣY')} موجبة فإن المحصلة تقع في الربع الرابع`, 'If ΣX is negative and ΣY is positive, the resultant is in the fourth quadrant'), false, T('سالب سينات وموجب صادات يبقى الربع التاني.', 'Negative x and positive y is the second quadrant.')]]);
  return {lv:1, t:'tf', a:c[1], q:c[0], exp:c[2]}; }
];

/* ================= lesson 1-4: equilibrium ================= */
const L4 = [
 lv=>{ const F = ri(4,25);
  return {lv:1, t:'mc', q:T(`جسم متزن تحت تأثير قوتين فقط، مقدار إحداهما ${M(F)} نيوتن فإن مقدار القوة الأخرى = ........ نيوتن`, `A body is in equilibrium under two forces only. One of them is ${F} N. The other = ........ N`),
   o:opts(String(F), [2*F, 0, Math.round(F/2)]), exp:T('قوتين متزنتين: متساويتين في المقدار ومتضادتين في الاتجاه وعلى خط عمل واحد.', 'Two forces in equilibrium are equal, opposite and along one line.')}; },
 // two equal strings
 lv=>{ const th = pick([60,45,30]), W = th===60 ? pick([10,20,30,40]) : th===45 ? pick([10,20,30]) : pick([6,12,18,24]);
  const T1 = th===60 ? String(W) : th===45 ? S(W/2,2) : S(W/3,3);
  return {lv:2, t:'mc', q:T(`ثقل مقداره ${M(W)} نيوتن معلق بخيطين متساويين في الطول يميل كل منهما على الرأسي بزاوية قياسها ${M(th+'°')} فإن مقدار الشد في كل خيط = ........ نيوتن`, `A weight of ${W} N hangs from two equal strings, each at ${th}° to the vertical. The tension in each string = ........ N`),
   o:opts(T1, [String(W/2), String(2*W), th===60?S(W/2,3):w(String(W),'weight'), S(W,2)]),
   exp:T(`رأسيًا: ${M(`2T cos ${th}° = ${W}`)} إذن ${M(`T = ${T1}`)} نيوتن.`, `Vertically: 2T cos ${th}° = ${W}, so T = ${T1} N.`), fig:figHang(th, th, W+' N', 'T', 'T')}; },
 // pulled aside by a horizontal force
 lv=>{ const th = pick([30,45,60]), W = th===30 ? pick([6,12,18]) : pick([10,20,30]), ask = pick(['P','T']);
  const P = th===45 ? String(W) : th===60 ? S(W,3) : S(W/3,3), Tn = th===45 ? S(W,2) : th===60 ? String(2*W) : S(2*W/3,3);
  return {lv:2, t:'mc', q:T(`ثقل مقداره ${M(W)} نيوتن معلق في خيط، أثرت فيه قوة أفقية ${M('P')} فاتزن عندما كان الخيط يميل على الرأسي بزاوية قياسها ${M(th+'°')} فإن ${ask==='P'?M('P'):'الشد في الخيط'} = ........ نيوتن`, `A weight of ${W} N hangs from a string and a horizontal force P holds it with the string at ${th}° to the vertical. ${ask==='P'?'P':'The tension'} = ........ N`),
   o:opts(ask==='P'?P:Tn, ask==='P'?[Tn, w(String(W),'weight'), String(W/2), S(W,2)]:[P, w(String(W),'weight'), S(W,3), String(W/2)]),
   exp:T(`رأسيًا ${M(`T cos ${th}° = ${W}`)} وأفقيًا ${M(`T sin ${th}° = P`)}، يعني ${M(`P = W tan ${th}° = ${P}`)} و ${M(`T = ${Tn}`)}.`, `Vertically T cos ${th}° = ${W}, horizontally T sin ${th}° = P, so P = W tan ${th}° = ${P} N and T = ${Tn} N.`),
   fig:figHang(th, 90, W+' N', 'T', 'P', true)}; },
 // smooth plane held by a force along the plane
 lv=>{ const W = pick([10,20,30,40]), th = pick([30,60]), ask = pick(['F','R']);
  const F = fsin(W,th), R = fcos(W,th);
  return {lv:2, t:'mc', q:T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى أملس يميل على الأفقي بزاوية قياسها ${M(th+'°')}، ويُحفظ في حالة اتزان بقوة في اتجاه خط أكبر ميل للمستوى لأعلى فإن ${ask==='F'?'مقدار القوة':'رد فعل المستوى'} = ........ ث كجم`, `A body of weight ${W} kg.wt rests on a smooth plane inclined at ${th}°, held by a force up the line of greatest slope. ${ask==='F'?'The force':'The reaction'} = ........ kg.wt`),
   o:opts(ask==='F'?F:R, [ask==='F'?R:F, String(W), String(2*W)]),
   exp:T(`على المستوى ${M(`F = W sin ${th}° = ${F}`)} وعمودي عليه ${M(`R = W cos ${th}° = ${R}`)}.`, `Along the plane F = W sin ${th}° = ${F}; perpendicular R = W cos ${th}° = ${R}.`), fig:figIncline(th, W+' kg.wt')}; },
 // Lami with perpendicular strings
 lv=>{ const W = pick([20,40,60,80]), ask = pick([30,60]);
  const T30 = S(W/2,3), T60 = String(W/2);
  return {lv:3, t:'mc', q:T(`ثقل مقداره ${M(W)} نيوتن معلق بخيطين على جانبي الرأسي يميلان عليه بزاويتين قياساهما ${M('30°')} ، ${M('60°')} فإن مقدار الشد في الخيط المائل على الرأسي بزاوية ${M(ask+'°')} = ........ نيوتن`, `A weight of ${W} N hangs from two strings on either side of the vertical at 30° and 60° to it. The tension in the string at ${ask}° = ........ N`),
   o:opts(ask===30?T30:T60, [ask===30?T60:T30, w(String(W),'weight'), S(W,3), String(W/4)]),
   exp:T(`بلامي: الزاوية بين الخيطين ${M('90°')}، و ${M(`T₁ / sin 120° = T₂ / sin 150° = ${W} / sin 90°`)}. إذن الشد في الخيط المائل بزاوية ${M('30°')} = ${M(T30)} نيوتن، وفي المائل بزاوية ${M('60°')} = ${M(T60)} نيوتن. الخيط الأقرب للرأسي شدّه أكبر.`, `Lami: the strings meet at 90°, and T₁ / sin 120° = T₂ / sin 150° = ${W} / sin 90°, so the 30° string has ${T30} N and the 60° string ${T60} N. The string nearer the vertical pulls harder.`),
   fig:figHang(30, 60, W+' N')}; },
 // 3-4-5 strings
 lv=>{ const W = pick([25,50,75,100]), ask = pick([30,40]);
  const t30 = W*4/5, t40 = W*3/5;
  return {lv:3, t:'mc', q:T(`ثقل مقداره ${M(W)} نيوتن معلق بخيطين طولاهما ${M('30')} سم ، ${M('40')} سم، طرفاهما الآخران مثبتان في نقطتين على خط أفقي واحد البعد بينهما ${M('50')} سم فإن الشد في الخيط ${M(ask)} سم = ........ نيوتن`, `A weight of ${W} N hangs from strings 30 cm and 40 cm long, tied to two points 50 cm apart on one horizontal line. The tension in the ${ask} cm string = ........ N`),
   o:opts(String(ask===30?t30:t40), [ask===30?t40:t30, W/2, W]),
   exp:T(`${M('30² + 40² = 50²')} يعني الخيطين متعامدين. بلامي: الشد في خيط ${M('30')} = ${M(`${W} × 4/5 = ${t30}`)} وفي خيط ${M('40')} = ${M(`${W} × 3/5 = ${t40}`)}.`, `30² + 40² = 50², so the strings are perpendicular. By Lami: 30 cm string ${W} × 4/5 = ${t30} N, 40 cm string ${W} × 3/5 = ${t40} N.`)}; },
 // sphere against a wall
 lv=>{ const th = pick([30,45,60]), W = th===30 ? pick([6,12,18]) : pick([10,12,20]), ask = pick(['T','R']);
  const Tn = th===45 ? S(W,2) : th===60 ? String(2*W) : S(2*W/3,3), R = th===45 ? String(W) : th===60 ? S(W,3) : S(W/3,3);
  return {lv:3, t:'mc', q:T(`كرة ملساء وزنها ${M(W)} نيوتن معلقة بخيط مثبت في حائط رأسي أملس وتستند على الحائط، والخيط يميل على الحائط بزاوية قياسها ${M(th+'°')} فإن ${ask==='T'?'الشد في الخيط':'رد فعل الحائط'} = ........ نيوتن`, `A smooth sphere of weight ${W} N hangs by a string from a smooth vertical wall and rests on it; the string makes ${th}° with the wall. ${ask==='T'?'The tension':'The reaction of the wall'} = ........ N`),
   o:opts(ask==='T'?Tn:R, ask==='T'?[R, String(W), String(W/2)]:[Tn, String(W), String(W/2)]),
   exp:T(`${M(`T cos ${th}° = W`)} ، ${M(`R = T sin ${th}° = W tan ${th}°`)}، إذن ${M(`T = ${Tn}`)} ، ${M(`R = ${R}`)}.`, `T cos ${th}° = W and R = T sin ${th}° = W tan ${th}°, so T = ${Tn} N and R = ${R} N.`)}; },
 lv=>{ const c = pick([
   [T('قاعدة لامي: إذا اتزنت ثلاث قوى متلاقية في نقطة فإن كل قوة تتناسب مع جيب الزاوية المحصورة بين القوتين الأخريين','Lami: for three forces in equilibrium at a point, each force is proportional to the sine of the angle between the other two'), true, T('دي نص القاعدة.', "That is Lami's rule exactly.")],
   [T('إذا اتزنت ثلاث قوى ورُسمت متتابعة فإنها تكوّن مثلثًا مغلقًا','Three forces in equilibrium drawn head to tail form a closed triangle'), true, T('دي قاعدة مثلث القوى.', 'That is the triangle of forces.')],
   [T('الشد في الخيط الأقرب للرأسي يكون أصغر','The string nearer the vertical has the smaller tension'), false, T('العكس: الأقرب للرأسي شايل أكتر من الوزن فشدّه أكبر.', 'The opposite: it carries more of the weight, so its tension is bigger.')]]);
  return {lv:1, t:'tf', a:c[1], q:c[0], exp:c[2]}; }
];

/* ================= step-by-step solutions (the written half of the exam) ================= */
// each step: right line + two tempting wrong lines. The student builds the solution in order.
const STEPS = {
 m1: ()=>{ const [a,b,th,c] = pick([[3,5,60,7],[7,8,60,13],[3,8,120,7],[5,8,120,7]]); const cs = th===60?'1/2':'−1/2', sg = th===60?'+':'−';
  return {lv:3, t:'steps', q:T(`قوتان مقدارهما ${M(a)} ، ${M(b)} نيوتن تؤثران في نقطة مادية وقياس الزاوية بينهما ${M(th+'°')}. أوجد مقدار المحصلة.`, `Two forces of ${a} N and ${b} N act at a particle with ${th}° between them. Find the magnitude of the resultant.`),
   fig:figForces([{a:0,l:.7,t:a+' N'},{a:th,l:.85,t:b+' N'}],[{a1:0,a2:th,t:th+'°',r:20}]),
   steps:[
    {ok:RAW(`R² = F₁² + F₂² + 2F₁F₂ cos θ`), bad:[RAW(`R² = F₁² + F₂² − 2F₁F₂ cos θ`), RAW(`R = F₁ + F₂ cos θ`)]},
    {ok:RAW(`R² = ${a}² + ${b}² + 2(${a})(${b}) cos ${th}°`), bad:[RAW(`R² = ${a}² + ${b}² + 2(${a})(${b}) sin ${th}°`), RAW(`R² = ${a} + ${b} + 2(${a})(${b}) cos ${th}°`)]},
    {ok:RAW(`R² = ${a*a} + ${b*b} ${sg} ${a*b} = ${c*c}`), bad:[RAW(`R² = ${a*a} + ${b*b} ${sg==='+'?'−':'+'} ${a*b} = ${th===60?a*a+b*b-a*b:a*a+b*b+a*b}`), RAW(`R² = ${a*a} + ${b*b} = ${a*a+b*b}`)]},
    {ok:{ar:M(`R = √${c*c} = ${c}`)+' نيوتن', en:M(`R = √${c*c} = ${c} N`)}, bad:[{ar:M(`R = ${c*c}`)+' نيوتن', en:M(`R = ${c*c} N`)}, {ar:M(`R = ${c*c/2}`)+' نيوتن', en:M(`R = ${c*c/2} N`)}]}],
   exp:T(`كده الحل كامل زي ما بيتكتب في الورقة. ${M(`cos ${th}° = ${cs}`)}.`, `That is the full written solution. cos ${th}° = ${cs}.`)}; },
 m2: ()=>{ const W = pick([20,40,60]), th = pick([30,60]); const A = fsin(W,th), P = fcos(W,th);
  return {lv:3, t:'steps', q:T(`جسم وزنه ${M(W)} نيوتن على مستوى أملس يميل على الأفقي بزاوية ${M(th+'°')}. أوجد مركبتي الوزن في اتجاه خط أكبر ميل والعمودي عليه.`, `A body of weight ${W} N rests on a smooth plane inclined at ${th}°. Find the components of its weight along and perpendicular to the plane.`),
   fig:figIncline(th, W+' N'),
   steps:[
    {ok:T('الزاوية بين الوزن والعمودي على المستوى = زاوية ميل المستوى '+M(`= ${th}°`), `The angle between the weight and the normal = the plane's angle = ${th}°`), bad:[T('الزاوية بين الوزن والمستوى = '+M(`${th}°`), `The angle between the weight and the plane = ${th}°`), T('الزاوية بين الوزن والأفقي = '+M(`${th}°`), `The angle between the weight and the horizontal = ${th}°`)]},
    {ok:RAW(`W sin θ = ${W} sin ${th}° = ${A}`), bad:[RAW(`W cos θ = ${W} cos ${th}° = ${P}`), RAW(`W tan θ = ${W} tan ${th}°`)]},
    {ok:RAW(`W cos θ = ${W} cos ${th}° = ${P}`), bad:[RAW(`W sin θ = ${W} sin ${th}° = ${A}`), RAW(`W = ${A} + ${P}`)]},
    {ok:T(`المركبة على المستوى ${M(A)} نيوتن لأسفل، والعمودية ${M(P)} نيوتن`, `Along the plane: ${A} N down the slope. Perpendicular: ${P} N`), bad:[T(`المركبة على المستوى ${M(P)} نيوتن، والعمودية ${M(A)} نيوتن`, `Along: ${P} N. Perpendicular: ${A} N`), T(`المركبتين ${M(W/2)} نيوتن`, `Both components are ${W/2} N`)]}],
   exp:T('الترتيب ده هو اللي المصحح بيدوّر عليه: الزاوية، كل مركبة بقانونها، وبعدين النتيجة بالوحدة.', 'This is what the marker looks for: the angle, each component with its rule, then the answer with units.')}; },
 m3: ()=>{ const DM = (y,x) => { const d = Math.atan2(y,x)*180/Math.PI, D = Math.floor(d), m = Math.round((d-D)*60); return m===60 ? (D+1)+'°' : D+'° '+m+'′'; }, [x,y,r] = pick([[3,4,5],[6,8,10],[5,12,13]]), w = ri(1,5), s = (w % 5) + 1, E = x+w, Nn = y+s;
  return {lv:3, t:'steps', q:T(`قوى مقاديرها ${M(E)} ، ${M(Nn)} ، ${M(w)} ، ${M(s)} نيوتن تؤثر في نقطة في اتجاهات الشرق والشمال والغرب والجنوب. أوجد مقدار المحصلة واتجاهها.`, `Forces of ${E}, ${Nn}, ${w} and ${s} N act at a point towards east, north, west and south. Find the resultant and its direction.`),
   fig:figForces([{a:0,l:.85,t:E+''},{a:90,l:.85,t:Nn+''},{a:180,l:.55,t:w+''},{a:270,l:.55,t:s+''}],[],true),
   steps:[
    {ok:RAW(`X = ${E} − ${w} = ${x}`), bad:[RAW(`X = ${E} + ${w} = ${E+w}`), RAW(`X = ${E} − ${s} = ${E-s}`)]},
    {ok:RAW(`Y = ${Nn} − ${s} = ${y}`), bad:[RAW(`Y = ${Nn} + ${s} = ${Nn+s}`), RAW(`Y = ${Nn} − ${w} = ${Nn-w}`)]},
    {ok:RAW(`R = √(${x}² + ${y}²) = ${r}`), bad:[RAW(`R = ${x} + ${y} = ${x+y}`), RAW(`R = √(${E}² + ${Nn}²)`)]},
    {ok:T(M(`tan α = ${y} / ${x}`)+' ومنها '+M(`α ≈ \u2066${DM(y,x)}\u2069`)+' شمال الشرق (الربع الأول)', `tan α = ${y} / ${x}, so α ≈ ${DM(y,x)} north of east (first quadrant)`), bad:[T(M(`tan α = ${x} / ${y}`)+' في الربع الأول', `tan α = ${x} / ${y}, first quadrant`), T(M(`tan α = ${y} / ${x}`)+' في الربع التاني', `tan α = ${y} / ${x}, second quadrant`)]}],
   exp:T('في المقالي الاتجاه عليه درجة: ظا الزاوية وبعدين الربع.', 'In the written paper the direction earns marks too: tan α, then the quadrant.')}; },
 m4: ()=>{ const W = pick([20,40,60]);
  return {lv:3, t:'steps', q:T(`ثقل مقداره ${M(W)} نيوتن معلق بخيطين يميلان على الرأسي بزاويتين ${M('30°')} ، ${M('60°')}. أوجد الشد في كل خيط.`, `A weight of ${W} N hangs from two strings at 30° and 60° to the vertical. Find the tension in each string.`),
   fig:figHang(30, 60, W+' N'),
   steps:[
    {ok:T(`الزوايا بين القوى: بين ${M('T₁')} و ${M('T₂')} ${M('90°')}، بين ${M('T₁')} والوزن ${M('150°')}، بين ${M('T₂')} والوزن ${M('120°')}`, 'Angles between the forces: T₁ and T₂ 90°, T₁ and W 150°, T₂ and W 120°'), bad:[T(`الزوايا: ${M('30°')} و ${M('60°')} و ${M('90°')}`, 'Angles: 30°, 60° and 90°'), T(`الزوايا: ${M('120°')} و ${M('120°')} و ${M('120°')}`, 'Angles: 120°, 120°, 120°')]},
    {ok:RAW(`T₁ / sin 120° = T₂ / sin 150° = ${W} / sin 90°`), bad:[RAW(`T₁ / sin 150° = T₂ / sin 120° = ${W} / sin 90°`), RAW(`T₁ / cos 120° = T₂ / cos 150° = ${W}`)]},
    {ok:RAW(`T₁ = ${W} sin 120° = ${S(W/2,3)}`), bad:[RAW(`T₁ = ${W} sin 150° = ${W/2}`), RAW(`T₁ = ${W} cos 120°`)]},
    {ok:{ar:M(`T₂ = ${W} sin 150° = ${W/2}`)+' نيوتن', en:M(`T₂ = ${W} sin 150° = ${W/2} N`)}, bad:[{ar:M(`T₂ = ${W} sin 120° = ${S(W/2,3)}`)+' نيوتن', en:M(`T₂ = ${W} sin 120° = ${S(W/2,3)} N`)}, {ar:M(`T₂ = ${W} − ${S(W/2,3)}`), en:M(`T₂ = ${W} − ${S(W/2,3)}`)}]}],
   exp:T('لامي: كل قوة على جيب الزاوية اللي قصادها، يعني بين القوتين التانيين.', "Lami: each force over the sine of the angle opposite it, between the other two.")}; }
};

// a second written solution per lesson, so the pit stop is not the same sheet every time
const STEPS_B = {
 m1: ()=>{ const F = pick([6,8,10,12]), th = pick([60,120]), v = th===60 ? S(F,3) : String(F), bv = th===60 ? String(F) : S(F,3);
  return {lv:3, t:'steps', q:T(`قوتان متساويتان مقدار كل منهما ${M(F)} نيوتن تؤثران في نقطة مادية وقياس الزاوية بينهما ${M(th+'°')}. أوجد مقدار المحصلة واتجاهها.`, `Two equal forces of ${F} N each act at ${th}° to each other. Find the magnitude and direction of the resultant.`),
   fig:figForces([{a:0,l:.8,t:F+' N'},{a:th,l:.8,t:F+' N'}],[{a1:0,a2:th,t:th+'°',r:20}]),
   steps:[
    {ok:RAW('R = 2F cos(θ / 2)'), bad:[RAW('R = 2F sin(θ / 2)'), RAW('R = F cos(θ / 2)')]},
    {ok:RAW(`R = 2 × ${F} × cos ${th/2}°`), bad:[RAW(`R = 2 × ${F} × cos ${th}°`), RAW(`R = 2 × ${F} × sin ${th/2}°`)]},
    {ok:{ar:M(`R = ${v}`)+' نيوتن', en:M(`R = ${v} N`)}, bad:[{ar:M(`R = ${bv}`)+' نيوتن', en:M(`R = ${bv} N`)}, {ar:M(`R = ${2*F}`)+' نيوتن', en:M(`R = ${2*F} N`)}]},
    {ok:T(`المحصلة تنصف الزاوية بين القوتين، أي تصنع ${M(th/2+'°')} مع كل منهما`, `The resultant bisects the angle: ${th/2}° with each force`), bad:[T(`المحصلة تصنع ${M(th+'°')} مع كل منهما`, `The resultant makes ${th}° with each force`), T(`المحصلة عمودية على كل من القوتين`, 'The resultant is perpendicular to both forces')]}],
   exp:T(`للقوتين المتساويتين القانون بيختصر لـ ${M('R = 2F cos(θ / 2)')}، والمحصلة دايمًا في نص الزاوية.`, 'For equal forces the rule shortens to R = 2F cos(θ / 2), and the resultant always bisects the angle.')}; },
 m2: ()=>{ const F = pick([10,20,40]), th = pick([120,150]), X = fcos(F,th), Y = fsin(F,th);
  return {lv:3, t:'steps', q:T(`قوة مقدارها ${M(F)} نيوتن تصنع زاوية قياسها ${M(th+'°')} مع الاتجاه الموجب لمحور السينات. أوجد مركبتيها في اتجاهي المحورين.`, `A force of ${F} N makes ${th}° with the positive x-axis. Find its components along the two axes.`),
   fig:figForces([{a:th,l:.85,t:F+' N'}],[{a1:0,a2:th,t:th+'°',r:20}],true),
   steps:[
    {ok:RAW('X = F cos θ ، Y = F sin θ'.replace('،',',')), bad:[RAW('X = F sin θ , Y = F cos θ'), RAW('X = F cos θ , Y = F cos θ')]},
    {ok:RAW(`X = ${F} cos ${th}° = ${X}`), bad:[RAW(`X = ${F} cos ${th}° = ${neg(X)}`), RAW(`X = ${F} sin ${th}° = ${Y}`)]},
    {ok:RAW(`Y = ${F} sin ${th}° = ${Y}`), bad:[RAW(`Y = ${F} sin ${th}° = ${neg(Y)}`), RAW(`Y = ${F} cos ${th}° = ${X}`)]},
    {ok:T(`${M(`X = ${X}`)} نيوتن ، ${M(`Y = ${Y}`)} نيوتن (السينية سالبة لأن القوة في الربع الثاني)`, `X = ${X} N, Y = ${Y} N (X is negative: the force is in the second quadrant)`), bad:[T(`${M(`X = ${neg(X)}`)} نيوتن ، ${M(`Y = ${Y}`)} نيوتن (المركبتان موجبتان)`, `X = ${neg(X)} N, Y = ${Y} N (both positive)`), T(`${M(`X = ${X}`)} نيوتن ، ${M(`Y = ${neg(Y)}`)} نيوتن (المركبتان سالبتان)`, `X = ${X} N, Y = ${neg(Y)} N (both negative)`)]}],
   exp:T(`القانون واحد في كل الأرباع، والإشارة بتطلع لوحدها من ${M(`cos ${th}°`)} السالبة.`, `The rule is the same in every quarter. The sign comes out of cos ${th}° by itself.`)}; },
 m3: ()=>{ const [a,b,c] = pick([[7,8,13],[5,16,19],[14,16,26]]), X = a + b/2, Yv = S(b/2,3), Y2 = 3*(b/2)*(b/2);
  return {lv:3, t:'steps', q:T(`قوتان مقدارهما ${M(a)} نيوتن في اتجاه الشرق و ${M(b)} نيوتن في اتجاه ${M('60°')} شمال الشرق. باستخدام التحليل أوجد مقدار المحصلة.`, `Forces of ${a} N towards east and ${b} N at 60° north of east. Using components, find the magnitude of the resultant.`),
   fig:figForces([{a:0,l:.6,t:a+''},{a:60,l:.85,t:b+''}],[{a1:0,a2:60,t:'60°',r:20}],true),
   steps:[
    {ok:RAW(`X = ${a} + ${b} cos 60° = ${X}`), bad:[RAW(`X = ${a} + ${b} sin 60° = ${a} + ${Yv}`), RAW(`X = ${a} + ${b} = ${a+b}`)]},
    {ok:RAW(`Y = ${b} sin 60° = ${Yv}`), bad:[RAW(`Y = ${b} cos 60° = ${b/2}`), RAW(`Y = ${a} sin 60°`)]},
    {ok:RAW(`R² = ${X}² + (${Yv})² = ${X*X} + ${Y2} = ${c*c}`), bad:[RAW(`R² = ${X}² + ${b/2}² = ${X*X + b*b/4}`), RAW(`R = ${X} + ${Yv}`)]},
    {ok:{ar:M(`R = √${c*c} = ${c}`)+' نيوتن', en:M(`R = √${c*c} = ${c} N`)}, bad:[{ar:M(`R = ${c*c}`)+' نيوتن', en:M(`R = ${c*c} N`)}, {ar:M(`R = ${a+b}`)+' نيوتن', en:M(`R = ${a+b} N`)}]}],
   exp:T('حلّل كل قوة على المحورين، اجمع كل محور لوحده، وبعدين فيثاغورث.', 'Resolve each force on both axes, add each axis on its own, then Pythagoras.')}; },
 m4: ()=>{ const W = pick([10,20,30]), th = pick([45,60]), Tv = th===60 ? String(2*W) : S(W,2), Pv = th===60 ? S(W,3) : String(W);
  return {lv:3, t:'steps', q:T(`ثقل مقداره ${M(W)} نيوتن معلق بخيط، وشُدّ بقوة أفقية ${M('P')} حتى اتزن والخيط يميل على الرأسي بزاوية ${M(th+'°')}. أوجد الشد في الخيط ومقدار ${M('P')}.`, `A weight of ${W} N hangs from a string and is pulled aside by a horizontal force P until it rests with the string at ${th}° to the vertical. Find the tension and P.`),
   fig:figHang(th, 90, W+' N', 'T', 'P', true),
   steps:[
    {ok:RAW(`T cos ${th}° = ${W}`), bad:[RAW(`T sin ${th}° = ${W}`), RAW(`T = ${W}`)]},
    {ok:RAW(`T = ${W} / cos ${th}° = ${Tv}`), bad:[RAW(`T = ${W} cos ${th}°`), RAW(`T = ${W} / sin ${th}°`)]},
    {ok:RAW(`P = T sin ${th}° = ${Pv}`), bad:[RAW(`P = T cos ${th}°`), RAW(`P = T − ${W}`)]},
    {ok:T(`الشد ${M(Tv)} نيوتن و ${M(`P = ${Pv}`)} نيوتن`, `T = ${Tv} N and P = ${Pv} N`), bad:[T(`الشد ${M(Pv)} نيوتن و ${M(`P = ${Tv}`)} نيوتن`, `T = ${Pv} N and P = ${Tv} N`), T(`الشد = الوزن = ${M(W)} نيوتن`, `T = W = ${W} N`)]}],
   exp:T('تلات قوى متزنة: حلّل رأسي وأفقي، وكل اتجاه مجموعه صفر.', 'Three forces in equilibrium: resolve vertically and horizontally; each direction sums to zero.')}; }
};
/* ===== Lessons 1-5 and 1-6: friction on a rough horizontal plane and on a rough inclined plane ===== */
const M5 = {
 util:{
  gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ [a, b] = [b, a % b]; } return a; },
  // reduced fraction as text: fr(8,20) = '2/5', fr(20,4) = '5'
  fr(n, d){ const g = M5.util.gcd(n, d); n /= g; d /= g; return d === 1 ? String(n) : n + '/' + d; },
  // the unit used in a question: kg.wt or N, with the words for the text and the option maker for opts()
  unit(k){ k = k || pick(['kw','n']); return k === 'kw' ? {ar:'ث كجم', en:'kg.wt', o:KW} : {ar:'نيوتن', en:'N', o:N}; },
  // block on a rough table, light string over a smooth pulley at the edge, hanging weight
  figTable(blockLab, hangLab){
   const ink = '#17140F', s = (x, y, t, c) => `<text x="${x}" y="${y}" fill="${c||ink}" font-size="13" font-weight="700" font-family="Readex Pro,system-ui" text-anchor="middle" dominant-baseline="middle" direction="ltr">${t}</text>`;
   let g = `<rect x="14" y="70" width="168" height="12" fill="#C9A86A" stroke="${ink}" stroke-width="2"/><path d="M30 82V160M166 82V160" stroke="${ink}" stroke-width="3"/>`;
   g += `<path d="M14 82H182" stroke="#5C5345" stroke-width="1" stroke-dasharray="3 3"/>`;
   g += `<rect x="58" y="38" width="48" height="32" rx="3" fill="#F5B301" stroke="${ink}" stroke-width="2.2"/>` + s(82, 54, blockLab);
   g += `<path d="M106 54H190" stroke="#5C5345" stroke-width="2"/><circle cx="190" cy="64" r="10" fill="#fff" stroke="${ink}" stroke-width="2.2"/><circle cx="190" cy="64" r="2.5" fill="${ink}"/>`;
   g += `<path d="M182 76L176 70" stroke="${ink}" stroke-width="2.2"/><path d="M200 64V118" stroke="#5C5345" stroke-width="2"/>`;
   g += `<rect x="186" y="118" width="28" height="26" rx="3" fill="#E4412E" stroke="${ink}" stroke-width="2.2"/>` + s(200, 155, hangLab, '#E4412E');
   return `<svg viewBox="0 0 240 168" class="qfig" role="img">${g}</svg>`;
  },
  // block on a rough horizontal plane, a force at th degrees above (up=true, pulling) or below (up=false, pushing) the horizontal
  figPull(th, up, pLab, wLab){
   const ink = '#17140F', a = th * Math.PI / 180, s = (x, y, t, c) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${c||ink}" font-size="13" font-weight="700" font-family="Readex Pro,system-ui" text-anchor="middle" dominant-baseline="middle" direction="ltr">${t}</text>`;
   const ar = (x1, y1, x2, y2, c) => { const t = Math.atan2(y2-y1, x2-x1), h = 9; return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M${x2.toFixed(1)} ${y2.toFixed(1)}L${(x2-h*Math.cos(t-.42)).toFixed(1)} ${(y2-h*Math.sin(t-.42)).toFixed(1)}L${(x2-h*Math.cos(t+.42)).toFixed(1)} ${(y2-h*Math.sin(t+.42)).toFixed(1)}Z" fill="${c}"/>`; };
   let g = `<path d="M10 120H230" stroke="${ink}" stroke-width="3"/>`;
   for(let x = 18; x < 230; x += 14) g += `<path d="M${x} 120L${x-8} 130" stroke="#5C5345" stroke-width="1.4"/>`;
   g += `<rect x="96" y="84" width="48" height="36" rx="3" fill="#F5B301" stroke="${ink}" stroke-width="2.2"/>`;
   g += ar(120, 102, 120, 152, '#E4412E') + s(140, 156, wLab, '#E4412E');
   const L = 70; let x0, y0, x1, y1;
   if(up){ x0 = 144; y0 = 102; x1 = x0 + L*Math.cos(a); y1 = y0 - L*Math.sin(a); }
   else { x1 = 96; y1 = 90; x0 = x1 - L*Math.cos(a); y0 = y1 - L*Math.sin(a); }
   g += ar(x0, y0, x1, y1, '#2747E8') + s(up ? x1 + 6 : x0 - 4, (up ? y1 : y0) - 10, pLab, '#2747E8');
   const cx = up ? x0 : x1, cy = up ? y0 : y1, r = 26, ex = cx + (up ? 1 : -1) * r * Math.cos(a), ey = cy - (up ? 1 : -1) * r * Math.sin(a);
   g += `<path d="M${cx + (up ? r : -r)} ${cy}H${cx + (up ? r + 30 : -r - 30)}" stroke="#5C5345" stroke-width="1.4" stroke-dasharray="4 3"/>`;
   g += `<path d="M${cx + (up ? r : -r)} ${cy}A${r} ${r} 0 0 ${up ? 0 : 1} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="#5C5345" stroke-width="1.6"/>` + s(cx + (up ? 1 : -1) * (r + 12) * Math.cos(a/2), cy - (r + 12) * Math.sin(a/2), 'θ', '#5C5345');
   return `<svg viewBox="0 0 240 168" class="qfig" role="img">${g}</svg>`;
  }
 },

 META:{n:{ar:'١-٥',en:'1-5'}, topic:{ar:'الاحتكاك على مستوى أفقي',en:'Friction on a horizontal plane'}},

 /* ================= runner bank (statics/v2 QB.m5) ================= */
 

 /* ================= learning mission (MISSIONS_EN / MISSIONS_AR_RAW) ================= */
 

 /* ================= 3 swipe cards (EXPLAIN_EN.m5 / EXPLAIN_AR.m5) ================= */
 

 /* ================= formulas box (FORM.m5) ================= */
 

 /* ================= theory items (STX.m5 in kit/theory.js) ================= */
 

 /* ================= new wrong-choice explanations for w(v,key) ================= */
 WHY_ADD:{
  inv:{ar:'قلبت النسبة. م س = قوة الاحتكاك النهائي ÷ رد الفعل العمودي، مش العكس.', en:'You flipped the ratio. μs = limiting friction / normal reaction, not the other way round.'},
  wonly:{ar:'ده الوزن نفسه. القوة اللي تخلي الجسم على وشك الحركة = م س × ر.', en:'That is the weight itself. The force on the point of moving is μs × R.'},
  divmu:{ar:'قسمت على م س. المفروض تضرب: قوة الاحتكاك النهائي = م س × ر.', en:'You divided by μs. Multiply instead: limiting friction = μs × R.'},
  limit:{ar:'ده الاحتكاك النهائي. الجسم مش على وشك الحركة، فالاحتكاك = القوة المؤثرة بس.', en:'That is the limiting friction. The body is not on the point of moving, so friction equals the applied force.'},
  novert:{ar:'نسيت المركبة الرأسية للقوة المايلة. ر مش بيساوي الوزن هنا: ر = و ∓ ق جا هـ.', en:'You forgot the vertical part of the slanted force. Here R is not W: R = W ∓ P sin θ.'},
  vsign:{ar:'إشارة المركبة الرأسية غلط. الشد لفوق بيقلل ر، والزق لتحت بيزوّد ر.', en:'Wrong sign on the vertical part. Pulling up makes R smaller, pushing down makes R bigger.'},
  tanonly:{ar:'م س = ظا ل، مش جا ل ولا جتا ل.', en:'μs = tan λ, not sin λ or cos λ.'}
 },

 /* ================= generator templates (kit/bank.js L5) ================= */
 GEN:[
  // 0. μs from the weight and the limiting horizontal force
  lv=>{ const {fr, unit} = M5.util, [a,b] = pick([[1,2],[1,3],[1,4],[2,5],[3,4],[3,5],[2,3],[1,5]]), W = b*pick([2,4,5,10]), F = W*a/b, u = unit(), mu = fr(a,b);
   return {lv:1, t:'mc', q:T(`جسم وزنه ${M(W)} ${u.ar} موضوع على مستوى أفقي خشن، وكان على وشك الحركة تحت تأثير قوة أفقية مقدارها ${M(F)} ${u.ar} فإن معامل الاحتكاك السكوني م س = ........`, `A body of weight ${M(W)} ${u.en} rests on a rough horizontal plane and is on the point of moving under a horizontal force of ${M(F)} ${u.en}. The coefficient of static friction μs = ........`),
    o:opts(mu, [w(fr(b,a),'inv'), fr(a,a+b), fr(b-a,b), String(F)]),
    exp:T(`ر = و = ${M(W)}، وعلى وشك الحركة قوة الاحتكاك النهائي = القوة الأفقية = ${M(F)}، إذن م س = ${M(F)} ÷ ${M(W)} = ${M(mu)}.`, `R = W = ${M(W)} and on the point of moving the limiting friction = the horizontal force = ${M(F)}, so ${M(`μs = ${F} / ${W} = ${mu}`)}.`)}; },
  // 1. the horizontal force that puts the body on the point of moving
  lv=>{ const {fr, unit} = M5.util, [a,b] = pick([[1,2],[1,3],[1,4],[2,5],[3,4],[3,5],[1,5]]), W = b*a*pick([2,3,4,5,6,10]), F = W*a/b, u = unit();
   return {lv:1, t:'mc', q:T(`جسم وزنه ${M(W)} ${u.ar} موضوع على مستوى أفقي خشن، م س = ${M(fr(a,b))} فإن مقدار القوة الأفقية التي تجعله على وشك الحركة = ........ ${u.ar}`, `A body of weight ${M(W)} ${u.en} rests on a rough horizontal plane with μs = ${M(fr(a,b))}. The horizontal force that puts it on the point of moving = ........ ${u.en}`),
    o:opts(String(F), [w(String(W),'wonly'), w(String(W*b/a),'divmu'), String(W-F), String(W+F)], u.o),
    exp:T(`ر = و = ${M(W)}، وعلى وشك الحركة: القوة = م س × ر = ${M(fr(a,b))} × ${M(W)} = ${M(F)} ${u.ar}.`, `R = W = ${M(W)}. On the point of moving: force = μs R = ${M(`${fr(a,b)} × ${W} = ${F}`)} ${u.en}.`)}; },
  // 2. table and pulley: find the hanging weight, μs or the body's weight
  lv=>{ const {fr, figTable} = M5.util, [W,h] = pick([[80,60],[50,20],[60,20],[40,10],[90,30],[100,40],[75,30],[60,40],[120,30],[45,15]]), mu = fr(h,W), ask = pick(['h','mu','W']);
   const sAr = (b, hl) => `جسم ${b} موضوع على نضد أفقي خشن، ومربوط بخيط خفيف يمر على بكرة ملساء عند حافة النضد ويتدلى من طرفه الآخر ثقل ${hl}، وكانت المجموعة على وشك الحركة`;
   const sEn = (b, hl) => `A body ${b} on a rough horizontal table is tied to a light string over a smooth pulley at the edge, with a hanging weight ${hl}. The system is on the point of moving`;
   let q, o;
   if(ask==='h'){ q = T(sAr(`وزنه ${M(W)} ث كجم`, 'و')+` وكان م س = ${M(mu)} فإن و = ........ ث كجم`, sEn(`of weight ${M(W)} kg.wt`, 'w')+` and μs = ${M(mu)}. w = ........ kg.wt`);
    o = opts(String(h), [w(String(W),'wonly'), String(W-h), String(W+h), String(2*h)], KW); }
   else if(ask==='mu'){ q = T(sAr(`وزنه ${M(W)} ث كجم`, `مقداره ${M(h)} ث كجم`)+` فإن م س = ........`, sEn(`of weight ${M(W)} kg.wt`, `of ${M(h)} kg.wt`)+`. μs = ........`);
    o = opts(mu, [w(fr(W,h),'inv'), fr(h,W+h), fr(W-h,W), fr(h,W-h)]); }
   else { q = T(sAr('', `مقداره ${M(h)} ث كجم`).replace('جسم  موضوع','جسم موضوع')+` وكان م س = ${M(mu)} فإن وزن الجسم = ........ ث كجم`, sEn('', `of ${M(h)} kg.wt`).replace('A body  on','A body on')+` and μs = ${M(mu)}. The weight of the body = ........ kg.wt`);
    o = opts(String(W), [String(h), String(W+h), String(W-h), String(2*W)], KW); }
   const ex = T(`الثقل المعلق متزن فالشد = الثقل المعلق = ${M(h)}، والجسم على النضد ر = وزنه = ${M(W)}. على وشك الحركة: الشد = م س × ر، يعني ${M(h)} = ${M(mu)} × ${M(W)}.`, `The hanging weight is at rest, so the tension = ${M(h)}. On the table R = the body's weight = ${M(W)}. On the point of moving tension = μs R: ${M(`${h} = ${mu} × ${W}`)}.`);
   return {lv:2, t:'mc', q, o, exp:ex, fig:figTable(ask==='W' ? '?' : W+' kg.wt', ask==='h' ? '?' : h+' kg.wt')}; },
  // 3. friction when the body is NOT on the point of moving
  lv=>{ const {fr, unit} = M5.util, [a,b] = pick([[1,2],[1,3],[1,4],[2,5],[3,5]]), W = b*pick([4,5,6,8,10]), L = W*a/b, P = ri(1, L-1), u = unit();
   return {lv:2, t:'mc', q:T(`جسم وزنه ${M(W)} ${u.ar} موضوع على مستوى أفقي خشن، م س = ${M(fr(a,b))}، أثرت عليه قوة أفقية مقدارها ${M(P)} ${u.ar} فإن مقدار قوة الاحتكاك = ........ ${u.ar}`, `A body of weight ${M(W)} ${u.en} rests on a rough horizontal plane, μs = ${M(fr(a,b))}. A horizontal force of ${M(P)} ${u.en} acts on it. The friction = ........ ${u.en}`),
    o:opts(String(P), [w(String(L),'limit'), '0', String(L-P), String(W)], u.o),
    exp:T(`قوة الاحتكاك النهائي = م س × ر = ${M(fr(a,b))} × ${M(W)} = ${M(L)}، والقوة ${M(P)} أقل منها، إذن الجسم يظل ساكنًا وقوة الاحتكاك = القوة المؤثرة = ${M(P)} ${u.ar}.`, `Limiting friction = μs R = ${M(`${fr(a,b)} × ${W} = ${L}`)}. The force ${M(P)} is smaller, so the body stays at rest and friction = the force = ${M(P)} ${u.en}.`)}; },
  // 4. angle of friction: from μs, from the forces, or μs from the angle
  lv=>{ const c = pick([[30,'1/√3','1/2','√3/2','√3'],[45,'1','√2/2','√2/2','1'],[60,'√3','√3/2','1/2','1/√3']]), l = c[0], k = ri(1,6), ask = pick(['mu','force','angle']);
   const D = v => ({ar:M(v+'°'), en:M(v+'°')});
   if(ask==='angle') return {lv:2, t:'mc', q:T(`إذا كان قياس زاوية الاحتكاك بين جسم ومستوى أفقي خشن ${M(l+'°')} فإن معامل الاحتكاك السكوني م س = ........`, `If the angle of friction between a body and a rough horizontal plane is ${M(l+'°')}, the coefficient of static friction μs = ........`),
    o:opts(c[1], [w(c[2],'tanonly'), w(c[3],'tanonly'), w(c[4],'inv'), '0', '1/2', '√2']), exp:T(`م س = ظا ل = ظا ${M(l+'°')} = ${M(c[1])}.`, `${M(`μs = tan λ = tan ${l}° = ${c[1]}`)}.`)};
   let q, ex;
   if(ask==='mu'){ q = T(`إذا كان معامل الاحتكاك السكوني بين جسم ومستوى أفقي خشن = ${M(c[1])} فإن قياس زاوية الاحتكاك = ........`, `If the coefficient of static friction between a body and a rough horizontal plane is ${M(c[1])}, the angle of friction = ........`); ex = T(`ظا ل = م س = ${M(c[1])}، إذن ل = ${M(l+'°')}.`, `${M(`tan λ = μs = ${c[1]}`)}, so ${M(`λ = ${l}°`)}.`); }
   else { const W = l===30 ? String(3*k) : l===45 ? String(2*k) : String(k), F = l===30 ? S(k,3) : l===45 ? String(2*k) : S(k,3);
    q = T(`جسم وزنه ${M(W)} نيوتن موضوع على مستوى أفقي خشن، وكان على وشك الحركة تحت تأثير قوة أفقية مقدارها ${M(F)} نيوتن فإن قياس زاوية الاحتكاك = ........`, `A body of weight ${M(W)} N on a rough horizontal plane is on the point of moving under a horizontal force of ${M(F)} N. The angle of friction = ........`);
    ex = T(`ظا ل = قوة الاحتكاك النهائي ÷ ر = ${M(F)} ÷ ${M(W)} = ${M(c[1])}، إذن ل = ${M(l+'°')}.`, `${M(`tan λ = ${F} / ${W} = ${c[1]}`)}, so ${M(`λ = ${l}°`)}.`); }
   return {lv:2, t:'mc', q, o:opts(String(l), [w(String(90-l),'inv'), '30', '45', '60', '90', '15'], D), exp:ex}; },
  // 5. resultant reaction on the point of moving
  lv=>{ const {unit} = M5.util, [a,b,c] = pick([[4,3,5],[12,5,13],[15,8,17]]), k = a===4 ? pick([2,4,5,10,20]) : a===12 ? pick([1,2,4]) : pick([1,2]), W = a*k, F = b*k, Rr = c*k, u = unit();
   return {lv:2, t:'mc', q:T(`جسم وزنه ${M(W)} ${u.ar} موضوع على مستوى أفقي خشن، وكان على وشك الحركة تحت تأثير قوة أفقية مقدارها ${M(F)} ${u.ar} فإن مقدار رد الفعل المحصل = ........ ${u.ar}`, `A body of weight ${M(W)} ${u.en} on a rough horizontal plane is on the point of moving under a horizontal force of ${M(F)} ${u.en}. The resultant reaction = ........ ${u.en}`),
    o:opts(String(Rr), [w(String(W+F),'compsum'), w(String(W),'wonly'), String(W-F), w(String(W*W+F*F),'nosqrt')], u.o),
    exp:T(`ر = ${M(W)} وقوة الاحتكاك النهائي = ${M(F)} متعامدتان، إذن رد الفعل المحصل = ${M(`√(${W}² + ${F}²)`)} = ${M(Rr)} ${u.ar}.`, `R = ${M(W)} and the limiting friction ${M(F)} are perpendicular, so the resultant reaction = ${M(`√(${W}² + ${F}²) = ${Rr}`)} ${u.en}.`)}; },
  // 6. force inclined at θ with tan θ = 3/4, up (pull) or down (push): find μs or R
  lv=>{ const {fr, figPull} = M5.util, up = pick([true,false]), [k,W] = pick(up ? [[5,55],[5,95],[5,45],[2,22],[2,38],[4,44],[4,36],[3,33]] : [[5,25],[5,65],[2,10],[2,26],[4,20],[4,12],[3,15]]), P = 5*k, H = 4*k, V = 3*k, R = up ? W-V : W+V, Rw = up ? W+V : W-V, ask = pick(['mu','R']);
   const mu = fr(H,R), dir = up ? T('لأعلى','above') : T('لأسفل','below'), dir2 = up ? 'pulled' : 'pushed';
   const q = T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى أفقي خشن، أثرت عليه قوة مقدارها ${M(P)} ث كجم تميل على الأفقي ${dir.ar} بزاوية قياسها هـ حيث ظا هـ = ${M('3/4')} فجعلته على وشك الحركة فإن ${ask==='mu' ? 'م س' : 'رد الفعل العمودي ر'} = ........${ask==='R' ? ' ث كجم' : ''}`, `A body of weight ${M(W)} kg.wt on a rough horizontal plane is ${dir2} by a force of ${M(P)} kg.wt inclined ${dir.en} the horizontal at θ where ${M('tan θ = 3/4')}, and is on the point of moving. ${ask==='mu' ? 'μs' : 'The normal reaction R'} = ........${ask==='R' ? ' kg.wt' : ''}`);
   const o = ask==='mu' ? opts(mu, [w(fr(H,W),'novert'), w(fr(H,Rw),'vsign'), w(fr(V,R),'swap'), w(fr(R,H),'inv')]) : opts(String(R), [w(String(W),'novert'), w(String(Rw),'vsign'), w(String(up ? W-H : W+H),'swap'), String(P)], KW);
   const ex = T(`ظا هـ = ${M('3/4')} إذن جا هـ = ${M('3/5')} ، جتا هـ = ${M('4/5')}. رأسيًا: ر = و ${up ? '−' : '+'} ق جا هـ = ${M(W)} ${up ? '−' : '+'} ${M(V)} = ${M(R)}. أفقيًا: قوة الاحتكاك = ق جتا هـ = ${M(H)}. إذن م س = ${M(H)} ÷ ${M(R)} = ${M(mu)}.`, `${M('tan θ = 3/4')} gives ${M('sin θ = 3/5')}, ${M('cos θ = 4/5')}. Vertically: ${M(`R = W ${up ? '−' : '+'} P sin θ = ${W} ${up ? '−' : '+'} ${V} = ${R}`)}. Horizontally: friction = ${M(`P cos θ = ${H}`)}. So ${M(`μs = ${H} / ${R} = ${mu}`)}.`);
   return {lv:3, t:'mc', q, o, exp:ex, fig:figPull(37, up, P+' kg.wt', W+' kg.wt')}; },
  // 7. force at 30°, μs = 1/√3: find the weight
  lv=>{ const {unit, figPull} = M5.util, up = pick([true,false]), P = pick([10,20,30,40,50,60]), Wr = up ? 2*P : P, u = unit();
   return {lv:3, t:'mc', q:T(`جسم موضوع على مستوى أفقي خشن، م س = ${M('1/√3')}، أثرت عليه قوة مقدارها ${M(P)} ${u.ar} تميل على الأفقي ${up ? 'لأعلى' : 'لأسفل'} بزاوية قياسها ${M('30°')} فجعلته على وشك الحركة فإن وزن الجسم = ........ ${u.ar}`, `A body on a rough horizontal plane, μs = ${M('1/√3')}, is ${up ? 'pulled' : 'pushed'} by a force of ${M(P)} ${u.en} inclined ${up ? 'above' : 'below'} the horizontal at ${M('30°')}, and is on the point of moving. The weight of the body = ........ ${u.en}`),
    o:opts(String(Wr), [w(String(3*P/2),'novert'), w(String(up ? P : 2*P),'vsign'), S(P,3), String(P/2)], u.o),
    exp:T(`أفقيًا: قوة الاحتكاك = ${M(P)} جتا ${M('30°')} = ${M(S(P/2,3))}، وهي = م س × ر، إذن ر = ${M(S(P/2,3))} × ${M('√3')} = ${M(3*P/2)}. رأسيًا: و = ر ${up ? '+' : '−'} ق جا ${M('30°')} = ${M(3*P/2)} ${up ? '+' : '−'} ${M(P/2)} = ${M(Wr)} ${u.ar}.`, `Horizontally: friction = ${M(`${P} cos 30° = ${S(P/2,3)}`)} = μs R, so ${M(`R = ${S(P/2,3)} × √3 = ${3*P/2}`)}. Vertically: ${M(`W = R ${up ? '+' : '−'} P sin 30° = ${3*P/2} ${up ? '+' : '−'} ${P/2} = ${Wr}`)} ${u.en}.`),
    fig:figPull(30, up, P+(u.en==='N' ? ' N' : ' kg.wt'), 'W')}; },
  // 8. true/false with numbers: is the body on the point of moving?
  lv=>{ const {fr, unit} = M5.util, [a,b] = pick([[1,2],[1,3],[1,4],[2,5],[3,4]]), W = b*pick([2,4,5]), L = W*a/b, at = pick([true,false]), P = at ? L : ri(1, L-1), u = unit();
   return {lv:1, t:'tf', a:at, q:T(`جسم وزنه ${M(W)} ${u.ar} على مستوى أفقي خشن، م س = ${M(fr(a,b))}، أثرت عليه قوة أفقية ${M(P)} ${u.ar}، فيكون الجسم على وشك الحركة`, `A body of weight ${M(W)} ${u.en} on a rough horizontal plane, μs = ${M(fr(a,b))}, under a horizontal force of ${M(P)} ${u.en} is on the point of moving`),
    exp:at ? T(`صح: الاحتكاك النهائي = ${M(fr(a,b))} × ${M(W)} = ${M(L)} = القوة المؤثرة.`, `True: limiting friction = ${M(`${fr(a,b)} × ${W} = ${L}`)} = the force.`) : T(`غلط: الاحتكاك النهائي = ${M(fr(a,b))} × ${M(W)} = ${M(L)} أكبر من ${M(P)}، فالجسم ساكن ومش على وشك الحركة، والاحتكاك = ${M(P)}.`, `False: limiting friction = ${M(`${fr(a,b)} × ${W} = ${L}`)} is more than ${M(P)}, so the body is at rest, not about to move, and friction = ${M(P)}.`)}; },
  // 9. true/false: the rules of friction
  lv=>{ const c = pick([
    [T('معامل الاحتكاك السكوني لا يتوقف على مساحة سطحي التلامس','The coefficient of static friction does not depend on the area of contact'), true, T('صح: بيتوقف على طبيعة السطحين بس.', 'True: it depends only on the nature of the two surfaces.')],
    [T('قوة الاحتكاك تعمل في نفس الاتجاه الذي يميل الجسم للحركة فيه','Friction acts in the direction the body tends to move'), false, T('غلط: الاحتكاك دايمًا عكس الاتجاه اللي الجسم عايز يتحرك فيه.', 'False: friction always acts against the way the body tends to move.')],
    [T('ظا زاوية الاحتكاك = معامل الاحتكاك السكوني','tan of the angle of friction = the coefficient of static friction'), true, T('صح: ظا ل = م س.', 'True: tan λ = μs.')],
    [T('إذا شُد جسم على مستوى أفقي بقوة تميل على الأفقي لأعلى فإن رد الفعل العمودي = وزن الجسم','If a body on a horizontal plane is pulled by a force inclined above the horizontal, R = its weight'), false, T('غلط: ر = و − ق جا هـ، يعني أقل من الوزن.', 'False: R = W − P sin θ, less than the weight.')]]);
   return {lv:1, t:'tf', a:c[1], q:c[0], exp:c[2]}; }
 ],

 /* ================= written solutions (STEPS.m5 / STEPS_B.m5) ================= */
 STEPS:()=>{ const {fr, figPull} = M5.util, [k,W] = pick([[5,55],[5,95],[2,22],[2,38],[4,44],[4,36],[3,33]]), P = 5*k, H = 4*k, V = 3*k, R = W-V, mu = fr(H,R);
  return {lv:3, t:'steps', q:T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى أفقي خشن، أثرت عليه قوة مقدارها ${M(P)} ث كجم تميل على الأفقي لأعلى بزاوية قياسها هـ حيث ظا هـ = ${M('3/4')} فجعلته على وشك الحركة. أوجد معامل الاحتكاك السكوني.`, `A body of weight ${M(W)} kg.wt on a rough horizontal plane is pulled by a force of ${M(P)} kg.wt inclined above the horizontal at θ where ${M('tan θ = 3/4')}, and is on the point of moving. Find the coefficient of static friction.`),
   fig:figPull(37, true, P+' kg.wt', W+' kg.wt'),
   steps:[
    {ok:T('رأسيًا: ر + ق جا هـ = و', 'Vertically: '+M('R + P sin θ = W')), bad:[T('رأسيًا: ر = و', 'Vertically: '+M('R = W')), T('رأسيًا: ر = و + ق جا هـ', 'Vertically: '+M('R = W + P sin θ'))]},
    {ok:T(`ر = ${M(W)} − ${M(P)} × ${M('3/5')} = ${M(R)}`, M(`R = ${W} − ${P} × 3/5 = ${R}`)), bad:[T(`ر = ${M(W)}`, M(`R = ${W}`)), T(`ر = ${M(W)} + ${M(V)} = ${M(W+V)}`, M(`R = ${W} + ${V} = ${W+V}`))]},
    {ok:T(`أفقيًا: قوة الاحتكاك = ق جتا هـ = ${M(P)} × ${M('4/5')} = ${M(H)}`, 'Horizontally: friction = '+M(`P cos θ = ${P} × 4/5 = ${H}`)), bad:[T(`قوة الاحتكاك = ق جا هـ = ${M(V)}`, 'friction = '+M(`P sin θ = ${V}`)), T(`قوة الاحتكاك = ق = ${M(P)}`, 'friction = '+M(`P = ${P}`))]},
    {ok:T(`م س = ${M(H)} ÷ ${M(R)} = ${M(mu)}`, M(`μs = ${H} / ${R} = ${mu}`)), bad:[T(`م س = ${M(R)} ÷ ${M(H)} = ${M(fr(R,H))}`, M(`μs = ${R} / ${H} = ${fr(R,H)}`)), T(`م س = ${M(H)} ÷ ${M(W)} = ${M(fr(H,W))}`, M(`μs = ${H} / ${W} = ${fr(H,W)}`))]}],
   exp:T('ده الحل زي ما بيتكتب: رأسي الأول علشان ر، وبعدين أفقي علشان الاحتكاك، وبعدين م س = الاحتكاك ÷ ر.', 'That is the written solution: vertical first for R, then horizontal for the friction, then μs = friction / R.')}; },
 STEPS_B:()=>{ const {fr, figTable} = M5.util, [W,h] = pick([[80,60],[50,20],[60,20],[40,10],[90,30],[100,40],[75,30]]), mu = fr(h,W);
  return {lv:3, t:'steps', q:T(`جسم وزنه ${M(W)} ث كجم موضوع على نضد أفقي خشن، ومربوط بخيط خفيف يمر على بكرة ملساء عند حافة النضد ويتدلى من طرفه الآخر ثقل ${M(h)} ث كجم، فكانت المجموعة على وشك الحركة. أوجد معامل الاحتكاك السكوني.`, `A body of weight ${M(W)} kg.wt on a rough horizontal table is tied to a light string over a smooth pulley at the edge, carrying a hanging weight of ${M(h)} kg.wt. The system is on the point of moving. Find the coefficient of static friction.`),
   fig:figTable(W+' kg.wt', h+' kg.wt'),
   steps:[
    {ok:T(`الثقل المعلق متزن: الشد = ${M(h)}`, 'Hanging weight at rest: tension = '+M(h)), bad:[T(`الشد = ${M(W)}`, 'tension = '+M(W)), T(`الشد = ${M(W)} − ${M(h)} = ${M(W-h)}`, 'tension = '+M(`${W} − ${h} = ${W-h}`))]},
    {ok:T(`الجسم على النضد: ر = ${M(W)}`, 'Body on the table: '+M(`R = ${W}`)), bad:[T(`ر = ${M(W)} − ${M(h)} = ${M(W-h)}`, M(`R = ${W} − ${h} = ${W-h}`)), T(`ر = ${M(W)} + ${M(h)} = ${M(W+h)}`, M(`R = ${W} + ${h} = ${W+h}`))]},
    {ok:T('على وشك الحركة: الشد = قوة الاحتكاك النهائي = م س × ر', 'On the point of moving: tension = limiting friction = '+M('μs R')), bad:[T('الشد = ر', 'tension = '+M('R')), T('الشد = م س ÷ ر', 'tension = '+M('μs / R'))]},
    {ok:T(`م س = ${M(h)} ÷ ${M(W)} = ${M(mu)}`, M(`μs = ${h} / ${W} = ${mu}`)), bad:[T(`م س = ${M(W)} ÷ ${M(h)} = ${M(fr(W,h))}`, M(`μs = ${W} / ${h} = ${fr(W,h)}`)), T(`م س = ${M(h)} ÷ ${M(W+h)} = ${M(fr(h,W+h))}`, M(`μs = ${h} / ${W+h} = ${fr(h,W+h)}`))]}],
   exp:T('البكرة الملساء بتنقل الشد زي ما هو: الثقل المعلق = الشد = م س × ر للجسم اللي على النضد.', 'A smooth pulley passes the tension on unchanged: hanging weight = tension = μs R of the body on the table.')}; }
};;
const M6 = {
 META: {n:{ar:'١-٦',en:'1-6'},topic:{ar:'الاحتكاك على مستوى مائل',en:'Friction on an inclined plane'}},
 // runner bank (statics/v2 QB.m6)
 
 // learning mission: en goes in MISSIONS_EN, ar in MISSIONS_AR_RAW (same order; ar items carry no t / a)
 
 // 3 swipe cards: EXPLAIN_EN.m6 / EXPLAIN_AR.m6
 
 // lesson formulas box: FORM.m6
 
 // theory items: window.STX.m6
 
 // new wrong-choice reasons: merge into WHY in kit/bank.js
 WHY_ADD: {
  musin:{ar:'استخدمت جا هـ. على وشك الانزلاق: و جا هـ = م س و جتا هـ، يعني م س = ظا هـ.',en:'You used sin θ. About to slide: W sin θ = μs W cos θ, so μs = tan θ.'},
  mucos:{ar:'ده جتا هـ. معامل الاحتكاك عند الانزلاق = ظا هـ = جا هـ ÷ جتا هـ.',en:'That is cos θ. About to slide, μs = tan θ = sin θ / cos θ.'},
  muinv:{ar:'قلبت الكسر. م س = ظا هـ (المقابل على المجاور)، مش المجاور على المقابل.',en:'You flipped it. μs = tan θ (opposite over adjacent), not adjacent over opposite.'},
  angcomp:{ar:'دي الزاوية المتممة. ظا ل = م س، فدوّر على الزاوية اللي ظلها يساوي م س.',en:'That is the complementary angle. tan λ = μs, so find the angle whose tangent is μs.'},
  fdir:{ar:'اتجاه الاحتكاك اتعكس. الاحتكاك دايمًا عكس الحركة المتوقعة: على وشك يطلع يبقى الاحتكاك لتحت، على وشك ينزل يبقى لفوق.',en:'Friction is the wrong way round. It always opposes the motion the body tends to have: about to move up means friction down, about to slide means friction up.'},
  nofric:{ar:'نسيت الاحتكاك. ده جواب المستوى الأملس، والمستوى هنا خشن.',en:'You left out friction. That is the smooth-plane answer, and this plane is rough.'},
  muR:{ar:'الجسم مش على وشك الحركة، فالاحتكاك بيساوي اللي محتاجه بس (و جا هـ)، مش م س × ر.',en:'The body is not about to move, so friction is only what it needs (W sin θ), not μs × R.'},
  unit:{ar:'ده بالثقل الكيلوجرامي. المطلوب بالنيوتن: اضرب في \u20669.8\u2069.',en:'That is in kg.wt. The answer is in newtons: multiply by 9.8.'},
  normonly:{ar:'ده رد الفعل العمودي ر بس. رد الفعل المحصل هو محصلة ر وقوة الاحتكاك، وبيساوي الوزن هنا.',en:'That is only the normal reaction R. The resultant reaction combines R and friction, and here it equals the weight.'}
 },
 // generator templates, same shape as L4 in kit/bank.js. Uses bank.js helpers: M, T, KW, opts, w, pick, S, fsin, fcos, figIncline.
 // Arabic math with Arabic symbols goes in MA(): a right-to-left island, with each number like 10√3, 1/√3 or 30° kept left to right.
 GEN: (()=>{
  const ISO = s => String(s).replace(/[\d√](?:[\d√\/°²]|\.(?=\d))*/g, m => /\D/.test(m) ? '\u2066'+m+'\u2069' : m);
  const MA = s => `<bdi dir="rtl" class="m ar">\u2067${ISO(s)}\u2069</bdi>`;
  const DG = v => ({ar:M(v+'°'), en:M(v+'°')});
  const tanW = (W, a) => a===0 ? '0' : a===30 ? S(W/3,3) : a===45 ? String(W) : a===60 ? S(W,3) : null; // W tan a
  const keep = a => a.filter(x => x!=null && !(typeof x==='object' && x.v==null));
  return [
  // 0. on the point of sliding: μs = tan θ
  lv=>{ const c = pick([[30,'1/√3',[w('1/2','musin'), w('√3/2','mucos'), w('√3','muinv')]],[45,'1',[w('1/√2','musin'),'√2','1/2']],[60,'√3',[w('√3/2','musin'), w('1/2','mucos'), w('1/√3','muinv')]]]);
   return {lv:1, t:'mc', q:T(`وُضع جسم على مستوى مائل خشن فكان على وشك الانزلاق لأسفل عندما كان المستوى يميل على الأفقي بزاوية قياسها ${M(c[0]+'°')} فإن معامل الاحتكاك السكوني = ........`, `A body on a rough inclined plane is on the point of sliding down when the plane is inclined at ${c[0]}° to the horizontal. The coefficient of static friction μs = ........`),
    o:opts(c[1], c[2]), exp:T(`على وشك الانزلاق تحت تأثير وزنه فقط: ${MA('و جا هـ = م س و جتا هـ')}، إذن ${MA(`م س = ظا هـ = ظا ${c[0]}° = ${c[1]}`)}.`, `About to slide under its weight only: W sin θ = μs W cos θ, so μs = tan θ = tan ${c[0]}° = ${c[1]}.`),
    fig:figIncline(c[0], 'W')}; },
  // 1. from μs to the angle of friction (and the greatest angle for rest)
  lv=>{ const c = pick([['1/√3',30],['1',45],['√3',60]]), ask = pick(['lam','max']);
   return {lv:1, t:'mc', q: ask==='lam' ? T(`إذا كان معامل الاحتكاك السكوني بين جسم ومستوى خشن ${M(c[0])} فإن قياس زاوية الاحتكاك = ........`, `If the coefficient of static friction between a body and a rough plane is ${c[0]}, the angle of friction = ........`)
     : T(`إذا كان معامل الاحتكاك السكوني بين جسم ومستوى مائل خشن ${M(c[0])} فإن أكبر قياس لزاوية ميل المستوى يظل عندها الجسم متزنًا تحت تأثير وزنه فقط = ........`, `The coefficient of static friction between a body and a rough inclined plane is ${c[0]}. The greatest angle of the plane at which the body stays at rest under its weight only = ........`),
    o:opts(String(c[1]), [c[1]!==45 ? w(String(90-c[1]),'angcomp') : '60', ...[30,45,60,90].filter(x=>x!==c[1] && x!==90-c[1]).map(String)], DG),
    exp:T(`${MA(`ظا ل = م س = ${c[0]}`)}، إذن ${MA(`ل = ${c[1]}°`)}${ask==='max' ? '. وأكبر زاوية ميل يتزن عندها الجسم تحت تأثير وزنه فقط هي زاوية الاحتكاك نفسها.' : '.'}`, `tan λ = μs = ${c[0]}, so λ = ${c[1]}°${ask==='max' ? '. The greatest angle for rest under the weight only is the angle of friction itself.' : '.'}`)}; },
  // 2. plane given by its length and height
  lv=>{ const c = pick([[2,1,'√3','1/√3',['1/2','√3/2','√3']],[4,2,'2√3','1/√3',['1/2','√3/2','√3']],[5,3,'4','3/4',['3/5','4/5','4/3']],[10,6,'8','3/4',['3/5','4/5','4/3']],[13,5,'12','5/12',['5/13','12/13','12/5']]]);
   return {lv:c[1]*2===c[0] ? 1 : 2, t:'mc', q:T(`مستوى مائل خشن طوله ${M(c[0])} متر وارتفاعه ${M(c[1])} متر، وُضع عليه جسم فكان على وشك الانزلاق، فإن معامل الاحتكاك السكوني = ........`, `A rough inclined plane is ${c[0]} m long and ${c[1]} m high. A body placed on it is on the point of sliding down. μs = ........`),
    o:opts(c[3], [w(c[4][0],'musin'), w(c[4][1],'mucos'), w(c[4][2],'muinv')]),
    exp:T(`${MA(`قاعدة المستوى = √(${c[0]}² − ${c[1]}²) = ${c[2]}`)}، إذن ${MA(`م س = ظا هـ = ${c[1]}/${c[2]}` + (`${c[1]}/${c[2]}` === c[3] ? '' : ` = ${c[3]}`))}. أما ${M(c[4][0])} فهي ${MA('جا هـ')}.`, `The base is √(${c[0]}² − ${c[1]}²) = ${c[2]}, so μs = tan θ = ${c[1]}/${c[2]}${`${c[1]}/${c[2]}` === c[3] ? '' : ` = ${c[3]}`}. (${c[4][0]} is sin θ.)`),
    ...(c[1]*2===c[0] ? {fig:figIncline(30, 'W')} : {})}; },
  // 3. normal reaction or friction when the body is on the point of sliding
  lv=>{ const W = pick([10,20,30,40,50,60]), th = pick([30,45,60]), ask = pick(['R','F']);
   const Rv = fcos(W,th), Fv = fsin(W,th), right = ask==='R' ? Rv : Fv, other = ask==='R' ? Fv : Rv;
   return {lv:th===45 ? 2 : 1, t:'mc', q:T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى خشن يميل على الأفقي بزاوية قياسها ${M(th+'°')} وكان على وشك الانزلاق، فإن مقدار ${ask==='R' ? 'رد الفعل العمودي' : 'قوة الاحتكاك'} = ........ ث كجم`, `A body of weight ${W} kg.wt is on the point of sliding down a rough plane inclined at ${th}°. The ${ask==='R' ? 'normal reaction' : 'friction force'} = ........ kg.wt`),
    o:opts(right, [w(other,'incline'), w(String(W),'whole'), String(2*W), S(W,3), S(W,2), String(W/2)]),
    exp:ask==='R' ? T(`${MA(`ر = و جتا هـ = ${W} جتا ${th}° = ${Rv}`)} ث كجم.`, `R = W cos θ = ${W} cos ${th}° = ${Rv} kg.wt.`)
     : T(`على وشك الانزلاق: قوة الاحتكاك تساوي مركبة الوزن في اتجاه خط أكبر ميل: ${MA(`و جا هـ = ${W} جا ${th}° = ${Fv}`)} ث كجم.`, `On the point of sliding, friction equals the weight component along the plane: W sin θ = ${W} sin ${th}° = ${Fv} kg.wt.`),
    fig:figIncline(th, W+' kg.wt')}; },
  // 4. at rest but NOT on the point of moving: friction is W sin θ, not μs R
  lv=>{ const W = pick([20,40,60]), mu = pick([0.7,0.8,0.9]), lim = S(Math.round(mu*W*5)/10, 3);
   return {lv:3, t:'mc', q:T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى خشن يميل على الأفقي بزاوية قياسها ${M('30°')}، ومعامل الاحتكاك السكوني بينهما ${M(mu)}، فإن مقدار قوة الاحتكاك = ........ ث كجم`, `A body of weight ${W} kg.wt rests on a rough plane inclined at 30°, and μs = ${mu}. The friction force = ........ kg.wt`),
    o:opts(String(W/2), [w(lim,'muR'), String(Math.round(mu*W*10)/10), w(fcos(W,30),'incline'), w(String(W),'whole')]),
    exp:T(`${MA('ظا 30° ≈ 0.58')} أصغر من ${M(mu)}، إذن الجسم ساكن وليس على وشك الحركة، فقوة الاحتكاك تساوي مركبة الوزن في اتجاه خط أكبر ميل فقط: ${MA(`${W} جا 30° = ${W/2}`)} ث كجم. أما ${M(lim)} فهي الاحتكاك النهائي ${MA('م س ر')} ولا تُستخدم هنا.`, `tan 30° ≈ 0.58 is less than ${mu}, so the body is at rest and not on the point of moving. Friction only balances the weight component: ${W} sin 30° = ${W/2} kg.wt. (${lim} is the limiting friction μs R, not used here.)`),
    fig:figIncline(30, W+' kg.wt')}; },
  // 5. force along the line of greatest slope: about to move up (+) or least force to hold it (−)
  lv=>{ const P = pick([
     {th:30, mu:'√3/5', Ws:[10,20,30,40,50], R:W=>S(W/2,3), fr:W=>String(3*W/10), ws:W=>String(W/2), mx:W=>String(4*W/5), mn:W=>String(W/5)},
     {th:30, mu:'√3/6', Ws:[20,40,60,80], R:W=>S(W/2,3), fr:W=>String(W/4), ws:W=>String(W/2), mx:W=>String(3*W/4), mn:W=>String(W/4)},
     {th:60, mu:'1/√3', Ws:[6,12,18,24,30], R:W=>String(W/2), fr:W=>S(W/6,3), ws:W=>S(W/2,3), mx:W=>S(2*W/3,3), mn:W=>S(W/3,3)},
     {th:60, mu:'√3/2', Ws:[20,40,60,80], R:W=>String(W/2), fr:W=>S(W/4,3), ws:W=>S(W/2,3), mx:W=>S(3*W/4,3), mn:W=>S(W/4,3)},
     {th:45, mu:'1/2', Ws:[20,40,60,80], R:W=>S(W/2,2), fr:W=>S(W/4,2), ws:W=>S(W/2,2), mx:W=>S(3*W/4,2), mn:W=>S(W/4,2)},
     {sn:'3/5', cs:'4/5', mu:'1/4', Ws:[10,20,30,40,50], R:W=>String(4*W/5), fr:W=>String(W/5), ws:W=>String(3*W/5), mx:W=>String(4*W/5), mn:W=>String(2*W/5)},
     {sn:'3/5', cs:'4/5', mu:'1/2', Ws:[10,20,30,40,50], R:W=>String(4*W/5), fr:W=>String(2*W/5), ws:W=>String(3*W/5), mx:W=>String(W), mn:W=>String(W/5)}]);
   const W = pick(P.Ws), up = pick([true,false]), right = up ? P.mx(W) : P.mn(W), other = up ? P.mn(W) : P.mx(W);
   const angAr = P.th ? `بزاوية قياسها ${M(P.th+'°')}` : `بزاوية جيبها ${M(P.sn)}`, angEn = P.th ? `inclined at ${P.th}°` : `inclined at an angle θ where sin θ = ${P.sn}`;
   const cosAr = P.th ? `${W} جتا ${P.th}°` : `${W} × ${P.cs}`, cosEn = P.th ? `${W} cos ${P.th}°` : `${W} × ${P.cs}`;
   return {lv:P.th===30 ? 2 : 3, t:'mc', q:T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى خشن يميل على الأفقي ${angAr} ومعامل الاحتكاك السكوني ${M(P.mu)}، ${up ? 'أثرت عليه قوة في اتجاه خط أكبر ميل لأعلى فجعلته على وشك الحركة لأعلى المستوى، فإن مقدار القوة' : 'فإن مقدار أقل قوة تؤثر في اتجاه خط أكبر ميل لأعلى وتحفظ الجسم من الانزلاق'} = ........ ث كجم`,
     `A body of weight ${W} kg.wt rests on a rough plane ${angEn}, with μs = ${P.mu}. ${up ? 'A force along the line of greatest slope, upwards, makes it on the point of moving up the plane. The force' : 'The least force along the line of greatest slope, upwards, that keeps it from sliding'} = ........ kg.wt`),
    o:opts(right, [w(other,'fdir'), w(P.ws(W),'nofric'), P.fr(W), w(String(W),'whole'), String(2*W)]),
    exp:T(`${MA(`ر = و جتا هـ = ${cosAr} = ${P.R(W)}`)}، والاحتكاك النهائي ${MA(`= م س ر = ${P.fr(W)}`)}. ${up ? 'الجسم على وشك الحركة لأعلى فالاحتكاك لأسفل المستوى: '+MA(`ق = و جا هـ + م س ر = ${P.ws(W)} + ${P.fr(W)} = ${right}`) : 'الجسم يميل للانزلاق لأسفل فالاحتكاك لأعلى المستوى: '+MA(`ق = و جا هـ − م س ر = ${P.ws(W)} − ${P.fr(W)} = ${right}`)} ث كجم.`,
     `R = W cos θ = ${cosEn} = ${P.R(W)} and limiting friction = μs R = ${P.fr(W)}. ${up ? `About to move up, so friction acts down the plane: F = W sin θ + μs R = ${P.ws(W)} + ${P.fr(W)} = ${right}` : `It tends to slide down, so friction acts up the plane: F = W sin θ − μs R = ${P.ws(W)} − ${P.fr(W)} = ${right}`} kg.wt.`),
    ...(P.th ? {fig:figIncline(P.th, W+' kg.wt')} : {})}; },
  // 6. horizontal force: F = W tan(θ ± λ)
  lv=>{ const c = pick([[30,15,true],[45,15,true],[30,30,true],[45,15,false],[60,15,false],[60,30,false]]), th = c[0], lam = c[1], up = c[2];
   const a = up ? th+lam : th-lam, b = up ? th-lam : th+lam, W = pick([6,12,18,24,30,36]), right = tanW(W,a);
   return {lv:3, t:'mc', q:T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى خشن يميل على الأفقي بزاوية قياسها ${M(th+'°')} وقياس زاوية الاحتكاك ${M(lam+'°')}، ${up ? 'أثرت عليه قوة أفقية في المستوى الرأسي المار بخط أكبر ميل فجعلته على وشك الحركة لأعلى المستوى، فإن مقدار القوة' : 'فإن مقدار أقل قوة أفقية في المستوى الرأسي المار بخط أكبر ميل تحفظ الجسم من الانزلاق'} = ........ ث كجم`,
     `A body of weight ${W} kg.wt rests on a rough plane inclined at ${th}°, and the angle of friction is ${lam}°. ${up ? 'A horizontal force in the vertical plane through the line of greatest slope makes it on the point of moving up the plane. The force' : 'The least horizontal force in the vertical plane through the line of greatest slope that keeps it from sliding'} = ........ kg.wt`),
    o:opts(right, keep([w(tanW(W,th),'nofric'), b>0 && tanW(W,b) ? w(tanW(W,b),'fdir') : null, w(String(W),'whole'), fsin(W,a), String(2*W), S(W,2)])),
    exp:T(`رد الفعل المحصل يميل على العمودي على المستوى بزاوية ${MA('ل')}، والجسم متزن تحت تأثير ثلاث قوى: الوزن والقوة الأفقية ورد الفعل المحصل، إذن ${MA(`ق = و ظا(هـ ${up ? '+' : '−'} ل) = ${W} ظا ${a}° = ${right}`)} ث كجم.`,
     `The resultant reaction makes λ with the normal, and the body is in equilibrium under three forces (weight, horizontal force, resultant reaction), so F = W tan(θ ${up ? '+' : '−'} λ) = ${W} tan ${a}° = ${right} kg.wt.`),
    fig:figIncline(th, W+' kg.wt')}; },
  // 7. when is it at rest / when does it slide
  lv=>{ const byMu = Math.random() < .35, base = byMu ? pick([['1/√3',30],['1',45],['√3',60]]) : [null, pick([20,25,30,35,40])], lam = base[1], slide = Math.random() < .4;
   const right = slide ? lam + pick([5,10]) : lam - pick([0,5,10]), wr = (slide ? [lam, lam-5, lam-10] : [lam+5, lam+10, lam+15]).map(String);
   return {lv:byMu ? 2 : 1, t:'mc', q:T(`جسم موضوع على مستوى مائل خشن ${byMu ? 'ومعامل الاحتكاك السكوني بينهما '+M(base[0]) : 'وقياس زاوية الاحتكاك '+M(lam+'°')}، فإن الجسم ${slide ? 'ينزلق تحت تأثير وزنه فقط' : 'يظل متزنًا تحت تأثير وزنه فقط'} إذا كان قياس زاوية ميل المستوى = ........`,
     `A body is placed on a rough inclined plane ${byMu ? 'with μs = '+base[0] : 'and the angle of friction is '+lam+'°'}. The body ${slide ? 'slides down' : 'stays at rest'} under its weight only if the angle of the plane = ........`),
    o:opts(String(right), wr, DG),
    exp:T(`${byMu ? MA(`ظا ل = ${base[0]}`)+' إذن '+MA(`ل = ${lam}°`)+'. ' : ''}الجسم يتزن تحت تأثير وزنه فقط ما دامت ${MA('هـ ≤ ل')}، ويكون على وشك الانزلاق عند ${MA('هـ = ل')}، وينزلق إذا كانت ${MA('هـ > ل')}.`,
     `${byMu ? `tan λ = ${base[0]}, so λ = ${lam}°. ` : ''}The body rests under its weight only while θ ≤ λ, is on the point of sliding at θ = λ, and slides when θ > λ.`)}; },
  // 8. the resultant reaction
  lv=>{ const W = pick([10,12,20,30,40,50]), th = pick([30,45,60]), ask = pick(['mag','ang']);
   const stem = T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى خشن يميل على الأفقي بزاوية قياسها ${M(th+'°')} وكان على وشك الانزلاق تحت تأثير وزنه فقط، فإن `, `A body of weight ${W} kg.wt is on the point of sliding down a rough plane inclined at ${th}° under its weight only. `);
   return ask==='mag' ? {lv:2, t:'mc', q:T(stem.ar+'مقدار رد الفعل المحصل = ........ ث كجم', stem.en+'The resultant reaction = ........ kg.wt'),
     o:opts(String(W), [w(fcos(W,th),'normonly'), fsin(W,th), String(2*W), S(W,2), S(W,3)]),
     exp:T(`الجسم متزن تحت تأثير قوتين فقط: الوزن ورد الفعل المحصل، فهما متساويتان مقدارًا ومتضادتان اتجاهًا: رد الفعل المحصل ${MA(`= ${W}`)} ث كجم رأسيًا لأعلى. أما ${MA(`ر = ${fcos(W,th)}`)} فهو رد الفعل العمودي فقط.`, `The body is in equilibrium under two forces only, its weight and the resultant reaction, so they are equal and opposite: ${W} kg.wt vertically up. R = ${fcos(W,th)} is only the normal reaction.`), fig:figIncline(th, W+' kg.wt')}
    : {lv:2, t:'mc', q:T(stem.ar+'قياس الزاوية بين رد الفعل المحصل والعمودي على المستوى = ........', stem.en+'The angle between the resultant reaction and the normal to the plane = ........'),
     o:opts(String(th), [90-th, 90, 2*th, th/2, 180-th].map(String), DG),
     exp:T(`على وشك الانزلاق: الزاوية بين رد الفعل المحصل والعمودي هي زاوية الاحتكاك ${MA('ل')}، وتحت تأثير الوزن فقط ${MA(`ل = هـ = ${th}°`)}.`, `On the point of sliding, the angle between the resultant reaction and the normal is the angle of friction λ, and under the weight only λ = θ = ${th}°.`), fig:figIncline(th, W+' kg.wt')}; },
  // 9. the same answer in newtons
  lv=>{ const W = pick([10,20,30,40,50]), ask = pick(['F','R']), th = ask==='F' ? 30 : 60, n = Math.round(49*W)/10;
   return {lv:2, t:'mc', q:T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى خشن يميل على الأفقي بزاوية قياسها ${M(th+'°')} وكان على وشك الانزلاق، فإن مقدار ${ask==='F' ? 'قوة الاحتكاك' : 'رد الفعل العمودي'} = ........ نيوتن`, `A body of weight ${W} kg.wt is on the point of sliding down a rough plane inclined at ${th}°. The ${ask==='F' ? 'friction force' : 'normal reaction'} = ........ N`),
    o:opts(String(n), [w(String(W/2),'unit'), String(Math.round(98*W)/10), S(n,3), w(String(W),'whole')]),
    exp:T(`${MA(`${ask==='F' ? 'قوة الاحتكاك = و جا' : 'ر = و جتا'} ${th}° = ${W} × 1/2 = ${W/2}`)} ث كجم ${MA(`= ${W/2} × 9.8 = ${n}`)} نيوتن.`, `${ask==='F' ? 'Friction = W sin' : 'R = W cos'} ${th}° = ${W} × 1/2 = ${W/2} kg.wt = ${W/2} × 9.8 = ${n} N.`),
    fig:figIncline(th, W+' kg.wt')}; }
  ]; })(),

 // written solution: force along the plane that makes the body about to move up
 STEPS: (()=>{
  const ISO = s => String(s).replace(/[\d√](?:[\d√\/°²]|\.(?=\d))*/g, m => /\D/.test(m) ? '\u2066'+m+'\u2069' : m);
  const MA = s => `<bdi dir="rtl" class="m ar">\u2067${ISO(s)}\u2069</bdi>`;
  const D = (ar, en) => ({ar:MA(ar), en:M(en)}), DK = (ar, en) => ({ar:MA(ar)+' ث كجم', en:M(en+' kg.wt')});
  return ()=>{ const P = pick([
    {th:30, mu:'√3/5', Ws:[10,20,30,40,50], R:W=>S(W/2,3), Rb:W=>String(W/2), fr:W=>String(3*W/10), muW:W=>S(W/5,3), ws:W=>String(W/2), mx:W=>String(4*W/5), mn:W=>String(W/5)},
    {th:60, mu:'1/√3', Ws:[6,12,18,24], R:W=>String(W/2), Rb:W=>S(W/2,3), fr:W=>S(W/6,3), muW:W=>S(W/3,3), ws:W=>S(W/2,3), mx:W=>S(2*W/3,3), mn:W=>S(W/3,3)}]);
   const W = pick(P.Ws), th = P.th, R = P.R(W), fr = P.fr(W), ws = P.ws(W), mx = P.mx(W), mn = P.mn(W);
   return {lv:3, t:'steps', q:T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى خشن يميل على الأفقي بزاوية قياسها ${M(th+'°')}، ومعامل الاحتكاك السكوني ${M(P.mu)}. أوجد مقدار القوة التي تؤثر في اتجاه خط أكبر ميل لأعلى وتجعل الجسم على وشك الحركة لأعلى المستوى.`,
     `A body of weight ${W} kg.wt rests on a rough plane inclined at ${th}°, with μs = ${P.mu}. Find the force along the line of greatest slope, upwards, that makes it on the point of moving up the plane.`),
    fig:figIncline(th, W+' kg.wt'),
    steps:[
     {ok:D(`ر = و جتا هـ = ${W} جتا ${th}° = ${R}`, `R = W cos θ = ${W} cos ${th}° = ${R}`), bad:[D(`ر = و جا هـ = ${W} جا ${th}° = ${P.Rb(W)}`, `R = W sin θ = ${W} sin ${th}° = ${P.Rb(W)}`), D(`ر = و = ${W}`, `R = W = ${W}`)]},
     {ok:D(`قوة الاحتكاك = م س ر = ${P.mu} × ${R} = ${fr}`, `friction = μs R = ${P.mu} × ${R} = ${fr}`), bad:[D(`قوة الاحتكاك = م س و = ${P.mu} × ${W} = ${P.muW(W)}`, `friction = μs W = ${P.mu} × ${W} = ${P.muW(W)}`), D(`قوة الاحتكاك = و جا هـ = ${ws}`, `friction = W sin θ = ${ws}`)]},
     {ok:T(`على وشك الحركة لأعلى، فالاحتكاك لأسفل المستوى: ${MA('ق = و جا هـ + م س ر')}`, `About to move up, so friction acts down the plane: ${M('F = W sin θ + μs R')}`), bad:[T(`الاحتكاك لأعلى المستوى: ${MA('ق = و جا هـ − م س ر')}`, `Friction acts up the plane: ${M('F = W sin θ − μs R')}`), T(`نهمل الاحتكاك: ${MA('ق = و جا هـ')}`, `Ignore friction: ${M('F = W sin θ')}`)]},
     {ok:DK(`ق = ${ws} + ${fr} = ${mx}`, `F = ${ws} + ${fr} = ${mx}`), bad:[DK(`ق = ${ws} − ${fr} = ${mn}`, `F = ${ws} − ${fr} = ${mn}`), DK(`ق = ${fr}`, `F = ${fr}`)]}],
    exp:T('ابدأ برد الفعل العمودي، وبعدين الاحتكاك النهائي م س ر واتجاهه دايمًا عكس الحركة المتوقعة، وبعدين حلّل في اتجاه المستوى.', 'Normal reaction first, then limiting friction μs R, pointing against the motion the body tends to have, then resolve along the plane.')}; }; })(),

 // second written solution: horizontal force, about to move up, solved by resolving along and across the plane
 STEPS_B: (()=>{
  const ISO = s => String(s).replace(/[\d√](?:[\d√\/°²]|\.(?=\d))*/g, m => /\D/.test(m) ? '\u2066'+m+'\u2069' : m);
  const MA = s => `<bdi dir="rtl" class="m ar">\u2067${ISO(s)}\u2069</bdi>`;
  const D = (ar, en) => ({ar:MA(ar), en:M(en)}), DK = (ar, en) => ({ar:MA(ar)+' ث كجم', en:M(en+' kg.wt')});
  return ()=>{ const A = Math.random() < .5, W = A ? pick([6,12,18,24,30]) : pick([20,40,60]);
   const angAr = A ? `بزاوية قياسها ${M('30°')}` : `بزاوية جيبها ${M('3/5')}`, angEn = A ? 'inclined at 30°' : 'inclined at an angle θ where sin θ = 3/5', mu = A ? '1/√3' : '1/2';
   const s3 = A ? {ok:[`ق (√3/2 − √3/6) = ${W/2} + ${W/2}`, `P (√3/2 − √3/6) = ${W/2} + ${W/2}`], b1:[`ق (√3/2 + √3/6) = ${W/2} + ${W/2}`, `P (√3/2 + √3/6) = ${W/2} + ${W/2}`], b2:[`ق × √3/2 = ${W/2}`, `P × √3/2 = ${W/2}`]}
     : {ok:[`ق (4/5 − 3/10) = ${3*W/5} + ${2*W/5}`, `P (4/5 − 3/10) = ${3*W/5} + ${2*W/5}`], b1:[`ق (4/5 + 3/10) = ${3*W/5} + ${2*W/5}`, `P (4/5 + 3/10) = ${3*W/5} + ${2*W/5}`], b2:[`ق × 4/5 = ${3*W/5}`, `P × 4/5 = ${3*W/5}`]};
   const ans = A ? S(W,3) : String(2*W), b1 = A ? S(W/3,3) : String(3*W/4), b2 = String(W);
   return {lv:3, t:'steps', q:T(`جسم وزنه ${M(W)} ث كجم موضوع على مستوى خشن يميل على الأفقي ${angAr} ومعامل الاحتكاك السكوني ${M(mu)}، أثرت عليه قوة أفقية ${MA('ق')} في المستوى الرأسي المار بخط أكبر ميل فجعلته على وشك الحركة لأعلى المستوى. أوجد مقدار ${MA('ق')}.`,
     `A body of weight ${W} kg.wt rests on a rough plane ${angEn}, with μs = ${mu}. A horizontal force P in the vertical plane through the line of greatest slope makes it on the point of moving up the plane. Find P.`),
    fig: A ? figIncline(30, W+' kg.wt') : figIncline(36.87, W+' kg.wt', null, 'θ'),
    steps:[
     {ok:D('ر = و جتا هـ + ق جا هـ', 'R = W cos θ + P sin θ'), bad:[D('ر = و جتا هـ', 'R = W cos θ'), D('ر = و جا هـ + ق جتا هـ', 'R = W sin θ + P cos θ')]},
     {ok:D('ق جتا هـ = و جا هـ + م س ر', 'P cos θ = W sin θ + μs R'), bad:[D('ق جتا هـ + م س ر = و جا هـ', 'P cos θ + μs R = W sin θ'), D('ق = و جا هـ + م س ر', 'P = W sin θ + μs R')]},
     {ok:D(s3.ok[0], s3.ok[1]), bad:[D(s3.b1[0], s3.b1[1]), D(s3.b2[0], s3.b2[1])]},
     {ok:DK(`ق = ${ans}`, `P = ${ans}`), bad:[DK(`ق = ${b1}`, `P = ${b1}`), DK(`ق = ${b2}`, `P = ${b2}`)]}],
    exp:T(`القوة الأفقية ليها مركبة بتضغط على المستوى (${MA('ق جا هـ')})، فبتزوّد ${MA('ر')} وبالتالي الاحتكاك. ${A ? 'وتقدر تتأكد: ' + MA(`ق = و ظا(هـ + ل) = ${W} ظا 60° = ${ans}`) + '.' : ''}`,
     `The horizontal force also presses on the plane (P sin θ), so it raises R and with it the friction.${A ? ` Check: P = W tan(θ + λ) = ${W} tan 60° = ${ans}.` : ''}`)}; }; })()
};;
STEPS.m5 = M5.STEPS; STEPS_B.m5 = M5.STEPS_B; STEPS.m6 = M6.STEPS; STEPS_B.m6 = M6.STEPS_B;
Object.assign(WHY, M5.WHY_ADD, M6.WHY_ADD);
for(const k in STEPS_B){ const a1 = STEPS[k], b1 = STEPS_B[k]; STEPS[k] = () => (Math.random() < .5 ? a1 : b1)(); }

function arSym(t, o){ if(typeof t!=='string') return t; o = o || {};
 t = t.replace(/F₁/g,'ق١').replace(/F₂/g,'ق٢').replace(/F₃/g,'ق٣').replace(/T₁/g,'ش١').replace(/T₂/g,'ش٢').replace(/ΣX/g,'س').replace(/ΣY/g,'ص');
 t = t.replace(/θ/g, o.res ? 'ى' : 'هـ'); t = o.split ? t.replace(/α/g,'هـ١').replace(/β/g,'هـ٢') : t.replace(/α/g,'ى');
 const one = {F:'ق', P:'ق', Q:'ك', W:'و', T:'ش', X:'س', Y:'ص', R: o.react ? 'ر' : 'ح', sin:'جا', cos:'جتا', tan:'ظا'};
 t = t.replace(/[A-Za-z]+/g, w => one[w] || w);
 return t.replace(/(\d)(ق|ك|ح|و|ش)/g,'$1 $2'); }
// only the math inside <bdi> is converted; Arabic math reads right to left like the exam paper
function arFix(h, id){ if(typeof h!=='string') return h; const o = {res:id==='m3', split:id==='m2', react:id==='m4'};
 return h.replace(/<bdi dir="ltr" class="m">\u2066([\s\S]*?)\u2069<\/bdi>/g, (m, x) => { if(/[A-Za-zθαβΣ]/.test(x) && !/^\s*[A-F]{2,}\s*$/.test(x)){ const y = arSym(x, o).replace(/(−\d[\d√.]*)/g, '\u2066$1\u2069'); return `<bdi dir="rtl" class="m ar">\u2067${y}\u2069</bdi>`; } return m; }); }
function localise(q){ const id = q.id, f = x => typeof x === 'string' ? arFix(x, id).replace(/ , /g, ' ، ') : arFix(x, id); // Arabic pairs take the Arabic comma, like the paper
 if(q.q) q.q.ar = f(q.q.ar); if(q.exp) q.exp.ar = f(q.exp.ar); if(q.o) q.o.ar = q.o.ar.map(f);
 if(q.steps) q.steps.forEach(s=>{ s.ok = {...s.ok, ar:f(s.ok.ar)}; s.bad = s.bad.map(b=>({...b, ar:f(b.ar)})); });
 return q; }
function figFor(q, lang){ if(!q || !q.fig) return ''; if(lang!=='ar') return q.fig; const o = {res:q.id==='m3', split:q.id==='m2', react:q.id==='m4'};
 return q.fig.replace(/>([^<>]+)<\/text>/g, (m, x) => '>' + arSym(x.replace(/ kg\.wt/,' ث كجم').replace(/ N$/,' نيوتن'), o) + '</text>'); }
const LESSONS = {m1:L1, m2:L2, m3:L3, m4:L4, m5:M5.GEN, m6:M6.GEN};
const IDS = ['m1','m2','m3','m4','m5','m6'];
const META = {
 m1:{n:{ar:'١-١',en:'1-1'}, topic:{ar:'محصلة قوتين',en:'Resultant of two forces'}},
 m2:{n:{ar:'١-٢',en:'1-2'}, topic:{ar:'تحليل القوى',en:'Resolution of forces'}},
 m3:{n:{ar:'١-٣',en:'1-3'}, topic:{ar:'محصلة قوى متلاقية',en:'Forces meeting at a point'}},
 m4:{n:{ar:'١-٤',en:'1-4'}, topic:{ar:'الاتزان',en:'Equilibrium'}},
 m5:M5.META,
 m6:M6.META
};
// gen(id, lv): a fresh question; avoids repeating the same template back to back
const lastT = {};
// theory questions come from kit/theory.js (window.STX); the runner reads the same list
const thList = id => (window.STX && window.STX[id]) || [];
const thUsed = {};
function theoryQ(id, j, lv){ const list = thList(id); if(!list.length) return null;
 if(j == null){ const u = thUsed[id] || (thUsed[id] = []); let pool = list.map((z,i)=>i).filter(i=>!u.includes(i) && (!lv || Math.abs((list[i].lv||1)-lv) <= 1)); if(!pool.length){ u.length = 0; pool = list.map((z,i)=>i); } j = pool[Math.floor(Math.random()*pool.length)]; u.push(j); }
 const z = list[j]; if(!z) return null;
 const q = {lv:z.lv||1, t:z.t, q:{...z.q}, exp:{...z.exp}, th:true, id, key:id+':th'+j};
 if(z.t === 'tf') q.a = z.a; else q.o = {ar:z.o.ar.slice(), en:z.o.en.slice(), why:z.o.ar.map(()=>null)};
 return q; }
function gen(id, lv, opt){
 opt = opt || {}; const L = LESSONS[id]; if(!L) return null;
 if(opt.steps) { const q = STEPS[id](); q.id = id; q.key = id+':s'; return localise(q); }
 if(typeof opt.t === 'string' && /^th\d+$/.test(opt.t)){ const q = theoryQ(id, +opt.t.slice(2)); if(q){ q.again = true; return q; } }
 if(opt.t!=null && L[opt.t]){ const q = L[opt.t](lv||2); q.id = id; q.key = id+':'+opt.t; q.twin = true; return localise(q); }
 // theory (definitions, rules, reasons, true/false): about 1 in 4, because the real mid-year papers are mostly problems
 if(!opt.calc && thList(id).length && Math.random() < .25){ const q = theoryQ(id, null, lv); if(q) return q; }
 for(let tries=0; tries<12; tries++){
  const i = Math.floor(Math.random()*L.length); if(L.length>1 && i===lastT[id]) continue;
  const q = L[i](lv||1); if(lv && Math.abs((q.lv||1)-lv)>1 && tries<8) continue;
  lastT[id] = i; q.id = id; q.key = id+':'+i; return localise(q);
 }
 const i = Math.floor(Math.random()*L.length); const q = L[i](lv||1); q.id = id; q.key = id+':'+i; return localise(q);
}
window.QGEN = {gen, WHY, localise, theoryQ, thList, IDS, META, count:Object.fromEntries(IDS.map(k=>[k, LESSONS[k].length])), steps:k=>{ const q = STEPS[k](); q.id = k; q.key = k+':s'; return localise(q); }, figFor, figForces, figIncline, figHang, M};
})();
