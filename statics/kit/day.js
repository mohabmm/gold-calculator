/* Today's study log, shared by every game (the runner can call it too) and read by the summary page /statics/day/.
   KDay.log({id, ok, key, text, ans, mode, th}) after each answer. One idea = one question kind (key), whatever its numbers.
   A study day starts at 4 am, so a late night session stays one day. Kept on the device only. */
(function(){
 'use strict';
 const KEY = 'statics-day';
 const today = () => { const d = new Date(Date.now() - 4*3600e3); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
 const clean = s => String(s||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim().slice(0,140); // keeps the math isolates
 function load(){ let x = {}; try{ x = JSON.parse(localStorage.getItem(KEY)||'{}') || {}; }catch(e){ x = {}; }
  if(x.d !== today() || typeof x.n !== 'number') x = {d:today(), n:0, ok:0, act:0, ls:{}, q:{}, modes:{}}; return x; }
 function log(o){ if(!o || !o.id) return; const x = load(), now = Date.now();
  // active time: the gap since the last answer, at most 3 minutes, so a break does not count
  if(x.t1) x.act = (x.act||0) + Math.min(180e3, Math.max(0, now - x.t1)); x.t1 = now; x.n++; if(o.ok) x.ok++;
  const l = x.ls[o.id] || (x.ls[o.id] = {n:0, ok:0}); l.n++; if(o.ok) l.ok++;
  if(o.mode) x.modes[o.mode] = (x.modes[o.mode]||0) + 1;
  if(o.key){ const k = x.q[o.key] || (x.q[o.key] = {id:o.id, t:'', n:0, miss:0}); k.n++; k.th = !!o.th; k.at = now;
   if(!o.ok){ k.miss++; k.missAt = now; k.last = 0; } else { k.last = 1; if(k.miss && k.missAt) k.fixed = now - k.missAt >= 10*60e3 ? 2 : 1; }
   if(o.text) k.t = clean(o.text); if(o.ans) k.a = clean(o.ans).slice(0,60); }
  const ks = Object.keys(x.q); if(ks.length > 80) ks.sort((a,b)=>x.q[a].at-x.q[b].at).slice(0, ks.length-80).forEach(k=>delete x.q[k]);
  try{ localStorage.setItem(KEY, JSON.stringify(x)); }catch(e){} }
 window.KDay = {log, load};
})();
