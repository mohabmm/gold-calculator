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
 right:{ar:['عاش يا وحش 🔥','اخترت القانون الصح 👌','مظبوطة بالمللي','أسطورة، كمّل كده','فاهمها صح 💯'], en:['Clean 🔥','Right law, right answer','Spot on','Legend, keep going']},
 wrong:{ar:['مش دي، بص الفكرة 👇','ولا يهمك، الحل أهو','عادي بتحصل، شوف الفكرة','الغلطة دي هتيجيلك تاني بأرقام جديدة'], en:['Not this one, here is the idea','No stress, the idea is here','You will get this again with new numbers']},
 cont:{ar:'كمّل', en:'Keep going'}
};
const pick = K.pick;

/* ---------- mastery per lesson (shared by all modes) ---------- */
function log(id, ok, key, q){ const x = PL.ls[id] || (PL.ls[id] = {ok:0, n:0, last:0}); x.n++; if(ok) x.ok++; x.last = Date.now(); quest('ans', ok?1:0);
 // today's study log for the summary page (every game writes to it)
 if(window.KDay){ const L = K.L(); KDay.log({id, ok, key, text:q && q.q ? q.q[L] : '', ans:q ? (q.t==='tf' ? (q.a ? (L==='ar'?'صح':'True') : (L==='ar'?'غلط':'False')) : (q.o && q.o[L] ? q.o[L][0] : '')) : '', mode:(location.pathname.split('/')[2]||''), th:!!(q && q.th)}); }
 // the streak counts learning, not opening the game: 5 right answers a day
 const t = day(); if(!PL.today || PL.today.d !== t) PL.today = {d:t, ok:0}; if(ok){ PL.today.ok++; if(PL.today.ok === 5) markPlayed(); }
 // a miss comes back soon as a twin: same idea, new numbers
 if(!ok && key && !/:s$/.test(key)){ const [lid, ti] = key.split(':'); PL.retry = {id:lid, t:/^th\d+$/.test(ti) ? ti : +ti, n:2}; } else if(ok && PL.retry && key === PL.retry.id+':'+PL.retry.t) PL.retry = null;
 save(); }
// next question for a lesson: the twin of a recent miss first, then a fresh one
function qFor(id, lv){ const r = PL.retry; if(r && r.id === id){ if(--r.n <= 0){ PL.retry = null; save(); return G.gen(id, lv, {t:r.t}); } save(); } return G.gen(id, lv); }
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
function playedMode(m){ quests(); if(!PL.q.modes.includes(m)){ PL.q.modes.push(m); quest('mode', 1); } if(m === featured().id) quest('feat', 1); PL.modes[m] = (PL.modes[m]||0) + 1; save(); session(); }

/* ---------- featured mode: a different one each day ---------- */
const MODES = [
 {id:'moto', href:'/statics/moto/', ic:'🏍️', t:{ar:'سباق القوى', en:'Force Rally'}, s:{ar:'موتوسيكلات، والإجابة الصح نيترو', en:'Bikes. A right answer is nitro'}},
 {id:'zone', href:'/statics/zone/', ic:'🌀', t:{ar:'الدايرة بتقفل', en:'Closing Circle'}, s:{ar:'افضل جوه الدايرة لآخر واحد', en:'Stay inside till you are the last one'}},
 {id:'dice', href:'/statics/dice/', ic:'🎲', t:{ar:'سلالم القوى', en:'Force Ladders'}, s:{ar:'زهر وسلالم، لحد ٤ صحاب على موبايل واحد', en:'Dice and ladders, up to 4 friends on one phone'}},
 {id:'cards', href:'/statics/cards/', ic:'🃏', t:{ar:'كوتشينة القوى', en:'Force Cards'}, s:{ar:'كوّن المحصلة بالكروت وقرّب من الهدف', en:'Build the resultant with cards'}},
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
 const opts = isTF ? [{h:ar()?'صح':'True', ok:q.a===true},{h:ar()?'غلط':'False', ok:q.a===false}] : K.shuffle(q.o[L].map((h,j)=>({h, ok:j===0, why:q.o.why && q.o.why[j]})));
 const M = G.META[q.id];
 const ov = overlay(`<div class="card qcard"><div class="gtag"><span class="b">${esc(K.t(M.n))}</span>${o.tag||esc(K.t(M.topic))}</div>${o.ctx?`<p class="ctx">${esc(o.ctx)}</p>`:''}
  ${G.figFor(q, L)}${q.twin ? `<p class="ctx" style="color:var(--blue)">${ar()?'🔁 نفس فكرة السؤال اللي فات، بأرقام جديدة':'🔁 Same idea as before, new numbers'}</p>` : ''}${q.th ? `<p class="ctx" style="color:var(--teal,#0E7C72);font-weight:800">${q.again ? (ar()?'📖 نظري · سؤال رجعلك تاني علشان يثبت':'📖 Theory · back again so it sticks') : (ar()?'📖 نظري: نص الامتحان':'📖 Theory: half the exam')}</p>` : ''}<div class="qtext">${q.q[L]}</div><div class="opts ${isTF?'tf':''}">${opts.map((x,k)=>`<button class="opt" data-k="${k}">${isTF?'':`<span class="k">${keys[k]}</span>`}<span>${x.h}</span></button>`).join('')}</div><div class="fbs"></div></div>`);
 let done = false, okv = false;
 ov.addEventListener('click', e=>{
  if(e.target.closest('[data-a="go"]')){ ov.remove(); o.onClose && o.onClose(okv); return; }
  const b = e.target.closest('.opt'); if(!b || done) return; done = true; const k = +b.dataset.k, ok = okv = opts[k].ok;
  ov.querySelectorAll('.opt').forEach((x,i)=>{ x.disabled = true; if(opts[i].ok) x.classList.add('ok'); else if(i===k) x.classList.add('no'); else x.classList.add('dim'); });
  if(!o.nolog) log(q.id, ok, q.key, q); ok ? K.sfx.ok() : K.sfx.bad(); // nolog: a friend's turn on the same phone K.buzz(ok ? 15 : [30,40,30]); if(!ok) b.classList.add('shake');
  o.onAnswer && o.onAnswer(ok);
  const f = document.createElement('div'); f.className = 'fb '+(ok?'good':'bad'); const wy = !ok && opts[k].why && G.WHY && G.WHY[opts[k].why]; f.innerHTML = `<b>${pick(ok?SL.right[L]:SL.wrong[L])}</b>${wy ? `<span class="why">🔍 ${wy[L]}</span>` : ''}${q.exp[L]}`;
  const bt = document.createElement('button'); bt.className = 'btn '+(ok?'blue':''); bt.dataset.a = 'go'; bt.style.marginTop = '10px'; bt.textContent = o.cont || SL.cont[L];
  const fs = ov.querySelector('.fbs'); fs.appendChild(f); fs.appendChild(bt); setTimeout(()=>{ try{ bt.scrollIntoView({block:'nearest', behavior:'smooth'}); }catch(_){} }, 60);
 });
 return ov;
}
// interleaving: a question from any opened lesson, weighted to the weak ones
function anyQ(lv){ const r = PL.retry; return qFor(r ? r.id : nextLesson(), lv||1); }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// a link to today's study summary, for the end screen of every game
function dayBtn(){ return `<a class="btn ghost" href="/statics/day/${location.search.replace(/([?&])ch=[^&]*&?/,'$1').replace(/[?&]$/,'')}${K.th}" style="text-align:center">${ar()?'📋 ملخص مذاكرة النهارده':"📋 Today's study summary"}</a>`; }
window.P = {dayBtn, ask, overlay, log, qFor, calm, mastery, nextLesson, anyQ, markPlayed, streak, quests, quest, playedMode, featured, MODES, session, breakDue, breakCard, SL, day, PL};
})();
