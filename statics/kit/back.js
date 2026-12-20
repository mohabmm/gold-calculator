/* Back guard: the phone's or browser's back never takes a player out of the game.
   Each page says what back means there with KBack.set(fn): close a screen, pause, or go to the games page.
   Chrome skips history entries added without a tap, so a fresh entry is added on the player's next tap too. */
(function(){
 'use strict';
 let fn = null, armed = false;
 function push(){ try{ history.pushState({kb:Date.now()}, '', location.href); }catch(e){} }
 function arm(){ if(armed) return; armed = true; push(); }
 push(); // works at once on iPhone; on Android it counts only after a tap, which arm() covers
 addEventListener('pointerdown', arm, true);
 addEventListener('keydown', arm, true);
 addEventListener('popstate', ()=>{
  armed = false; push();
  armed = !!(navigator.userActivation && navigator.userActivation.isActive) || !navigator.userActivation;
  try{ if(fn) fn(); }catch(e){}
 });
 window.KBack = { set(f){ fn = f; } };
})();
