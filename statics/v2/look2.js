/* look2.js: the new look and feel of the statics runner.
   It is evaluated inside the game's scope by lookLoad() in index.html (only when the look flag is on),
   so it can wrap the game's own 3D functions. Everything here is original procedural art: no image files, no copied characters. */
(()=>{
const LK = window.__look = {ver:1, err:''};
let T = null;
const hx = c => new T.Color(c);
const lerp = (a,b,k) => a+(b-a)*k, clamp01 = v => Math.max(0, Math.min(1, v));

/* ---------- per city look: the day moves on as you travel (morning, afternoon, sunset, night) ---------- */
const CITYLOOK = [
 { // Cairo: fresh morning on the Nile
  sky:['#1f7fe8','#7cc4ff','#ffe9c4'], fog:'#ffe6c2', fogN:38, fogF:118, sunDir:[.3,.62,-.72], shDir:[.36,.8,.42], sunCol:'#fff2cf', glow:1, sunSize:1,
  hemi:['#cfe8ff','#b99a78',.95], sun:['#fff0d2',1.6], exp:1.0, sat:1.16, con:.22, tint:'#fffaf2', rim:['#ffe2b0',.55], shadow:.42 },
 { // Tanta: golden afternoon
  sky:['#2e86d6','#9fd3ee','#ffe0a0'], fog:'#ffdca0', fogN:36, fogF:112, sunDir:[-.17,.4,-.9], shDir:[-.32,.85,-.38], sunCol:'#ffe7a8', glow:1.2, sunSize:1.1,
  hemi:['#e6f1ff','#c79a62',.9], sun:['#ffdc9a',1.7], exp:1.0, sat:1.18, con:.24, tint:'#fff6e4', rim:['#ffd58a',.6], shadow:.42 },
 { // Alexandria: sunset over the sea
  sky:['#3b2f86','#e0628a','#ffb45e'], fog:'#f7a56e', fogN:34, fogF:110, sunDir:[.13,.125,-.98], shDir:[.34,.36,-.87], sunCol:'#ffc37a', glow:1.9, sunSize:1.5,
  hemi:['#c9b6ff','#a8644e',.85], sun:['#ff9d5c',1.75], exp:1.02, sat:1.2, con:.26, tint:'#fff1ea', rim:['#ffb070',.85], shadow:.4 },
 { // Aswan: a clear night, big moon
  sky:['#050a2c','#14246a','#3d4aa6'], fog:'#27307a', fogN:30, fogF:112, sunDir:[-.15,.36,-.92], shDir:[-.4,.7,-.6], sunCol:'#e8ecff', glow:.9, sunSize:1.25, moon:1,
  hemi:['#8ea2ff','#3a3560',1.05], sun:['#b9c6ff',.95], exp:1.08, sat:1.14, con:.2, tint:'#eef0ff', rim:['#7fe7ff',.95], shadow:.3 }
];
LK.CITYLOOK = CITYLOOK;

/* ---------- shaders: curved world + colour grade, added to every built-in material ---------- */
function lkUniforms(m, sh){
 sh.uniforms.lkBend = (m.isMeshDepthMaterial || m.isMeshDistanceMaterial || (m.userData && m.userData.noBend)) ? LK.noBend : LK.bend;
 sh.uniforms.lkGrade = LK.grade; sh.uniforms.lkTint = LK.tint;
}
const BEND_PARS = 'uniform vec4 lkBend;\nvec4 lkBendPos(vec4 mv){ float d = max(0.0, -mv.z - lkBend.z); float d2 = d*d; mv.y -= d2*lkBend.y; mv.x += d2*lkBend.x; return mv; }\n';
const BEND_APPLY = 'mvPosition = lkBendPos(mvPosition);\n\tgl_Position = projectionMatrix * mvPosition;';
function lkShaders(){
 T = G3.T; const SC = T.ShaderChunk; if(SC.__lk) return; SC.__lk = 1;
 LK.bend = {value:new T.Vector4(0, .00045, 5, 0)}; LK.noBend = {value:new T.Vector4(0,0,0,0)};
 LK.grade = {value:new T.Vector4(1, 1.15, .22, 0)}; LK.tint = {value:new T.Color(1,1,1)};
 SC.clipping_planes_pars_vertex += '\n' + BEND_PARS;
 SC.project_vertex = SC.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;', BEND_APPLY);
 T.ShaderLib.sprite.vertexShader = T.ShaderLib.sprite.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', BEND_APPLY);
 // one grade for everything: bright mid-tones, soft shoulder, a little more colour and contrast (no extra pass)
 SC.tonemapping_pars_fragment = SC.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  'uniform vec4 lkGrade; uniform vec3 lkTint;\nvec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure * lkGrade.x; color *= lkTint; color = 1.0 - exp(-color * 1.5); float l = dot(color, vec3(0.2126, 0.7152, 0.0722)); color = mix(vec3(l), color, lkGrade.y); color = mix(color, color*color*(3.0-2.0*color), lkGrade.z); return clamp(color, 0.0, 1.0); }');
 T.Material.prototype.onBeforeCompile = function(sh){ lkUniforms(this, sh); };
}
// characters keep their soft rim of light, now on top of the curved world
rimify = function(m){
 m.onBeforeCompile = sh => { lkUniforms(m, sh); sh.uniforms.rimC = G3.rimC; sh.uniforms.rimS = G3.rimS;
  sh.fragmentShader = 'uniform vec3 rimC; uniform float rimS;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += rimC * rimS * pow(1.0 - saturate(dot(normalize(geometryNormal), normalize(geometryViewDir))), 2.6);\n#include <opaque_fragment>'); };
 m.customProgramCacheKey = ()=>'rim2'; return m;
};

/* ---------- canvas helpers ---------- */
function cvTex(w, h, draw, o){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if(o && o.repeat){ t.wrapS = t.wrapT = T.RepeatWrapping; } return t; }
const rng = seed => { let s = seed>>>0; return () => { s = (s*1664525 + 1013904223)>>>0; return s/4294967296; }; };

/* ---------- sky: gradient dome with a soft sun or a crisp moon, painted clouds, hazy far city ---------- */
function lkSky(){
 const m = new T.ShaderMaterial({side:T.BackSide, depthWrite:false, fog:false,
  uniforms:{top:{value:hx('#1f7fe8')}, mid:{value:hx('#7cc4ff')}, bot:{value:hx('#ffe9c4')}, sunDir:{value:new T.Vector3(.4,.5,-.75).normalize()}, sunCol:{value:hx('#fff2cf')}, glow:{value:1}, size:{value:1}, moon:{value:0}},
  vertexShader:'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float glow; uniform float size; uniform float moon; varying vec3 vP;
   void main(){ vec3 d = normalize(vP); float h = d.y;
    vec3 c = mix(mid, top, smoothstep(.02,.62,h)); c = mix(bot, c, smoothstep(-.06,.2,h));
    float s = max(0., dot(d, sunDir)); float a = acos(min(1., s));
    float disc = 1. - smoothstep(.034*size, .04*size + .012*(1.-moon), a);
    float halo = exp(-a*7.)*.55 + exp(-a*2.2)*.22;
    c += sunCol*halo*glow*(1.-moon*.45);
    vec3 face = sunCol*(1.25 - moon*.2);
    if(moon > .5){ float cr = smoothstep(.0, .05, length(d - normalize(sunDir + vec3(.012,.008,0.))) ); face *= mix(.86, 1., cr); }
    c = mix(c, face, disc);
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
   }`});
 G3.sky.material = m; G3.sunDisc.material.visible = false; if(G3.sunGlow) G3.sunGlow.material.visible = false;
 G3.skyline.visible = false;
}

/* ---------- merged low-poly builder: many coloured parts, one mesh, one draw call ---------- */
function Mk(){ this.pos = []; this.nor = []; this.col = []; this.idx = []; }
const GEO = {};
const geoBox = () => GEO.box || (GEO.box = new T.BoxGeometry(1,1,1));
const geoCyl = n => GEO['c'+n] || (GEO['c'+n] = new T.CylinderGeometry(1,1,1,n));
const geoSph = (a,b) => GEO['s'+a+'_'+b] || (GEO['s'+a+'_'+b] = new T.SphereGeometry(1,a,b));
const geoCone = n => GEO['k'+n] || (GEO['k'+n] = new T.ConeGeometry(1,1,n));
const _m4 = () => LK._m4 || (LK._m4 = new T.Matrix4()), _e = () => LK._e || (LK._e = new T.Euler()), _q = () => LK._q || (LK._q = new T.Quaternion()), _v = () => LK._v || (LK._v = new T.Vector3()), _v2 = () => LK._v2 || (LK._v2 = new T.Vector3()), _c = () => LK._c || (LK._c = new T.Color()), _n3 = () => LK._n3 || (LK._n3 = new T.Matrix3());
Mk.prototype.add = function(geo, col, m4){
 const p = geo.attributes.position, n = geo.attributes.normal, base = this.pos.length/3, v = _v(), nm = _n3().getNormalMatrix(m4), c = Array.isArray(col) ? _c().setRGB(col[0], col[1], col[2], T.LinearSRGBColorSpace) : _c().set(col);
 for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(m4); this.pos.push(v.x,v.y,v.z); v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize(); this.nor.push(v.x,v.y,v.z); this.col.push(c.r,c.g,c.b); }
 if(geo.index){ const ix = geo.index; for(let i=0;i<ix.count;i++) this.idx.push(base+ix.getX(i)); } else for(let i=0;i<p.count;i++) this.idx.push(base+i);
 return this;
};
Mk.prototype.at = function(geo, col, x,y,z, sx,sy,sz, rx,ry,rz){ const m = _m4().compose(_v2().set(x,y,z), _q().setFromEuler(_e().set(rx||0,ry||0,rz||0)), new T.Vector3(sx,sy,sz)); return this.add(geo, col, m); };
Mk.prototype.box = function(w,h,d,col,x,y,z,rx,ry,rz){ return this.at(geoBox(), col, x,y,z, w,h,d, rx,ry,rz); };
Mk.prototype.cyl = function(r,h,col,x,y,z,rx,ry,rz,n,r2){ return this.at(geoCyl(n||12), col, x,y,z, r,h,r2||r, rx,ry,rz); };
Mk.prototype.sph = function(rx_,ry_,rz_,col,x,y,z,a,b){ return this.at(geoSph(a||10,b||8), col, x,y,z, rx_,ry_,rz_); };
Mk.prototype.cone = function(r,h,col,x,y,z,rx,ry,rz,n){ return this.at(geoCone(n||10), col, x,y,z, r,h,r, rx,ry,rz); };
// a side profile (z forward is negative, y up) pushed out across the width, with soft edges: car bodies, cabins, roofs
Mk.prototype.prof = function(pts, width, bevel, col, x, y, z){
 const sh = new T.Shape(); pts.forEach((q,i)=> i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); sh.closePath();
 const b = bevel||0, g = new T.ExtrudeGeometry(sh, {depth:Math.max(.01, width-2*b), bevelEnabled:b>0, bevelSize:b, bevelThickness:b, bevelSegments:2, steps:1, curveSegments:4});
 g.translate(0, 0, -(width-2*b)/2); g.rotateY(-Math.PI/2);
 this.add(g, col, _m4().makeTranslation(x||0, y||0, z||0)); g.dispose(); return this;
};
// darker near the ground, lighter up high: a free hint of ambient shadow
Mk.prototype.ao = function(y0, y1, lo, hi){ for(let i=0;i<this.pos.length/3;i++){ const k = lerp(lo, hi, clamp01((this.pos[i*3+1]-y0)/(y1-y0))); this.col[i*3] *= k; this.col[i*3+1] *= k; this.col[i*3+2] *= k; } return this; };
Mk.prototype.geo = function(){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos,3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor,3)); g.setAttribute('color', new T.Float32BufferAttribute(this.col,3)); g.setIndex(this.idx); g.userData.keep = true; g.computeBoundingSphere(); return g; };
LK.Mk = Mk;
const vMat = () => LK.vmat || (LK.vmat = new T.MeshLambertMaterial({vertexColors:true}));
const vShiny = () => LK.vshiny || (LK.vshiny = new T.MeshPhongMaterial({vertexColors:true, shininess:55, specular:0x2a2f3a}));
const vGlow = () => LK.vglow || (LK.vglow = new T.MeshBasicMaterial({vertexColors:true}));
const vRim = () => LK.vrim || (LK.vrim = rimify(new T.MeshLambertMaterial({vertexColors:true})));

/* ---------- sun shadows without a shadow map: every caster is drawn once more, flattened onto the ground along the sun's direction.
   The stencil keeps overlapping shadows from adding up. Works the same on every phone and costs one tiny draw per caster. ---------- */
function lkShadowMat(){
 if(LK.shMat) return LK.shMat;
 LK.shL = {value:new T.Vector3(.3,.6,-.7)}; LK.shOp = {value:.3}; LK.shCol = {value:hx('#0b1240')}; LK.shFog = {value:new T.Vector2(40,120)};
 const m = new T.ShaderMaterial({transparent:true, depthWrite:false, fog:false,
  uniforms:{lkBend:LK.bend, lkL:LK.shL, lkOp:LK.shOp, lkCol:LK.shCol, lkFog:LK.shFog, lkWalk:{value:LW*1.5+.3}},
  vertexShader:BEND_PARS + `uniform vec3 lkL; uniform vec2 lkFog; uniform float lkWalk; varying float vF;
   void main(){
    #ifdef USE_INSTANCING
     vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.);
    #else
     vec4 wp = modelMatrix * vec4(position, 1.);
    #endif
    float h = max(0., wp.y - .03); wp.xz -= lkL.xz * (h / max(.12, lkL.y));
    wp.y = abs(wp.x) > lkWalk ? .135 : .03;
    vec4 mv = viewMatrix * wp; vF = 1. - smoothstep(lkFog.x, lkFog.y, -mv.z);
    mv = lkBendPos(mv); gl_Position = projectionMatrix * mv; }`,
  fragmentShader:'uniform vec3 lkCol; uniform float lkOp; varying float vF; void main(){ gl_FragColor = vec4(lkCol, lkOp*vF); }'});
 m.stencilWrite = true; m.stencilFunc = T.NotEqualStencilFunc; m.stencilRef = 1; m.stencilZPass = T.ReplaceStencilOp; m.stencilFail = T.KeepStencilOp; m.stencilZFail = T.KeepStencilOp;
 m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
 return LK.shMat = m;
}
// give a mesh (or every mesh under a group) a ground shadow
function lkCast(o){
 const one = m => { if(!m.isMesh || m.userData.lkSh || m.userData.noSh || !m.geometry) return; const mat = m.material; if(Array.isArray(mat) || mat.transparent || mat.isSpriteMaterial) return;
  const sh = m.isInstancedMesh ? new T.InstancedMesh(m.geometry, lkShadowMat(), m.instanceMatrix.count) : new T.Mesh(m.geometry, lkShadowMat());
  if(m.isInstancedMesh){ sh.instanceMatrix = m.instanceMatrix; sh.userData.src = m; }
  sh.frustumCulled = false; sh.renderOrder = 2; sh.userData.lkSh = true; sh.userData.noSh = true; sh.matrixAutoUpdate = false; m.userData.lkSh = sh; m.add(sh); };
 const list = []; o.traverse(m=>list.push(m)); list.forEach(one); return o;
}
LK.cast = lkCast;

/* ---------- ground textures ---------- */
function lkRoadTex(night){
 return cvTex(512, 1024, (g,W,H)=>{ const r = rng(7);
  const bg = g.createLinearGradient(0,0,W,0); bg.addColorStop(0,'#6a7089'); bg.addColorStop(.5,'#787f9a'); bg.addColorStop(1,'#6a7089'); g.fillStyle = bg; g.fillRect(0,0,W,H);
  // tyre wear down each lane
  [1,3,5].forEach(k=>{ const cx = k*W/6; [-1,1].forEach(s=>{ const x = cx + s*W/17, wr = g.createLinearGradient(x-16,0,x+16,0); wr.addColorStop(0,'rgba(20,22,34,0)'); wr.addColorStop(.5,'rgba(20,22,34,.2)'); wr.addColorStop(1,'rgba(20,22,34,0)'); g.fillStyle = wr; g.fillRect(x-16,0,32,H); }); });
  // grain
  for(let k=0;k<5200;k++){ const v = r()>.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${.025+r()*.05})`; g.fillRect(r()*W, r()*H, 2, 2); }
  // repaired patches and thin cracks
  for(let k=0;k<5;k++){ g.fillStyle = `rgba(22,24,36,${.16+r()*.12})`; const w = 30+r()*70, h = 40+r()*110; g.fillRect(r()*(W-w), r()*(H-h), w, h); }
  g.strokeStyle = 'rgba(16,18,28,.28)'; g.lineWidth = 2; for(let k=0;k<3;k++){ let x = r()*W, y = r()*H; g.beginPath(); g.moveTo(x,y); for(let j=0;j<6;j++){ x += (r()-.5)*46; y += 14+r()*30; g.lineTo(x,y); } g.stroke(); }
  // a manhole cover
  { const cx = W*.5, cy = H*.78, rr = 24; g.fillStyle = '#2b2f3f'; g.beginPath(); g.arc(cx,cy,rr,0,7); g.fill(); g.strokeStyle = '#646b85'; g.lineWidth = 3; g.stroke(); g.lineWidth = 2; for(let a=0;a<6;a++){ g.beginPath(); g.moveTo(cx+Math.cos(a)*6, cy+Math.sin(a)*6); g.lineTo(cx+Math.cos(a)*(rr-4), cy+Math.sin(a)*(rr-4)); g.stroke(); } }
  // lane dashes with a soft glow, slightly worn
  g.shadowColor = 'rgba(255,255,255,.55)'; g.shadowBlur = 8; g.fillStyle = '#f4f6ff';
  [W/3, 2*W/3].forEach(x=>{ [.04, .54].forEach(y0=>{ g.fillRect(x-6, H*y0, 12, H*.2); }); });
  g.shadowBlur = 0; g.globalCompositeOperation = 'destination-out'; g.globalCompositeOperation = 'source-over';
  // yellow edge lines
  g.shadowColor = 'rgba(255,205,60,.6)'; g.shadowBlur = 8; g.fillStyle = '#FFCC33'; [12, W-22].forEach(x=>g.fillRect(x, 0, 10, H)); g.shadowBlur = 0;
  // painted arrow in the middle lane
  { const cx = W/2, y = H*.34; g.fillStyle = 'rgba(244,246,255,.82)'; g.beginPath(); g.moveTo(cx, y-64); g.lineTo(cx+24, y-24); g.lineTo(cx+9, y-24); g.lineTo(cx+9, y+40); g.lineTo(cx-9, y+40); g.lineTo(cx-9, y-24); g.lineTo(cx-24, y-24); g.closePath(); g.fill(); }
 }, {repeat:1});
}
function lkWalkTex(){
 return cvTex(256, 256, (g,W,H)=>{ const r = rng(11), n = 8, s2 = W/n; g.fillStyle = '#d8ccb8'; g.fillRect(0,0,W,H);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const k = (x + (y%2)*.5); const col = ((x+y*3)%7===0) ? '#d9bfa6' : ((x*5+y)%5===0 ? '#ece3d2' : (r()>.5 ? '#e2d7c2' : '#dbcfb9')); g.fillStyle = col; const ox = (y%2)*s2*.5; g.fillRect(((x*s2+ox)%W)+1, y*s2+1, s2-2, s2-2); if(x*s2+ox+s2 > W) g.fillRect(((x*s2+ox)%W)-W+1, y*s2+1, s2-2, s2-2);
   g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(((x*s2+ox)%W)+2, y*s2+2, s2-5, 2); }
  for(let k=0;k<700;k++){ g.fillStyle = r()>.5 ? 'rgba(255,255,255,.07)' : 'rgba(60,50,40,.07)'; g.fillRect(r()*W, r()*H, 2, 2); }
 }, {repeat:1});
}

/* ---------- buildings: painted fronts (wall colour is applied only to the wall, so glass, shutters and laundry keep their own colours),
   plus one merged 3D kit per building: striped awning, balconies, AC units, roof tank, dishes ---------- */
function lkPaint(W, H, wallFn, accFn){
 const wc = document.createElement('canvas'); wc.width = W; wc.height = H; const wg = wc.getContext('2d');
 const ac = document.createElement('canvas'); ac.width = W; ac.height = H; const ag = ac.getContext('2d');
 wallFn(wg, ag); if(accFn) accFn(ag, wg);
 const a = ag.getImageData(0,0,W,H).data; wg.drawImage(ac, 0, 0); const im = wg.getImageData(0,0,W,H), d = im.data;
 for(let i=3;i<d.length;i+=4) d[i] = a[i] > 110 ? 128 : 255; // alpha 255 = wall (takes the building's colour), 128 = detail (keeps its own colour)
 wg.putImageData(im, 0, 0);
 const t = new T.CanvasTexture(wc); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = false; return t;
}
const rr2 = (g,x,y,w,h,r) => { g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); };
const SHUT = ['#2f7f5f','#8a5a3a','#2a5caa','#3d7f86'];
function lkFacadeDay(fl, style, big){
 const W = big ? 512 : 256, H = W, k = W/512, r = rng(31+fl*7+style*13), fh = H/fl, bw = (W-32*k)/3;
 return lkPaint(W, H, (wg, ag)=>{
  wg.fillStyle = '#f5f5f7'; wg.fillRect(0,0,W,H);
  const gr = wg.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(1,'rgba(10,10,50,.13)'); wg.fillStyle = gr; wg.fillRect(0,0,W,H);
  for(let i=0;i<900;i++){ wg.fillStyle = r()>.5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,40,.035)'; wg.fillRect(r()*W, r()*H, 3*k, 3*k); }
  // corner quoins and floor bands
  wg.fillStyle = 'rgba(0,0,40,.07)'; wg.fillRect(0,0,10*k,H); wg.fillRect(W-10*k,0,10*k,H);
  for(let f=0;f<fl;f++){ const y0 = f*fh; wg.fillStyle = 'rgba(0,0,40,.12)'; wg.fillRect(0, y0+fh-4*k, W, 4*k); wg.fillStyle = 'rgba(255,255,255,.5)'; wg.fillRect(0, y0+fh-7*k, W, 3*k); }
  // cornice
  ag.fillStyle = '#fbf6ea'; ag.fillRect(0,0,W,12*k); ag.fillStyle = '#d9cfbc'; ag.fillRect(0,12*k,W,3*k);
  const win = (x, y, w, h, door) => { const sc = SHUT[Math.floor(r()*SHUT.length + style) % SHUT.length], sw = w*.2;
   wg.fillStyle = 'rgba(0,0,40,.16)'; wg.fillRect(x-sw-3*k, y+h, w+2*sw+6*k, 7*k); // shadow under the sill
   ag.fillStyle = '#fdfbf4'; ag.fillRect(x-5*k, y-5*k, w+10*k, h+10*k);
   const gl = ag.createLinearGradient(x, y, x+w, y+h); gl.addColorStop(0, door ? '#7fbfe8' : '#a8e0ff'); gl.addColorStop(1, door ? '#2f6fb0' : '#3f8fdc'); ag.fillStyle = gl; ag.fillRect(x, y, w, h);
   if(r()>.45){ ag.fillStyle = ['#ffdf8a','#ff9fb8','#b9f0c8','#ffffff'][Math.floor(r()*4)]; ag.globalAlpha = .55; ag.fillRect(x, y, w*.34, h); ag.globalAlpha = 1; } // a curtain
   ag.fillStyle = 'rgba(255,255,255,.5)'; ag.beginPath(); ag.moveTo(x+w*.12, y+h*.92); ag.lineTo(x+w*.5, y+h*.06); ag.lineTo(x+w*.66, y+h*.06); ag.lineTo(x+w*.28, y+h*.92); ag.fill();
   ag.fillStyle = '#fdfbf4'; ag.fillRect(x+w/2-2*k, y, 4*k, h); if(!door) ag.fillRect(x, y+h*.45, w, 4*k);
   [x-sw-2*k, x+w+2*k].forEach(sx=>{ ag.fillStyle = sc; ag.fillRect(sx, y-3*k, sw, h+6*k); ag.fillStyle = 'rgba(0,0,0,.18)'; for(let yy=y+2*k; yy<y+h; yy+=7*k) ag.fillRect(sx+2*k, yy, sw-4*k, 2*k); });
   ag.fillStyle = '#efe9da'; ag.fillRect(x-sw-6*k, y+h+2*k, w+2*sw+12*k, 6*k); };
  for(let f=0;f<fl-1;f++){ const y0 = f*fh + 6*k;
   [0,2].forEach(b=>{ const bx = 16*k + b*bw; win(bx+bw*.3, y0+fh*.2, bw*.4, fh*.5, false);
    if(r()>.55){ const ax = bx+bw*.28, ay = y0+fh*.8; wg.fillStyle = 'rgba(0,0,40,.16)'; wg.fillRect(ax+3*k, ay+3*k, bw*.3, fh*.14); ag.fillStyle = '#eef1f4'; ag.fillRect(ax, ay, bw*.3, fh*.13); ag.fillStyle = '#b9c2cc'; for(let i=0;i<4;i++) ag.fillRect(ax+4*k, ay+3*k+i*fh*.03, bw*.3-8*k, 2*k); } });
   win(16*k + bw + bw*.3, y0+fh*.12, bw*.4, fh*.74, true); }
  // street level: a shop with a glass front, a door and a coloured board for its sign
  { const y0 = (fl-1)*fh, board = ['#1f2a44','#7a2f3f','#1f5a4a','#3a2f6a'][(style+fl)%4];
   ag.fillStyle = board; ag.fillRect(12*k, y0+fh*.06, W-24*k, fh*.2);
   const gl = ag.createLinearGradient(0, y0+fh*.28, 0, y0+fh); gl.addColorStop(0,'#9fdcf2'); gl.addColorStop(.5,'#4fa7c9'); gl.addColorStop(1,'#2b6f90'); ag.fillStyle = gl; ag.fillRect(16*k, y0+fh*.3, W-32*k, fh*.7);
   ag.fillStyle = 'rgba(255,255,255,.35)'; for(let i=0;i<3;i++){ const x = 40*k + i*150*k; ag.beginPath(); ag.moveTo(x, y0+fh); ag.lineTo(x+50*k, y0+fh*.3); ag.lineTo(x+78*k, y0+fh*.3); ag.lineTo(x+28*k, y0+fh); ag.fill(); }
   // goods on a shelf
   for(let i=0;i<9;i++){ ag.fillStyle = ['#ffcf4d','#ff6b6b','#5fd38d','#ffffff','#ff9f43'][i%5]; const x = 34*k + i*50*k + r()*10*k, h = (14+r()*18)*k; rr2(ag, x, y0+fh*.78-h, 22*k, h, 4*k); ag.fill(); }
   ag.fillStyle = '#16323f'; ag.fillRect(16*k, y0+fh*.78, W-32*k, 4*k);
   // door
   ag.fillStyle = '#fdfbf4'; ag.fillRect(W/2-34*k, y0+fh*.34, 68*k, fh*.66); const dg = ag.createLinearGradient(0, y0+fh*.36, 0, y0+fh); dg.addColorStop(0,'#2b4a66'); dg.addColorStop(1,'#16283a'); ag.fillStyle = dg; ag.fillRect(W/2-29*k, y0+fh*.37, 58*k, fh*.63); ag.fillStyle = '#ffd23f'; ag.fillRect(W/2+16*k, y0+fh*.66, 6*k, 14*k);
   [16*k, W/3, 2*W/3, W-16*k].forEach(x=>{ ag.fillStyle = '#fdfbf4'; ag.fillRect(x-3*k, y0+fh*.3, 6*k, fh*.7); });
   wg.fillStyle = 'rgba(0,0,40,.2)'; wg.fillRect(0, H-6*k, W, 6*k); }
 });
}
function lkFacadeNight(fl, style){
 const W = 256, H = 256, r = rng(31+fl*7+style*13+900), fh = H/fl, bw = (W-16)/3;
 return cvTex(W, H, (g)=>{ g.fillStyle = '#000'; g.fillRect(0,0,W,H);
  for(let f=0;f<fl-1;f++){ const y0 = f*fh + 3; [0,1,2].forEach(b=>{ if(r() < .42) return; const bx = 8 + b*bw, door = b===1, x = bx+bw*.3, y = y0+fh*(door ? .12 : .2), w = bw*.4, h = fh*(door ? .74 : .5);
   const c = r() > .8 ? ['#8fc7ff','#bfe0ff'] : ['#ffe2a0','#ffb85a']; const gr = g.createLinearGradient(0,y,0,y+h); gr.addColorStop(0,c[0]); gr.addColorStop(1,c[1]); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = '#000'; g.fillRect(x+w/2-1, y, 2, h); }); }
  const y0 = (fl-1)*fh, gr = g.createLinearGradient(0,y0+fh*.3,0,H); gr.addColorStop(0,'#fff0c0'); gr.addColorStop(1,'#ff9a4d'); g.fillStyle = gr; g.fillRect(8, y0+fh*.3, W-16, fh*.7);
  g.fillStyle = '#3a2a55'; g.fillRect(6, y0+fh*.06, W-12, fh*.2); });
}
function lkNubianDay(){
 const W = 512, H = 256, r = rng(77);
 return lkPaint(W, H, (wg, ag)=>{
  wg.fillStyle = '#f6f4ee'; wg.fillRect(0,0,W,H); const gr = wg.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(1,'rgba(20,10,40,.14)'); wg.fillStyle = gr; wg.fillRect(0,0,W,H);
  for(let i=0;i<500;i++){ wg.fillStyle = r()>.5 ? 'rgba(255,255,255,.12)' : 'rgba(40,20,0,.04)'; wg.fillRect(r()*W, r()*H, 3, 3); }
  // painted band of triangles under the roof line
  ag.fillStyle = '#fffdf6'; ag.fillRect(0,0,W,34); ag.fillStyle = '#2E5BFF'; for(let x=0;x<W;x+=32){ ag.beginPath(); ag.moveTo(x,34); ag.lineTo(x+16,6); ag.lineTo(x+32,34); ag.fill(); } ag.fillStyle = '#E2725B'; ag.fillRect(0,36,W,6); ag.fillStyle = '#F2C14E'; ag.fillRect(0,44,W,4);
  // arched doors with a white outline, little shuttered windows, hand-painted motifs
  const door = (cx, col) => { const dw = 62, top = 118; ag.fillStyle = '#fffdf6'; ag.beginPath(); ag.moveTo(cx-dw/2-9, H); ag.lineTo(cx-dw/2-9, top+dw/2); ag.arc(cx, top+dw/2, dw/2+9, Math.PI, 0); ag.lineTo(cx+dw/2+9, H); ag.fill();
   ag.fillStyle = col; ag.beginPath(); ag.moveTo(cx-dw/2, H); ag.lineTo(cx-dw/2, top+dw/2); ag.arc(cx, top+dw/2, dw/2, Math.PI, 0); ag.lineTo(cx+dw/2, H); ag.fill(); ag.fillStyle = 'rgba(0,0,0,.22)'; ag.fillRect(cx-1.5, top+8, 3, H-top); ag.fillStyle = '#F2C14E'; ag.beginPath(); ag.arc(cx+12, 196, 4, 0, 7); ag.fill(); };
  door(W*.28, '#1f6f9f'); door(W*.78, '#8a4a2a');
  const win = (x) => { ag.fillStyle = '#fffdf6'; ag.fillRect(x-6, 96, 60, 66); ag.fillStyle = '#16405c'; ag.fillRect(x, 102, 48, 54); ag.fillStyle = '#2E9FD9'; ag.fillRect(x, 102, 22, 54); ag.fillStyle = '#fffdf6'; ag.fillRect(x+22, 102, 4, 54); };
  win(W*.5); win(W*.04);
  const sun = (cx, cy, col) => { ag.fillStyle = col; ag.beginPath(); ag.arc(cx, cy, 13, 0, 7); ag.fill(); for(let a=0;a<8;a++){ ag.save(); ag.translate(cx, cy); ag.rotate(a*Math.PI/4); ag.fillRect(-2, 17, 4, 10); ag.restore(); } };
  sun(W*.64, 84, '#E2725B'); sun(W*.16, 200, '#F2C14E');
  ag.fillStyle = '#2f8f5f'; [W*.92, W*.42].forEach(x=>{ ag.fillRect(x-2, 190, 4, 50); for(let a=0;a<5;a++){ ag.save(); ag.translate(x, 190); ag.rotate(-1.1 + a*.55); ag.beginPath(); ag.ellipse(0, -16, 5, 18, 0, 0, 7); ag.fill(); ag.restore(); } });
  wg.fillStyle = 'rgba(60,30,10,.25)'; wg.fillRect(0, H-16, W, 16);
 });
}
function lkNubianNight(){ const W = 256, H = 128; return cvTex(W, H, g=>{ g.fillStyle = '#000'; g.fillRect(0,0,W,H); const d = (cx)=>{ const gr = g.createLinearGradient(0,60,0,H); gr.addColorStop(0,'#ffe2a0'); gr.addColorStop(1,'#ff9a4d'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx-15,H); g.lineTo(cx-15,75); g.arc(cx,75,15,Math.PI,0); g.lineTo(cx+15,H); g.fill(); }; d(W*.28); if(true){ g.fillStyle = '#ffd98a'; g.fillRect(W*.5, 51, 24, 27); } }); }
// the wall colour tints only the wall
function lkWallMat(m){ m.onBeforeCompile = sh => { lkUniforms(m, sh); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n\tvec4 lkTx = texture2D( map, vMapUv );\n\tdiffuseColor.rgb = lkTx.rgb * mix( vec3( 1.0 ), diffuseColor.rgb, smoothstep( 0.6, 0.9, lkTx.a ) );\n#endif'); }; m.customProgramCacheKey = ()=>'wall2'; m.needsUpdate = true; return m; }
// 3D kit for one building on the right side of the street (mirrored for the left). fl floors of 3.2; nub = small Nubian house (kit sits on the roof line)
function lkKit(fl, style, awnCol, nub){
 const k = new Mk(), L = BL-1.4, x0 = XB, cream = '#efe6d4', iron = '#3d4250', white = '#f6f6f2';
 if(nub){ // parapet with stepped corners and a dome
  k.box(7.1,.35,.25, cream, x0+3.5, .17, -L/2+.12).box(7.1,.35,.25, cream, x0+3.5, .17, L/2-.12).box(.25,.35,L, cream, x0+.12, .17, 0).box(.25,.35,L, cream, x0+6.9, .17, 0);
  [[-1,-1],[-1,1]].forEach(([a,b])=>k.box(.5,.7,.5, white, x0+.25, .35, b*(L/2-.25)));
  if(style%2===0) k.at(geoSph(14,8), white, x0+3.4, -.05, 0, 2.3, 2.0, 2.3).box(.08,.6,.08, '#F2C14E', x0+3.4, 2.1, 0);
  // a striped cloth awning over the door
  for(let i=0;i<4;i++) k.box(1.3,.08,1.0, i%2 ? white : awnCol, x0-.55, -2.0 - (0), -1.5+i*1.0, 0,0,.3);
  return k.geo(); }
 const h = fl*3.2;
 // striped awning along the shop
 { const n = 8, sl = (L-1.2)/n; for(let i=0;i<n;i++) k.box(1.45,.1,sl, i%2 ? white : awnCol, x0-.58, 2.78, -(L-1.2)/2 + sl*(i+.5), 0,0,.36); k.box(.1,.34,L-1.2, awnCol, x0-1.24, 2.42, 0); }
 // balconies in the middle bay, some with laundry
 const r = rng(fl*17+style*5);
 for(let f=1;f<fl;f++){ const y = (fl-f)*3.2 - 3.2 + .62 + 0; const by = h - f*3.2 + .1; 
  k.box(1.0,.14,3.0, cream, x0-.5, by, 0); k.box(.06,.75,3.0, iron, x0-.97, by+.45, 0); k.box(1.0,.06,.06, iron, x0-.5, by+.8, -1.47).box(1.0,.06,.06, iron, x0-.5, by+.8, 1.47).box(.06,.06,3.0, iron, x0-.97, by+.84, 0);
  for(let i=0;i<7;i++) k.box(.04,.7,.04, iron, x0-.97, by+.45, -1.4+i*.47);
  if(r()>.4){ const cols = ['#ff6b6b','#ffd23f','#4dabf7','#ffffff','#69db7c','#f783ac']; for(let i=0;i<4;i++){ const w = .34+r()*.25; k.box(.03, .5+r()*.25, w, cols[Math.floor(r()*cols.length)], x0-1.02, by+.42, -1.05+i*.7); } }
  // AC unit under a side window
  if(r()>.45){ const sz = r()>.5 ? -3.1 : 3.1; k.box(.4,.5,.8, white, x0-.2, by+.75, sz).box(.02,.36,.6, '#b9c2cc', x0-.41, by+.75, sz); } }
 // roof: parapet, tank on legs, satellite dishes, stair hut
 k.box(7.1,.5,.2, cream, x0+3.5, h+.25, -L/2+.1).box(7.1,.5,.2, cream, x0+3.5, h+.25, L/2-.1).box(.2,.5,L, cream, x0+.1, h+.25, 0);
 if(style%2===0){ k.cyl(.62,1.1,'#2f6fb5', x0+2.2, h+1.5, -2.2, 0,0,0, 12).cyl(.64,.08,'#1f4f85', x0+2.2, h+2.07, -2.2, 0,0,0, 12); [[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]].forEach(([a,b])=>k.box(.08,.95,.08, iron, x0+2.2+a, h+.47, -2.2+b)); }
 else { k.box(2.0,1.9,2.2, cream, x0+3.2, h+.95, -2.4).box(2.2,.12,2.4, '#c9bfa8', x0+3.2, h+1.95, -2.4).box(.05,1.3,.7, '#5a3d2a', x0+2.18, h+.7, -2.4); }
 const dish = (x, z, ry) => { k.box(.06,.8,.06, iron, x, h+.4, z); k.at(geoSph(10,6), '#e9edf2', x, h+.95, z, .5,.5,.14, .5, ry, 0); k.box(.03,.03,.4, iron, x, h+1.02, z, .5, ry, 0); };
 dish(x0+1.0, 2.6, -1.2); if(r()>.3) dish(x0+2.1, 1.2, -1.5); if(r()>.5) dish(x0+.9, -.2, -1.0);
 k.box(.04,1.8,.04, iron, x0+4.2, h+.9, 2.8).box(.9,.03,.03, iron, x0+4.2, h+1.6, 2.8).box(.6,.03,.03, iron, x0+4.2, h+1.3, 2.8);
 return k.geo();
}
function lkBuildings(){
 const big = !G3.low && !((navigator.hardwareConcurrency||8) <= 4 || (navigator.deviceMemory||8) <= 4);
 LK.fac = {}; [3,4,5].forEach(fl=>[0,1].forEach(st=>{ LK.fac[fl+'_'+st] = {day:lkFacadeDay(fl, st, big), night:lkFacadeNight(fl, st)}; }));
 LK.nub = {day:lkNubianDay(), night:lkNubianNight()};
 LK.kits = {};
 // box whose top face shows plain roof instead of windows
 const bg = new T.BoxGeometry(7, 1, BL-1.4); const uv = bg.attributes.uv; for(let i=8;i<12;i++) uv.setXY(i, .5, .995); bg.userData.keep = true; LK.bldGeo = bg;
 G3.bld.forEach(b=>{ b.body.geometry = bg; lkWallMat(b.mat); b.kit = new T.Mesh(new T.BufferGeometry(), vMat()); b.kit.frustumCulled = false; b.grp.add(b.kit); });
}
const _r3Bld = r3Bld;
r3Bld = function(b, i){
 _r3Bld(b, i); if(!LK.fac || !b.kit) return;
 const sd = b.sd, ci = G3.city||0, cs = CITY3[ci], style = Math.floor(hsh(i*13+sd*5)*2), awnCol = cs.awn[Math.floor(hsh(i*3+sd*7)*cs.awn.length)];
 b.awn.visible = false; b.tank.visible = false; if(b.dome) b.dome.visible = false;
 const key = ci+'_'+(cs.nub ? 'n' : b.fl)+'_'+style+'_'+awnCol;
 b.kit.geometry = LK.kits[key] || (LK.kits[key] = lkKit(b.fl, style, awnCol, !!cs.nub));
 b.kit.scale.x = sd; b.kit.position.y = cs.nub ? b.h : 0;
 if(cs.nub){ b.mat.map = LK.nub.day; b.mat.emissiveMap = LK.nub.night; } else { const f = LK.fac[b.fl+'_'+style]; b.mat.map = f.day; b.mat.emissiveMap = f.night; }
};

/* ---------- the player: a stylised teen runner seen from behind. One material, ten small meshes.
   The hoodie colour is a uniform (so shop looks still work); everything else is painted per vertex. ---------- */
const HOOD = b => [1, 0, b]; // marker colour: "paint me with the hoodie colour", b = brightness (.8 = as is)
function lkPlayerMat(){
 if(LK.pmat) return LK.pmat; LK.hoodCol = {value:hx('#2E5BFF')};
 const m = new T.MeshLambertMaterial({vertexColors:true});
 m.onBeforeCompile = sh => { lkUniforms(m, sh); sh.uniforms.rimC = G3.rimC; sh.uniforms.rimS = G3.rimS; sh.uniforms.lkHood = LK.hoodCol;
  sh.vertexShader = 'uniform vec3 lkHood;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\n\tif( color.r > 0.97 && color.g < 0.03 ){ vColor.rgb = lkHood * ( color.b * 1.25 ); }\n#endif');
  sh.fragmentShader = 'uniform vec3 rimC; uniform float rimS;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += rimC * rimS * pow(1.0 - saturate(dot(normalize(geometryNormal), normalize(geometryViewDir))), 2.6);\n#include <opaque_fragment>'); };
 m.customProgramCacheKey = ()=>'player2'; return LK.pmat = m;
}
const capG = (r,l) => { const k = 'cap'+r+'_'+l; return GEO[k] || (GEO[k] = new T.CapsuleGeometry(r, l, 4, 10)); };
function lkFaceTex(){
 return LK.faceTex || (LK.faceTex = cvTex(256, 256, (g,W)=>{ g.clearRect(0,0,W,W);
  [[84,1],[172,-1]].forEach(([x,s])=>{ g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, 118, 24, 30, 0, 0, 7); g.fill(); g.fillStyle = '#2a1a12'; g.beginPath(); g.ellipse(x+s*2, 122, 14, 19, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x+s*2-5, 114, 5.5, 0, 7); g.fill();
   g.strokeStyle = '#2a1a12'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x-22, 78+s*2); g.quadraticCurveTo(x, 66, x+22, 78-s*2); g.stroke(); });
  g.strokeStyle = '#7a3b2a'; g.lineWidth = 8; g.beginPath(); g.moveTo(98, 178); g.quadraticCurveTo(128, 206, 158, 178); g.stroke();
  g.fillStyle = 'rgba(255,120,120,.35)'; [58,198].forEach(x=>{ g.beginPath(); g.ellipse(x, 160, 18, 11, 0, 0, 7); g.fill(); }); }));
}
// avatar kinds: 'b' short hair, 'g' ponytail, 'h' hijab
function lkHeadGeo(kind){
 const k = new Mk(), skin = '#c98f63', hair = '#3a2416';
 k.cyl(.07,.14, skin, 0,.05,0, 0,0,0, 10);
 k.at(geoSph(16,12), skin, 0,.27,0, .2,.21,.2);
 if(kind==='h'){
  k.at(geoSph(16,12), '#f3e7d6', 0,.285,.022, .226,.228,.222); k.at(geoSph(14,8), '#f3e7d6', 0,.06,.02, .2,.15,.17); k.at(geoSph(12,6), '#e6d5bf', 0,.01,.04, .25,.09,.2);
  k.at(geoSph(14,10), skin, 0,.262,-.062, .168,.178,.16);
 } else {
  [-1,1].forEach(s=>k.at(geoSph(8,6), skin, s*.198,.26,.005, .04,.055,.045));
  k.at(geoSph(16,12), hair, 0,.315,.035, .212,.196,.212);
  if(kind==='g'){ k.at(geoSph(14,10), hair, 0,.24,.075, .2,.21,.17); k.at(geoSph(10,8), '#ff5c8a', 0,.33,.215, .05,.05,.04); k.at(geoSph(10,8), hair, 0,.25,.27, .075,.13,.075); k.cone(.06,.22, hair, 0,.07,.285, Math.PI,0,0, 8); k.at(geoSph(10,6), hair, 0,.44,-.09, .15,.06,.1); [-1,1].forEach(q=>k.at(geoSph(8,6), hair, q*.185,.2,-.03, .05,.15,.07)); }
  else { k.at(geoSph(10,6), hair, 0,.455,-.07, .13,.07,.11); k.at(geoSph(8,6), hair, .06,.47,-.12, .07,.05,.07); k.at(geoSph(8,6), hair, 0,.2,.15, .15,.1,.09); }
  // headphones: band over the top, a cup on each ear
  k.add(GEO.band || (GEO.band = new T.TorusGeometry(.222,.024,6,16,Math.PI)), '#141622', _m4().makeTranslation(0,.275,.01));
  [-1,1].forEach(s=>{ k.cyl(.072,.06,'#22C77F', s*.222,.265,.01, 0,0,Math.PI/2, 14); k.cyl(.05,.07,'#141622', s*.226,.265,.01, 0,0,Math.PI/2, 12); });
 }
 return k.geo();
}
function lkFaceGeo(kind){ const h = kind==='h', key = h ? 'faceH' : 'face'; return GEO[key] || (GEO[key] = (()=>{ const g = h ? new T.SphereGeometry(.232, 12, 10, Math.PI*1.5-.64, 1.28, Math.PI/2-.6, 1.24) : new T.SphereGeometry(.205, 12, 10, Math.PI*1.5-.82, 1.64, Math.PI/2-.78, 1.5); g.scale(1, 1.05, 1); g.translate(0, h ? .262 : .27, 0); g.userData.keep = true; return g; })()); }
r3MakePlayer = function(){
 const g = new T.Group(), body = new T.Group(), piv = new T.Group(); g.add(body); body.add(piv); piv.position.y = .95; body.scale.setScalar(.95);
 const M = lkPlayerMat(), mesh = (geo, parent) => { const m = new T.Mesh(geo, M); parent.add(m); return m; };
 const skin = '#c98f63', pants = '#2a3252', pantsD = '#1f2640', shoe = '#f8fafc', sole = '#FF3B5C', pack = '#FFB020', packD = '#E8870C';
 const legs = [-1,1].map(s=>{ const hip = new T.Group(); hip.position.set(s*.105, 0, 0); piv.add(hip);
  mesh(new Mk().add(capG(.1,.26), pants, _m4().makeTranslation(0,-.22,0)).box(.022,.3,.06, '#e9edf7', s*.098,-.22,0).geo(), hip);
  const knee = new T.Group(); knee.position.y = -.44; hip.add(knee);
  mesh(new Mk().add(capG(.083,.22), pants, _m4().makeTranslation(0,-.19,0)).cyl(.09,.06, pantsD, 0,-.35,0, 0,0,0, 10).cyl(.075,.05, '#ffffff', 0,-.395,0, 0,0,0, 10)
   .at(geoSph(10,8), shoe, 0,-.43,-.05, .1,.09,.19).at(geoSph(10,6), '#ffffff', 0,-.485,-.05, .105,.045,.2).box(.15,.02,.3, '#3d4250', 0,-.525,-.05).box(.105,.06,.03, sole, 0,-.41,.135).box(.012,.05,.16, sole, s*.1,-.44,-.04).box(.11,.02,.12, '#d7dde8', 0,-.365,-.1).geo(), knee);
  return {hip, knee}; });
 const torso = new T.Group(); piv.add(torso);
 const tk = new Mk();
 tk.at(geoSph(12,8), pants, 0,.03,0, .2,.15,.16);
 tk.add(capG(.2,.2), HOOD(.8), _m4().compose(_v2().set(0,.3,0), _q().identity(), new T.Vector3(1.13,1,.84)));
 tk.cyl(.228,.075, HOOD(.62), 0,.115,0, 0,0,0, 14, .19);
 tk.at(geoSph(12,8), HOOD(.66), 0,.53,.1, .17,.1,.13); // the hood, down
 // backpack: body, flap, pocket, reflective strip, bottle, a little charm
 tk.box(.33,.36,.15, pack, 0,.31,.21).at(geoSph(12,8), pack, 0,.49,.21, .165,.09,.075).box(.34,.05,.16, packD, 0,.47,.215).box(.25,.16,.05, packD, 0,.23,.3).box(.25,.028,.012, '#fff6c8', 0,.36,.29).box(.04,.07,.012, '#fff6c8', 0,.44,.3);
 tk.cyl(.045,.17, '#3bc9db', .2,.22,.2, 0,0,0, 8).cyl(.03,.03, '#ffffff', .2,.32,.2, 0,0,0, 8).at(geoSph(8,6), '#FF3B5C', -.13,.1,.3, .035,.035,.035);
 [-1,1].forEach(s=>tk.box(.055,.36,.03, packD, s*.115,.36,-.165));
 mesh(tk.geo(), torso);
 const badge = new T.Mesh(GEO.badge || (GEO.badge = (()=>{ const g = new T.CircleGeometry(.082, 20); g.userData.keep = true; return g; })()), new T.MeshLambertMaterial({transparent:true, alphaTest:.3})); badge.position.set(0,.235,.329); badge.visible = false; badge.userData.noSh = true; torso.add(badge);
 const head = new T.Group(); head.position.set(0,.55,0); torso.add(head);
 const kind = (S.avatar==='g' || S.avatar==='h') ? S.avatar : 'b';
 const headM = mesh(lkHeadGeo(kind), head);
 const face = new T.Mesh(lkFaceGeo(kind), new T.MeshLambertMaterial({map:lkFaceTex(), transparent:true, alphaTest:.3})); face.userData.noSh = true; head.add(face);
 const arms = [-1,1].map(s=>{ const sh = new T.Group(); sh.position.set(s*.275,.46,0); torso.add(sh);
  mesh(new Mk().at(geoSph(10,8), HOOD(.8), 0,0,0, .095,.09,.095).add(capG(.073,.18), HOOD(.8), _m4().makeTranslation(0,-.14,0)).geo(), sh);
  const el = new T.Group(); el.position.y = -.3; sh.add(el);
  mesh(new Mk().add(capG(.067,.15), HOOD(.8), _m4().makeTranslation(0,-.11,0)).cyl(.072,.05, HOOD(.62), 0,-.215,0, 0,0,0, 10).at(geoSph(10,8), skin, 0,-.275,0, .068,.075,.068).geo(), el);
  return {sh, el}; });
 // jetpack rides on the back, so it turns with the body
 const jet = new T.Group(); { const jk = new Mk(); [-1,1].forEach(s=>{ jk.cyl(.095,.46,'#dfe5f2', s*.12,.3,.34, 0,0,0, 12).at(geoSph(10,6), '#FF3B5C', s*.12,.55,.34, .095,.1,.095).cyl(.075,.1,'#3d4250', s*.12,.04,.34, 0,0,0, 10); }); jk.box(.3,.14,.1,'#3d4250', 0,.33,.3).box(.36,.05,.05,'#FFD23F', 0,.45,.36);
  const jm = new T.Mesh(jk.geo(), vShiny()); jet.add(jm);
  const fm = new T.MeshBasicMaterial({color:'#FFB020', transparent:true, opacity:.92, depthWrite:false, blending:T.AdditiveBlending}); jet.userData.fl = [];
  [-1,1].forEach(s=>{ const f = new T.Mesh(geoCone(10), fm); f.rotation.x = Math.PI; f.position.set(s*.12,-.3,.34); f.scale.set(.085,.6,.085); f.userData.noSh = true; jet.add(f); jet.userData.fl.push(f);
   const gl = new T.Sprite(new T.SpriteMaterial({map:G3.glowTex, color:'#ffb347', transparent:true, blending:T.AdditiveBlending, depthWrite:false})); gl.scale.set(.5,.5,1); gl.position.set(s*.12,-.34,.34); jet.add(gl); jet.userData.fl.push(gl); }); }
 jet.visible = false; torso.add(jet);
 const shadow = new T.Object3D();
 const bubble = new T.Mesh(new T.SphereGeometry(1.08, 22, 14), new T.MeshBasicMaterial({color:'#7FD6FF', transparent:true, opacity:.22, depthWrite:false})); bubble.position.y = .95; bubble.visible = false; bubble.userData.noSh = true; g.add(bubble);
 const p = {g, body, piv, legs, arms, torso, head, headM, face, hood:{color:LK.hoodCol.value}, shadow, bubble, jet, kind, badge};
 lkRides(p); LK.player = p; G3.player = G3.player || p; try{ lkFaceApply(p); }catch(e){} return p;
};
r3MakeRides = function(p){ if(!p.skate) lkRides(p); };
/* ride models: built once, hidden until used */
function lkRides(p){
 const g = p.g, add = (geo, mat) => { const grp = new T.Group(); grp.add(new T.Mesh(geo, mat || vShiny())); grp.visible = false; g.add(grp); return grp; };
 const dark = '#1b1e2b', steel = '#aeb6c6';
 // e-scooter
 { const k = new Mk(); k.box(.2,.05,.95, dark, 0,.13,.02).box(.16,.012,.6, '#22C77F', 0,.16,.08).cyl(.028,1.02, steel, 0,.62,-.5, -.12,0,0, 8).cyl(.024,.56, dark, 0,1.12,-.56, 0,0,Math.PI/2, 8);
  [-.27,.27].forEach(x=>k.cyl(.034,.12,'#22C77F', x,1.12,-.56, 0,0,Math.PI/2, 8)); [-.46,.5].forEach(z=>{ k.cyl(.11,.06, dark, 0,.11,z, 0,0,Math.PI/2, 14).cyl(.055,.065,'#22C77F', 0,.11,z, 0,0,Math.PI/2, 10); }); k.box(.06,.05,.03,'#fff6c8', 0,.98,-.6); k.box(.2,.14,.1, dark, 0,.2,.46, .5,0,0);
  p.scooter = add(k.geo()); }
 // skateboard
 { const k = new Mk(); k.prof([[-.56,.2],[-.44,.155],[.44,.155],[.56,.2],[.56,.225],[.44,.185],[-.44,.185],[-.56,.225]], .3, .02, '#7C3AED', 0,0,0).box(.26,.008,.8, dark, 0,.19,0);
  [-.34,.34].forEach(z=>{ k.box(.22,.035,.06, steel, 0,.125,z); [-1,1].forEach(s=>k.cyl(.052,.055,'#FFD23F', s*.13,.07,z, 0,0,Math.PI/2, 10)); }); p.skate = add(k.geo()); }
 // bike: frame in one mesh, two spoked wheels that turn
 { const k = new Mk(), fr = '#E23B4E', tube = (x1,y1,z1,x2,y2,z2,r,col) => { const dx = x2-x1, dy = y2-y1, dz = z2-z1, len = Math.hypot(dx,dy,dz); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0), new T.Vector3(dx/len,dy/len,dz/len)); k.add(geoCyl(8), col||fr, _m4().compose(_v2().set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2), q, new T.Vector3(r,len,r))); };
  tube(0,.38,.62, 0,.86,.3, .03); tube(0,.86,.3, 0,.92,-.42, .032); tube(0,.92,-.42, 0,.4,.02, .034); tube(0,.4,.02, 0,.86,.3, .03); tube(0,.4,.02, 0,.38,.62, .026); tube(0,.98,-.46, 0,.38,-.62, .028); tube(0,.86,.3, 0,.98,.34, .024, dark);
  k.box(.15,.05,.28, dark, 0,1.0,.36).cyl(.024,.52, dark, 0,1.04,-.5, 0,0,Math.PI/2, 8); [-.25,.25].forEach(x=>k.cyl(.03,.1,'#FFD23F', x,1.04,-.5, 0,0,Math.PI/2, 8)); k.cyl(.07,.03, steel, .05,.4,.02, 0,0,Math.PI/2, 12);
  p.bike = add(k.geo()); p.bwheels = [];
  [-.62,.62].forEach(z=>{ const w = new Mk(); w.add(GEO.tyre || (GEO.tyre = new T.TorusGeometry(.36,.045,8,20)), dark, _m4().makeRotationY(Math.PI/2)); for(let a=0;a<4;a++) w.box(.012,.7,.012, steel, 0,0,0, a*Math.PI/4,0,0); w.cyl(.05,.07, fr, 0,0,0, 0,0,Math.PI/2, 8);
   const m = new T.Mesh(w.geo(), vShiny()); m.position.set(0,.38,z); p.bike.add(m); p.bwheels.push(m); });
  p.crank = new T.Mesh(new Mk().box(.03,.34,.03, steel, .09,0,0).box(.12,.03,.07, dark, .14,.17,0).box(.12,.03,.07, dark, .14,-.17,0).geo(), vShiny()); p.crank.position.set(0,.4,.02); p.bike.add(p.crank); }
 // hoverboard
 { const k = new Mk(); k.cyl(.56,.1,'#E8ECF5', 0,.2,0, 0,0,0, 26, .5).cyl(.46,.04,'#22E3FF', 0,.27,0, 0,0,0, 24, .4).cyl(.36,.05, dark, 0,.28,0, 0,0,0, 20, .3).cyl(.5,.05,'#9aa4ba', 0,.13,0, 0,0,0, 22, .44);
  p.hover = add(k.geo()); const ring = new T.Mesh(new T.TorusGeometry(.56,.03,6,30), r3basic('#22E3FF')); ring.rotation.x = Math.PI/2; ring.position.y = .19; ring.scale.z = 1; ring.scale.y = .9; ring.userData.noSh = true; p.hover.add(ring);
  const glow = new T.Sprite(new T.SpriteMaterial({map:G3.glowTex, color:'#5ff3ff', transparent:true, blending:T.AdditiveBlending, depthWrite:false})); glow.scale.set(2,2,1); glow.position.y = .04; p.hover.add(glow); p.hglow = glow; }
 // sand / surf board: one shape, two paint jobs
 { const mk = (c1, c2) => { const k = new Mk(), n = 9; for(let i=0;i<n;i++){ const u = i/(n-1), z = -.85 + u*1.7, w = .5*Math.pow(Math.sin(Math.PI*(.12+u*.82)), .6); k.box(w,.055,1.7/n+.01, i===2||i===3 ? c2 : i===6 ? '#ffffff' : c1, 0,.06 + (u<.2 ? (.2-u)*.5 : 0), z, u<.2 ? .35 : 0, 0, 0); } k.box(.03,.14,.2, c2, 0,-.03,.6); return k.geo(); };
  p.boardSand = add(mk('#FF2E63','#FFD23F')); p.boardSurf = add(mk('#00B8D9','#ffffff')); p.board = p.boardSand; }
 // little prop plane
 { const k = new Mk(), y = '#FFD23F', red = '#FF4D6D';
  k.at(geoSph(14,10), y, 0,.32,-.05, .36,.36,1.3).cone(.27,1.0, y, 0,.36,1.25, Math.PI/2,0,0, 12).cyl(.365,.14, red, 0,.32,-.75, Math.PI/2,0,0, 14, .365).cyl(.33,.1, red, 0,.33,.55, Math.PI/2,0,0, 14, .32);
  k.box(3.8,.08,.74, red, 0,.52,-.3).box(3.8,.02,.18, '#ffffff', 0,.565,-.3).box(1.5,.05,.44, red, 0,.42,1.5).box(.06,.56,.46, red, 0,.68,1.5, -.2,0,0).box(.065,.2,.3, '#ffffff', 0,.86,1.56, -.2,0,0);
  [-1,1].forEach(s=>{ k.box(.05,.4,.05, steel, s*.5,0,-.35).cyl(.15,.1, dark, s*.5,-.18,-.35, 0,0,Math.PI/2, 12).box(.9,.02,.76, '#ffffff', s*1.4,.563,-.3).box(.05,.34,.05, steel, s*1.0,.3,-.3, 0,0,s*.5); });
  k.at(geoSph(12,8), '#2c4a66', 0,.6,-.42, .25,.2,.36).cone(.17,.3, red, 0,.32,-1.42, -Math.PI/2,0,0, 10);
  p.plane = add(k.geo()); p.plane.scale.setScalar(1.15); p.plane.position.y = -.05;
  p.prop = new T.Mesh(new Mk().box(1.36,.13,.035, dark, 0,0,0).box(.13,1.36,.035, dark, 0,0,0).geo(), vShiny()); p.prop.position.set(0,.3,-1.5); p.plane.add(p.prop);
  const disc = new T.Mesh(new T.CircleGeometry(.7, 20), new T.MeshBasicMaterial({color:'#ffffff', transparent:true, opacity:.16, depthWrite:false, side:T.DoubleSide})); disc.position.set(0,.3,-1.52); disc.userData.noSh = true; p.plane.add(disc); }
}
/* poses are targets; the body blends toward them every frame */
r3Pose = function(p, R, now){
 const dt = Math.min(.05, Math.max(.001, (now-(p.lt||now))/1000)) || .016; p.lt = now;
 const ph = R.ph, air = R.y > .02, sliding = R.slide>0 && !air, ride = R.riding;
 const state = ride || (sliding ? 'slide' : air ? 'air' : 'run');
 if(p.st !== state){ p.prev = p.st; p.st = state; p.stT = 0; if(p.prev==='air' && state==='run'){ p.land = .18; lkPuff(R.x*LW, .08, .1, 9, LK.L && LK.L.moon ? '#aab3e8' : '#e9dcc3'); } } p.stT += dt;
 if(R.phase==='won' || R.phase==='over'){ p.st = 'fin'; }
 p.scooter.visible = ride==='scooter'; p.jet.visible = ride==='jet'; p.boardSand.visible = ride==='sand'; p.boardSurf.visible = ride==='surf'; p.plane.visible = ride==='plane'; p.skate.visible = ride==='skate'; p.bike.visible = ride==='bike'; p.hover.visible = ride==='hover';
 if(p.jet.visible){ const fl = .75+Math.random()*.6; p.jet.userData.fl.forEach((f,i)=>{ if(f.isSprite){ const s = .45+Math.random()*.2; f.scale.set(s,s,1); } else f.scale.y = fl*(.55+.1*i); }); }
 // targets: [hipL, hipR, kneeL, kneeR, shL, shR, shzL, shzR, elL, elR]
 const t = p.tgt || (p.tgt = {a:new Array(10).fill(0)}), a = t.a, set = (h0,h1,k0,k1,s0,s1,z0,z1,e0,e1) => { a[0]=h0; a[1]=h1; a[2]=k0; a[3]=k1; a[4]=s0; a[5]=s1; a[6]=z0; a[7]=z1; a[8]=e0; a[9]=e1; };
 let y = 0, lean = -.2, rot = 0, tw = 0, pitch = 0, hx_ = .14, hy = 0, roll = 0, pz = 0;
 const fin = R.phase==='won' ? 1 : R.phase==='over' ? 2 : 0;
 if(fin===1){ const h = Math.sin(now/170), w = Math.sin(now/120); set(.15,-.1,-.25-Math.max(0,h)*.5,-.2,2.75+w*.3,2.75-w*.3,-.45,.45,.25,.25); y = Math.abs(h)*.34; lean = .08; rot = Math.PI*.96; hx_ = -.15; }
 else if(fin===2){ set(1.45,1.3,-.25,-.7,.5,.45,-.35,.35,.5,.6); y = -.64; lean = .22; rot = Math.PI*.9; hx_ = .5 + Math.sin(now/300)*.08; hy = Math.sin(now/260)*.35; }
 else if(ride==='plane'){ p.prop.rotation.z = now/14; set(1.4,1.4,-1.4,-1.4,.9,2.7,-.3,.3,.3,.3); y = -.12; lean = -.1; hx_ = .05; }
 else if(ride==='jet'){ // flat like a superhero: one fist forward, legs trailing, a little flutter
  const f = Math.sin(now/95); set(.1+f*.1, .1-f*.1, -.12-f*.06, -.12+f*.06, 3.0, .35, -.12, .28, .12, .35); pitch = -1.24; y = -.25; lean = 0; hx_ = 1.0; roll = -(R.lean||0)*.6; tw = Math.sin(now/300)*.04; pz = .55; }
 else if(ride==='scooter'){ set(-.1,.25,-.25,-.25,1.15,1.15,0,0,.4,.4); y = .16 + Math.sin(now/90)*.01; lean = -.1; }
 else if(ride==='skate'){ const s = Math.sin(now/420); set(.35,-.25,-.55,-.3,-.2,.5,-1.0,1.0,.4,.3); y = .06 + Math.abs(Math.sin(now/160))*.015; lean = -.05; rot = .55 + s*.08; tw = s*.1; hy = -.5; }
 else if(ride==='bike'){ const c = now/110; p.crank.rotation.x = c; p.bwheels.forEach(w=>{ w.rotation.x = c*1.7; });
  set(1.25+Math.sin(c)*.45, 1.25-Math.sin(c)*.45, -1.1-Math.cos(c)*.35, -1.1+Math.cos(c)*.35, 1.05, 1.05, -.12, .12, .55, .55); y = .3; lean = -.42; tw = Math.sin(c)*.06; hx_ = .35; }
 else if(ride==='hover'){ const f = Math.sin(now/260); set(.5,.5,-.9,-.9,.35,.35,-.9+f*.1,.9-f*.1,.3,.3); y = .28 + f*.06; lean = -.15; rot = f*.05; if(p.hglow) p.hglow.material.opacity = .65 + Math.sin(now/70)*.25; }
 else if(ride==='sand' || ride==='surf'){ set(1.0,1.0,-1.5,-1.5,.3,.3,-1.1+Math.sin(now/200)*.1,1.1+Math.sin(now/200+1)*.1,.3,.3); y = -.2; lean = -.35; rot = .5 + Math.sin(now/300)*.12; hy = -.45; }
 else if(sliding){ set(1.5,1.25,-.15,-.9,-.5,-.3,-.5,.6,.3,.5); y = -.5; lean = .9; hx_ = -.5; }
 else if(air){ const up = R.vy > 0; set(up?.4:.8, up?1.35:.95, up?-.9:-.6, up?-1.9:-1.2, up?-2.6:-.6, up?2.3:1.4, -.3, .4, .5, .7); lean = -.28; hx_ = .2; }
 else { // run cycle: legs and arms in counter-phase, hips roll, the head stays steady
  const s0 = Math.sin(ph), s1 = -s0, k0 = Math.max(0, Math.sin(ph-1.25)), k1 = Math.max(0, Math.sin(ph+Math.PI-1.25));
  set(s0*.98, s1*.98, -(.28+1.4*k0), -(.28+1.4*k1), -s0*1.0, -s1*1.0, -.16, .16, 1.35+.3*Math.max(0,-s0), 1.35+.3*Math.max(0,-s1));
  y = Math.abs(Math.cos(ph))*.085; tw = s0*.17; roll = s0*.045; lean = -.24; hy = -tw*.7; }
 if(p.land > 0){ p.land -= dt; y -= Math.sin(p.land/.18*Math.PI)*.13; }
 const k = 1 - Math.exp(-dt*(p.stT < .22 ? 13 : 30)), L = p.legs, A = p.arms, c = p.cur || (p.cur = {a:a.slice(), y, lean, rot, tw, pitch, hx:hx_, hy, roll, pz});
 for(let i=0;i<10;i++) c.a[i] += (a[i]-c.a[i])*k;
 c.y += (y-c.y)*k; c.lean += (lean-c.lean)*k; c.rot += (rot-c.rot)*k; c.tw += (tw-c.tw)*k; c.pitch += (pitch-c.pitch)*Math.min(1, k*.5); c.hx += (hx_-c.hx)*k; c.hy += (hy-c.hy)*k; c.roll += (roll-c.roll)*k; c.pz += (pz-c.pz)*Math.min(1, k*.5);
 L[0].hip.rotation.x = c.a[0]; L[1].hip.rotation.x = c.a[1]; L[0].knee.rotation.x = c.a[2]; L[1].knee.rotation.x = c.a[3];
 A[0].sh.rotation.x = c.a[4]; A[1].sh.rotation.x = c.a[5]; A[0].sh.rotation.z = c.a[6]; A[1].sh.rotation.z = c.a[7]; A[0].el.rotation.x = c.a[8]; A[1].el.rotation.x = c.a[9];
 p.body.position.y = c.y; p.body.position.z = c.pz; p.torso.rotation.x = c.lean; p.body.rotation.y = c.rot; p.torso.rotation.y = c.tw; p.torso.rotation.z = c.roll*.5; p.piv.rotation.x = c.pitch; p.piv.rotation.z = c.roll;
 p.head.rotation.x = c.hx - c.lean*.6; p.head.rotation.y = c.hy - (R.lean||0)*.35;
 { const sqT = ride ? 1 : air ? (R.vy > 0 ? 1.1 : 1.03) : p.land > 0 ? .86 : 1; p.sq = (p.sq||1) + (sqT-(p.sq||1))*Math.min(1, dt*20); const xz = .95/Math.sqrt(p.sq); p.body.scale.set(xz, .95*p.sq, xz); }
 // dust under the shoes while running on the ground, a longer trail while sliding
 if(!ride && !air && R.phase==='run' && !R.frozen && !R.paused){ p.stepK = (p.stepK||0) + dt; const every = sliding ? .05 : .17; if(p.stepK > every){ p.stepK = 0; lkPuff(R.x*LW + rnd(-.12,.12), .05, .22, sliding ? 2 : 1, LK.L && LK.L.moon ? '#aab3e8' : '#e9dcc3'); } }
};
// soft dust: reuses the game's particle pool
function lkPuff(x, y, z, n, col){ if(!G3 || !G3.parts) return; let c = 0; G3.col.set(col); for(let k=0;k<G3.parts.length && c<n;k++){ const q = G3.parts[k]; if(q.life>0) continue; q.life = .34; q.x = x + rnd(-.1,.1); q.y = y; q.z = z; q.vx = rnd(-.9,.9); q.vy = rnd(.5,1.7); q.vz = rnd(.6,2.2); G3.pIM.setColorAt(k, G3.col); c++; } if(c && G3.pIM.instanceColor) G3.pIM.instanceColor.needsUpdate = true; }

/* ---------- street traffic: each vehicle is one shiny merged body, one small unlit mesh for its lamps, and a ground shadow ---------- */
const GLASS = '#1c2a40', TYRE = '#14161c', RIMC = '#c9cfdb';
function lkWheels(k, w, r, zs, wid){ zs.forEach(z=>[-1,1].forEach(s=>{ k.cyl(r, wid||.22, TYRE, s*w/2, r, z, 0,0,Math.PI/2, 14).cyl(r*.55, (wid||.22)+.02, RIMC, s*w/2, r, z, 0,0,Math.PI/2, 10); })); }
function lkVehicle(kind, col, ci){
 const k = new Mk(), l = new Mk(); let W = 1.7, Ln = 3.9;
 const head = (w, y, z, s) => { [-1,1].forEach(q=>l.box(.36*(s||1),.15,.06,'#fff6d0', q*(w/2-.3), y, z)); }, tail = (w, y, z) => { [-1,1].forEach(q=>l.box(.4,.13,.06,'#ff2d3d', q*(w/2-.3), y, z)); l.box(.5,.14,.03,'#f1f5f9', 0, y-.22, z+.01); };
 if(kind==='car' || kind==='taxi' || kind==='hero'){
  const hero = kind==='hero', taxi = kind==='taxi', body = taxi ? (ci===2 ? '#F6B400' : '#F4F4F0') : col, roofC = taxi && ci===2 ? '#15171c' : body;
  if(hero){ k.prof([[-2.0,.36],[-1.95,.6],[-1.1,.76],[1.3,.82],[1.95,.86],[2.0,.46],[1.8,.3],[-1.8,.3]], 1.78, .09, body);
   k.prof([[-.75,.76],[-.1,1.2],[.9,1.22],[1.45,.84]], 1.5, .06, GLASS).prof([[-.14,1.18],[.92,1.2],[.86,1.27],[-.08,1.26]], 1.52, .04, body);
   k.box(1.7,.06,.36, '#15171c', 0,1.08,1.82).box(.06,.24,.3, '#15171c', -.7,.96,1.82).box(.06,.24,.3, '#15171c', .7,.96,1.82); k.box(.22,.02,3.4,'#ffffff', 0,.845,-.2, 0,0,0); }
  else { k.prof([[-1.95,.42],[-1.9,.74],[-1.2,.88],[1.25,.92],[1.9,.86],[1.95,.5],[1.8,.34],[-1.8,.34]], W, .09, body);
   k.prof([[-.88,.88],[-.36,1.38],[.86,1.4],[1.32,.92]], 1.46, .06, GLASS).prof([[-.4,1.36],[.88,1.38],[.82,1.46],[-.34,1.44]], 1.5, .04, roofC); k.box(1.5,.5,.07, body, 0,1.13,.22); }
  [-1,1].forEach(s=>k.box(.09,.07,.14, body, s*(W/2+.06), .98, -.72));
  k.box(W+.04,.15,.12,'#262a36', 0,.44,-2.02).box(W+.04,.15,.12,'#262a36', 0,.46,2.02);
  if(taxi){ const cb = ci===2 ? ['#15171c','#F6B400'] : ['#15171c','#ffffff']; for(let i=0;i<10;i++) [-1,1].forEach(s=>k.box(.02,.13,.3, cb[i%2], s*(W/2+.012), .66, -1.35+i*.3)); k.box(.5,.16,.24,'#FFCC00', 0,1.54,.25); l.box(.4,.1,.02,'#fff3a0', 0,1.54,.38); }
  lkWheels(k, hero ? 1.74 : 1.66, hero ? .33 : .34, [-1.22,1.22]); head(W, hero ? .62 : .7, hero ? -2.1 : -2.05, hero ? 1.2 : 1); tail(W, hero ? .7 : .76, hero ? 2.1 : 2.05);
  if(hero){ l.box(1.5,.03,.05,'#ff2d3d', 0,.78,2.1); }
 } else if(kind==='micro'){ W = 1.9; Ln = 4.8;
  k.prof([[-2.4,.5],[-2.36,1.25],[-1.78,2.1],[2.3,2.14],[2.4,2.0],[2.4,.5],[2.2,.36],[-2.2,.36]], W, .1, '#F8FAFC');
  k.box(W+.03,.2,4.5,'#2563EB', 0,1.02,.05).box(W+.03,.05,4.5,'#F59E0B', 0,.86,.05).box(W+.035,.56,3.2, GLASS, 0,1.6,.55).box(1.62,.82,.05, GLASS, 0,1.66,-2.16, .6,0,0).box(1.5,.5,.05, GLASS, 0,1.62,2.5);
  [-.9,.2,1.3].forEach(z=>k.box(W+.04,.6,.07,'#F8FAFC', 0,1.6,z));
  k.box(1.5,.05,2.6,'#3d4250', 0,2.22,.3).box(.7,.32,.9,'#8b5a2b', -.3,2.4,.9).box(.6,.26,.7,'#E23B4E', .35,2.38,-.1).box(.8,.2,.6,'#2f7f5f', -.2,2.36,-.55);
  k.box(W+.04,.16,.12,'#262a36', 0,.46,-2.48).box(W+.04,.16,.12,'#262a36', 0,.48,2.48);
  lkWheels(k, 1.86, .36, [-1.55,1.55]); head(W, .86, -2.52); tail(W, .9, 2.52);
 } else if(kind==='tuk'){ W = 1.35; Ln = 2.8;
  const yel = '#FFD21E', blk = '#17181f';
  k.prof([[-1.25,.36],[-1.3,.6],[-1.0,.98],[.95,1.02],[1.25,.92],[1.25,.36]], W, .08, blk);
  k.prof([[-1.02,1.66],[-.62,1.9],[.92,1.94],[1.3,1.78],[1.24,1.68],[-.98,1.6]], W+.12, .05, yel);
  [-1,1].forEach(s=>{ k.box(.05,.72,.05, blk, s*.62,1.32,-.92, .28,0,0).box(.05,.7,.05, blk, s*.64,1.34,1.12); k.box(.03,.5,.9, yel, s*.68,1.2,.55); });
  k.box(1.2,.6,.04, GLASS, 0,1.34,-.95, .28,0,0).box(1.3,.62,.07, blk, 0,1.33,1.16).box(1.1,.36,.03,'#E23B4E', 0,1.36,1.2).box(.5,.16,.02, yel, 0,1.36,1.22);
  k.box(1.3,.1,.12, yel, 0,.5,1.28).box(.4,.3,.5, blk, 0,.62,-1.35, .3,0,0);
  k.cyl(.26,.16, TYRE, 0,.26,-1.42, 0,0,Math.PI/2, 14).cyl(.14,.18, RIMC, 0,.26,-1.42, 0,0,Math.PI/2, 10); lkWheels(k, 1.3, .27, [.85], .16);
  l.box(.22,.16,.05,'#fff6d0', 0,.86,-1.5); [-1,1].forEach(q=>l.box(.2,.12,.05,'#ff2d3d', q*.48,.72,1.3));
 } else if(kind==='cart'){ W = 1.7; Ln = 2.4;
  const wood = '#A8743D', woodD = '#7c5228';
  k.box(1.6,.16,2.2, wood, 0,.92,0).box(1.6,.2,.08, woodD, 0,1.06,-1.06).box(1.6,.2,.08, woodD, 0,1.06,1.06).box(.08,.2,2.2, woodD, -.76,1.06,0).box(.08,.2,2.2, woodD, .76,1.06,0);
  [-1,1].forEach(s=>{ k.cyl(.46,.08, woodD, s*.86,.46,.1, 0,0,Math.PI/2, 16).cyl(.36,.09,'#d9b98a', s*.86,.46,.1, 0,0,Math.PI/2, 14).cyl(.08,.12, woodD, s*.86,.46,.1, 0,0,Math.PI/2, 8); k.box(.06,.06,1.0, woodD, s*.6,.9,1.55); });
  k.box(.08,.85,.08, woodD, 0,.45,-.9);
  const fr = [['#FF9F1C',.17],['#2f9e44',.24],['#E03131',.15],['#FFD43B',.16]]; const r = rng(5); for(let i=0;i<16;i++){ const f = fr[(i>>2)%4], row = i%4, layer = i>11 ? 1 : 0; k.at(geoSph(8,6), f[0], -.52+(i%4)*.35 + (layer ? .17 : 0), 1.14+f[1]*.6+layer*.2, -.7+((i>>2)%4)*.46, f[1],f[1],f[1]); }
  // striped umbrella
  k.cyl(.035,1.5, woodD, 0,1.9,0, 0,0,0, 6); for(let i=0;i<8;i++){ const a0 = i*Math.PI/4; const g = new T.BufferGeometry().setFromPoints([new T.Vector3(0,.5,0), new T.Vector3(Math.cos(a0)*1.25,0,Math.sin(a0)*1.25), new T.Vector3(Math.cos(a0+Math.PI/4)*1.25,0,Math.sin(a0+Math.PI/4)*1.25)]); g.setIndex([0,2,1,0,1,2]); g.computeVertexNormals(); k.add(g, i%2 ? '#ffffff' : '#E11D48', _m4().makeTranslation(0,2.3,0)); g.dispose(); }
 }
 return {body:k.ao(0, 1.3, .8, 1.04).geo(), lamps:l.pos.length ? l.geo() : null, W, Ln};
}
const VCOL = ['#3b82f6','#ef4444','#8b5cf6','#06b6d4','#f59e0b','#10b981','#ec4899','#f97316'];
function lkMakeVehicle(kind, hero){
 const ci = G3.city||0, col = hero ? '#FF2E63' : pick(VCOL), key = kind+(kind==='car' ? col : '')+(kind==='taxi' ? ci : ''), c = LK.vgeo || (LK.vgeo = {}), v = c[key] || (c[key] = lkVehicle(hero ? 'hero' : kind, col, ci));
 const g = new T.Group(), body = new T.Mesh(v.body, vShiny()); g.add(body);
 if(v.lamps){ const lm = new T.Mesh(v.lamps, vGlow()); lm.userData.noSh = true; g.add(lm); }
 if(kind!=='cart'){ const hz = -(v.Ln/2+.12), hy = kind==='micro' ? .86 : kind==='tuk' ? .86 : .7; (kind==='tuk' ? [0] : [-1,1]).forEach(s=>{ const gl = new T.Sprite(G3.headGlow || (G3.headGlow = new T.SpriteMaterial({map:G3.glowTex, color:'#fff6c8', transparent:true, blending:T.AdditiveBlending, depthWrite:false}))); gl.scale.set(1.7,1.7,1); gl.position.set(s*(v.W/2-.3), hy, hz); gl.visible = false; g.add(gl); g.userData.glows = (g.userData.glows||[]).concat(gl); }); }
 lkCast(body); return g;
}
/* answer gates: a glowing arch per lane, a big answer board, a coloured strip on the road so the lane reads from far away */
function lkGate(o){
 const gg = o.g, g = new T.Group(), fm = new Mk(); g.userData.tex = [];
 const field = LK.fieldTex || (LK.fieldTex = cvTex(64, 128, (c,W,H)=>{ c.clearRect(0,0,W,H); const gr = c.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(255,255,255,.2)'); gr.addColorStop(.6,'rgba(255,255,255,.42)'); gr.addColorStop(1,'rgba(255,255,255,.95)'); c.fillStyle = gr; c.fillRect(0,0,W,H); const sd = c.createLinearGradient(0,0,W,0); sd.addColorStop(0,'rgba(255,255,255,.7)'); sd.addColorStop(.18,'rgba(255,255,255,0)'); sd.addColorStop(.82,'rgba(255,255,255,0)'); sd.addColorStop(1,'rgba(255,255,255,.7)'); c.fillStyle = sd; c.fillRect(0,0,W,H); }));
 const pad = LK.padTex || (LK.padTex = cvTex(32, 128, (c,W,H)=>{ c.clearRect(0,0,W,H); const gr = c.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(255,255,255,.85)'); gr.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0,0,W,H); }));
 gg.lanes.forEach(L=>{ const col = GCOL[L.lane+1], x = L.lane*LW, dk = shade(col,-.25);
  [-1,1].forEach(s=>{ fm.cyl(.1,3.34, col, x+s*.98,1.67,0, 0,0,0, 8).cyl(.2,.24, dk, x+s*.98,.12,0, 0,0,0, 10).at(geoSph(8,6), '#ffffff', x+s*.98,3.42,0, .15,.15,.15); });
  fm.box(2.14,.16,.2, col, x,3.3,0).box(2.14,.05,.22, '#ffffff', x,3.4,0);
  const portal = new T.Mesh(LK.portalGeo || (LK.portalGeo = (()=>{ const q = new T.PlaneGeometry(1.84,3.16); q.userData.keep = true; return q; })()), new T.MeshBasicMaterial({map:field, color:col, transparent:true, opacity:.62, side:T.DoubleSide, depthWrite:false})); portal.position.set(x,1.64,0); portal.userData.noSh = true; g.add(portal);
  const txt = String(L.txt), tx = r3text(txt, 512, 256, col, '#ffffff', txt.length>12 ? 70 : txt.length>7 ? 98 : 132, '#ffffff'); g.userData.tex.push(tx);
  const board = new T.Mesh(LK.boardGeo || (LK.boardGeo = (()=>{ const q = new T.PlaneGeometry(2.12,1.06); q.userData.keep = true; return q; })()), new T.MeshBasicMaterial({map:tx, transparent:true})); board.position.set(x,4.02,.04); board.userData.noSh = true; g.add(board);
  const strip = new T.Mesh(LK.padGeo || (LK.padGeo = (()=>{ const q = new T.PlaneGeometry(2.0,7); q.rotateX(-Math.PI/2); q.userData.keep = true; return q; })()), new T.MeshBasicMaterial({map:pad, color:col, transparent:true, opacity:.5, depthWrite:false})); strip.position.set(x,.045,3.6); strip.renderOrder = 1; strip.userData.noSh = true; g.add(strip);
  L.mesh = portal; L.posts = col; });
 const fg = fm.geo(); fg.userData.keep = false; const frame = new T.Mesh(fg, vMat()); g.add(frame); lkCast(frame);
 g.userData.portals = gg.lanes.map(L=>L.mesh);
 return g;
}
const _r3Make = r3Make;
r3Make = function(o){
 const k = o.k;
 if(k==='car' || k==='taxi' || k==='micro' || k==='tuk' || k==='cart'){ const g = lkMakeVehicle(k, !G3.player || (G3.player && !G3.player.car && k==='car')); G3.scene.add(g); return g; }
 if(k==='gate'){ const g = lkGate(o); G3.scene.add(g); return g; }
 const g = _r3Make(o);
 try{ g.traverse(m=>{ if(m.isMesh && m.geometry && m.geometry.type==='CircleGeometry' && m.material === G3.shMat) m.visible = false; }); if(k==='bar' || k==='ban' || k==='wall' || k==='tfm' || k==='gate' || k==='fin') lkCast(g); }catch(e){}
 return g;
};

/* ---------- water: one plane, a few sines for sparkle, a bright path under the sun ---------- */
function lkWater(){
 const m = new T.ShaderMaterial({fog:false,
  uniforms:{cA:{value:hx('#1c86c9')}, cB:{value:hx('#7fd0f0')}, sunCol:{value:hx('#fff2cf')}, uT:{value:0}, uDist:{value:0}, uFogC:{value:hx('#ffe6c2')}, uFog:{value:new T.Vector2(40,120)}, uSunX:{value:.3}, uSpark:{value:1}},
  vertexShader:BEND_PARS + 'varying vec3 vW; varying float vD; void main(){ vec4 wp = modelMatrix*vec4(position,1.); vW = wp.xyz; vec4 mv = viewMatrix*wp; vD = -mv.z; mv = lkBendPos(mv); gl_Position = projectionMatrix*mv; }',
  fragmentShader:`uniform vec3 cA; uniform vec3 cB; uniform vec3 sunCol; uniform vec3 uFogC; uniform vec2 uFog; uniform float uT; uniform float uDist; uniform float uSunX; uniform float uSpark; varying vec3 vW; varying float vD;
   void main(){ vec2 p = vec2(vW.x, uDist - vW.z);
    float w1 = sin(p.x*.9 + uT*1.1 + sin(p.y*.55 + uT*.5)*1.3), w2 = sin(p.y*1.7 - uT*1.6 + sin(p.x*.7 - uT*.3)*1.5), w3 = sin((p.x+p.y)*.33 + uT*.4);
    float s = w1*w2; vec3 c = mix(cA, cB, smoothstep(6., 120., vD)); c *= .92 + .1*w3;
    float sp = smoothstep(.62, .98, s) * uSpark; float path = exp(-pow((vW.x - uSunX*vD*.9)/ (3. + vD*.12), 2.)); 
    c += sunCol * sp * (.22 + .9*path); c += sunCol * path * .16;
    c = mix(c, uFogC, smoothstep(uFog.x, uFog.y, vD));
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 m.color = new T.Color(); G3.water.material = m; LK.water = m;
}

/* ---------- palms, lamps ---------- */
function lkPalms(){
 const k = new Mk(), greens = ['#2f9e52','#3fb463','#268a45','#49c26f'];
 for(let i=0;i<9;i++){ const a = i*Math.PI*2/9 + (i%2)*.2, droop = .38 + (i%3)*.14, len = 1.05 + (i%2)*.2; const m = _m4().compose(_v2().set(Math.cos(a)*len*.52, -Math.sin(droop)*len*.34, Math.sin(a)*len*.52), _q().setFromEuler(_e().set(0, -a, -droop, 'YXZ')), new T.Vector3(len*.62, .05, .2)); k.add(geoSph(6,4), greens[i%4], m); }
 for(let i=0;i<5;i++){ const a = i*Math.PI*2/5 + .5; const m = _m4().compose(_v2().set(Math.cos(a)*.32, .2, Math.sin(a)*.32), _q().setFromEuler(_e().set(0, -a, .55, 'YXZ')), new T.Vector3(.5, .045, .16)); k.add(geoSph(6,4), greens[(i+1)%4], m); }
 k.at(geoSph(8,6), '#6b4a2a', 0,-.02,0, .2,.16,.2); [[.16,-.18,.05],[-.12,-.2,.12],[.02,-.22,-.16]].forEach(c=>k.at(geoSph(6,5), '#8a5a2b', c[0],c[1],c[2], .09,.09,.09));
 const cg = k.geo(); cg.scale(1/1.7*1.75, 1/.55*1.0, 1/1.7*1.75); G3.palmC.geometry = cg; G3.palmC.material = vMat();
 const tk = new Mk(); for(let i=0;i<7;i++){ const u = i/6; tk.cyl(.2-.07*u, 4.6/7+.04, i%2 ? '#8a6a43' : '#7a5c38', Math.sin(u*1.4)*.22 - .11, -2.3 + (i+.5)*4.6/7, 0, 0,0,-.06*Math.cos(u*1.4), 7, .2-.07*u); }
 G3.palmT.geometry = tk.geo(); G3.palmT.material = vMat();
}
r3MakeLamp = function(sd, k){
 const g = new T.Group(), m = new Mk(), dk = '#3d4250', ban = ['#FF3B5C','#2E5BFF','#22C77F','#FFB800'][(k + (sd>0 ? 2 : 0))%4];
 m.cyl(.12,.5, dk, 0,.25,0, 0,0,0, 8, .12).cyl(.065,5.0, dk, 0,2.9,0, 0,0,0, 8).cyl(.1,.12, dk, 0,5.4,0, 0,0,0, 8);
 [[.25,5.52,.35],[.62,5.7,.2],[1.0,5.74,0]].forEach(q=>m.box(.44,.06,.06, dk, -sd*q[0], q[1], 0, 0,0, sd*q[2]));
 m.box(.5,.1,.26, dk, -sd*1.32,5.7,0).box(.4,.06,.2, '#fff3c4', -sd*1.32,5.63,0);
 m.box(.03,1.3,.6, ban, sd*.02,3.7,.36).box(.035,.2,.62, '#ffffff', sd*.02,4.2,.36).box(.03,.03,.7, dk, sd*.02,4.38,.34).box(.03,.03,.7, dk, sd*.02,3.04,.34);
 const pole = new T.Mesh(m.geo(), vMat()); g.add(pole);
 const bulb = new T.Mesh(new T.SphereGeometry(.13, 8, 6), new T.MeshBasicMaterial({color:'#fff3c4'})); bulb.position.set(-sd*1.32, 5.6, 0); bulb.userData.noSh = true; g.add(bulb);
 const glow = new T.Sprite(G3.lampGlow || (G3.lampGlow = new T.SpriteMaterial({map:G3.glowTex, color:'#ffd98a', transparent:true, blending:T.AdditiveBlending, depthWrite:false}))); glow.scale.set(4.6,4.6,1); glow.position.copy(bulb.position); g.add(glow);
 g.position.x = sd*(LW*1.5+.9); G3.scene.add(g); return {g, glow, sd, i:k};
};

/* weekly chasers that are machines (robot vacuum, delivery drone): glossy body, a little screen head with angry LED eyes on both sides, a spinning beacon */
function lkBot(kind, color){
 const g = new T.Group(), k = new Mk(), l = new Mk(), dk = '#1f2433', spin = [];
 const eyes = LK.eyeTex || (LK.eyeTex = cvTex(128, 64, (c,W,H)=>{ c.fillStyle = '#0b1020'; c.fillRect(0,0,W,H); c.fillStyle = '#ff4d5e'; c.shadowColor = '#ff4d5e'; c.shadowBlur = 8; [[38,1],[90,-1]].forEach(([x,s2])=>{ c.save(); c.translate(x, 34); c.rotate(s2*.38); c.fillRect(-17,-8,34,16); c.restore(); }); c.shadowBlur = 0; c.fillStyle = '#0b1020'; [[38,1],[90,-1]].forEach(([x,s2])=>{ c.save(); c.translate(x, 22); c.rotate(s2*.38); c.fillRect(-22,-9,44,10); c.restore(); }); }));
 const head = new T.Group();
 if(kind==='vacuum'){
  k.cyl(1.18,.4, color, 0,.34,0, 0,0,0, 30).cyl(1.06,.1, '#f3f4f6', 0,.58,0, 0,0,0, 28).cyl(1.22,.16, dk, 0,.2,0, 0,0,0, 30).cyl(.5,.08, dk, 0,.64,0, 0,0,0, 20).cyl(.3,.1, color, 0,.68,0, 0,0,0, 16);
  l.cyl(.86,.03, '#7CFFF2', 0,.635,0, 0,0,0, 28).cyl(.78,.035, '#f3f4f6', 0,.637,0, 0,0,0, 26); [-1,1].forEach(q=>l.box(.34,.12,.05,'#ff2d3d', q*.55,.36,1.16));
  for(let i=0;i<5;i++) k.box(.5,.03,.04, dk, 0,.3,1.19, 0,0,0).box(.06,.2,.03, dk, -.4+i*.2,.36,1.185);
  [-1,1].forEach(q=>{ const br = new T.Group(); br.position.set(q*.9,.08,-.9); const bm = new Mk(); for(let j=0;j<3;j++) bm.box(.7,.02,.07, '#9aa4ba', 0,0,0, 0, j*Math.PI/3, 0); br.add(new T.Mesh(bm.geo(), vMat())); g.add(br); spin.push(br); });
  k.cyl(.05,.9, '#9aa4ba', 0,1.1,.1, 0,0,0, 8); head.position.set(0,1.62,.1);
 } else {
  k.box(1.25,.42,1.25, color, 0,1.6,0).box(1.0,.12,1.0, '#f3f4f6', 0,1.85,0).box(.66,.5,.66, '#c08a54', 0,1.08,0).box(.68,.08,.2, '#8b5a2b', 0,1.08,0).box(.2,.08,.68, '#8b5a2b', 0,1.08,0);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([x,z])=>{ k.box(1.0,.08,.1, dk, x*.78,1.78,z*.78, 0, x*z>0 ? -Math.PI/4 : Math.PI/4, 0).cyl(.1,.2, dk, x*1.12,1.86,z*1.12, 0,0,0, 10);
   const r = new T.Mesh(LK.propGeo || (LK.propGeo = new T.CylinderGeometry(.5,.5,.02,18)), LK.propMat || (LK.propMat = new T.MeshBasicMaterial({color:'#e5e7eb', transparent:true, opacity:.42, depthWrite:false}))); r.position.set(x*1.12,1.98,z*1.12); r.userData.noSh = true; g.add(r); spin.push(r); });
  [-1,1].forEach(q=>l.box(.3,.1,.05,'#ff2d3d', q*.4,1.6,.64)); k.cyl(.045,.4, '#9aa4ba', 0,2.1,.1, 0,0,0, 8); head.position.set(0,2.46,.1);
 }
 // screen head: the same angry eyes on both faces, so you always see them
 { const hk = new Mk(); hk.box(.86,.52,.16, dk, 0,0,0).box(.9,.06,.2, color, 0,.29,0); head.add(new T.Mesh(hk.geo(), vRim()));
  [1,-1].forEach(q=>{ const f = new T.Mesh(LK.eyeGeo || (LK.eyeGeo = new T.PlaneGeometry(.76,.4)), LK.eyeMat || (LK.eyeMat = new T.MeshBasicMaterial({map:eyes}))); f.position.z = q*.085; if(q<0) f.rotation.y = Math.PI; f.userData.noSh = true; head.add(f); });
  const bc = new T.Mesh(new T.SphereGeometry(.1, 10, 8), new T.MeshBasicMaterial({color:'#ffb020'})); bc.position.y = .4; bc.userData.noSh = true; head.add(bc);
  const gl = new T.Sprite(new T.SpriteMaterial({map:G3.glowTex, color:'#ffb020', transparent:true, blending:T.AdditiveBlending, depthWrite:false})); gl.scale.set(1.2,1.2,1); gl.position.y = .4; head.add(gl); g.userData.beacon = gl; }
 g.add(head);
 g.add(new T.Mesh(k.geo(), vRim())); const lm = new T.Mesh(l.geo(), vGlow()); lm.userData.noSh = true; g.add(lm);
 g.userData.spin = spin; g.userData.kind = kind; g.userData.head = head; g.scale.setScalar(.7); lkCast(g); LK.bot = g; return g;
}
/* ---------- the chaser: «the late homework», an angry notebook on two legs waving a red pencil (seen from behind, like the player) ---------- */
const _r3MakeChaser = r3MakeChaser;
r3MakeChaser = function(kind, color){
 if(kind==='vacuum' || kind==='drone') return lkBot(kind, color);
 if(kind!=='blob'){ const g = _r3MakeChaser(kind, color); try{ g.traverse(m=>{ if(m.isMesh && m.material.transparent && m.geometry.type==='CircleGeometry') m.visible = false; }); lkCast(g); }catch(e){} return g; }
 const g = new T.Group(), body = new T.Group(); g.add(body); body.position.y = 1.15;
 const cover = color, page = '#fdfbf2', dk = '#1f2433', red = '#FF3B5C';
 const k = new Mk();
 k.box(1.5,1.9,.34, cover, 0,.25,0).box(1.4,1.8,.28, page, .06,.25,0).box(1.52,1.92,.05, cover, 0,.25,.17).box(1.52,1.92,.05, cover, 0,.25,-.17);
 for(let i=0;i<7;i++) k.add(GEO.ring || (GEO.ring = new T.TorusGeometry(.11,.028,6,10)), '#c9cfdb', _m4().compose(_v2().set(-.76,-.5+i*.25,0), _q().setFromEuler(_e().set(Math.PI/2,0,0)), new T.Vector3(1,1,1)));
 // back cover: a label with lines, a red "late" stamp and a bookmark ribbon
 k.box(.9,.5,.02, page, .05,.7,.2); [0,1,2].forEach(i=>k.box(.7,.04,.025, '#9aa4ba', .05,.82-i*.13,.205)); k.cyl(.3,.03, red, .25,-.15,.2, Math.PI/2,0,0, 16).cyl(.22,.035, page, .25,-.15,.2, Math.PI/2,0,0, 14).box(.05,.2,.04, red, .25,-.09,.22).box(.14,.05,.04, red, .3,-.17,.22, 0,0,.0);
 k.box(.12,.7,.02, red, .5,-.85,.05, 0,0,.1);
 // angry face on the front (the player's side): eyes, brows, a zig-zag mouth
 [-1,1].forEach(s=>{ k.at(geoSph(12,10), '#ffffff', s*.3,.62,-.2, .22,.26,.1).at(geoSph(10,8), dk, s*.27,.58,-.27, .1,.13,.06).box(.42,.09,.06, dk, s*.3,.92,-.24, 0,0,-s*.42); });
 for(let i=0;i<5;i++) k.box(.16,.07,.05, dk, -.32+i*.16, .1+(i%2)*.08, -.2, 0,0, i%2 ? -.5 : .5);
 const bm = new T.Mesh(k.geo(), vRim()); body.add(bm); body.rotation.x = -.16;
 const limb = (len, r, col) => new Mk().add(capG(r, len), col, _m4().makeTranslation(0,-len/2-r*.5,0));
 const legs = [-1,1].map(s=>{ const hip = new T.Group(); hip.position.set(s*.34,-.68,0); body.add(hip); hip.add(new T.Mesh(limb(.34,.09,dk).at(geoSph(10,8), red, 0,-.6,-.1, .15,.12,.26).box(.26,.05,.5, '#ffffff', 0,-.7,-.1).geo(), vRim())); return hip; });
 const arms = [-1,1].map(s=>{ const sh = new T.Group(); sh.position.set(s*.8,.55,0); body.add(sh); const m = limb(.5,.07,dk).at(geoSph(10,8), '#ffffff', 0,-.68,0, .13,.13,.13);
  if(s>0){ m.cyl(.065,1.3, '#FFD23F', 0,-.7,-.42, Math.PI/2,0,0, 8).cone(.065,.22, '#f2d2a9', 0,-.7,-1.18, -Math.PI/2,0,0, 8).cone(.03,.09, dk, 0,-.7,-1.27, -Math.PI/2,0,0, 6).cyl(.068,.12, red, 0,-.7,.26, Math.PI/2,0,0, 8); }
  else { m.box(.6,.75,.02, page, 0,-.95,-.05, .2,0,.15).box(.4,.05,.025, red, 0,-.8,-.07, .2,0,.75).box(.4,.05,.025, red, 0,-.8,-.07, .2,0,-.75+.3); }
  sh.add(new T.Mesh(m.geo(), vRim())); return sh; });
 g.userData.spin = []; g.userData.kind = 'blob'; g.userData.lk = {body, legs, arms}; g.scale.setScalar(.62); lkCast(g); LK.chaser = g; return g;
};

/* ---------- far city: flat painted silhouettes behind the curve (two layers), one drifting cloud layer ---------- */
function lkSkylineTex(ci, layer){
 return cvTex(1024, 128, (g,W,H)=>{ const r = rng(101+ci*13+layer*7); g.clearRect(0,0,W,H); g.fillStyle = '#ffffff'; const base = H;
  if(ci===3){ // desert hills and palms
   g.beginPath(); g.moveTo(0,base); for(let x=0;x<=W;x+=6){ const y = base - (26 + Math.sin(x/W*Math.PI*2*(3+layer))*12 + Math.sin(x/W*Math.PI*2*7+layer)*5 + (layer?16:0)); g.lineTo(x,y); } g.lineTo(W,base); g.fill();
   for(let k=0;k<(layer?7:14);k++){ const x = r()*W, y0 = base-30-(layer?16:0), h = 20+r()*16; g.fillRect(x-1, y0-h, 2, h+16); for(let a=0;a<7;a++){ const an = -Math.PI + a*Math.PI/6; g.beginPath(); g.ellipse(x+Math.cos(an)*8, y0-h+Math.sin(an)*4.5-1, 9, 2.2, an, 0, 7); g.fill(); } }
   return; }
  const blocks = []; let x = 0; while(x < W){ const w = (layer ? 20 : 14) + r()*(layer ? 26 : 20), h = ((layer ? 30 : 18) + r()*(layer ? 44 : 34)) * (ci===1 ? .62 : 1); g.fillRect(x, base-h, w+1, h); blocks.push([x,w,h]);
   if(r()>.6) g.fillRect(x+w*.3, base-h-5, w*.25, 5); if(r()>.75) g.fillRect(x+w*.7, base-h-10, 1.5, 10); x += w + (r()>.8 ? 3 : 0); }
  const dome = (cx, rr, y) => { g.beginPath(); g.arc(cx, y, rr, Math.PI, 0); g.fill(); g.fillRect(cx-1, y-rr-6, 2, 6); };
  const minaret = (cx, h) => { g.fillRect(cx-2.5, base-h, 5, h); g.fillRect(cx-4, base-h*.72, 8, 2.5); g.fillRect(cx-3.5, base-h*.46, 7, 2.5); g.beginPath(); g.moveTo(cx-2.5, base-h); g.lineTo(cx, base-h-11); g.lineTo(cx+2.5, base-h); g.fill(); };
  for(let rep = 0; rep < 2; rep++){ const o = rep*W*.5 + (layer ? 60 : 0);
   if(ci===0){ const cx = (o+W*.12)%W; g.fillRect(cx-2.5, base-104, 5, 104); g.beginPath(); g.moveTo(cx-8, base-96); g.lineTo(cx+8, base-96); g.lineTo(cx+5.5, base-107); g.lineTo(cx-5.5, base-107); g.fill(); g.fillRect(cx-1, base-120, 2, 14); minaret((o+W*.3)%W, 74); dome((o+W*.33)%W, 13, base-48); }
   if(ci===1){ const c0 = (o+W*.2)%W; dome(c0, 20, base-46); dome(c0-16, 10, base-42); dome(c0+16, 10, base-42); minaret(c0-26, 84); minaret(c0+26, 84); minaret((o+W*.38)%W, 60); }
   if(ci===2){ const cx = (o+W*.3)%W; g.fillRect(cx-35, base-34, 70, 34); g.fillRect(cx-15, base-52, 30, 20); [-35,35].forEach(d=>{ g.fillRect(cx+d-6, base-46, 12, 46); for(let k=0;k<3;k++) g.fillRect(cx+d-6+k*4.5, base-50, 3, 4); });
    const lx = (o+W*.08)%W; g.beginPath(); g.moveTo(lx-4.5, base); g.lineTo(lx-2.5, base-84); g.lineTo(lx+2.5, base-84); g.lineTo(lx+4.5, base); g.fill(); g.fillRect(lx-4.5, base-91, 9, 7); g.beginPath(); g.moveTo(lx-3.5, base-91); g.lineTo(lx, base-98); g.lineTo(lx+3.5, base-91); g.fill(); } }
  // faint windows so the blocks read as buildings
  g.globalCompositeOperation = 'destination-out'; blocks.forEach(([bx,w,h])=>{ for(let yy=base-h+4; yy<base-4; yy+=6) for(let xx=bx+3; xx<bx+w-3; xx+=5) if(r()>.45){ g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(xx, yy, 2.4, 3); } }); g.globalCompositeOperation = 'source-over';
 });
}
function lkCloudTex(){
 return cvTex(512, 256, (g,W,H)=>{ const r = rng(5); g.clearRect(0,0,W,H);
  const puff = (cx, cy, s) => { for(let k=0;k<9;k++){ const x = cx + (r()-.5)*s*2.2, y = cy + (r()-.5)*s*.5 - Math.abs(x-cx)*.12, rr = s*(.35+r()*.4); const gr = g.createRadialGradient(x, y-rr*.2, rr*.1, x, y, rr); gr.addColorStop(0,'rgba(255,255,255,.95)'); gr.addColorStop(.7,'rgba(255,255,255,.6)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x,y,rr,0,7); g.fill(); } };
  puff(130, 150, 60); puff(360, 110, 76); puff(250, 190, 44); });
}
function lkFar(){
 LK.far = [0,1].map(layer=>{ const m = new T.Mesh(new T.PlaneGeometry(layer ? 560 : 640, layer ? 70 : 80), new T.MeshBasicMaterial({transparent:true, depthWrite:false, fog:false, toneMapped:false})); m.material.userData.noBend = true; m.position.set(0, 0, layer ? -200 : -215); m.renderOrder = -5 + layer; m.frustumCulled = false; G3.scene.add(m); return m; });
 LK.farTex = {};
 LK.clouds = []; const ct = lkCloudTex(); const cm = new T.SpriteMaterial({map:ct, transparent:true, depthWrite:false, fog:false, toneMapped:false, opacity:.9}); cm.userData.noBend = true; LK.cloudMat = cm;
 for(let k=0;k<7;k++){ const s = new T.Sprite(cm); const w = 70 + hsh(k*5)*70; s.scale.set(w, w*.42, 1); s.position.set(-190 + k*62 + hsh(k)*20, 62 + hsh(k*3)*58, -230 - hsh(k*7)*30); s.renderOrder = -6; s.userData.x0 = s.position.x; G3.scene.add(s); LK.clouds.push(s); }
}

/* ---------- build: runs once, right after the game has built its own scene ---------- */
function lkBuild(){
 G3.ren.toneMapping = T.CustomToneMapping;
 lkSky();
 // flat ground pieces need enough slices along the road to follow the curve
 const slice = (m, sx) => { const p = m.geometry.parameters; if(!p) return; const g = p.depth !== undefined ? new T.BoxGeometry(p.width, p.height, p.depth, 1, 1, 56) : new T.PlaneGeometry(p.width, p.height, sx||1, 56); m.geometry.dispose(); m.geometry = g; };
 slice(G3.road, 3); G3.walks.forEach(m=>slice(m, 2)); G3.aos.forEach(m=>slice(m)); G3.curbs.forEach(m=>slice(m)); slice(G3.ground, 12); slice(G3.water, 8); slice(G3.sandRoad, 6);
 G3.nile.children.forEach(m=>{ if(m.isMesh && m.geometry.parameters && m.geometry.parameters.depth === 260) slice(m); });
 // the far landmarks and stars stay put behind the curve
 G3.lm.forEach(g=>g.traverse(o=>{ if(o.material){ o.material.userData.noBend = true; } }));
 // ground: richer asphalt and pavers
 { const rt = lkRoadTex(); rt.repeat.set(1, 260/16); G3.road.material.map = rt; G3.roadTex.dispose(); G3.roadTex = rt; G3.road.material.shininess = 34; G3.road.material.specular.set(0x3a4050);
   const wt = lkWalkTex(); wt.repeat.set(1.25, 260/2.5); G3.walks.forEach(w=>{ w.material.map = wt; }); G3.walkTex.dispose(); G3.walkTex = wt; }
 lkBuildings(); lkPalms(); lkWater();
 G3.lm.forEach((g,i)=>g.children.forEach(o=>{ if(!o.isPoints) o.visible = false; }));
 lkFar();
 // shadows: buildings, lamps, palms, the player
 lkShadowMat();
 G3.bld.forEach(b=>{ const sh = new T.Mesh(LK.bldShGeo || (LK.bldShGeo = new T.BoxGeometry(7, 1, BL-1.4, 1, 10, 1)), LK.shMat); sh.frustumCulled = false; sh.renderOrder = 2; sh.userData.noSh = true; sh.matrixAutoUpdate = false; b.body.add(sh); b.body.userData.lkSh = sh; });
 G3.lamps.forEach(l=>{ l.g.children.forEach(m=>{ if(m.isMesh && m.material.isMeshLambertMaterial) lkCast(m); });
  const pool = new T.Mesh(LK.poolGeo || (LK.poolGeo = new T.PlaneGeometry(7.5, 7.5)), LK.poolMat || (LK.poolMat = new T.MeshBasicMaterial({map:G3.glowTex, color:'#ffcf7a', transparent:true, opacity:.5, blending:T.AdditiveBlending, depthWrite:false, fog:false})));
  pool.rotation.x = -Math.PI/2; pool.position.set(-l.sd*1.6, .05, 0); pool.renderOrder = 1; pool.visible = false; l.g.add(pool); l.pool = pool; });
 LK.lowEnd = (navigator.hardwareConcurrency||8) <= 4 || (navigator.deviceMemory||8) <= 4;
 [G3.palmT, G3.palmC, G3.props].forEach(m=>{ if(m && !(LK.lowEnd && m === G3.palmC)) lkCast(m); });
 lkCast(G3.player.g);
 LK.built = true;
}
const _r3Build = r3Build;
r3Build = function(){ lkShaders(); _r3Build(); try{ lkBuild(); }catch(e){ LK.err = 'build: '+(e && (e.stack||e.message)); }
 // safety net: a phone that cannot compile the new look's shaders goes back to the classic look by itself (once), instead of a broken picture
 try{ if(G3 && G3.ren && G3.ren.debug) G3.ren.debug.onShaderError = function(){ if(LK.shFail) return; LK.shFail = true; LK.err = LK.err || 'shader'; try{ localStorage.setItem('st2_look1', '1'); }catch(e){ return; } try{ if(typeof ev==='function') ev('look2_shader_fail'); }catch(e){} setTimeout(()=>{ try{ location.reload(); }catch(e){} }, 60); }; }catch(e){} };

/* ---------- stage: called when the city changes ---------- */
function lkStage(st){
 const ci = Math.max(0, RST.indexOf(st)), L = CITYLOOK[ci] || CITYLOOK[0]; LK.ci = ci; LK.L = L;
 const U = G3.sky.material.uniforms; U.top.value.set(L.sky[0]); U.mid.value.set(L.sky[1]); U.bot.value.set(L.sky[2]);
 G3.skyBase = L.sky.map(c=>hx(c)); G3.skyRain = -1;
 U.sunDir.value.set(L.sunDir[0], L.sunDir[1], L.sunDir[2]).normalize(); U.sunCol.value.set(L.sunCol); U.glow.value = L.glow; U.size.value = L.sunSize; U.moon.value = L.moon ? 1 : 0;
 G3.scene.fog.color.set(L.fog); G3.scene.fog.near = L.fogN; G3.scene.fog.far = L.fogF;
 G3.hemi.color.set(L.hemi[0]); G3.hemi.groundColor.set(L.hemi[1]); G3.hemi.intensity = G3.hemiBase = L.hemi[2];
 G3.sun.color.set(L.sun[0]); G3.sun.intensity = L.sun[1];
 G3.ren.toneMappingExposure = L.exp; LK.grade.value.set(1, L.sat, L.con, 0); LK.tint.value.set(L.tint);
 G3.rimC.value.set(L.rim[0]); G3.rimS.value = L.rim[1];
 // shadows follow the sun (or the moon)
 LK.shL.value.set(L.shDir[0], L.shDir[1], L.shDir[2]).normalize(); LK.shOp.value = L.shadow; LK.shCol.value.set(L.moon ? '#050824' : ci===2 ? '#2a0f4a' : '#101a4a'); LK.shFog.value.set(L.fogN*.8, L.fogF*.8);
 // far city and clouds take the colour of the hour
 const far = [['#7fa2de','#a6c0ee'],['#c79f6e','#e0c08e'],['#5d2f78','#a4517a'],['#141b52','#1f2a6e']][ci];
 LK.far.forEach((m,layer)=>{ const key = ci+'_'+layer; m.material.map = LK.farTex[key] || (LK.farTex[key] = lkSkylineTex(ci, layer)); m.material.color.set(far[layer]); m.material.needsUpdate = true; });
 { const W = LK.water.uniforms, wc = [['#1a7fc4','#8fd6f2'],['#1a7fc4','#8fd6f2'],['#2a5fae','#ff9f73'],['#0d1b5e','#3a4fb0']][ci]; W.cA.value.set(wc[0]); W.cB.value.set(wc[1]); W.sunCol.value.set(L.sunCol); W.uFogC.value.set(L.fog); W.uFog.value.set(L.fogN, L.fogF*1.15); W.uSunX.value = (st.sea ? -1 : 1) * L.sunDir[0]/Math.max(.3, -L.sunDir[2]) * (ci===2 ? 1 : 0) ; W.uSpark.value = ci===3 ? .7 : 1; }
 LK.cloudMat.color.set(['#ffffff','#fff3d6','#ffb89a','#3a468f'][ci]); LK.cloudMat.opacity = ci===3 ? .5 : .92;
 G3.lamps.forEach(l=>{ if(l.pool) l.pool.visible = !!st.night; });
 G3.road.material.color.set(st.night ? '#b3b8e0' : '#ffffff'); G3.walks.forEach(w=>w.material.color.set(st.night ? '#8f93c4' : '#ffffff'));
 G3.ground.material = r3mat(st.night ? '#2a2f66' : ['#d9c39a','#d6b98a','#d8b08c','#2a2f66'][ci]);
}
const _r3Stage = r3Stage;
r3Stage = function(st){ _r3Stage(st); try{ lkStage(st); }catch(e){ LK.err = 'stage: '+(e && (e.stack||e.message)); } };

/* ---------- every frame, just before the picture is drawn ---------- */
function lkFrame(now, cam){
 const D = R || R3D, dist = D.dist, L = LK.L || CITYLOOK[0];
 // the road swings gently left and right as you travel, and always rolls away over the horizon
 const sway = Math.sin(dist/95)*.6 + Math.sin(dist/41 + 1.7)*.4;
 LK.bend.value.x = sway * .00028;
 // light comes from where the sun is in the sky
 G3.sun.position.set((D.x||0)*LW + L.shDir[0]*20, L.shDir[1]*20, -L.shDir[2]*8 + 2);
 G3.roadTex.offset.y = (dist/16) % 1;
 { const W = LK.water.uniforms; W.uT.value = now/1000; W.uDist.value = dist; }
 // the chaser runs on its own two legs and shakes its pencil
 if(G3.chaser && G3.chaser.userData.head){ const h = G3.chaser.userData.head; h.rotation.y = Math.sin(now/700)*.5; h.position.y += 0; if(G3.chaser.userData.beacon){ const sc = 1 + Math.sin(now/90)*.35; G3.chaser.userData.beacon.scale.set(sc*1.2, sc*1.2, 1); } }
 if(LK.chaser && LK.chaser === G3.chaser && LK.chaser.visible){ const c = LK.chaser.userData.lk, t = now/85; c.legs[0].rotation.x = Math.sin(t)*1.0; c.legs[1].rotation.x = -Math.sin(t)*1.0; c.arms[1].rotation.x = 2.5 + Math.sin(now/130)*.35; c.arms[0].rotation.x = 1.2 + Math.sin(t)*.5; c.arms[0].rotation.z = -.3; c.body.rotation.z = Math.sin(t)*.07; c.body.position.y = 1.15 + Math.abs(Math.cos(t))*.12; }
 const p = G3.player, px = (D.x||0)*LW, ride = R && R.riding; if(!R || R.phase==='run') LK.endK = 0;
 // a phone that struggles drops the small shadows first (the game already lowers its own resolution)
 if(G3.low && !LK.lowDone){ LK.lowDone = true; [G3.palmT, G3.palmC, G3.props].forEach(m=>{ if(m && m.userData.lkSh) m.userData.lkSh.visible = false; }); G3.lamps.forEach(l=>l.g.traverse(o=>{ if(o.userData.lkSh === true) o.visible = false; })); LK.clouds.forEach((c,i)=>{ c.visible = i%2===0; }); }
 // the chaser stays where you can see it, just off your shoulder
 if(G3.chaser && G3.chaser.visible && R){ const cd = R.chase, side = D.x>.3 ? -1 : 1; G3.chaser.position.x = px + side*1.02; G3.chaser.position.z = 1.25 + cd*.46; G3.chaser.scale.setScalar(G3.chaser.userData.kind==='blob' ? .5 : .56); G3.chaser.rotation.y = -side*.22 + Math.sin(now/400)*.12;
  // a nervous look over the shoulder when it gets close
  const near = cd < 1.9 && !ride && Math.sin(now/520) > .35; LK.glance = (LK.glance||0) + ((near ? side*1.25 : 0) - (LK.glance||0))*.14; p.head.rotation.y += LK.glance; } else LK.glance = 0;
 if(p.badge) p.badge.visible = !!LK.photo && !(p.jet && p.jet.visible);
 // fire mode: a warm aura around the runner
 { const on = !!(R && R.fire>0); if(on && !LK.fireGlow){ LK.fireGlow = new T.Sprite(new T.SpriteMaterial({map:G3.glowTex, color:'#ff7a1a', transparent:true, blending:T.AdditiveBlending, depthWrite:false, opacity:.75})); LK.fireGlow.position.y = 1.0; p.g.add(LK.fireGlow); }
  if(LK.fireGlow){ LK.fireGlow.visible = on; if(on){ const s = 2.8 + Math.sin(now/60)*.3; LK.fireGlow.scale.set(s, s*1.25, 1); } } }
 // camera
 if(R && R.intro>0){ // mission start: the camera swings in from the side, then settles behind you
  const k0 = Math.max(0, Math.min(1, R.intro/2.6)), e = k0*k0*(3-2*k0), a = e*2.4, rad = 6.2 - 2.0*Math.sin(Math.PI*e);
  const sdc = R.st.sea ? 1 : R.st.nile ? -1 : 1, e2 = Math.min(1, e*2.4); cam.position.set(Math.max(-3.6, Math.min(3.6, px + sdc*Math.sin(a)*rad)), 3.5 - 1.8*e, Math.cos(a)*rad + .2*e); cam.up.set(0,1,0); cam.lookAt(lerp(px*.6, px, e2), lerp(1.25, 1.3, e2), lerp(-9, -.3, e2)); { const hk = Math.max(0, Math.min(1, (e-.35)/.3)); p.head.rotation.y += -sdc*.95*hk*hk*(3-2*hk); } }
 else if(R && (R.phase==='won' || R.phase==='over')){ LK.endK = Math.min(1, (LK.endK||0) + .03); const e = LK.endK*LK.endK*(3-2*LK.endK); cam.position.set(lerp(cam.position.x, px + .5, e), lerp(cam.position.y, R.phase==='won' ? 2.1 : 2.4, e), lerp(cam.position.z, 4.3, e)); cam.lookAt(px, lerp(1.25, R.phase==='won' ? 1.25 : .7, e), lerp(-9, 0, e));
  if(R.phase==='over' && G3.chaser){ G3.chaser.visible = true; G3.chaser.position.set(px - 1.25, 0, -.5); G3.chaser.rotation.y = Math.PI*.82 + Math.sin(now/300)*.1; } }
 else if(ride==='jet'){ cam.position.x += (px*.85 - cam.position.x)*.6; cam.position.y = D.y*.62 + 2.4; cam.position.z = 6.6; cam.lookAt(px*.9, D.y*.86 + .2, -9); }
 if(LK.meOpen && !R){ p.g.rotation.y = Math.PI + Math.sin(now/900)*.5; cam.position.set(px, 2.0, 3.6); cam.lookAt(px, .25, 0); }
 cam.rotateX(.045); cam.rotateZ(-(D.lean||0)*.018);
 // far layers drift with the camera so the city feels deep
 const cx = cam.position.x; LK.far.forEach((m,layer)=>{ m.position.x = cx*(layer ? .55 : .7) + sway*(layer ? -9 : -6); m.position.y = (layer ? 20 : 27) + cam.position.y*.5; m.updateMatrix(); });
 LK.clouds.forEach((s,k)=>{ s.position.x = s.userData.x0 + cx*.8 + ((now/1000*(1.2+k*.15)) % 60) - 30; });
}
// a hit you can feel: a short freeze-frame beat and a burst of stars
const _rHit = rHit;
rHit = function(o){ const h0 = R ? R.hearts : 0; _rHit(o); try{ if(R && R.hearts < h0){ R.slowT = Math.max(R.slowT||0, .16); if(G3 && G3.on){ r3Burst(R.x*LW, 1.2, -.6, 14, '#ffffff'); r3Burst(R.x*LW, 1.0, -.4, 10, '#FF3B5C'); } } }catch(e){} };
const _r3Draw = r3Draw;
r3Draw = function(now){
 const ren = G3.ren, rr = ren.render;
 ren.render = function(sc, cam){ ren.render = rr; try{ lkFrame(now, cam); }catch(e){ LK.err = 'frame: '+(e && (e.stack||e.message)); } rr.call(ren, sc, cam); };
 try{ _r3Draw(now); } finally { ren.render = rr; }
};

/* ---------- my character: three looks and an optional selfie for the face. The photo is kept on this phone only (never uploaded, never shown to others). ---------- */
const FACE_KEY = 'st2_face';
const faceGet = () => { try{ const v = localStorage.getItem(FACE_KEY); if(v) return v; }catch(e){} return LK.faceMem || null; };
const faceSet = url => { LK.faceMem = url || null; LK.faceTemp = false; try{ if(url) localStorage.setItem(FACE_KEY, url); else localStorage.removeItem(FACE_KEY); if(url && localStorage.getItem(FACE_KEY) !== url) LK.faceTemp = true; }catch(e){ LK.faceTemp = !!url; } lkHudFace(); };
function lkFaceApply(p0){
 const p = p0 || (G3 && G3.player); if(!p || !p.face) return; const url = faceGet();
 if(!url){ p.face.material.map = lkFaceTex(); p.face.material.needsUpdate = true; LK.photo = null; if(p.badge) p.badge.visible = false; return; }
 const img = new Image(); img.onload = ()=>{ const t = cvTex(256, 256, (g,W)=>{ g.clearRect(0,0,W,W); g.save(); g.beginPath(); g.arc(W/2,W/2,W/2-4,0,7); g.clip(); g.drawImage(img,0,0,W,W); g.restore();
   g.globalCompositeOperation = 'destination-out'; const gr = g.createRadialGradient(W/2,W/2,W/2-26,W/2,W/2,W/2-3); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0,0,W,W); g.globalCompositeOperation = 'source-over'; });
  if(LK.photoTex) LK.photoTex.dispose(); LK.photoTex = t; p.face.material.map = t; p.face.material.needsUpdate = true; LK.photo = url; if(p.badge){ p.badge.material.map = t; p.badge.material.needsUpdate = true; p.badge.visible = true; } };
 img.src = url;
}
function lkAvatar(kind){ S.avatar = kind; save(); const p = G3 && G3.player; if(!p || !p.headM) return; const g = lkHeadGeo(kind); p.headM.geometry = g; if(p.headM.userData.lkSh && p.headM.userData.lkSh.isMesh) p.headM.userData.lkSh.geometry = g; p.face.geometry = lkFaceGeo(kind); p.kind = kind; }
function lkMeSheet(){
 const ar = S.lang==='ar', kind = (S.avatar==='g' || S.avatar==='h') ? S.avatar : 'b', has = faceGet(), crop = LK.crop;
 const opt = (k, ic, t) => `<button class="lkopt${kind===k?' on':''}" data-lk="av" data-v="${k}"><i>${ic}</i><span>${t}</span></button>`;
 rScr(`<div class="lkme"><div class="rback"><button class="rlink" data-lk="back">${ar?'→ رجوع':'← Back'}</button></div>
  <h2>${ar?'شخصيتي':'My character'}</h2>
  <div class="lkrow">${opt('b','🧑',ar?'ولد':'Boy')}${opt('g','👧',ar?'بنت':'Girl')}${opt('h','🧕',ar?'بنت بحجاب':'Hijab')}</div>
  <div class="lkph">${crop ? `<canvas id="lkcv" width="240" height="240"></canvas><input id="lkzoom" type="range" min="1" max="3" step="0.01" value="${crop.z}"><p class="lkhint">${ar?'حرّك الصورة وكبّرها لحد ما وشك يملى الدايرة':'Drag and zoom until your face fills the circle'}</p><div class="lkbt"><button class="hmplay sm" data-lk="saveph"><b>${ar?'تمام ✓':'Done ✓'}</b></button><button class="rlink" data-lk="cancelph">${ar?'إلغاء':'Cancel'}</button></div>`
   : `<div class="lkprev">${has ? `<img src="${has.replace(/"/g,'')}" alt="">` : '<i>🙂</i>'}</div><p class="lkhint lkt">${has ? (ar?'دي صورتك في اللعبة. تحب تغيّرها؟':'This is your photo in the game. Change it?') : (ar?'العب بصورتك: وشك يبقى وش اللاعب':'Play with your photo: your face on the runner')}</p><div class="lkbt"><button class="hmplay sm" data-lk="photo" data-v="cam"><b>📸 ${ar?'صوّر نفسك':'Take a selfie'}</b></button><button class="hmplay sm alt" data-lk="photo" data-v="pick"><b>🖼️ ${ar?'من صورك':'From photos'}</b></button></div>${has ? `<button class="rlink" data-lk="delph">${ar?'شيل الصورة':'Remove photo'}</button>` : ''}`}
   ${LK.phErr ? `<p class="lknote lkerr">${ar?'الصورة دي ماتفتحتش. جرّب صورة تانية.':'That picture could not be opened. Try another one.'}</p>` : ''}${has && LK.faceTemp ? `<p class="lknote lkerr">${ar?'الموبايل مش سامح بالحفظ، فالصورة هتفضل لحد ما تقفل الصفحة بس.':'This phone is not allowing saving, so the photo stays only until you close the page.'}</p>` : ''}
   <p class="lknote">🔒 ${ar?'صورتك بتفضل على موبايلك بس، ومش بتتبعت لأي حد.':'Your photo stays on this phone only. It is never sent anywhere.'}</p></div></div>`);
 const sc = document.getElementById('rscr'), cd = sc.querySelector('.rcard'); if(cd) cd.classList.add('glass'); sc.classList.add('home'); LK.meOpen = true;
 if(crop) lkCropInit();
}
function lkCropDraw(){ const c = LK.crop, cv = document.getElementById('lkcv'); if(!c || !cv) return; const g = cv.getContext('2d'), W = 240, k = Math.max(W/c.img.width, W/c.img.height)*c.z, w = c.img.width*k, h = c.img.height*k;
 c.ox = Math.max(-(w-W)/2, Math.min((w-W)/2, c.ox)); c.oy = Math.max(-(h-W)/2, Math.min((h-W)/2, c.oy)); g.clearRect(0,0,W,W); g.drawImage(c.img, (W-w)/2 + c.ox, (W-h)/2 + c.oy, w, h); }
function lkCropInit(){ const cv = document.getElementById('lkcv'), z = document.getElementById('lkzoom'), c = LK.crop; if(!cv || !c) return; lkCropDraw();
 const pts = new Map(); let drag = null, pin = null; const two = () => { const a = [...pts.values()]; return Math.hypot(a[0][0]-a[1][0], a[0][1]-a[1][1]) || 1; };
 cv.addEventListener('pointerdown', e=>{ e.preventDefault(); pts.set(e.pointerId, [e.clientX, e.clientY]); try{ cv.setPointerCapture(e.pointerId); }catch(_){} if(pts.size===2){ pin = [two(), c.z]; drag = null; } else if(pts.size===1) drag = [e.clientX - c.ox, e.clientY - c.oy]; });
 cv.addEventListener('pointermove', e=>{ if(!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if(pts.size===2 && pin){ c.z = Math.max(1, Math.min(3, pin[1]*two()/pin[0])); if(z) z.value = c.z; lkCropDraw(); }
  else if(drag){ c.ox = e.clientX - drag[0]; c.oy = e.clientY - drag[1]; lkCropDraw(); } });
 ['pointerup','pointercancel','pointerleave'].forEach(n=>cv.addEventListener(n, e=>{ pts.delete(e.pointerId); pin = null; drag = null; if(pts.size===1){ const a = [...pts.values()][0]; drag = [a[0] - c.ox, a[1] - c.oy]; } }));
 if(z) z.addEventListener('input', ()=>{ c.z = +z.value; lkCropDraw(); }); }
/* The picker input sits in the page while it is open (iPhone can drop the answer of an input that is not in the page).
   'cam' opens the front camera, 'pick' opens the phone's photos. A big photo is shrunk once, so dragging stays smooth on old phones. */
function lkPickPhoto(mode){ const old = document.getElementById('lkfile'); if(old) old.remove();
 const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'lkfile'; if(mode==='cam') inp.setAttribute('capture', 'user');
 inp.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(inp);
 inp.addEventListener('change', ()=>{ const f = inp.files && inp.files[0]; inp.remove(); if(!f) return; lkLoadPhoto(f); }); inp.click(); }
function lkLoadPhoto(f){ let url = ''; const fail = ()=>{ try{ URL.revokeObjectURL(url); }catch(_){} LK.phErr = true; LK.crop = null; lkMeSheet(); };
 try{ url = URL.createObjectURL(f); }catch(e){ return fail(); }
 const img = new Image(); img.onerror = fail;
 img.onload = ()=>{ try{ const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height; if(!iw || !ih) return fail();
   const k = Math.min(1, 720/Math.max(iw, ih)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(iw*k)); cv.height = Math.max(1, Math.round(ih*k)); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
   try{ URL.revokeObjectURL(url); }catch(_){} LK.phErr = false; LK.crop = {img:cv, z:1.2, ox:0, oy:0}; lkMeSheet(); }catch(e){ fail(); } };
 img.src = url; }
function lkSavePhoto(){ const c = LK.crop; if(!c) return; const W = 256, cv = document.createElement('canvas'); cv.width = cv.height = W; const g = cv.getContext('2d'), q = W/240, k = Math.max(240/c.img.width, 240/c.img.height)*c.z*q, w = c.img.width*k, h = c.img.height*k;
 g.drawImage(c.img, (W-w)/2 + c.ox*q, (W-h)/2 + c.oy*q, w, h); let out = ''; try{ out = cv.toDataURL('image/jpeg', .85); }catch(e){} if(!/^data:image\//.test(out)){ LK.phErr = true; LK.crop = null; return lkMeSheet(); } faceSet(out); LK.crop = null; lkFaceApply(); lkMeSheet(); }
LK.api = {me:lkMeSheet, avatar:lkAvatar, face:lkFaceApply, load:lkLoadPhoto, save:lkSavePhoto, set:faceSet, get:faceGet};
document.addEventListener('click', e=>{ const b = e.target && e.target.closest && e.target.closest('[data-lk]'); if(!b) return; const a = b.dataset.lk;
 try{ SFX.tap(); }catch(_){}
 if(a==='me') lkMeSheet();
 else if(a==='back'){ LK.meOpen = false; LK.crop = null; rMenu(); }
 else if(a==='av'){ lkAvatar(b.dataset.v); lkMeSheet(); }
 else if(a==='photo'){ LK.phErr = false; lkPickPhoto(b.dataset.v); }
 else if(a==='saveph') lkSavePhoto();
 else if(a==='cancelph'){ LK.crop = null; lkMeSheet(); }
 else if(a==='delph'){ faceSet(null); lkFaceApply(); lkMeSheet(); } });
// a "my character" tile on the home screen
const _rMenu = rMenu;
function lkMeTile(){ try{ const row = document.querySelector('#rscr .hmrow'); if(row && !row.querySelector('[data-lk]')){ const b = document.createElement('button'); b.className = 'hmtile'; b.dataset.lk = 'me'; b.innerHTML = `<i>${S.avatar==='h' ? '🧕' : S.avatar==='g' ? '👧' : '🧑'}</i><span>${S.lang==='ar' ? 'شخصيتي' : 'My look'}</span>`; row.insertBefore(b, row.firstChild); } }catch(e){} }
rMenu = function(){ LK.meOpen = false; const r = _rMenu.apply(this, arguments); lkMeTile(); return r; };
Object.keys(_rMenu).forEach(k=>{ rMenu[k] = _rMenu[k]; });
lkMeTile(); setTimeout(lkMeTile, 400); setTimeout(lkMeTile, 1500);
// the player's photo next to the hearts
const _rUpdHud = rUpdHud;
function lkHudFace(){ try{ const url = faceGet(), h1 = document.querySelector('#rhud .rh1'); if(!h1) return; let sp = h1.querySelector('.lkav');
  if(!url){ if(sp) sp.remove(); return; }
  if(!sp){ sp = document.createElement('span'); sp.className = 'rhp lkav'; const im = document.createElement('img'); im.alt = ''; sp.appendChild(im); h1.insertBefore(sp, h1.firstChild); }
  const im = sp.firstChild; if(im && im.getAttribute('src') !== url) im.src = url; }catch(e){} }
rUpdHud = function(){ const r = _rUpdHud.apply(this, arguments); lkHudFace(); return r; };
{ const st = document.createElement('style'); st.textContent = `.lkme{text-align:center}.lkme h2{margin:2px 0 12px;font:400 26px Lalezar,"Lilita One","Readex Pro",sans-serif}
.lkrow{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
.lkopt{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px;border-radius:16px;border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.1);color:inherit;font:inherit;font-weight:700;font-size:13px;cursor:pointer}
.lkopt i{font-style:normal;font-size:30px;line-height:1.1}.lkopt.on{border-color:#FFD23F;background:rgba(255,210,63,.2)}
.lkprev{width:104px;height:104px;border-radius:50%;margin:0 auto 10px;overflow:hidden;border:3px solid #FFD23F;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.12)}.lkprev img{width:100%;height:100%;object-fit:cover}.lkprev i{font-style:normal;font-size:52px}
#lkcv{width:240px;height:240px;border-radius:50%;border:3px solid #FFD23F;touch-action:none;display:block;margin:0 auto 8px;background:#111}
#lkzoom{width:220px}.lkhint,.lknote{font-size:12.5px;opacity:.88;margin:8px 0 0}
.hmplay.sm{min-height:48px;padding:10px 20px;width:auto;display:inline-flex;animation:none}.lkbt{display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap}.hmplay.sm.alt{background:rgba(255,255,255,.16);box-shadow:none;color:inherit;border:2px solid rgba(255,255,255,.3)}.lkt{margin:0 0 10px}.lkerr{color:#FFD23F;opacity:1}
.rhp.lkav{padding:2px}.rhp.lkav img{width:30px;height:30px;border-radius:50%;display:block;object-fit:cover}`; document.head.appendChild(st); }
})();
