/* Shared look for every statics mode (runner, race, zone, cards): one palette, one sky per city, one character, one way to draw shadows.
   Plain data, no drawing code. The 3D runner's look (statics/v2/look2.js) uses the same values. Load it before a mode's own script and read window.STLOOK. */
window.STLOOK = {
 // the day moves on as the player travels: Cairo morning, Tanta afternoon, Alexandria sunset, Aswan night
 cities: [
  {id:'cairo', sky:['#1f7fe8','#7cc4ff','#ffe9c4'], haze:'#ffe6c2', sun:'#fff2cf', far:['#7fa2de','#a6c0ee'], light:'#fff0d2', shadow:'rgba(16,26,74,.42)', water:['#1a7fc4','#8fd6f2'], night:false},
  {id:'tanta', sky:['#2e86d6','#9fd3ee','#ffe0a0'], haze:'#ffdca0', sun:'#ffe7a8', far:['#c79f6e','#e0c08e'], light:'#ffdc9a', shadow:'rgba(16,26,74,.42)', water:['#1a7fc4','#8fd6f2'], night:false},
  {id:'alex', sky:['#3b2f86','#e0628a','#ffb45e'], haze:'#f7a56e', sun:'#ffc37a', far:['#5d2f78','#a4517a'], light:'#ff9d5c', shadow:'rgba(42,15,74,.40)', water:['#2a5fae','#ff9f73'], night:false},
  {id:'aswan', sky:['#050a2c','#14246a','#3d4aa6'], haze:'#27307a', sun:'#e8ecff', far:['#141b52','#1f2a6e'], light:'#b9c6ff', shadow:'rgba(5,8,36,.30)', water:['#0d1b5e','#3a4fb0'], night:true}
 ],
 // street colours
 road:{asphalt:['#6a7089','#787f9a'], dash:'#f4f6ff', edge:'#FFCC33', curb:['#f2f2f2','#1d1d1d'], walk:['#e2d7c2','#dbcfb9','#d9bfa6']},
 // answer lanes (left, middle, right) and feedback colours
 lanes:['#2E5BFF','#A855F7','#FF7A1A'], good:'#22C77F', bad:'#FF3B5C', coin:'#FFD23F',
 // the runner: same kid in every mode. Hoodie colour follows the shop look; the face may be the player's own photo.
 hero:{skin:'#c98f63', hair:'#3a2416', pants:'#2a3252', shoe:'#f8fafc', sole:'#FF3B5C', pack:'#FFB020', packDark:'#E8870C', phones:'#22C77F', hijab:'#f3e7d6',
  hoodie:{blue:'#2E5BFF', red:'#E23B4E', green:'#14A35F', black:'#262B3D', pink:'#E84393', gold:'#E0A800'}},
 // vehicles
 cars:['#3b82f6','#ef4444','#8b5cf6','#06b6d4','#f59e0b','#10b981','#ec4899','#f97316'], glass:'#1c2a40', tyre:'#14161c',
 // where the player's choices live on the phone (never sent anywhere): look kind in the saved state as "avatar" ('b' boy, 'g' girl, 'h' hijab), photo as a data URL under this key
 faceKey:'st2_face',
 // feel: one set of timings so every mode moves the same way
 feel:{hitFreezeMs:160, answerSlowMs:320, shakeHit:.6, popMs:180, ease:'cubic-bezier(.2,1.3,.4,1)'},
 // rules of thumb for 2D canvases: draw at the phone's pixel ratio (cap 2), soft blob or flattened shape shadow under everything that touches the ground,
 // sky = 3-stop gradient + sun or moon with a halo + two far silhouette layers in the "far" colours, text in Lalezar (Arabic) or Lilita One (English)
 canvasScale: () => Math.min(2, window.devicePixelRatio || 1)
};
