/* Arcade helpers shared by every mode: one question card, mastery per lesson, a kind daily streak, daily quests, a break reminder.
   Needs core.js (window.K) and bank.js (window.QGEN). */
(function(){
'use strict';
const K = window.K, G = window.QGEN, st = K.st, esc = K.esc;
const ar = () => K.L()==='ar';
st.pl = st.pl || {}; const PL = st.pl; PL.ls = PL.ls || {}; PL.q = PL.q || {}; PL.modes = PL.modes || {};
const save = K.save;
const day = (d) => { d = d || new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const yday = () => { const d = new Date(); d.setDate(d.getDate()-1); return day(d); };

/* ---------- words: respectful, the way students talk ---------- */
const SL = {
 right:{ar:['عاش يا وحش','جامد يا معلم','صح كده 🔥','إيه الدماغ دي','مظبوطة بالمللي'], en:['Clean 🔥','Big brain','Nailed it','Too easy for you','Spot on']},
 wrong:{ar:['قربت، بص هنا','مش دي، ركز معايا','ولا يهمك، الحل أهو','عادي بتحصل، شوف الفكرة'], en:['Close, look here','Not this one, here is why','No stress, the idea is here']},
 cont:{ar:'كمّل', en:'Keep going'}
};
const pick = K.pick;

/* ---------- mastery per lesson (shared by all modes) ---------- */
function log(id, ok){ const x = PL.ls[id] || (PL.ls[id] = {ok:0, n:0, last:0}); x.n++; if(ok) x.ok++; x.last = Date.now(); quest('ans', ok?1:0); save(); }
// the lesson to practise now: weakest, but one not seen for a while gets a nudge (spacing)
function nextLesson(){ let best = G.IDS[0], bs = 9; G.IDS.forEach(id=>{ const x = PL.ls[id]; const p = x && x.n ? x.ok/x.n : .5; const days = x && x.last ? (Date.now()-x.last)/864e5 : 3; const sc = p - Math.min(.3, days*.06) + Math.random()*.08; if(sc < bs){ bs = sc; best = id; } }); return best; }
function mastery(id){ const x = PL.ls[id]; return x && x.n >= 3 ? Math.round(100*x.ok/x.n) : null; }

/* ---------- daily streak with a freeze: missing one day does not wipe it ---------- */
function markPlayed(){ const t = day(); if(PL.last === t) return; const y = yday();
 if(PL.last === y) PL.streak = (PL.streak||0) + 1;
 else if(PL.last && (PL.freeze||0) > 0 && daysBetween(PL.last, t) === 2){ PL.freeze--; PL.streak = (PL.streak||0) + 1; PL.usedFreeze = t; }
 else PL.streak = 1;
 if(PL.streak % 7 === 0) PL.freeze = Math.min(2, (PL.freeze||0) + 1);
 PL.last = t; save(); }
function daysBetween(a, b){ return Math.round((new Date(b) - new Date(a))/864e5); }
function streak(){ const t = day(); if(PL.last === t || PL.last === yday()) return PL.streak||0; if(PL.last && (PL.freeze||0)>0 && daysBetween(PL.last, t)===2) return PL.streak||0; return 0; }

/* ---------- daily quests: three small goals, new every day ---------- */
const QDEF = [
 {k:'ans', n:8, t:{ar:'جاوب ٨ أسئلة صح', en:'Get 8 answers right'}},
 {k:'mode', n:2, t:{ar:'جرّب طورين مختلفين', en:'Play 2 different modes'}},
 {k:'feat', n:1, t:{ar:'العب طور النهارده', en:"Play today's featured mode"}},
 {k:'steps', n:1, t:{ar:'اكتب حل مسألة خطوة بخطوة', en:'Build one written solution'}},
 {k:'win', n:1, t:{ar:'اكسب جولة', en:'Win a round'}}
];
function quests(){ const t = day(); if(PL.q.d !== t){ const r = K.shuffle(QDEF.slice(1)); PL.q = {d:t, list:[QDEF[0], r[0], r[1]].map(x=>({k:x.k, n:x.n, have:0})), modes:[]}; save(); }
 return PL.q.list.map(x=>({...x, t:QDEF.find(d=>d.k===x.k).t})); }
function quest(k, add){ quests(); const x = PL.q.list.find(z=>z.k===k); if(x && add){ x.have = Math.min(x.n, x.have + add); save(); } }
function playedMode(m){ quests(); markPlayed(); if(!PL.q.modes.includes(m)){ PL.q.modes.push(m); quest('mode', 1); } if(m === featured().id) quest('feat', 1); PL.modes[m] = (PL.modes[m]||0) + 1; save(); session(); }

/* ---------- featured mode: a different one each day ---------- */
const MODES = [
 {id:'moto', href:'/statics/moto/', ic:'🏍️', t:{ar:'سباق القوى', en:'Force Rally'}, s:{ar:'موتوسيكلات، والإجابة الصح نيترو', en:'Bikes. A right answer is nitro'}},
 {id:'zone', href:'/statics/zone/', ic:'🌀', t:{ar:'الدايرة بتقفل', en:'Closing Circle'}, s:{ar:'افضل جوه الدايرة لآخر واحد', en:'Stay inside till you are the last one'}},
 {id:'dice', href:'/statics/dice/', ic:'🎲', t:{ar:'سلالم القوى', en:'Force Ladders'}, s:{ar:'زهر وسلالم ضد صحابك', en:'Dice and ladders vs friends'}},
 {id:'run', href:'/statics/v2/', ic:'🏃', t:{ar:'الجري في الشارع', en:'Street Run'}, s:{ar:'اجري والوقت يقف عند كل سؤال', en:'Run, time stops at each question'}}
];
function featured(){ const d = new Date(), n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))/864e5); return MODES[n % MODES.length]; }

/* ---------- a gentle break after a long session ---------- */
function session(){ const now = Date.now(); let s = {}; try{ s = JSON.parse(sessionStorage.getItem('pl-ses')||'{}'); }catch(e){}
 if(!s.t || now - (s.seen||0) > 15*60e3) s.t = now; s.seen = now; try{ sessionStorage.setItem('pl-ses', JSON.stringify(s)); }catch(e){}
 return (now - s.t)/60e3; }
function breakDue(){ let s = {}; try{ s = JSON.parse(sessionStorage.getItem('pl-ses')||'{}'); }catch(e){} return s.t && (Date.now()-s.t) > 25*60e3 && !s.told; }
function breakCard(){ let s = {}; try{ s = JSON.parse(sessionStorage.getItem('pl-ses')||'{}'); s.told = 1; sessionStorage.setItem('pl-ses', JSON.stringify(s)); }catch(e){}
 const ov = overlay(`<div class="card" style="text-align:center"><p class="disp" style="font-size:26px;margin:0 0 6px">${ar()?'بقالك ٢٥ دقيقة شغال 👏':'25 minutes in 👏'}</p><p style="margin:0 0 6px;font-weight:600;line-height:1.7">${ar()?'دماغك خزّنت كتير. خد ٥ دقايق بريك، اشرب مية، وارجع هتلاقي الإجابات أسهل. المذاكرة على فترات بتثبت أكتر.':'Your brain stored a lot. Take a 5 minute break and come back. Spaced practice sticks better.'}</p><div class="stack"><button class="btn" data-x="1">${ar()?'تمام، هرجع':'OK, back soon'}</button><button class="btn ghost" data-x="0">${ar()?'كمّل شوية':'A bit more'}</button></div></div>`, true);
 ov.addEventListener('click', e=>{ if(e.target.closest('[data-x]')) ov.remove(); }); }

/* ---------- one question card for every mode ---------- */
function overlay(html, mid){ const ov = document.createElement('div'); ov.className = 'ov2'+(mid?' mid':''); ov.innerHTML = html; document.body.appendChild(ov); return ov; }
// ask(q, {tag, ctx, cont, onAnswer(ok), onClose(ok)})
function ask(q, o){
 o = o || {}; const L = K.L(), isTF = q.t === 'tf', keys = ar() ? ['أ','ب','ج','د'] : ['A','B','C','D'];
 const opts = isTF ? [{h:ar()?'صح':'True', ok:q.a===true},{h:ar()?'غلط':'False', ok:q.a===false}] : K.shuffle(q.o[L].map((h,j)=>({h, ok:j===0})));
 const M = G.META[q.id];
 const ov = overlay(`<div class="card qcard"><div class="gtag"><span class="b">${esc(K.t(M.n))}</span>${o.tag||esc(K.t(M.topic))}</div>${o.ctx?`<p class="ctx">${esc(o.ctx)}</p>`:''}
  ${q.fig||''}<div class="qtext">${q.q[L]}</div><div class="opts ${isTF?'tf':''}">${opts.map((x,k)=>`<button class="opt" data-k="${k}">${isTF?'':`<span class="k">${keys[k]}</span>`}<span>${x.h}</span></button>`).join('')}</div><div class="fbs"></div></div>`);
 let done = false, okv = false;
 ov.addEventListener('click', e=>{
  if(e.target.closest('[data-a="go"]')){ ov.remove(); o.onClose && o.onClose(okv); return; }
  const b = e.target.closest('.opt'); if(!b || done) return; done = true; const k = +b.dataset.k, ok = okv = opts[k].ok;
  ov.querySelectorAll('.opt').forEach((x,i)=>{ x.disabled = true; if(opts[i].ok) x.classList.add('ok'); else if(i===k) x.classList.add('no'); else x.classList.add('dim'); });
  log(q.id, ok); ok ? K.sfx.ok() : K.sfx.bad(); if(!ok) b.classList.add('shake');
  o.onAnswer && o.onAnswer(ok);
  const f = document.createElement('div'); f.className = 'fb '+(ok?'good':'bad'); f.innerHTML = `<b>${pick(ok?SL.right[L]:SL.wrong[L])}</b>${q.exp[L]}`;
  const bt = document.createElement('button'); bt.className = 'btn '+(ok?'blue':''); bt.dataset.a = 'go'; bt.style.marginTop = '10px'; bt.textContent = o.cont || SL.cont[L];
  const fs = ov.querySelector('.fbs'); fs.appendChild(f); fs.appendChild(bt); setTimeout(()=>{ try{ bt.scrollIntoView({block:'nearest', behavior:'smooth'}); }catch(_){} }, 60);
 });
 return ov;
}
// interleaving: a question from any opened lesson, weighted to the weak ones
function anyQ(lv){ return G.gen(nextLesson(), lv||1); }

window.P = {ask, overlay, log, mastery, nextLesson, anyQ, markPlayed, streak, quests, quest, playedMode, featured, MODES, session, breakDue, breakCard, SL, day, PL};
})();
