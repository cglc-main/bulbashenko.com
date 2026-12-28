// The engine of the typewriter design (new.bulbashenko.com): the skeleton, the typewriter and the paper, drawn with
// characters in WebGL2. Without WebGL2 the scene is not drawn, and TypewriterSite.tsx gives the keys a look of their
// own. Exported from the design canvas "Скелет за машинкой" as it is; TypewriterSite.tsx mounts it with
// window.Typist.mount(). Kept apart from the React code on purpose: it drives the DOM it is given (the sheet, the
// keys) by itself.
/* eslint-disable */
// typist: a skeleton that holds a typewriter, drawn with characters, and the endless paper that runs through it.
// The paper is real HTML in a real scroll container. Opening a section never goes back: the next sheet is typed below the last one,
// the old sheet rides up, bends back over the curl and goes down into the shredder that stands behind. When the pack runs out, the skeleton takes a new one from the cupboard.
// Nothing eases. Scripts are generators that set one pose per tick, 12 ticks a second, and the scene is drawn only when a pose changes.
(() => {
if (window.Typist) return; // reading edition: fixed type, one roll
const SETS = { blocks: ' ░▒▓█', shape: " .'`,:;-_~=+*^\"|/\\()<>[]{}!?ilcvxzjtLJTYVXCUOQ017425#%&$@MW8B" };
const ALL = [...new Set([...SETS.shape, ...SETS.blocks])], MAXG = 72;
const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const SCENE = `#version 300 es
precision highp float;
out vec4 o;
// 1 unit = 100 CSS px on the plane of the sheet, z = 0. x right, y up, z towards the viewer.
// The camera looks straight at the sheet, so the HTML stays flat, but everything else has real depth: hands and keys come closer, the shredder stands far behind.
uniform vec2 uRes, uView, uLook; uniform vec3 uCam; uniform float uJaw, uHair, uSway;
uniform vec4 uHead, uEye[2], uHnd[2], uRig, uPap, uMac, uBed, uCup, uShr, uPack, uKeyN, uKey[10], uFeedAt; uniform vec3 uRot, uChest, uSho[2], uElb[2], uWri[2], uFloor;
uniform float uKeyZ[10], uF, uLift[8], uBall, uHit, uFeed, uDoor, uNoTail, uStack, uPile, uSpill, uLamp, uTurn, uLeft, uKind, uLight, uBack, uLift0;
uniform vec4 uBig, uGear; uniform float uSpin, uCog, uPair; uniform vec2 uCut; uniform float uTall; uniform float uMir, uTop; uniform vec3 uA[26], uB[26], uSpine[14], uSpN[14], uLeg[6], uBodyC, uBodyH; uniform float uLean, uPer; uniform int uLit;
float smin(float a, float b, float k){ float h = max(k - abs(a-b), 0.) / k; return min(a,b) - h*h*k*.25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float ell(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0-1.)/max(k1, 1e-4); }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/dot(ba,ba), 0., 1.); return length(pa-ba*h)-r; }
float box(vec3 p, vec3 b, float r){ vec3 q = abs(p)-b+r; return length(max(q,0.)) + min(max(q.x,max(q.y,q.z)),0.) - r; }
float cylx(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.yz), p.x))-vec2(r,h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float tor(vec3 p, float R, float r){ return length(vec2(length(p.xz)-R, p.y)) - r; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c,-s,s,c); }
float grain(){ return uView.x/uRes.x; } // how wide one sample is: small parts are drawn simpler when the characters are big
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
vec2 U(vec2 a, vec2 b){ return a.x < b.x ? a : b; }
// materials: 0 bone, 1 void, 2 hot, 3 metal, 4 machine, 5 rubber, 6 paper, 7 cupboard, 8 shredder, 9 floor, 10 small keys, 11 section keys, 12 the key that is down

vec2 skull(vec3 p){
  p.y += .12;
  vec3 q = vec3(abs(p.x), p.yz);
  float d = ell(q-vec3(0.,.36,-.14), vec3(.84,.84,1.));
  d = smin(d, ell(q-vec3(0.,.40,.30), vec3(.70,.62,.60)), .2);
  d = smin(d, ell(q-vec3(0.,-.36,.44), vec3(.42,.40,.42)), .16);
  d = smin(d, cap(q, vec3(.30,-.20,.80), vec3(.71,-.10,.28), .10), .09);
  int side = p.x > 0. ? 1 : 0; vec4 ey = uEye[side];
  // the brow bends with the mood
  float br = clamp(ey.z, -.6, .6)*.16, up = (ey.x-1.)*.22-ey.y*.08;
  d = smin(d, cap(q, vec3(.10,.15-br+up,.91), vec3(.56,.25+br+up,.66), .10), .09);
  d = smax(d, -ell(q-vec3(.93,.05,.32), vec3(.20,.32,.40)), .12);
  d = smax(d, -ell(q-vec3(.52,-.54,.60), vec3(.17,.24,.28)), .1);
  vec3 e = q-vec3(.335,-.015,.92); e.xy *= rot(.16);
  float hole = ell(e, vec3(.29,.27,.46)); d = smax(d, -hole, .02);
  vec3 n = q-vec3(.062,-.30,.95); n.xy *= rot(-.28);
  float nose = ell(n, vec3(.10,.19,.34)); d = smax(d, -nose, .02); hole = min(hole, nose);
  d = smax(d, -cap(p, vec3(.22,.98,.62), vec3(.40,.62,.80), .016), .02);
  d = smax(d, -cap(p, vec3(.40,.62,.80), vec3(.30,.48,.90), .014), .02);
  vec2 c = vec2(q.x, q.z-.40); float ang = atan(c.x, c.y), r = length(c);
  float g = .05*smoothstep(.72, 1., abs(cos(ang*7.)));
  float th = max(abs(r-.415)-.055, abs(q.y+.735)-.095) + g;
  d = smin(d, max(th, -c.y-.05), .03);
  vec2 res = vec2(d, hole < -.004 || (hole < .012 && d < .02 && q.z < .80) ? 1. : 0.);
  vec3 j = q-vec3(0.,-.22,-.04); j.yz *= rot(-uJaw); j += vec3(0.,-.22,-.04);
  float m = cap(j, vec3(0.,-1.06,.80), vec3(.20,-1.05,.73), .125);
  m = smin(m, cap(j, vec3(.20,-1.05,.73), vec3(.55,-.84,.10), .105), .08);
  m = smin(m, cap(j, vec3(.55,-.84,.10), vec3(.62,-.24,-.04), .085), .08);
  c = vec2(j.x, j.z-.40); ang = atan(c.x, c.y); r = length(c);
  g = .05*smoothstep(.72, 1., abs(cos(ang*7.)));
  m = smin(m, max(max(abs(r-.385)-.05, abs(j.y+.915)-.085) + g, -c.y-.05), .03);
  res = U(res, vec2(m, 0.));
  res = U(res, vec2(ell(q-vec3(0.,-.72,.34), vec3(.32,.30,.34)), 1.));
  // eyes: a lamp with two lids. x size, y upper lid, z slant, w lower lid
  vec3 pu = q-vec3(.335,-.02,.72); pu.x -= uLook.x*.085*sign(p.x); pu.y -= uLook.y*.075;
  float er = .158*ey.x, ed = length(pu)-er;
  ed = max(ed, pu.y+pu.x*-ey.z-er*(1.-2.02*ey.y)); ed = max(ed, -pu.y-abs(pu.x)*.35*step(.01, ey.w)-er*(1.-2.02*ey.w));
  res = U(res, vec2(ed, 2.));
  // mohawk
  vec3 h = p-vec3(0.,.36,-.14); float a = atan(h.y, h.z), st = .235;
  float id = clamp(floor((a-.42)/st+.5), 0., 9.); float a0 = .42 + id*st;
  vec2 hy = vec2(h.z*cos(a0)+h.y*sin(a0), -h.z*sin(a0)+h.y*cos(a0));
  float len = (.70 - abs(id-3.5)*.055 + .04*sin(uSway*1.7+id))*uHair;
  float t = clamp((hy.x-.80)/len, 0., 1.);
  float sp = (length(vec3((h.x-uRot.z*.5*t*t)*1.1, hy.y, hy.x-(.80+t*len))) - mix(.125,.004,t))*.80;
  res = U(res, vec2(sp, 2.));
  vec3 er2 = p-vec3(-.70,-.58,-.08); er2.xy *= rot(1.57);
  return U(res, vec2(tor(er2, .12, .03), 3.));
}
float bone(vec3 p, vec3 a, vec3 b, float r){ return smin(cap(p,a,b,r), min(length(p-a), length(p-b))-r*1.75, r*1.2); }
vec2 head(vec3 p){
  vec3 q = (p-uHead.xyz)/uHead.w;
  float far = length(q-vec3(0.,.3,0.));
  if (far > 2.7) return vec2((far-2.25)*uHead.w, 0.);
  q.xy *= rot(uRot.z); q.yz *= rot(uRot.y); q.xz *= rot(uRot.x);
  vec2 r = skull(q); r.x *= uHead.w*.88; return r;
}
// Hand frame: the fingers point along +x, the palm is behind at x = -1.6.
vec3 hf(vec3 p, int i){ vec2 w = p.xy-uHnd[i].xy; w *= rot(uHnd[i].w); return vec3(w, p.z-uHnd[i].z)/uF; }
vec2 hand(vec3 p, int i){
  vec3 q = hf(p, i); float b = length(q+vec3(.5,0.,-.2))-2.2; if (b > .5) return vec2(b*uF, 0.);
  vec2 res = vec2(9., 0.); float w = 9.;
  for (int j = 0; j < 4; j++) {
    float y = (1.5-float(j))*.50, L = max(uLift[i*4+j], 0.), C = max(-uLift[i*4+j], 0.), n = j == 0 ? .92 : j == 3 ? .80 : 1.;
    vec3 a = vec3(-.62, y*.92, -.1), c = vec3(-.02, y, .46+.4*L), d = vec3(.50*n-.22*L, y*1.03, .50+.9*L), e = vec3(.92*n-.60*L, y*1.05, .26+.9*L);
    d = mix(d, vec3(.34, y, .66), C); e = mix(e, vec3(.06, y*.98, .10), C);
    float f = min(bone(q, a, c, .15), min(bone(q, c, d, .15), bone(q, d, e, .13)));
    res = U(res, vec2(f*.9, 0.)); res = U(res, vec2(ell(q-e-vec3(.13,0.,.06), vec3(.16,.11,.13))*.8, 2.));
    float yy = (1.5-float(j))*.46; w = min(w, bone(q, vec3(-.62,yy,-.1), vec3(-1.45,yy*.45,-.15), .19));
  }
  w = smin(w, length(q-vec3(-1.62,0.,-.15))-.30, .15);
  res = U(res, vec2(w*.85, 0.)); res.x *= uF; return res;
}
// The skeleton stands sideways: a hunched spine from the pelvis up and over, the head hanging from its end, the ribs in front of it.
vec2 body(vec3 p){
  vec2 res = vec2(9., 0.); float k = uHead.w, far = box(p-uBodyC, uBodyH, 0.);
  if (far > .5) res = vec2(far-.1, 0.);
  else {
    float sp = 9.; for (int i = 0; i < 14; i++) { vec3 d = p-uSpine[i]; sp = min(sp, length(d*vec3(1.,1.05,1.))-.20*k); if (i%2 == 0) sp = min(sp, cap(d, vec3(0.), uSpN[i]*.40*k, .075*k)); }
    vec3 r = (p-uChest)/k; r.xy *= rot(uLean); r.y += r.x*.34;
    float shell = abs(ell(r, vec3(.84,1.34,.84)))-.07, slot = abs(mod(r.y+9.1, .52)-.26)-.135;
    float rib = max(max(shell, slot), max(abs(r.y+.02)-1.22, -r.z-.05));
    float leg = 9.; for (int i = 0; i < 2; i++) { leg = min(leg, bone(p, uLeg[i*3], uLeg[i*3+1], .13*k)); leg = min(leg, bone(p, uLeg[i*3+1], uLeg[i*3+2], .11*k)); }
    vec3 h = (p-uSpine[13])/k; float pel = max(abs(ell(h-vec3(.10,-.12,0.), vec3(.52,.46,.66)))-.07, -(h.y+h.x*.5+.36)); 
    res = vec2(min(min(sp, rib*.66*k), min(leg, pel*.7*k))*.85, 0.);
  }
  for (int i = 0; i < 2; i++) {
    float a = bone(p, uSho[i], uElb[i], .135*k);
    vec3 ax = normalize(uElb[i]-uWri[i]), side = normalize(cross(ax, vec3(0.,.35,1.))), n = side*.105*k;
    a = min(a, uBack > .5 ? min(bone(p, uElb[i]+n, uWri[i]+n*.7, .072*k), bone(p, uElb[i]-n, uWri[i]-n*.7, .085*k)) : bone(p, uElb[i], uWri[i], .135*k));
    res = U(res, vec2(a*.9, 0.));
    res = U(res, hand(p, i));
  }
  return res;
}
// Into the frame that moves with the machine. x from its middle, y from the line where it types.
vec3 rig(vec3 p){ vec2 w = p.xy-uRig.xy; w *= rot(uRig.z); return vec3(w.x, w.y+uRig.w, p.z); }
vec2 machine(vec3 w){
  vec3 p = rig(w); float W = uMac.x, s = uMac.z, P = uPap.y; vec2 b0 = uBed.xy, b1 = uBed.zw; // the bed runs from (y,z) b0 under the sheet to b1 near the viewer
  float far = box(p-vec3(0.,(uPap.z+b1.x)*.5,.5), vec3(W+1.2*s, (uPap.z-b1.x)*.5+.5*s, b1.y+.3), 0.); if (far > .5) return vec2(far-.1, 4.);
  vec3 c = p-vec3(0., uPap.z, -.20*s); vec2 r = uBack > .5 && uNoTail < .5 ? vec2(cylx(c, .22*s, P), 6.) : vec2(9., 6.); // on a narrow screen the sheet ends in a curl
  if (p.y >= 1.2*s) r.x = min(r.x, p.y-1.2*s+.25*s); // the body is skipped up here, but a slanted ray must not jump past it
  else {
    // body: a round hood behind the type line, a sloping bed with two cheeks in front
    float bo = box(p-vec3(0.,-.46*s,-.12*s), vec3(W-.16*s, .40*s, .62*s), .26*s);
    vec2 d = normalize(b1-b0); float len = length(b1-b0); vec2 q2 = p.yz-b0; vec2 q = vec2(dot(q2, d), dot(q2, vec2(-d.y, d.x)*-1.)); // along the slope, and out of it
    float bed = box(vec3(p.x, q.x-len*.5, q.y+.30*s), vec3(W-.10*s, len*.5+.10*s, .26*s), .10*s);
    float ch = box(vec3(abs(p.x)-W+.12*s, q.x-len*.5, q.y+.12*s), vec3(.17*s, len*.5+.16*s, .30*s), .14*s);
    bo = smin(smin(bo, bed, .10*s), ch, .05*s);
    r = U(r, vec2(bo*.92, 4.));
    r = U(r, vec2(box(p-vec3(0.,-.11*s,.18*s), vec3(P+.08*s,.06*s,.10*s), .03*s), 5.));
    // the chrome: a lip along the front, a strip with two bolts on each cheek
    r = U(r, vec2(box(vec3(p.x, q.x-len-.02*s, q.y+.02*s), vec3(W-.34*s, .045*s, .06*s), .02*s), 3.2));
    vec3 c3 = vec3(abs(p.x)-W+.12*s, q.x-len*.5, q.y-.17*s); r = U(r, vec2(box(c3, vec3(.045*s, len*.5-.16*s, .03*s), .015*s), 3.2)); c3.y = abs(c3.y)-len*.5+.02*s; r = U(r, vec2(ell(c3, vec3(.11,.11,.08)*s)*.8, 3.2));
    // two ribbon reels where the lower row leaves room, and a dial on the other side of it
    bool fine = grain() < .035*s; float a0 = -W+.66*s, a1 = uKey[7].x-uKey[7].z-.16*s, z8 = uKey[8].x+uKey[8].z+.08*s, z9 = W-.34*s;
    if (uKey[7].z > .01 && a1-a0 > .7*s) {
      bool pair = a1-a0 > 1.15*s; float R = min(.25*s, (a1-a0)*.5), apart = pair ? (a1-a0)*.5-R : 0., qy = dot(vec2(uKey[7].y, uKeyZ[7]-.1*s)-b0, d); vec3 e = vec3(p.x-(a0+a1)*.5, q.x-qy, q.y+.02*s); float sd = e.x < 0. ? -1. : 1.; if (pair) r = U(r, vec2(box(e-vec3(0.,-R*.80,.02*s), vec3(apart, .02*s, .03*s), .01*s), 1.));
      e.x -= sd*apart; float rr = length(e.xy), an = atan(e.y, e.x)-uTurn*1.3+.8+sd*.45; vec2 f = abs(vec2(rr, e.z))-vec2(R, .08*s); bool slot = rr > R*(fine ? .40 : .30) && rr < R*(fine ? .80 : .78) && fract(an*(fine ? 3. : 2.)/6.28318) < .56;
      r = U(r, vec2(min(max(f.x,f.y),0.)+length(max(f,0.))-.01*s, fine && rr < R*.28 ? 2. : slot ? 1. : 3.2));
    }
    if (uKey[8].z > .01 && z9-z8 > .22*s) {
      float R = min(.15*s, (z9-z8)*.5), qy = dot(vec2(uKey[8].y, uKeyZ[8]-.1*s)-b0, d); vec3 e = vec3(p.x-(z8+z9)*.5, q.x-qy, q.y+.02*s); vec2 f = abs(vec2(length(e.xy), e.z))-vec2(R, .12*s);
      r = U(r, vec2(min(max(f.x,f.y),0.)+length(max(f,0.))-.02*s, abs(e.x+e.y*.6) < .035*s && e.y < .02*s ? 1. : 3.2));
    }
    // the lever that sends the carriage back
    vec3 lv = p-vec3(P+.30*s, .02*s, .10*s); r = U(r, vec2(min(cap(lv, vec3(0.), vec3(.16,-.06,.50)*s, .06*s), cap(lv, vec3(.16,-.06,.50)*s, vec3(.34,.30,.66)*s, .06*s)), 3.2)); r = U(r, vec2(length(lv-vec3(.36,.36,.68)*s)-.115*s, 2.));
    // roller ends and knobs
    vec3 k = vec3(abs(p.x), p.y-.10*s, p.z+.26*s);
    if (k.x > P+.02) r = U(r, vec2(cylx(k, .15*s, P+.46*s), 3.));
    float an = atan(k.z,k.y)+uTurn, rr = .31*s-.035*s*step(.5, fract(an*9./6.28318));
    r = U(r, vec2(max(length(k.yz)-rr, abs(k.x-P-.48*s)-.13*s)*.8, fract(an*9./6.28318) > .70 ? 3. : 5.));
    // type ball on its carrier
    vec3 t = p-vec3(uBall,.06*s+.09*s*uHit,.24*s);
    r = U(r, vec2(length(t)-.20*s+.012*s*step(.5, fract(atan(t.x,t.z)*2.2+t.y*3./s)), 2.));
    r = U(r, vec2(box(t+vec3(0.,.22*s,.02), vec3(.24*s,.07*s,.12*s), .03), 3.));
    // small round keys on the slope that play by themselves
    if (uKeyN.x > .5) {
      float pt = .33*s, row = clamp(floor((q.x-.42*s)/(.27*s)+.5), 0., uKeyN.x-1.); vec3 kk = vec3(p.x+mod(row, 2.)*pt*.5, q.x-.42*s-row*.27*s, q.y);
      float id = clamp(floor(kk.x/pt+.5), -uKeyN.y, uKeyN.y); kk.x -= id*pt; id += row*40.; float dn = (abs(id-uKeyN.z) < .5 || abs(id-uKeyN.w) < .5) ? .09*s : 0.;
      r = U(r, vec2(ell(kk-vec3(0.,0.,.06*s-dn), vec3(.12,.10,.11)*s)*.8, 10.));
    }
    // the section keys: a frame around a flat face
    for (int i = 0; i < 10; i++) {
      vec4 K = uKey[i]; if (K.z < .01) continue; vec3 e = p-vec3(K.xy, uKeyZ[i]); float bd = max(abs(e.x)-K.z, abs(e.y)-K.w); if (bd > .5) { r.x = min(r.x, bd-.1); continue; }
      r = U(r, vec2(box(e+vec3(0.,0.,.07*s), vec3(K.z, K.w, .07*s), .035*s), i == uLit ? 12. : 11.));
    }
  }
  // the paper in use, carried on the machine
  if (uFeedAt.w > .5) {
    vec3 f = p-uFeedAt.xyz;
    if (uFeedAt.w < 1.5) { // a roll on a spindle, its end towards us
      float R = (.15+.50*uStack)*s; vec2 dd = abs(vec2(length(f.xy), f.z))-vec2(R, .24*s); if (uStack > .01) r = U(r, vec2(min(max(dd.x,dd.y),0.)+length(max(dd,0.)), 6.));
      dd = abs(vec2(length(f.xy), f.z-.06*s))-vec2(.13*s, .28*s); r = U(r, vec2(min(max(dd.x,dd.y),0.)+length(max(dd,0.)), 3.)); if (uStack > .01) r = U(r, vec2(box(f-vec3(.50*s,R-.02*s,0.), vec3(.50*s,.025*s,.20*s), .01*s), 6.));
      r = U(r, vec2(cap(f, vec3(0.,0.,-.30*s), vec3(.66*s,-1.2*s,-.40*s), .08*s), 3.));
    } else { // a tray with a pack that sinks
      vec3 g = f; g.xy *= rot(.10); float h = .98*s; float tr = box(g-vec3(0.,-.38*s,0.), vec3(.46,.36,.24)*s, .05*s); tr = max(tr, -box(g-vec3(0.,.02*s,0.), vec3(.39,.60,.17)*s, .02*s));
      r = U(r, vec2(tr*.9, 4.)); if (uStack > .01) r = U(r, vec2(box(g-vec3(0.,-.62*s+h*uStack*.75,.02*s), vec3(.36*s, h*uStack*.75, .14*s), .01*s), 6.));
      r = U(r, vec2(cap(g, vec3(.30*s,-.70*s,0.), vec3(.50*s,-.85*s,0.), .10*s), 3.));
    }
  }
  return r;
}
vec2 chest(vec3 p){
  if (uBig.z < .01) return vec2(99., 7.); float s = uCup.z/.95; vec3 q = p-vec3(uBig.x, uBig.y+uBig.w*.5, uFloor.y);
  float far = box(q, vec3(uBig.z+.2*s, uBig.w*.5+.2*s, .9*s), 0.); if (far > .4) return vec2(far-.1, 7.);
  float b = box(q, vec3(uBig.z, uBig.w*.5, .62*s), .05*s); b = min(b, box(q-vec3(0.,uBig.w*.5,.04*s), vec3(uBig.z+.10*s, .09*s, .70*s), .04*s));
  vec3 n = p-vec3(uCup.x, uCup.y+uCup.w*.5, uFloor.y+.2*s); b = smax(b, -box(n, vec3(uCup.z+.02, uCup.w*.5+.02, .9*s), 0.), .02);
  vec2 r = vec2(b, 7.); float split = uCup.x-uCup.z-.10*s, mid = (uBig.x-uBig.z+split)*.5, y0 = p.y-uBig.y, rh = uBig.w/3.;
  r = U(r, vec2(length(vec3(p.x-mid, mod(y0, rh)-rh*.55, p.z-uFloor.y-.70*s))-.13*s, 2.));
  return r;
}
vec2 cupboard(vec3 p){
  float hw = uCup.z, H = uCup.w, s = hw/.95; vec3 q = p-vec3(uCup.x, uCup.y, uFloor.y); q.x *= uMir;
  float top = H+.2*s, far = box(q-vec3(0.,top*.5,.25*s), vec3(hw*1.12+uDoor*.1+max(0., uDoor-1.55)*2.*hw, top*.5+.1*s, .95*s+uDoor*hw*.8), 0.); if (far > .4) return vec2(far-.1, 7.);
  float b = box(q-vec3(0.,H*.5+.08*s,0.), vec3(hw, H*.5-.08*s, .62*s), .06*s);
  float inn = box(q-vec3(0.,H*.5+.08*s,.30*s), vec3(hw-.13*s, H*.5-.22*s, .75*s), .04*s);
  vec2 r = vec2(smax(b, -inn, .03*s), 7.);
  r = U(r, vec2(box(q-vec3(0.,H*.5+.08*s,-.50*s), vec3(hw-.1*s, H*.5-.2*s, .06*s), 0.), 1.));
  if (uMir > 0.) r = U(r, vec2(box(vec3(abs(q.x)-hw+.22*s, q.y-.06*s, q.z-.2*s), vec3(.09,.14,.12)*s, .04*s), 5.));
  float sh = H*.52; r = U(r, vec2(box(q-vec3(0.,sh,0.), vec3(hw-.1*s,.045*s,.5*s), 0.), 7.));
  if (uDoor > .02) for (int i = 0; i < 4; i++) {
    if (i == 3 && uLeft < .5) continue; float y = i < 2 ? .16*s : sh+.045*s;
    if (uKind < 1.5) { vec3 k = q-vec3((i%2 == 0 ? -.36 : .36)*s, y+.33*s, .02*s); vec2 dd = abs(vec2(length(k.xy), k.z))-vec2(.32*s, .40*s); r = U(r, vec2(min(max(dd.x,dd.y),0.)+length(max(dd,0.)), length(k.xy) < .11*s ? 1. : 6.)); }
    else { vec3 k = q-vec3((h1(float(i)+3.)-.5)*.10*s, y+.15*s+.30*s*float(i%2), .02*s); r = U(r, vec2(box(k, vec3(.62,.135,.42)*s, .03*s), abs(k.x) < .12*s ? 2. : 6.)); }
  }
  vec3 d = q-vec3(-hw+.04*s, H*.5+.08*s, .64*s); d.xz *= rot(-uDoor);
  float dw = hw-.03*s; float dr = box(d-vec3(dw,0.,.0), vec3(dw, H*.5-.10*s, .05*s), .03*s);
  dr = smax(dr, -box(vec3(d.x-dw, abs(d.y)-H*.235, d.z-.07*s), vec3(dw-.20*s, H*.235-.16*s, .05*s), .02*s), .03*s);
  r = U(r, vec2(dr, 7.)); r = U(r, vec2(length(d-vec3(2.*dw-.17*s, .05*s, .13*s))-.13*s, 2.));
  return r;
}
vec2 shredder(vec3 p){
  float hw = uShr.z, H = uShr.w, s = hw/.95; vec3 q = p-vec3(uShr.x, uShr.y, uFloor.z); q.xz *= rot(.30);
  float far = box(q-vec3(0.,H*.5+.1*s,0.), vec3(hw*1.25, H*.5+.3*s, .85*s), 0.); if (far > .4) return vec2(far-.1, 8.);
  float hy = H-.30*s; vec3 h = q-vec3(0.,hy,0.);
  float b = box(h, vec3(hw*1.04,.30*s,.58*s), .08*s); b = smax(b, -box(h-vec3(0.,.30*s,-.02*s), vec3(hw*.84,.22*s,.12*s), .02*s), .04*s);
  vec2 r = vec2(b, 8.);
  r = U(r, vec2(box(q-vec3(0.,hy*.5,.02*s), vec3(hw*.78, hy*.5-.1*s, .08*s), 0.), 1.));
  r = U(r, vec2(box(h-vec3(0.,.06*s,-.02*s), vec3(hw*.86,.12*s,.12*s), 0.), 1.));
  r = U(r, vec2(length(vec3(h.x-hw*.66, h.y+.04*s, h.z-.58*s))-.10*s, 2.5));
  vec3 t = h-vec3(0.,.27*s,.17*s); t.x = mod(t.x+9.*.24*s, .24*s)-.12*s; if (abs(h.x) < hw*.82) r = U(r, vec2(cap(t, vec3(0.), vec3(0.,.17*s,-.06*s), .05*s)*.8, 3.));
  float bh = hy-.26*s; vec3 c = q-vec3(0.,bh*.5,0.);
  float bin = box(c, vec3(hw*.95, bh*.5, .50*s), .08*s); bin = smax(bin, -box(c-vec3(0.,.02*s,.45*s), vec3(hw*.74, bh*.5-.16*s, .42*s), .06*s), .03*s);
  r = U(r, vec2(bin, 8.));
  vec3 z = q; float pt = .13*s, id = floor(z.x/pt), hh = h1(id+7.);
  if (abs(z.x) < hw*.72) {
    float pile = .20*s+uPile*(bh-.5*s)*(.80+.20*sin(id*1.9)); r = U(r, vec2(box(z-vec3(0.,pile*.5+.08*s,.16*s), vec3(hw*.74, pile*.5, .20*s), 0.)*.5, 6.));
    if (uSpill > .01) { float ln = (bh-pile)*uSpill*(.70+.30*hh); vec3 v = vec3(z.x-(id+.5)*pt+.025*s*sin(z.y*9./s+hh*6.+uSway*3.), z.y-bh+ln*.5, z.z-.24*s); r = U(r, vec2(box(v, vec3(.042*s, ln*.5, .03*s), 0.)*.6, 6.)); }
  }
  return r;
}
// The settings gear hangs in the corner, turned a little away, so its thickness shows as it goes round.
vec3 cogw(vec3 q){ vec3 c = normalize(uCam-uGear.xyz); q.xz *= rot(atan(c.x, c.z)+.30); q.yz *= rot(atan(c.y, length(c.xz))-.20); return q; }
// Two gears in one plane with teeth of one size, 8 and 6 of them. The second one is turned so that its teeth always fall into the gaps of the first.
vec2 cog1(vec2 q, float n, float u, float th, float k, vec3 w){ // k spokes; w: windows from, to, half a spoke. Gives the outline and the windows
  float s = 6.28318/n, P = 1.03*n*u, r = length(q), a = mod(atan(q.y, q.x)-th+s*.5, s)-s*.5; vec2 t = r*vec2(cos(a), abs(sin(a)));
  float g = min(r-P+1.65*u, max(max(t.x-P-1.65*u, t.y-1.36*u+.20*(t.x-P)), P-3.4*u-t.x)); s = 6.28318/k; a = mod(atan(q.y, q.x)-th+s*.5, s)-s*.5; return vec2(g, max(max(w.x*u-r, r-w.y*u), w.z*u-r*abs(sin(a))));
}
vec2 gear(vec3 p){
  float u = uGear.w/8.; vec3 q = cogw(p-uGear.xyz); vec2 dir = vec2(cos(uPair), sin(uPair)), c = dir*14.42*u; float far = length(q-vec3(c*.5, 0.))-18.*u; if (far > .3) return vec2(far, 3.);
  bool fine = grain() < .62*u; vec2 g = cog1(q.xy, 8., u, uSpin, 4., fine ? vec3(2.7, 5.2, .80) : vec3(2.5, 4.2, -9.)), g2 = cog1(q.xy-c, 6., u, uPair+3.14159-1.0472*(.5-(uPair-uSpin)/.785398), 3., fine ? vec3(1.8, 3.6, .65) : vec3(1.2, 2.7, -9.)); bool two = g2.x < g.x; if (two) g = g2;
  vec2 d = vec2(g.x, abs(q.z)-2.*u); float b0 = min(max(d.x, d.y), 0.)+length(max(d, 0.))-.10*u; b0 = max(b0, -max(g.y, .9*u-q.z)); d = vec2(b0*.8, g.y < -.02*u && q.z < 1.2*u && d.x < -.2*u ? 1. : two ? 3.44 : 3.34);
  vec2 b = vec2(length(q.xy)-1.35*u, abs(q.z-1.4*u)-1.5*u), b2 = vec2(length(q.xy-c)-1.1*u, b.y); d = U(d, vec2(min(max(b.x, b.y), 0.)+length(max(b, 0.)), 3.38)); return U(d, vec2(min(max(b2.x, b2.y), 0.)+length(max(b2, 0.)), 3.48)); // the pins they turn on
}
vec2 map(vec3 p){
  vec2 r = U(head(p), body(p)); r = U(r, machine(p)); r = U(r, cupboard(p)); r = U(r, chest(p)); r = U(r, shredder(p)); r = U(r, gear(p));
  if (abs(uPack.w) > .01) { float s = abs(uPack.w); vec3 k = p-uPack.xyz; if (uKind < 1.5) { vec2 dd = abs(vec2(length(k.xy), k.z))-vec2(.55*s, .24*s); r = U(r, vec2(min(max(dd.x,dd.y),0.)+length(max(dd,0.)), length(k.xy) < .14*s ? 1. : 6.)); } else r = U(r, vec2(box(k, vec3(.62,.20,.42)*s, .03*s), abs(k.x) < .13*s ? 2. : 6.)); }
  return r;
}
// Used paper: a band between two edges, already projected. xy on the screen, uA.z depth, uB.z length so far. Gives along, across, depth.
vec4 strip(vec2 p){
  vec4 best = vec4(-1., 0., 0., -99.);
  for (int i = 0; i < 24; i++) {
    vec3 a = uA[i], b = uB[i], c = uA[i+1], d = uB[i+1]; vec2 lo = min(min(a.xy,b.xy),min(c.xy,d.xy)), hi = max(max(a.xy,b.xy),max(c.xy,d.xy));
    if (p.x < lo.x || p.y < lo.y || p.x > hi.x || p.y > hi.y) continue;
    for (int k = 0; k < 2; k++) {
      vec2 A = k == 0 ? a.xy : d.xy, B = k == 0 ? b.xy : c.xy, C = k == 0 ? c.xy : b.xy, v0 = B-A, v1 = C-A, v2 = p-A; float D = v0.x*v1.y-v1.x*v0.y; if (abs(D) < 1e-5) continue;
      float u = (v2.x*v1.y-v1.x*v2.y)/D, v = (v0.x*v2.y-v2.x*v0.y)/D; if (u < -.01 || v < -.01 || u+v > 1.01) continue;
      vec2 m = k == 0 ? vec2(u, v) : vec2(1.-u, 1.-v); float z = mix(a.z, c.z, m.y); if (z < best.w) continue;
      best = vec4(mix(b.z, d.z, m.y), m.x, (float(i)+m.y)/24., z);
    }
  }
  return best;
}
// Paper is a bright sheet, or a dark one with glowing lines, like the window the creature holds.
float sheet(float l, float line, float edge){ return uLight > .5 ? l*(1.-.45*line)*(1.-.35*edge) : max(max(l*.24, line*.80*l), edge*l); }
void main(){
  vec2 s = gl_FragCoord.xy/uRes*uView; s.y -= uView.y;
  vec3 ro = uCam, rd = normalize(vec3(s, 0.)-uCam); o = vec4(0.);
  vec2 pl = rig(vec3(s,0.)).xy; bool onPaper = abs(pl.x) < uPap.x && pl.y < uTall && pl.y > uPap.w;
  float end = (onPaper ? uCam.z+.03 : uCam.z+5.5)/-rd.z, t = (uCam.z-uMac.w)/-rd.z; vec2 d; bool hit = false;
  for (int i = 0; i < 110; i++){ d = map(ro+rd*t); if (d.x < .0035) { hit = true; break; } t += d.x; if (t > end) break; }
  if (hit && t > end) hit = false;
  if (onPaper && !hit) { o.b = 1.; return; }
  float z = hit ? ro.z+rd.z*t : -99.;
  float fz = (uFloor.x-ro.y)/rd.y; vec3 fp = ro+rd*fz; bool onFloor = rd.y < -.001 && fp.z > -5.5 && (!hit || fz < t);
  vec4 r0 = uNoTail > .5 ? vec4(-1.,0.,0.,-99.) : strip(s);
  if (r0.x >= 0. && r0.w > z && r0.z >= uCut.x && r0.z <= uCut.y) { // it carries on the stripes and the lines of the sheet below
    vec2 A0 = uA[0].xy, ex = uB[0].xy-A0; float W = length(ex); ex /= W; vec2 q = vec2(dot(s-A0, ex), dot(s-A0, vec2(-ex.y, ex.x)));
    float Hm = .01, Hx = .01, da = 9., db = 9.;
    bool fold = uBack < .5, back = fold ? r0.z > .48 : q.x > W;
    for (int i = 0; i < 24; i++) {
      if (fold && (i == 11 || (i > 11) != back)) continue;
      vec2 a = uA[i].xy, b = uA[i+1].xy-a; float n = length(b), k = clamp(dot(s-a, b)/(n*n+1e-6), 0., 1.), d = length(s-a-b*k); if (d < da) { da = d; }
      Hm = max(Hm, dot(a-A0, vec2(-ex.y, ex.x))); if (s.x >= a.x && s.x < a.x+b.x) Hx = max(Hx, mix(a.y, a.y+b.y, (s.x-a.x)/max(b.x, 1e-4))-A0.y);
      a = uB[i].xy; b = uB[i+1].xy-a; n = length(b); k = clamp(dot(s-a, b)/(n*n+1e-6), 0., 1.); d = length(s-a-b*k); if (d < db) { db = d; }
    }
    float ed = min(da, db), mg = .30, l, mt = 6.;
    if (back) { // round the corner: its plain reverse
      float w = da+db, e = da/max(w, .01); mt = 13.; if (fold) { float t = clamp(r0.z*2.-1., 0., 1.); e = .9*(1.-smoothstep(.0, .42, t))+.5*smoothstep(.62, 1., 1.-e)*smoothstep(.3, .5, t); l = uLight > .5 ? 1.-.44*e : .30*e; } else l = uLight > .5 ? 1.-.42*smoothstep(.45, 1., e) : .34*smoothstep(.5, 0., e);
      if (uLight < .5 && ed < .05) l = .8;
    } else {
      float f = clamp(q.y/Hx, 0., 1.), v = Hm*asin(clamp(q.y/Hm, 0., 1.)), u = (uTop-v)/uPer, row = floor(u*4.), fr = fract(u*4.);
      bool in_ = ed > mg; if (in_ && fract(u) > .5) mt = 13.;
      float line = in_ && ed > mg+.22 && q.y < Hm*.62 && fr > .30 && fr < .80 && h1(row+.5) > .30 && q.x < W*(.20+.62*h1(row)) ? 1. : 0., turn = fold ? (1.-smoothstep(.03, .22, da))*smoothstep(.45, .75, q.y/Hm) : smoothstep(.80, 1., q.y/Hm);
      l = uLight > .5 ? 1.-.50*line-.40*turn : max(.50*line, .34*turn);
      if (uLight < .5 && ed < .05) l = .8;
    }
    o = vec4(clamp(l, 0., 1.), mt/16., clamp(.5-r0.w/18., 0., 1.), 1.); return;
  }
  if (!hit || (onFloor && fz < t)) {
    if (!onFloor) return; // boards that run to the far wall, and the shadows on them
    float w = 1.15, bx = abs(fract(fp.x/w)-.5), bz = abs(fract(fp.z/3.1+h1(floor(fp.x/w))*.7)-.5), l = .046+.13*smoothstep(.455, .49, bx); l *= mix(1., .45, clamp(-fp.z/5.5, 0., 1.));
    vec2 e = (fp.xz-vec2(uRig.x, .3))/vec2(uMac.x*1.15, 1.7); if (dot(e,e) < 1.) l *= .25+.6*(1.-uLift0); vec2 cc = uBig.z > .01 ? uBig.xz : uCup.xz; e = (fp.xz-vec2(cc.x, uFloor.y))/vec2(cc.y*1.2, uCup.z*1.5); if (dot(e,e) < 1.) l *= .2; e = (fp.xz-vec2(uShr.x, uFloor.z))/vec2(uShr.z*1.35, uShr.z*1.05); if (dot(e,e) < 1.) l *= .2;
    o = vec4(l, 9./16., 1., 1.); return;
  }
  vec3 p = ro+rd*t; vec2 e = vec2(1.,-1.)*.003;
  vec3 n = normalize(e.xyy*map(p+e.xyy).x + e.yyx*map(p+e.yyx).x + e.yxy*map(p+e.yxy).x + e.xxx*map(p+e.xxx).x);
  float k = uHead.w, m = d.y;
  float ao = clamp(.45+.55*map(p+n*.14*k).x/(.14*k), 0., 1.) * clamp(.45+.55*map(p+n*.38*k).x/(.38*k), 0., 1.);
  float key = max(dot(n, normalize(vec3(-.55,.62,.56))), 0.), fil = max(dot(n, normalize(vec3(.8,-.1,.5))), 0.), rim = pow(1.-max(dot(n,-rd),0.), 3.);
  float l = (.07 + .84*pow(key,1.2) + .25*fil)*ao + .40*rim*max(n.x*.7+.45, 0.)*ao, spec = pow(max(dot(reflect(rd,n), normalize(vec3(-.4,.65,.65))),0.), 14.);
  if (m < .5) { vec2 to = vec2(uRig.x, uRig.y-uRig.w+uPap.z*.5)-p.xy; l += .26*max(dot(n, normalize(vec3(to, 1.2))), 0.)*ao; }
  if (m > 3.3 && m < 3.5) { // lit like a dish: bright towards the lamp, in shade on the far side, dark in the cuts
    bool two = m > 3.4, pin = fract(m*10.) > .6; vec3 a = cogw(n); float u = uGear.w/8.; vec2 q = cogw(p-uGear.xyz).xy-(two ? vec2(cos(uPair), sin(uPair))*14.42*u : vec2(0.)); float di = dot(q, vec2(-.66, .75))/((two ? 7.8 : 9.8)*u);
    l = a.z > .75 ? pin ? .95 : .92-.34*smoothstep(.18, .62, -di) : .10+.30*max(dot(a, vec3(-.5, .8, 0.)), 0.); m = (two != pin) == (uCog < .5) ? 2. : 3.; }
  else if (m > 2.4 && m < 2.6) { l = uLamp > .5 ? 1. : .12; m = 2.; }
  else if (m > 1.9 && m < 2.1) l = .56+.40*key+.10*fil;
  else if (m > 2.9 && m < 3.1) l = l*.85 + .5*spec + .08;
  else if (m > 3.1 && m < 3.3) { l = .46+.62*key*ao; m = 3.; }
  else if (m > .9 && m < 1.1) l = 0.;
  else if (m > 3.9 && m < 4.1) {
    vec3 q = rig(p); float s = uMac.z; l = l*.46 + .55*spec + .20*rim*ao;
    if (q.y < -.17*s && q.y > -.31*s && abs(q.x) < uPap.y-.06*s) { // the type bars, lying in their slot like a fan
      float c = 2.*grain(), N = max(2., floor(.20*s/c+.5)); if (mod(floor(gl_FragCoord.x*.5)-floor(uRig.x/c+.5), N) < floor(N*.5)) { m = 3.; l = .55+.4*smoothstep(-.31, -.17, q.y/s); } else { m = 1.; l = 0.; }
    }
  }
  else if (m > 4.9 && m < 5.1) l = l*.20 + .22*spec;
  else if (m > 6.9 && m < 7.1) l = l*.56 + .25*rim*ao;
  else if (m > 7.9 && m < 8.1) l = l*.66 + .25*spec;
  else if (m > 9.9 && m < 10.1) l = .16+.95*key*ao;
  else if (m > 10.9) { // a section key: the frame is drawn, the face is left empty for its name
    vec3 q = rig(p); float in_ = 9.; for (int i = 0; i < 10; i++) { vec4 K = uKey[i]; if (K.z < .01 || abs(q.z-uKeyZ[i]) > .17*uMac.z) continue; in_ = min(in_, max(abs(q.x-K.x)-K.z, abs(q.y-K.y)-K.w)); }
    bool face = in_ < -.085*uMac.z; if (m > 11.5) { l = face ? .80 : .22+.2*key; if (!face) m = 11.; } else l = face ? 0. : .05;
  }
  else if (m > 5.9 && m < 6.1) {
    vec3 q = rig(p); float b = (.34+.74*key*ao+.14*fil), line = 0., edge = 0.;
    if (abs(q.y-uPap.z) < .3*uMac.z && abs(q.x) < uPap.y+.01 && abs(q.z) < .6*uMac.z) { float a = atan(q.y-uPap.z, q.z+.20*uMac.z), ex = uPap.y-abs(q.x); b = .50+.50*clamp(cos(a-.7), 0., 1.); if (ex < .16*uMac.z) edge = step(.5, fract(a*1.4+uFeed*2.)); else if (ex > .5*uMac.z) line = fract(a*.62+uFeed*.9) < .34 && q.x < uPap.y*(h1(floor(a*.62+uFeed*.9))*.9) ? 1. : 0.; l = sheet(b, line, edge); if (uLight < .5) l = max(l, .62*pow(max(cos(a-.9),0.), 9.)); }
    else if (uFeedAt.w > .5 && uFeedAt.w < 1.5 && length(q.xy-uFeedAt.xy) < .72*uMac.z) { vec2 c = q.xy-uFeedAt.xy; float a = atan(c.y, c.x)/6.28318, rr = length(c)/(.11*uMac.z); float R = (.15+.50*uStack)/.11; line = step(R-1.35, rr); if (abs(rr-R*.62) < .42 && fract(a*3.-uFeed*1.5) < .72) line = .8; l = uLight > .5 ? b*(.95-.5*line) : .20+.62*line; }
    else if (p.z < uFloor.z+1.2*uShr.z && p.x > uShr.x-uShr.z*1.6) l = b*(uLight > .5 ? .6+.4*h1(floor(p.x/.06)+floor(p.y/.11)*17.) : .20+.65*step(.45, h1(floor(p.x/.07)+floor(p.y/.13)*17.)));
    else { line = step(.5, fract(p.y/.11)); l = uLight > .5 ? b*(1.-.28*line) : b*(.22+.50*line); }
  }
  if (m > 6.9 && m < 7.1 && uDoor < .02 && abs(p.x-uCup.x) < uCup.z && p.z > uFloor.y+.5*uCup.z) { vec2 q = vec2(abs(p.x-uCup.x)/uCup.z, abs(abs((p.y-uCup.y)/uCup.w-.53)-.24)/.24*1.); float a = max(q.x-.74, (q.y-.78)*uCup.w*.24/uCup.z); if (abs(a) < .05) l = .04; else if (a < 0.) l *= .72; }
  if (m > 6.9 && m < 7.1 && uBig.z > .01 && p.z > uFloor.y+.55*uCup.z) {
    float s = uCup.z/.95, split = uCup.x-uCup.z-.10*s, y0 = p.y-uBig.y, rh = uBig.w/3., in_; bool nook = p.x > split && p.y > uCup.y-.06*s;
    if (!nook && y0 < uBig.w-.10*s) { vec2 c, h; if (p.x < split) { c = vec2((uBig.x-uBig.z+split)*.5, (floor(y0/rh)+.5)*rh); h = vec2((split-uBig.x+uBig.z)*.5, rh*.5); } else { float top = uCup.y-.06*s-uBig.y; c = vec2((split+uBig.x+uBig.z)*.5, top*.5); h = vec2((uBig.x+uBig.z-split)*.5, top*.5); }
      in_ = max(abs(p.x-c.x)-h.x, abs(y0-c.y)-h.y); if (in_ > -.13 && in_ < -.05) l = .04; }
  }
  if (m < .5 && p.z < uChest.z-.12*k && p.x < uChest.x+1.*k && min(length(p-uHnd[0].xyz), length(p-uHnd[1].xyz)) > 1.4*uF) l *= .62; // the far side of the body
  // what stands further back gets less light
  l *= mix(1., m < .5 || m > 1.9 && m < 2.1 || m > 5.9 && m < 6.1 ? .80 : .50, clamp((-p.z-1.2)/6.5, 0., 1.));
  o = vec4(clamp(l, 0., 1.), m/16., clamp(.5-p.z/18., 0., 1.), 1.);
}`;
// Drawn like the creature: on black, a cell's glyph and its colour both follow the light. On a light palette it is ink on coloured stock.
const CELLS = `#version 300 es
precision highp float; precision highp int;
out vec4 o;
uniform sampler2D uS; uniform vec2 uGrid; uniform vec3 uG[${MAXG * 2}]; uniform int uId[${MAXG}]; uniform int uCount, uMode, uFid[4]; uniform float uInv, uTk, uDk, uQuiet;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
void main(){
  ivec2 c = ivec2(gl_FragCoord.xy), b = c*ivec2(2,3), hi = textureSize(uS, 0)-1; float v[6]; float hit = 0.; int cnt[14]; int ms[6]; for (int i = 0; i < 14; i++) cnt[i] = 0;
  for (int i = 0; i < 6; i++){ vec4 s = texelFetch(uS, b+ivec2(i%2, 2-i/2), 0); ms[i] = -1; if (s.a > .5) { int k = int(floor(s.g*16.+.5)); ms[i] = k; hit += 1.; cnt[k]++; } v[i] = s.a > .5 ? s.r : 0.; }
  if (hit < 3.) { // the wall: the same drifting dust as around the creature
    if (hit > 0. || uQuiet > .5 || texelFetch(uS, b, 0).b > .9) { o = vec4(0.); return; } float x = float(c.x), Y = uGrid.y-float(c.y), u = x*.055, w = Y*.12, n = sin(u+w*.8+uTk)*.5 + sin(u*.53-w*1.3)*.32 + sin((u+w)*.27-uTk)*.18; n = pow((n+1.)*.5, 3.);
    n *= 1.-smoothstep(.02, .22, textureLod(uS, (vec2(c)+.5)/uGrid, 5.).a); if (n < .22 || h(vec2(x,Y)) > .55+n*.4) { o = vec4(0.); return; }
    o = vec4(float(uFid[int(clamp(n*4.2, 0., 3.))])/255., .03+n*.10, 0., .5); return;
  }
  int mat = 0; for (int i = 1; i < 14; i++) if (cnt[i] > cnt[mat]) mat = i;
  float sum = 0., n = 0., m = 0.; for (int i = 0; i < 6; i++) { if (ms[i] == mat) { sum += v[i]; n += 1.; m = max(m, v[i]); } else v[i] = 0.; } float l = sum/n;
  // a step in depth leaves a dark line on the far side of it
  float z0 = texelFetch(uS, b+ivec2(0,1), 0).b, e = 0.;
  for (int i = 0; i < 4; i++) { vec4 q = texelFetch(uS, clamp(b+ivec2(i < 2 ? i*4-1 : 1, i < 2 ? 1 : (i-2)*5-1), ivec2(0), hi), 0); if (q.a > .5 && mat != 9 && q.b-z0 > (mat == 0 ? .05 : .022)) e = 1.; if (uInv > .5 && uDk < .5 && mat == 0 && (i == 1 || i == 2) && q.a < .5 && q.b > .9) e = 1.; }
  if (e > 0. && mat != 2 && mat < 11) { l *= uInv > .5 ? .30 : .25; m *= .4; }
  float g = m, t = l; if (uInv > .5) { t = clamp((1.-clamp((l-.05)/.80, 0., 1.)-.12)/.76, 0., 1.); if (mat == 0) t = clamp(t*1.2-.28, 0., 1.); if (mat == 4 || mat == 7 || mat == 8) t = clamp(.92-l*2.5, 0., .8); if (mat == 2) t *= mix(1., .35, smoothstep(.18, .48, l)); if (mat == 9) t = l*1.5; if ((mat == 6 || mat == 13) && uDk > .5) t = l*1.1; if (mat == 1) t = 1.; if (mat == 12 || (mat == 11 && l < .02)) t = 0.; g = t; }
  if (uInv < .5 && m < .045) { o = vec4(0., 0., float(mat)/16., 1.); return; }
  int best = 0;
  if (uMode == 1) best = uInv > .5 ? int(t*float(uCount-1)+.42) : 1+min(uCount-2, int(pow(l, .85)*float(uCount-1)));
  else { float bd = 1e9; for (int i = 0; i < 6; i++) v[i] = uInv > .5 ? (ms[i] == mat ? clamp((mat == 6 || mat == 13) && uDk > .5 ? v[i] : 1.-v[i], 0., 1.)*t*1.3 : 0.) : pow(v[i]/max(m,.01), 1.5)*m*(e > 0. ? .4 : 1.);
    vec3 A = vec3(v[0],v[1],v[2]), B = vec3(v[3],v[4],v[5]); for (int i = 0; i < uCount; i++){ vec3 p = A-uG[i*2], q = B-uG[i*2+1]; float d = dot(p,p)+dot(q,q); if (d < bd) { bd = d; best = i; } } }
  o = vec4(float(uId[best])/255., g, float(mat)/16., 1.);
}`;
const PRINT = `#version 300 es
precision highp float; precision highp int;
out vec4 o;
uniform sampler2D uC, uAt; uniform vec2 uGrid, uCell; uniform float uTop, uInv, uDk; uniform vec3 uPal[4], uHot, uBg, uFill[14];
void main(){
  vec2 p = vec2(gl_FragCoord.x, uTop-gl_FragCoord.y); ivec2 c = ivec2(floor(p/uCell)), q = ivec2(c.x, int(uGrid.y)-1-c.y);
  if (c.x >= int(uGrid.x) || c.y >= int(uGrid.y)) { o = vec4(0.); return; }
  vec4 k = texelFetch(uC, q, 0); if (k.a < .3) { o = vec4(0.); return; }
  vec2 l = p-vec2(c)*uCell; float a = texelFetch(uAt, ivec2(floor(k.r*255.+.5)*uCell.x+l.x, l.y), 0).a, g = k.g; int m = int(floor(k.b*16.+.5));
  if (uInv > .5) { if (k.a < .8) { o = vec4(uFill[9]*a, a); return; } bool dk = (m == 6 || m == 13) && uDk > .5; o = vec4(mix(dk ? uFill[m] : mix(uFill[m], uPal[0], .34*g), dk ? uPal[2] : uPal[0], a), 1.); return; }
  vec3 col = g < .33 ? mix(uPal[0],uPal[1],g*3.) : g < .7 ? mix(uPal[1],uPal[2],(g-.33)/.37) : mix(uPal[2],uPal[3],(g-.7)/.3);
  if (m == 2) col = uHot*(.45+.60*g); if (m == 12) col = mix(uPal[1], uPal[2], .62);
  o = k.a < .8 ? vec4(col*a, a) : vec4(mix(uBg, col, a), 1.);
}`;
const ART = {}; // pictures printed in dots by name (canvas[data-art]); the site prints its real gallery instead (Gallery.tsx)
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
let gl = null, glc = null, P = null, dead = false; const atlases = new Map();
function program(fs) {
  const mk = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, nm); }
  return { p, u };
}
function init() {
  if (gl) return true; if (dead) return false;
  try {
    glc = document.createElement('canvas'); gl = glc.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true });
    if (!gl) { dead = true; return false; }
    P = { scene: program(SCENE), cells: program(CELLS), print: program(PRINT) };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    glc.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; gl = null; }); return true;
  } catch (e) { console.error('typist', e); dead = true; gl = null; return false; }
}
function tex(w, h, mip) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h };
}
const drop = (x) => { if (x && gl) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } };
// Glyph atlas for one cell size, plus each glyph's ink in its 2x3 regions.
function atlas(tw, th) {
  const key = tw + 'x' + th; let a = atlases.get(key); if (a) return a;
  const c = document.createElement('canvas'); c.width = tw * ALL.length; c.height = th; const x = c.getContext('2d', { willReadFrequently: true });
  x.font = `600 ${th * .98}px "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace`; x.textAlign = 'center'; x.fillStyle = '#fff';
  ALL.forEach((ch, i) => {
    const b = '░▒▓█'.indexOf(ch); if (b < 0) { x.save(); x.beginPath(); x.rect(i * tw, 0, tw, th); x.clip(); x.fillText(ch, (i + .5) * tw, th * .79); x.restore(); return; }
    if (b === 3) { x.fillRect(i * tw, 0, tw, th); return; }
    const s = tw % 4 ? 1 : tw / 4; // the dots tile across cells, so a tone has no seams
    for (let yy = 0, r = 0; yy < th; yy += s, r++) for (let xx = 0, q = 0; xx < tw; xx += s, q++) { const gap = r % 2 === 0 && q % 2 === 0; if (b === 0 ? gap : b === 1 ? (q + r) % 2 === 0 : !gap) x.fillRect(i * tw + xx, yy, Math.min(s, tw - xx), s); }
  });
  const d = x.getImageData(0, 0, c.width, th).data;
  const vec = ALL.map((_, g) => { const v = [0, 0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0, 0]; for (let y = 0; y < th; y++) for (let q = 0; q < tw; q++) { const k = Math.min(2, (y * 3 / th) | 0) * 2 + Math.min(1, (q * 2 / tw) | 0); v[k] += d[(y * c.width + g * tw + q) * 4 + 3] / 255; n[k]++; } return v.map((z, k) => z / n[k]); });
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const sets = {}; for (const k in SETS) { const ids = [...new Set(SETS[k])].map((ch) => ALL.indexOf(ch)), top = [0, 1, 2, 3, 4, 5].map((j) => Math.max(...ids.map((i) => vec[i][j])) || 1); sets[k] = { ids: new Int32Array(ids), vec: new Float32Array(ids.flatMap((i) => vec[i].map((z, j) => z / top[j]))) }; }
  a = { t, sets }; atlases.set(key, a); return a;
}


// ---------- pictures: ink maps struck with the same characters, in black and red ribbon
const cpu = new Map();
function shapes(set) {
  if (cpu.has(set)) return cpu.get(set); const w = 12, h = 24, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
  const list = [...new Set(SETS[set])].map((ch) => { x.clearRect(0, 0, w, h); x.font = `600 ${h * .9}px "IBM Plex Mono", monospace`; x.textAlign = 'center'; x.fillText(ch, w / 2, h * .76); const d = x.getImageData(0, 0, w, h).data, v = [0, 0, 0, 0, 0, 0]; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) v[((y / 8) | 0) * 2 + ((i / 6) | 0)] += d[(y * w + i) * 4 + 3] / 255 / 48; return { ch, v }; });
  const top = [0, 1, 2, 3, 4, 5].map((j) => Math.max(...list.map((g) => g.v[j])) || 1); list.forEach((g) => { g.v = g.v.map((z, j) => z / top[j]); }); cpu.set(set, list); return list;
}
function picture(canvas, name, o) {
  const a = ART[name]; if (!a || !canvas.clientWidth) return; const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr), cw = W / a.c, ch = H / a.r; canvas.width = W; canvas.height = H;
  const x = canvas.getContext('2d'), list = shapes('shape'), C = o.colours; x.font = `600 ${Math.max(ch * .98, cw / .6)}px "IBM Plex Mono", monospace`; x.textAlign = 'center';
  if (a.dots && o.set === 'blocks') { // photos: one dot or none, like a nine-pin head
    const { w, h, lit } = a.dots, b = atob(lit), im = document.createElement('canvas'); im.width = w; im.height = h; const z = im.getContext('2d'), d = z.createImageData(w, h), ink = hex(C.ink).map((q) => q * 255), hot = hex(C.hot).map((q) => q * 255);
    for (let i = 0; i < w * h; i++) { const on = (b.charCodeAt(i >> 3) >> (7 - i % 8)) & 1; if (on === (C.neg ? 1 : 0)) { const X = i % w, Y = (i / w) | 0, t = a.red[Math.min(a.r - 1, (Y * a.r / h) | 0) * a.c + ((X * a.c / w) | 0)] === '1' ? hot : ink; d.data.set([t[0], t[1], t[2], 255], i * 4); } }
    z.putImageData(d, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, W, H); return;
  }
  for (let r = 0; r < a.r; r++) for (let c = 0; c < a.c; c++) {
    const v = []; for (let i = 0; i < 6; i++) { const k = parseInt(a.ink[(r * 3 + (i >> 1)) * a.c * 2 + c * 2 + i % 2], 16) / 15; v.push(C.neg ? 1 - k : k); }
    const m = Math.max(...v); if (m < .09) continue; const X = Math.round(c * cw), Y = Math.round(r * ch), red = a.red[r * a.c + c] === '1'; x.fillStyle = red ? C.hot : C.ink;
    if (o.set === 'blocks') { const s = v.reduce((p, q) => p + q) / 6, u = Math.max(1, Math.round(cw / 4)), n = s > .86 ? 4 : s > .6 ? 3 : s > .34 ? 2 : s > .12 ? 1 : 0, w = Math.round((c + 1) * cw) - X, h = Math.round((r + 1) * ch) - Y; if (n === 4) { x.fillRect(X, Y, w, h); continue; } for (let yy = 0; yy < h; yy += u) for (let xx = 0; xx < w; xx += u) { const p = ((X + xx) / u | 0) % 2, q = ((Y + yy) / u | 0) % 2; if (n === 1 ? p + q === 0 : n === 2 ? p === q : n === 3 ? p + q < 2 : 0) x.fillRect(X + xx, Y + yy, u, u); } continue; }
    let best = list[0], bd = 1e9; for (const g of list) { let d = 0; for (let i = 0; i < 6; i++) d += (v[i] - g.v[i]) ** 2; if (d < bd) { bd = d; best = g; } } x.fillText(best.ch, (c + .5) * cw, Y + ch * .8);
  }
}



// ---------- moods: eyes are [size, upper lid, slant, lower lid]
const EYE = [1, 0, 0, 0];
const FACES = {
  calm: {},
  grin: { eye: [[1.1, 0, 0, .34], [1.1, 0, 0, .34]], jaw: .17, roll: -.10, dy: -6 },
  shock: { eye: [[1.5, 0, 0, 0], [1.5, 0, 0, 0]], jaw: .52, hair: 1.28, dy: -24, pitch: -.12 },
  bored: { eye: [[1, .5, 0, 0], [1, .5, 0, 0]], roll: .30, dx: .9, look: [.9, .3], jaw: .02, dy: 12, hair: .9 },
  grump: { eye: [[1.1, .30, .55, .05], [1.1, .30, .55, .05]], pitch: .24, jaw: .0, dy: 14, hair: .92 },
  sad: { eye: [[1.1, .26, -.55, 0], [1.1, .26, -.55, 0]], pitch: .30, roll: .12, hair: .62, dy: 20, jaw: .05 },
  wink: { eye: [[1.12, 0, 0, .25], [1, 1, 0, 0]], roll: -.22, jaw: .2, dx: -.5, yaw: .14 },
  squint: { eye: [[1.05, .36, 0, .26], [1.05, .36, 0, .26]], pitch: .38, big: 1.15, dy: 22, jaw: .10, look: [0, -1] },
  laugh: { eye: [[1.15, 0, 0, .56], [1.15, 0, 0, .56]], jaw: .46, pitch: -.14, dy: -14, shake: 1 },
  think: { eye: [[1.22, 0, 0, 0], [.98, .34, .3, 0]], look: [.9, 1], roll: .17, yaw: .34, dx: -.7, jaw: .04 },
  proud: { eye: [[1, .5, 0, .18], [1, .5, 0, .18]], pitch: -.20, roll: -.07, dy: -18, jaw: .14, hair: 1.1 },
};
const MOODS = {
  home: ['grin', 'wink', 'proud', 'laugh'], blog: ['squint', 'think', 'bored', 'sad'], projects: ['proud', 'shock', 'think', 'grin'], cv: ['proud', 'grump', 'squint', 'wink'],
  gallery: ['shock', 'laugh', 'squint', 'grin'], files: ['think', 'wink', 'bored', 'grump'], contact: ['grin', 'wink', 'sad', 'shock'], settings: ['think', 'squint', 'wink', 'proud'], login: ['squint', 'think', 'wink', 'proud'],
};
const lerp = (a, b, k) => a + (b - a) * k, far = (v, s) => Math.round(v / s) * s, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), any = (a) => a[Math.floor(Math.random() * a.length)];
const PACK = 4.2, FEEDS = { roll: 1, tray: 2, box: 3 }; // a pack lasts about four sheets
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), bez = (P, t) => { const q = 1 - t; return [0, 1, 2].map((n) => q * q * q * P[0][n] + 3 * q * q * t * P[1][n] + 3 * q * t * t * P[2][n] + t * t * t * P[3][n]); };

// ---------- sound. Nothing is recorded: every noise is built here, once, out of filtered noise and a few ringing tones. How loud each band is at each moment of a key stroke was measured on real typewriters.
const HIT = {"t":[-28,-24,-16,-8,-2,0,2,4,7,14,24,48,72,96,118,132,156,204],"zero":5,"db":[[-64,-69,-73,-75,-75,-75,-75,-75,-75,-75,-75,-75,-75],[-24,-26,-33,-47,-49,-55,-45,-45,-50,-45,-46,-63,-70],[-21,-25,-34,-51,-49,-57,-48,-47,-50,-46,-47,-64,-70],[-23,-29,-35,-48,-47,-54,-45,-45,-46,-42,-43,-59,-66],[-24,-27,-32,-40,-40,-47,-32,-30,-33,-31,-32,-46,-54],[-20,-21,-25,-36,-35,-41,-28,-27,-30,-27,-27,-42,-50],[-10,-15,-21,-30,-26,-31,-20,-19,-22,-16,-17,-34,-44],[-6,-17,-21,-26,-23,-29,-18,-18,-20,-15,-15,-34,-43],[-13,-21,-23,-26,-24,-32,-21,-20,-23,-19,-19,-37,-45],[-22,-25,-27,-30,-28,-34,-24,-21,-23,-19,-21,-40,-47],[-25,-29,-32,-35,-32,-39,-28,-24,-27,-26,-26,-44,-54],[-25,-29,-37,-44,-37,-46,-36,-31,-34,-32,-32,-51,-61],[-28,-37,-44,-51,-45,-52,-41,-36,-40,-38,-39,-58,-69],[-27,-40,-47,-54,-51,-57,-45,-42,-44,-43,-44,-63,-74],[-30,-40,-46,-51,-50,-57,-46,-44,-46,-45,-47,-67,-75],[-26,-37,-44,-50,-48,-55,-44,-43,-48,-46,-48,-67,-74],[-28,-35,-42,-51,-50,-57,-47,-46,-51,-49,-52,-69,-75],[-34,-40,-48,-60,-58,-66,-56,-56,-60,-58,-62,-75,-75]]};
const BANDS = [120, 240, 410, 645, 980, 1470, 2160, 3060, 4160, 5500, 7190, 9280, 12100];
function voices(sr) {
  let seed = 20261220; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, N = () => R() * 2 - 1, db = (v) => 10 ** (v / 20), buf = (s) => new Float32Array(Math.ceil(s * sr)), q = (o, a, b) => a + (b - a) * o;
  // add x, passed through one band, to y
  const band = (x, y, f, Q, g = 1) => { const w = 2 * Math.PI * Math.min(f, sr * .45) / sr, al = Math.sin(w) / (2 * Q), a0 = 1 + al, b = al / a0 * g, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] += v; } };
  const ring = (y, t, f, g, d) => { const s = Math.floor(t * sr), w = 2 * Math.PI * f / sr, k = Math.exp(-1 / (d * sr)); for (let i = s, a = g; i < y.length && a > 1e-5; i++, a *= k) y[i] += a * Math.sin(w * (i - s)); };
  // The print has few tones and hard pixels; the sound gets the same: every second sample is held, and it is rounded to coarse steps. Then it fades out at the very end.
  const ink = (y, peak, bits = 7) => { let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); const g = peak / (m || 1), st = 2 ** (bits - 1), n = y.length, e = Math.floor(.02 * sr); let h = 0; for (let i = 0; i < n; i++) { if (i % 2 === 0) { const v = y[i] * g / peak, a = Math.abs(v), c = Math.sign(v) * Math.sqrt(a), r = Math.round(c * st) / st; h = Math.sign(r) * r * r * peak * .6 + v * peak * .4; } y[i] = h * Math.min(1, (n - i) / e); } return y; };
  // One stroke: the lever, about 25 ms later the type on the roller, and the lever coming back.
  const stroke = ({ pre = 25, back = 130, tune = 1, tilt = 0, body = 1, lever = 0, raw = false } = {}) => {
    const y = buf(.26), x = buf(.26), click = (u, ok) => (ok && u >= 0 ? 11 * Math.exp(-u / .005) : 0), T = HIT.t, at = T.map((t) => (t < 0 ? t * pre / 24 : t >= 96 ? (t <= 132 ? t * back / 130 : t + back - 130) : t) / 1000 + .034);
    BANDS.forEach((f, b) => { const off = raw ? 0 : N() * 2.2; let j = 0; let e = 0; for (let i = 0; i < x.length; i++) { if (i % 16 === 0) { const t = i / sr; while (j < T.length - 2 && t > at[j + 1]) j++; const u = Math.max(0, Math.min(1, (t - at[j]) / (at[j + 1] - at[j]))), L = q(u, HIT.db[j][b], HIT.db[j + 1][b]) + off + tilt * (b - 6) + (t < at[HIT.zero] - .001 ? lever : 0) + (raw ? 0 : click(t - at[1], t < at[HIT.zero]) + click(t - at[15], true)); e = t < at[0] ? 0 : db(L); } x[i] = N() * e; } band(x, y, f * tune, 2.6); });
    const z = at[HIT.zero]; if (!raw) { ring(y, z, 258 * tune, .036 * body, .014); ring(y, z, 645 * tune, .024 * body, .010); ring(y, z, 118 * tune, .035 * body, .014); } return y;
  };
  // Grains: many tiny clicks, for paper fibres and cogs.
  const grains = (s, rate, g, f0, f1, Q = 1.1) => { const n = 5, y = buf(s), X = Array.from({ length: n }, () => buf(s)); for (let i = 0; i < y.length; i++) { const u = i / y.length; if (R() < rate(u) / sr) X[Math.floor(R() * n)][i] += (R() < .5 ? -1 : 1) * R() ** 3 * g(u); } X.forEach((x, i) => band(x, y, q(i / (n - 1), f0, f1), Q, 6)); return y; };
  const puff = (y, t, s, f, Q, g, shape) => { const x = new Float32Array(y.length), a = Math.floor(t * sr), n = Math.floor(s * sr); for (let i = 0; i < n && a + i < x.length; i++) x[a + i] = N() * g * shape(i / n); band(x, y, f, Q); };
  const die = (k) => (u) => Math.exp(-k * u), mix = (y, x, t, g) => { const a = Math.floor(t * sr); for (let i = 0; i < x.length && a + i < y.length; i++) y[a + i] += x[i] * g; return y; };
  const knock = (f = 1, g = 1) => { const y = buf(.22); puff(y, .002, .012, 700 * f, .8, 1.5 * g, die(4)); puff(y, .002, .06, 2600 * f, .6, 1.1 * g, die(6)); puff(y, .002, .05, 5600 * f, .7, .7 * g, die(7)); puff(y, .002, .09, 190 * f, 1.2, 2.2 * g, die(5)); ring(y, .002, 92 * f, .20 * g, .030); ring(y, .002, 236 * f, .12 * g, .020); ring(y, .003, 611 * f, .06 * g, .026); return y; };
  const cog = (f = 1) => { const y = buf(.045); puff(y, .001, .004, 4300 * f, 1.6, 1.5, die(3)); puff(y, .001, .02, 6900 * f, 1.4, .5, die(6)); puff(y, .001, .012, 1300 * f, 1.4, .7, die(4)); ring(y, .001, 3150 * f, .10, .006); return y; };
  if (voices.raw) return { type: Array.from({ length: 24 }, () => stroke({ raw: true })) };
  const many = (n, f) => Array.from({ length: n }, (_, i) => () => f(i)), V = {}; // made only when asked for
  V.type = many(12, () => ink(stroke({ pre: 19 + R() * 13, back: 98 + R() * 62, tune: .95 + R() * .11, tilt: N() * .25 }), .42 + R() * .16));
  V.key = many(4, () => { const y = stroke({ pre: 30, back: 150, tune: .88 + R() * .06, tilt: -.45, body: 2, lever: 5 }); return ink(mix(y, knock(1.1), .032, .12), .72); });
  V.bar = many(3, () => { const y = stroke({ pre: 26, back: 140, tune: .80 + R() * .05, tilt: -.9, body: 3, lever: 3 }); return ink(mix(y, knock(.9), .030, .22), .74); });
  V.bell = many(2, (i) => { const y = buf(2.4); for (const [f, g, d] of [[2640, .30, .62], [2646, .16, .55], [6050, .24, .26], [9745, .15, .09], [13880, .04, .03]]) ring(y, .002, f, g, d); puff(y, 0, .006, 5200, .8, .5, die(3)); return ink(y, .30 - i * .04, 8); });
  // the carriage runs back over its cogs, faster and faster, and stops hard
  V.back = many(2, () => { const y = buf(.56), c = [cog(), cog(1.07), cog(.94)]; let t = .004, i = 0; while (t < .30) { mix(y, c[i++ % 3], t, .34 + .5 * t / .30 + R() * .12); t += .019 - .010 * t / .30 + R() * .0015; } puff(y, 0, .31, 900, .7, .10, (u) => u); mix(y, knock(.95), .315, 1); mix(y, cog(.8), .352, .5); return ink(y, .62); });
  V.cog = many(4, () => ink(cog(.9 + R() * .2), .30));
  V.knock = many(3, (i) => ink(knock(.92 + i * .08), .62));
  V.tap = many(3, () => { const y = buf(.07); puff(y, .001, .014, 310, 1.1, 1.6, die(4)); puff(y, .001, .006, 1900, .8, .5, die(3)); return ink(y, .30); });
  // a tear is thousands of fibres that snap one after another
  V.rip = many(5, (i) => { const y = grains(.12, (u) => 2600 + 2600 * R(), (u) => .5 + .5 * Math.sin(u * 3.1416), 1700 + i * 160, 7600); puff(y, 0, .12, 3400 + i * 250, .6, .16, (u) => Math.sin(u * 3.1416) * (.4 + .6 * R())); return ink(y, .46); });
  V.slap = many(3, () => { const y = buf(.20); puff(y, .001, .007, 1500, .6, 1.6, die(2.5)); puff(y, .001, .035, 420, .9, 1.5, die(4)); for (const [t, g] of [[.036, .40], [.070, .26], [.108, .15]]) puff(y, t + R() * .008, .022, 1150, .7, g, die(3)); return ink(y, .58); });
  V.swish = many(2, () => { const y = buf(.34); [480, 820, 1350, 2100].forEach((f, i) => puff(y, .02 + i * .045, .17, f, 1.1, .5 - i * .07, (u) => Math.sin(u * 3.1416) ** 2)); for (const t of [.15, .20, .255]) puff(y, t, .02, 1300, .8, .28, die(3)); return ink(y, .26); });
  // the cutters: a low motor and the paper going through them tooth by tooth
  V.shred = many(1, () => { const y = grains(.95, (u) => 3400, (u) => (u < .06 ? u / .06 : u > .78 ? 0 : 1) * (Math.sin(u * .95 * 2 * Math.PI * 34) > -.1 ? 1 : .12), 1500, 6200); for (let i = 0, p = 0; i < y.length; i++) { const u = i / y.length, e = Math.min(1, u * 9, (1 - u) * 5); p += (96 + 22 * Math.min(1, u * 5) - 30 * Math.max(0, u - .8) * 5) / sr; y[i] += e * .10 * ((p % 1) * 2 - 1 + .6 * Math.sign(Math.sin(p * 12.566))); } const z = new Float32Array(y.length); band(y, z, 900, .35, 1.2); band(y, z, 3800, .5, 1); return ink(z, .36); });
  return V;
}
class Desk {
  constructor(o) {
    this.o = o; this.n = 0; this.vis = true; this.sec = o.section || 'home'; this.lead = 0; this.done = 1e9; this.ball = -1; this.dir = 1; this.ghosts = []; this.fed = 0; this.left = PACK; this.left0 = 1; this.pile = .16; this.spill = 0; this.want = [0, 0]; this.rest = 60; this.calm = 0; this.hit = 0; this.keysDown = [-99, -99]; this.page = 0; this.pages = 1; this.row = 20; this.roll = 0; this.max = 0; this.more = null; this.rolledAt = 0;
    this.mood = 'calm'; this.from = null; this.turnT = 9; this.a = {}; this.act = null; this.pull = [0, 0]; this.reach = null; this.doc = o.doc || null; this.hasty = false; this.bare = false; this.cut = [0, 1]; this.cuts = []; this.bits = []; this.air = [];
    this.mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener() {}, removeEventListener() {} };
    this.onMq = () => { if (this.still) this.finish(); }; this.mq.addEventListener('change', this.onMq);
    this.ro = new ResizeObserver(() => this.layout()); for (const e of [o.root, o.view, o.face]) this.ro.observe(e);
    this.io = new IntersectionObserver((e) => { this.vis = e[e.length - 1].isIntersecting; }); this.io.observe(o.root);
    this.mv = (e) => {
      const r = o.root.getBoundingClientRect(), L = this.L; if (!r.width || !L) return; const z = r.width / L.W; this.seen = this.n;
      this.want = [far(clamp(((e.clientX - r.left) / z - L.hx) / (L.W * .33), -1, 1), .5), far(clamp(-((e.clientY - r.top) / z - L.hy) / (L.H * .4), -1, 1), .5)];
      if (this.grip) { const g = (v, m) => m * Math.tanh(v * .62 / m); this.pull = [g((e.clientX - this.grip[0]) / z, 150), g((e.clientY - this.grip[1]) / z, 110)]; }
    };
    this.up = () => { if (!this.grip) return; this.grip = null; const [x, y] = this.pull; if (Math.hypot(x, y) > 4) this.play(this.swing(x, y)); else this.pull = [0, 0]; };
    this.pd = (e) => { this.point = [e.clientX, e.clientY]; }; addEventListener('pointerdown', this.pd, { passive: true, capture: true });
    // Long sections are one roll of paper. The scroll container is a real one, so wheel, touch, keys and screen readers work; the paper follows it line by line.
    this.reel = o.ink.querySelector('.reel'); this.pin = o.ink.querySelector('.pin'); this.run = o.ink.querySelector('.run'); this.tail = o.ink.querySelector('.tail');
    this.sc = () => { if (this.lead > 0 && this.reel.scrollTop > 0) this.skip(); if (this.still || performance.now() - this.rolledAt > 75) this.nudge(); };
    this.ps = () => { const d = this.pin.scrollTop; if (d) { this.pin.scrollTop = 0; this.reel.scrollTop += d; } };
    this.fi = (e) => { const a = e.target.getBoundingClientRect(), b = this.pin.getBoundingClientRect(), z = b.height / (this.pin.offsetHeight || 1) || 1; if (a.bottom > b.bottom - 8) this.reel.scrollTop += (a.bottom - b.bottom) / z + this.row * 2; else if (a.top < b.top) this.reel.scrollTop += (a.top - b.top) / z - this.row; };
    this.wh = (e) => { if (e.ctrlKey || !this.max || this.reel.contains(e.target)) return; this.reel.scrollTop += e.deltaY * (e.deltaMode === 2 ? this.pin.offsetHeight : e.deltaMode === 1 ? this.row : 1); };
    this.reel.addEventListener('scroll', this.sc, { passive: true }); this.pin.addEventListener('scroll', this.ps, { passive: true }); this.run.addEventListener('focusin', this.fi); this.skipPointer = (e) => { if (!e.target.closest('button,a,input')) this.skip(); }; o.root.addEventListener('pointerdown', this.skipPointer); o.root.addEventListener('wheel', this.wh, { passive: true });
    this.fd = () => { if (this.iv && this.L) this.fit(); }; document.fonts.addEventListener('loadingdone', this.fd); document.fonts.ready.then(this.fd);
    addEventListener('pointermove', this.mv, { passive: true }); addEventListener('pointerup', this.up); addEventListener('pointercancel', this.up);
    this.iv = setInterval(() => this.tick(), 80); this.layout(); this.o.root.dataset.ready = '1';
    if (this.still) this.finish(); else this.enter();
    if (document.fonts) Promise.all(['600 20px "IBM Plex Mono"', '500 14px "IBM Plex Mono"', '400 56px "Jersey 10"', '400 18px "IBM Plex Mono"', '700 18px "IBM Plex Mono"'].map((f) => document.fonts.load(f))).then(() => { if (!this.iv) return; if (gl) { atlases.forEach((a) => gl.deleteTexture(a.t)); atlases.clear(); } cpu.clear(); this.key = ''; this.fit(); this.draw(); this.pictures(); }).catch(() => {});
  }
  get still() { return this.mq.matches || this.o.calm; }
  V() { return this.o.view.clientHeight; }

  // ---------- where things stand. Everything is measured on the screen and then pushed to its own depth.
  un(x, y, z) { const { cam } = this.L, k = (cam.d - z * 100) / cam.d; return [(cam.x + (x - cam.x) * k) / 100, -(cam.y + (y - cam.y) * k) / 100, z]; }
  pr([X, Y, z]) { const { cam } = this.L, k = cam.d / (cam.d - z * 100); return [cam.x + (X * 100 - cam.x) * k, cam.y + (-Y * 100 - cam.y) * k]; }
  layout() {
    const { root, view, face, tape } = this.o, W = root.clientWidth, H = root.clientHeight; if (!W || !H || !face.offsetWidth) return; const small = W < 1000;
    const v = { x: view.offsetLeft, y: view.offsetTop, w: tape.offsetWidth, h: view.clientHeight }, s = small ? .56 : clamp(H / 900, .78, 1.1), cx = v.x + v.w / 2;
    const L = this.L = { W, H, small, v, s, cx, type: v.y + v.h }; L.cam = { x: small ? cx : W * .5, y: v.y + v.h * .24, d: small ? 620 : 1000 }; L.bot = face.offsetTop + face.offsetHeight; L.py = L.type + (L.bot - L.type) * .45;
    // section keys: each row stands on its own step
    const keys = [...face.querySelectorAll('button, a')].filter((k) => k.offsetWidth), rows = [...new Set(keys.map((k) => k.offsetTop))].sort((a, b) => a - b), z0 = small ? .42 : .86 * s, dz = small ? .26 : .40 * s, O = [cx / 100, -L.type / 100];
    L.keys = keys.map((k) => { const r = rows.indexOf(k.offsetTop), z = z0 + r * dz, kz = (L.cam.d - z * 100) / L.cam.d, w = k.offsetWidth, h = k.offsetHeight, c = this.un(face.offsetLeft + k.offsetLeft + w / 2, face.offsetTop + k.offsetTop + h / 2, z); return { x: c[0] - O[0], y: c[1] - O[1], w: w / 200 * kz, h: h / 200 * kz, z }; });
    const first = L.keys[0], last = L.keys[L.keys.length - 1], sl = (last.z - first.z) / ((last.y - first.y) || -1), back = .36 * s, at = (y) => first.z - back + (y - first.y) * sl, b0 = -.34 * s, b1 = last.y - last.h - .06 * s; L.bed = [b0, at(b0), b1, at(b1)];
    const wide = Math.max(...L.keys.map((k) => Math.abs(k.x) + k.w)); L.mw = wide + (small ? .20 : .34 * s); L.O = O;
    // the skeleton stands on the left, sideways, and reaches over to the machine. On a narrow screen it looks over the sheet from behind.
    const Z = v.x; L.k = small ? Math.min(v.y * .44, 64) : clamp(Math.min(Z * .235, H * .115), 52, 118); L.hz = small ? .12 : .30; L.hx = small ? cx * .86 : Z * .69; L.hy = small ? v.y - L.k * 1.16 : Math.max(L.k * 1.80, H * .205); L.g = small ? 30 : 46 * s; L.yaw = small ? 0 : .78; L.back = small ? -1.5 : -.75;
    // the cupboard between them, the shredder on the far side
    const zc = small ? -2.2 : -2.5, zs = small ? -2.6 : -1.1; L.F = -(H + (small ? 200 : 26)) / 100;
    const put = (px, w, h, z) => { const k = (L.cam.d - z * 100) / L.cam.d, [x] = this.un(px, 0, z); return { x, y: L.F, hw: w / 200 * k, H: h / 100 * k, z }; };
    L.big = null; L.arm = small ? 0 : 1; L.mir = small ? 1 : -1; // the arm on the far side is the one that fetches paper
    if (small) { const up = (c, z) => { c.y = this.un(0, v.y + 4, z)[1]; return c; }; L.cup = up(put(W * .13, W * .20, v.y * .66, zc), zc); L.shr = up(put(W * .865, W * .20, v.y * .56, zs), zs); }
    else { const rest = W - v.x - v.w, sw = clamp(rest * .60, 72, 150); const l0 = Z * .155, r0 = Z * 1.0, fy = this.pr([0, L.F, zc])[1], top = H * .455, nw = Z * .34, nt = top + 16 * s, nh = Math.min(nw * 1.45, H * .22);
      L.big = put((l0 + r0) / 2, r0 - l0, fy - top, zc); L.cup = put(Z * .985 - nw / 2, nw, nh, zc); L.cup.y = this.un(0, nt + nh, zc)[1]; L.shr = put(W - rest * .5 + 8, sw, Math.min(H * .40, sw * 3.4), zs); }
    const P = v.w / 200; L.P = P; const kind = FEEDS[this.o.feed] === 2 ? 2 : 1; L.kind = kind;
    L.feed = [-P - (small ? .02 : .44 * s), small ? .30 : (kind === 1 ? 1.02 : 1.10) * s, small ? -.30 : -.34 * s];
    const gr = small ? 17 : clamp((W - v.x - v.w) * .16, 22, 28), gz = .5, gk = (L.cam.d - gz * 100) / L.cam.d, gx = W - gr * (small ? 1.4 : 1.45), gy = gr * (small ? 1.45 : 1.34); L.gear = [...this.un(gx, gy, gz), gr / 100 * gk]; L.pair = 3.30;
    const ge = this.o.gear, dx = Math.cos(L.pair) * gr * 1.8, dy = -Math.sin(L.pair) * gr * 1.8, x0 = Math.min(gx - gr * 1.24, gx + dx - gr), x1 = Math.max(gx + gr * 1.24, gx + dx + gr), y0 = Math.max(0, gy - gr * 1.24), y1 = Math.max(gy + gr * 1.24, gy + dy + gr, y0 + 44); if (ge) Object.assign(ge.style, { left: x0 + 'px', top: y0 + 'px', width: Math.min(W, x1) - x0 + 'px', height: y1 - y0 + 'px' });
    this.fit(); if (this.still) this.done = 1e9; this.key = ''; this.ink(); this.compose(); this.draw(); this.pictures();
  }
  // One reading size per screen, never smaller. What does not fit goes on as a roll.
  fit() {
    const { root, ink } = this.o, L = this.L, run = this.run; if (!L || !run) return; const fs = L.small ? 16 : L.W >= 1360 && L.H >= 840 ? 18 : 17, lh = L.small ? 25 : fs === 18 ? 28 : 26;
    root.style.setProperty('--fs', fs + 'px'); root.style.setProperty('--lh', lh + 'px'); this.row = lh;
    const p = run.querySelector('.part'), long = p && p.classList.contains('long'); this.reel.style.height = '';
    // Blocks with their own line height are padded up to a whole line, so the text under them stays on the stripes.
    if (p) p.querySelectorAll('h1.post,.meta,.sort,.head').forEach((e) => { e.style.marginBottom = ''; if (!long) return; const m = parseFloat(getComputedStyle(e).marginBottom) || 0, h = e.offsetHeight; e.style.marginBottom = Math.ceil((h + m) / lh - .02) * lh - h + 'px'; });
    if (long && p.offsetHeight > this.pin.offsetHeight + 2) this.reel.style.height = Math.floor((this.reel.offsetHeight - (L.small ? 46 : 0)) / lh) * lh + 'px'; const V = this.pin.offsetHeight, over = p && p.classList.contains('long') ? p.offsetHeight - V : 0; this.max = over > 2 ? Math.ceil(over / lh) * lh : 0;
    this.tail.style.height = this.max + 'px'; if (this.max) this.reel.tabIndex = 0; else this.reel.removeAttribute('tabindex'); if (this.roll > this.max) { this.reel.scrollTop = this.max; this.setRoll(this.max); } this.tell();
  }
  setRoll(v) { this.roll = v; this.run.style.transform = v ? `translateY(${-v}px)` : ''; this.o.tape.style.setProperty('--roll', -v + 'px'); }
  tell() { const m = !this.max ? 'none' : this.roll >= this.max ? 'end' : 'more'; if (m !== this.more) { this.more = m; if (this.o.onMore) this.o.onMore(m); } }
  // The paper goes a few whole lines per tick, like everything else here.
  wind() {
    if (!this.reel || this.lead > 0) return false; const s = this.reel.scrollTop, r = this.row, T = this.max && s >= this.max - 2 ? this.max : clamp(Math.round(s / r) * r, 0, this.max), d = T - this.roll; if (!d) return false;
    const go = this.still ? d : Math.sign(d) * Math.min(Math.abs(d), Math.max(r, far(Math.abs(d) * .5, r))); this.setRoll(this.roll + go); this.fed += go / 100; this.calm = 0; this.rolledAt = performance.now(); this.sound('cog', 0, .5, -1); this.tell(); return true;
  }
  nudge() { if (this.wind()) { this.compose(); this.draw(); } }
  page_(n) { if (!this.max) return false; const V = this.pin.offsetHeight, step = Math.floor(V / this.row - 2) * this.row; this.reel.scrollTop = this.roll >= this.max && n > 0 ? 0 : this.roll + n * step; return true; }
  // Somebody does not want to wait: the rest of the sheet comes out at once.
  skip() { if (this.busy) { this.hasty = true; return; } if (this.empty || !(this.lead > 0)) return; this.feed(this.lead); this.left -= this.lead / this.V(); this.lead = 0; this.done = 1e9; this.dropGhosts(); if (this.bare) this.setBare(false); this.ended = true; this.ink(); this.draw(); }
  pictures() { for (const c of this.o.ink.querySelectorAll('canvas[data-art]')) picture(c, c.dataset.art, this.o); }
  finish() { this.settle(); this.setBare(false); this.cut = [0, 1]; this.cuts = []; this.air.forEach((f) => f.c.remove()); this.air = []; this.busy = this.typing = this.empty = false; this.jig = 0; this.left0 = 1; this.squash = 1; this.next = null; this.act = null; this.a = {}; this.lead = 0; this.done = 1e9; this.dropGhosts(); this.pull = [0, 0]; this.left = Math.max(this.left, 1); this.turnT = 9; this.ball = -1; this.spill = 0; this.ink(); this.compose(); this.draw(); }
  dropGhosts() { this.ghosts.forEach((g) => g.el.remove()); this.ghosts = []; }

  // ---------- paper
  // Called before the new section is rendered. The sheet in view is copied and keeps riding up; the new one starts right under it.
  go(sec, page = 0, doc = null, torn = false, again = false) {
    if (!again && sec === this.sec && page === this.page && doc === this.doc) return false; const { tape, ghosts } = this.o, turn = sec === this.sec && doc === this.doc; this.sec = sec; this.page = page; this.doc = doc;
    if (!turn) this.next = any(MOODS[sec].filter((x) => x !== this.mood)); this.rest = 70 + Math.random() * 60; this.hurry = true;
    if (this.still) { this.reel.scrollTop = 0; this.setRoll(0); if (this.next) this.mood = this.next; this.finish(); return true; }
    if (torn) { this.dropGhosts(); this.setBare(true); } else {
    const g = tape.cloneNode(true), a = tape.querySelectorAll('canvas'), f = tape.querySelector('.flow'); g.querySelectorAll('canvas').forEach((c, i) => { if (a[i].width) c.getContext('2d').drawImage(a[i], 0, 0); });
    const cs = getComputedStyle(this.o.root); for (const v of ['--fs', '--lh']) g.style.setProperty(v, cs.getPropertyValue(v)); // it keeps the size it was typed in
    g.querySelectorAll('[aria-live]').forEach((e) => e.removeAttribute('aria-live')); ghosts.appendChild(g); if (f) g.querySelector('.flow').scrollLeft = f.scrollLeft; g.style.height = Math.round(this.V() - this.lead) + 'px'; g.style.overflow = 'hidden'; this.ghosts.push({ el: g, y: this.lead }); }
    this.reel.scrollTop = 0; this.setRoll(0); this.hasty = false; this.lead = this.V(); this.done = 0; this.lifted = Math.random() < .42; this.face('press'); this.ink(); if (!this.busy) requestAnimationFrame(() => { if (this.iv && this.lead === this.V()) this.step(); }); return true;
  }
  feed(d) { this.fed += d / 100; this.ghosts = this.ghosts.filter((g) => { g.y -= d; if (g.y < -g.el.offsetHeight) { g.el.remove(); return false; } return true; }); }
  top() { return this.bare ? Math.max(0, Math.min(this.lead, ...this.ghosts.map((g) => g.y))) : 0; }
  setBare(on) { if (on === this.bare) return; this.bare = on; if (on) this.o.root.dataset.bare = '1'; else delete this.o.root.dataset.bare; this.cuts = on ? [[.35, 1], [.75, 1], [2, 2]] : [[0, .3], [0, .65], [0, 1]]; }
  // Type: the sheet climbs a line or two, the ball runs across, and the line it passed stays inked.
  type() {
    let on = false; if (this.busy) return false; if (this.hasty) { this.hasty = false; this.skip(); } if (this.empty) { this.typing = this.lead > 0; return false; }
    if (this.lead > 0) { const r = this.row, d = Math.min(this.lead, far(Math.max(r, Math.min(r * 2, this.lead * .16)), r) || r); this.lead -= d; this.feed(d); this.left -= d / this.V(); this.done = this.V() - this.lead; on = true; if (this.bare && this.top() <= 0) this.setBare(false); if (this.lead <= 0) { this.lead = 0; this.done = 1e9; this.dropGhosts(); this.ended = true; } }
    if (on) { this.dir = -this.dir; this.ball = this.dir * (.25 + .7 * Math.abs(Math.sin(this.n * 2.1))); this.calm = 0; this.hit = 1; this.keysDown = [0, 0].map(() => Math.floor(Math.random() * 15) - 7 + (Math.random() < .5 ? 40 : 0)); this.spill = 1; this.pile = this.pile >= 1 ? .2 : this.pile + .0045; if (Math.random() < .76) this.sound('type', Math.random() * .03, .5 + Math.random() * .5, this.ball * .6); if (this.n % 5 === 0) this.sound('cog', .04, .45, -1); }
    else { if (this.ended) { this.ended = false; this.sound('bell', 0, 1, .6); this.sound('back', .12, .9); this.over(); } if (this.hit) { this.hit = 0; this.keysDown = [-99, -99]; on = true; } if (++this.calm === 4) { this.ball = -1; on = true; } if (this.spill > 0 && this.calm > 1) { this.spill = Math.max(0, this.spill - .25); on = true; } }
    this.typing = this.lead > 0; return on;
  }
  // The sheet is out: the mood lands, and if that was the last of the pack, it is time to fetch another.
  over() { if (this.next) this.face(this.next); this.next = null; this.hurry = false; if (this.act && (this.act.lift || this.act.refill)) return; if (this.left <= .25) this.fetch(); else this.play(this.bounce()); }
  ink() {
    const { tape, ink } = this.o, V = this.V(), r = this.row; for (const g of this.ghosts) g.el.style.transform = `translateY(${Math.round(g.y)}px)`;
    const tr = this.lead ? `translateY(${Math.round(this.lead)}px)` : ''; if (tr !== this.tr) { this.tr = tr; tape.style.transform = tr; } let clip = '';
    if (this.lead > 0 && !this.still) { const y = Math.max(0, this.done - r), x = (this.ball + 1) * 50; clip = this.done < 1 ? 'inset(0 0 100% 0)' : this.dir > 0 ? `polygon(0 0, 100% 0, 100% ${y}px, ${x}% ${y}px, ${x}% ${y + r}px, 0 ${y + r}px)` : `polygon(0 0, 100% 0, 100% ${y + r}px, ${x}% ${y + r}px, ${x}% ${y}px, 0 ${y}px)`; }
    if (clip !== this.clip) { this.clip = clip; ink.style.clipPath = clip; }
  }

  // ---------- scripts. Each yield is one tick; a press of a key skips the holds.
  fetch() { if (this.L.small) this.settle(); this.play(this.refill()); this.act.refill = true; }
  play(g) { this.act = { g, lift: g.lift }; this.a = {}; }
  *hold(n) { for (let i = 0; i < n; i++) { if (this.hurry) return; yield; } }
  *to(goal, n, bend) { const a = { ...this.a }, from = {}, B = bend || [0, 0, 0]; for (const k in goal) from[k] = a[k] ?? (k === 'hand' ? this.home(this.L.arm) : 0); for (let i = 1; i <= n; i++) { const t = i / n, w = Math.sin(t * 3.1416); for (const k in goal) this.a[k] = k === 'hand' ? { p: mix3(from.hand.p, goal.hand.p, t).map((v, j) => v + B[j] * w), a: lerp(from.hand.a, goal.hand.a, t), lift: goal.hand.lift ?? 0 } : lerp(from[k], goal[k], t); yield; } }
  // First entry: the skeleton comes up, looks around, bends down, and heaves the machine into view.
  enter() { this.lead = this.V(); this.done = 0; this.dropGhosts(); this.setBare(true); this.cuts = []; this.cut = [2, 2]; this.play(this.intro()); this.ink(); this.step(); } // the machine comes up empty, the first sheet grows out of it
  *intro() {
    const H = this.L.H, k = this.L.k, a = this.a; this.busy = true; a.off = 1; a.wy = H * 1.3; a.arms = 0; a.by = H; const e = H - this.L.type; yield;
    for (const [by, look, lid, yaw] of [[H * .62, [0, 0], 0, 0], [H * .40, [0, 0], 0, 0], [H * .40, [-1, 0], 0, -.5], [H * .40, [-1, 0], 0, -.5], [H * .40, [1, 0], 0, .2], [H * .40, [1, 0], 0, .2], [-18, [0, 0], 1, 0], [0, [0, 0], 0, 0], [0, [0, 0], 0, 0], [0, [0, 0], 1, 0], [6, [1, -1], 0, .1]]) { Object.assign(a, { by, look, lid, yaw }); yield; }
    a.arms = 1; a.off = 0; this.face('grump', 1); a.lid = 0; a.yaw = .1; // bends over the edge and gets hold of it
    for (const [wy, dy, dx, wr, by] of [[e * .95, k * .9, k * .5, 0, 60], [e * .80, k * 1.1, k * .5, 0, 60], [e * .86, k * 1.2, k * .5, .012, 50], [e * .58, k * .7, k * .4, -.03, 40], [e * .64, k * .8, k * .4, -.03, 40], [e * .30, k * .4, k * .2, .025, 20], [e * .34, k * .45, k * .2, .025, 20], [-H * .045, -k * .25, -k * .2, -.012, -8], [-H * .045, -k * .25, -k * .2, -.012, -8], [12, 8, 0, 0, 0], [-4, 0, 0, 0, 0], [0, 0, 0, 0, 0]]) { Object.assign(a, { wy, dy, dx, wr, by }); a.look = [1, -1]; this.jig = wy > e * .2 ? 3 : 0; if (wy === 12) this.sound('knock'); else if (this.jig) this.sound('knock', 0, .3); yield; }
    this.next = 'grin'; this.busy = false; this.a = {};
  }
  *bounce() { for (const [wy, wr, dy] of [[-12, .006, -4], [6, -.003, 2], [0, 0, 0]]) { Object.assign(this.a, { wy, wr, dy }); yield; } }
  // Bring the sheet closer while it is being typed, then let the machine down again.
  *raise() { const s = Math.random() < .5 ? -1 : 1, u = this.L.H * .042; for (const [wy, wr] of [[12, 0], [-u * .6, s * .010], [-u, s * .015]]) { Object.assign(this.a, { wy, wr, dy: wy * .8 }); yield; } while (this.typing) { this.a.wy = -u + (this.n % 2 ? 3 : 0); yield; } yield* this.hold(5); for (const [wy, wr] of [[-u * .5, 0], [10, -s * .004], [-3, 0], [0, 0]]) { if (wy === 10) this.sound('knock', 0, .7); Object.assign(this.a, { wy, wr, dy: wy * .8 }); yield; } if (this.left <= .25) this.then = () => this.fetch(); }
  *swing(x, y) { for (const k of [-.36, .15, -.05, 0]) { this.pull = [x * k, y * k]; yield; } this.pull = [0, 0]; }
  // The paper is out. One hand lets go, opens the cupboard, takes fresh paper and puts it where the old one was. All from above, so the arm never crosses the text.
  *refill() {
    const L = this.L, C = L.cup, s = C.hw / .95, a = this.a, g = L.g / 100, M = L.mir, me = L.arm, hx = C.x - M * (C.hw - .04 * s), fz = C.z + .64 * s, ky = C.y + C.H * .5 + .13 * s, R = 2 * C.hw - .23 * s, D = -Math.PI / 2, off = .50 * g + .32 * L.s, k = L.k, side = L.small ? -1 : 1;
    const knob = (d, lift = 0) => ({ p: [hx + M * Math.cos(d) * R, ky + g * .75, fz + Math.sin(d) * R + g * .1], a: D, lift }), shelf = { p: [C.x + M * .34 * s, C.y + C.H * .52 + .34 * s + off, C.z + .62 * s], a: D, lift: 0 };
    const S = { p: [L.O[0] + L.feed[0], L.O[1] + L.feed[1] + off + (L.kind === 1 ? 0 : .30 * L.s), L.feed[2] + .25], a: D, lift: 0 }, up = (h, x, y, z = 0, lift = 0) => ({ p: [h.p[0] + x, h.p[1] + y, h.p[2] + z], a: h.a, lift }); this.left = 0; this.left0 = 1; this.empty = true;
    this.face('shock'); a.look = [side, -.4]; yield* this.hold(6); this.face('grump'); a.look = [side * .6, -1]; a.yaw = L.small ? -.25 : -.1; a.drum = 1; yield* this.hold(3); a.drum = 0;
    // let go: the machine sags on the free side
    a.hand = this.home(me); yield* this.to({ hand: up(knob(0, .5), 0, .5 * s, .3), wy: 16 * L.s, wr: -.022, dx: L.small ? -k * .3 : k * .10, dy: k * .22, yaw: L.small ? -.4 : -.2 }, 4, [-.2 * L.s, .6 * L.s, .2]); this.jig = 2;
    a.hand = knob(0); yield; yield* this.hold(1); for (const d of [.4, 1.0, 1.5]) { a.door = d; a.hand = knob(d); yield; } const wide = L.small ? 1.5 : 2.75; a.door = wide; this.sound('knock', .05, .45, -1); // a flick, and it flies open behind the sheet
    yield* this.hold(2);
    yield* this.to({ hand: up(shelf, 0, .3 * s, .4 * s, .6) }, 2, [.2 * s, .2 * s, .2 * s]); a.hand = shelf; a.pack = 1; this.left0 = 0; yield; yield* this.hold(1);
    yield* this.to({ hand: up(shelf, .1 * s, .7 * s, .8 * s) }, 2); a.look = [1, -.8]; yield* this.to({ hand: up(S, 0, .55 * L.s, .2), dx: L.small ? 0 : k * .2, dy: 0, yaw: .05 }, 4, [-.1, .4 * L.s, .2]); yield* this.hold(1);
    a.hand = S; yield; a.pack = 0; this.left = PACK; this.empty = false; this.squash = .8; this.face('proud'); this.sound('knock', 0, .5, -1); yield; this.squash = 1.08; yield; this.squash = 1;
    for (const u of [.3, .04, .3, .04]) { if (this.hurry) break; a.hand = up(S, 0, (u + .1) * L.s, 0, u > .1 ? .5 : 0); if (u < .1) this.sound('tap', 0, 1, -1); yield; } // a pat
    a.look = [side * .4, -1]; yield* this.to({ hand: knob(1.5, .3), dx: 0, dy: k * .15 }, 3, [-.2, .3, .2]); for (const d of [...(L.small ? [] : [1.5]), .9, 0]) { a.door = d; a.hand = knob(d); yield; } this.rattle = 3; this.sound('knock', 0, .8, -1); this.left0 = 1; yield;
    yield* this.to({ hand: { ...this.home(me), lift: .6 }, wy: 10, wr: -.014, dx: 0, dy: 4, yaw: 0 }, 4, [-.2 * L.s, .4 * L.s, .2]); delete a.hand; a.look = undefined; this.jig = 0;
    for (const [wy, wr, dy] of [[-24 * L.s, .010, -12], [-24 * L.s, .010, -12], [8, -.003, 4], [0, 0, 0]]) { Object.assign(a, { wy, wr, dy }); yield; }
  }
  *idle() {
    const r = Math.random(), a = this.a, L = this.L;
    if (r < .26) { a.lid = 1; yield; a.lid = 0; yield; yield; a.lid = 1; yield; a.lid = 0; }
    else if (r < .48) { a.drum = 1; for (let i = 0; i < 12; i++) yield; a.drum = 0; }
    else if (r < .66) { for (const [look, yaw, n] of [[[1, .6], .25, 7], [[1, 0], .30, 6], [[0, 0], 0, 1]]) { a.look = look; a.yaw = yaw; for (let i = 0; i < n; i++) yield; } } // checks on the shredder
    else if (r < .82) { this.face(any(Object.keys(FACES).filter((f) => f !== this.mood))); for (let i = 0; i < 6; i++) yield; }
    else { const s = L.s; a.look = [0, -1]; for (const [wy, wr, n] of [[8, .006, 3], [17, .011, 4], [24, .015, 5], [26, .015, 1]]) { this.jig = wy > 20 ? 2 : 0; Object.assign(a, { wy: wy * s, wr }); for (let i = 0; i < n; i++) yield; } this.jig = 0; for (const [wy, wr, dy] of [[-28, -.008, -12], [-28, -.008, -12], [9, 0, 4], [-2, 0, 0], [0, 0, 0]]) { if (wy === 9) this.sound('knock', 0, .8); Object.assign(a, { wy: wy * s, wr, dy }); yield; } }
    a.look = undefined;
  }
  // A mood arrives in three drawings: a blink on the way, a little too much, and the pose itself.
  face(name, now) { if (name === 'press') { this.pressT = 3; return; } if (name === this.mood) return; this.from = this.pose ? { ...this.pose.m } : null; this.mood = name; this.turnT = now ? 9 : 0; }
  poke() { if (this.still) { this.mood = any(Object.keys(FACES).filter((f) => f !== this.mood)); this.compose(); this.draw(); return; } this.face(any(['shock', 'laugh', 'grump', 'wink', 'sad', 'grin'].filter((f) => f !== this.mood))); this.rest = 90; this.a.dy = 10; if (!this.act) this.play(this.bounce()); }
  grab(e) { if (this.still || this.act || this.typing || this.reach) return; this.grip = [e.clientX, e.clientY]; this.pull = [0, 0]; }

  // ---------- one tick
  tick() { if (!this.vis || document.hidden || !this.L || this.still) return; this.step(); }
  step() {
    this.n++; if (this.ac && this.o.sound && this.n % 2) this.build(); const ge = this.o.gear, hot = ge && (ge.matches(':hover') || ge.matches(':focus-visible')); this.turned = (this.turned || 0) + (this.grind > 0 ? (this.grind--, .30) : hot || this.typing ? .131 : this.n % 2 ? .0654 : 0); const typed = this.type(); if (typed) this.ink(); if (this.reel && this.reel.scrollTop !== this.roll) this.wind();
    this.hands();
    if (this.lead > 0 && this.lifted && !this.act && !this.busy && !this.reach) { this.lifted = false; const g = this.raise(); g.lift = true; this.play(g); }
    if (this.act) { const run = this.act; if (run.refill && this.hurry) run.g.next(); /* somebody is waiting: go twice as fast */ if (run.g.next().done) { this.act = null; this.a = {}; this.jig = 0; if (this.then) { const t = this.then; this.then = null; this.hurry = false; t(); } else if (!this.typing && this.left <= .25) this.fetch(); } }
    else if (!this.typing && !this.grip && !this.reach && --this.rest <= 0) { this.rest = 75 + Math.random() * 75; this.hurry = false; this.play(this.idle()); }
    if (this.turnT < 9) this.turnT++; if (this.pressT > 0) this.pressT--; if (this.rattle > 0) this.rattle--;
    this.compose(); this.draw();
  }
  home(i = 0) { const L = this.L, t = L.small ? .28 : i ? -.06 : .68; return { p: [L.O[0] - L.mw - .06 * L.s, L.O[1] + lerp(L.bed[0], L.bed[2], t) + (i && !L.small ? .10 * L.s : .02), lerp(L.bed[1], L.bed[3], t) + (i && !L.small ? -.10 : .16) * L.s], a: 0, lift: 0 }; }
  // The spine on the screen, in heads from the middle of the skull, with how much each point follows the head. Then the same at its own depth.
  frame(p) {
    const L = this.L, k = L.k, by = this.a.by || 0, R = [[-.60, .18, 1, .75], [-1.02, -.30, .86, .55], [-1.58, -.22, .72, .3], [-2.00, .50, .5, .1], [-2.12, 1.60, .3, 0], [-2.02, 2.90, .12, -.2], [-1.66, 4.30, 0, -.4]], dx = p.hx - L.hx, dy = p.hy - L.hy - by;
    const at = (x, y, w, z) => this.un(L.hx + (L.small ? x * .55 : x) * k + dx * w, L.hy + by + y * k + dy * w, L.back + z * (L.small ? .2 : 1)), Q = R.map(([x, y, w, z]) => at(x, y, w, z)), pts = [];
    for (let i = 0; i < 14; i++) { const t = i / 13 * 6, j = Math.min(5, Math.floor(t)), f = t - j, a = Q[Math.max(0, j - 1)], b = Q[j], c = Q[j + 1], d = Q[Math.min(6, j + 2)]; pts.push(b.map((v, n) => .5 * (2 * v + (c[n] - a[n]) * f + (2 * a[n] - 5 * v + 4 * c[n] - d[n]) * f * f + (3 * v - a[n] - 3 * c[n] + d[n]) * f * f * f))); }
    const nrm = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(13, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l, 0]; }), kk = k / 100, chest = at(-1.14, 1.72, .42, 0), z = (q, d) => [q[0], q[1], q[2] + d * kk];
    const sho = [z(at(-1.18, 1.02, .55, 0), .86), z(at(-.62, .92, .6, 0), -.70)], // The legs run out of the picture at the bottom, whatever the height of the window. They come forward on the way, or the floor would cut them off.
      sole = L.small ? 8.3 : Math.max(8.3, (L.H + 90 - L.hy - by) / k), knee = L.small ? 6.1 : 4.45 + (sole - 4.45) * .45, near = L.small ? -.4 : .8 - L.back,
      leg = [0, 1].flatMap((i) => [z(at(-1.62, 4.45, 0, -.4), i ? -.36 : .36), z(at(i ? -.86 : -1.30, knee, 0, L.small ? -.3 : 0), i ? -.4 : .4), z(at(i ? -1.0 : -1.66, sole, 0, near), i ? -.4 : .4)]);
    const all = [...pts, chest, ...leg], lo = [0, 1, 2].map((n) => Math.min(...all.map((q) => q[n]))), hi = [0, 1, 2].map((n) => Math.max(...all.map((q) => q[n]))); lo[1] = Math.min(lo[1], chest[1] - 1.5 * kk);
    return { pts, nrm, chest, sho, leg, c: lo.map((v, n) => (v + hi[n]) / 2), h: lo.map((v, n) => (hi[n] - v) / 2 + [.95, .4, .95][n] * kk), lean: (pts[5][0] - pts[9][0]) * .12 };
  }
  // Put the moods, the script, the typing and the pointer together into one pose.
  compose() {
    const L = this.L; if (!L) return; const a = this.a, F = FACES[this.mood], k = L.k, t = this.turnT, on = this.typing && !this.busy, E = [EYE, EYE];
    const full = { dx: (F.dx || 0) * k * .5, dy: (F.dy || 0) * k / 115, yaw: F.yaw || 0, pitch: F.pitch || 0, roll: F.roll || 0, jaw: F.jaw ?? .06, hair: F.hair || 1, big: F.big || 1, eye: F.eye || E, look: F.look || [0, -.3] }; let m = full;
    if (this.from && t < 3 && !this.still) { const f = this.from, q = t <= 1 ? .5 : 1.18; m = {}; for (const i in full) m[i] = i === 'eye' ? (t <= 1 ? E.map(() => [1, 1, 0, 0]) : full.eye) : i === 'look' ? full.look : lerp(f[i], full[i], q); }
    const p = this.pose = { m, hx: L.hx + m.dx + (a.dx || 0), hy: L.hy + m.dy + (a.dy || 0) + (a.by || 0), hk: k * m.big, yaw: L.yaw + m.yaw * (L.small ? 1 : .8) + (a.yaw || 0), pitch: .14 + m.pitch, roll: m.roll, jaw: m.jaw, hair: m.hair, eye: m.eye.map((e) => [...e]), look: [...(a.look || m.look)], wx: this.pull[0], wy: (a.wy || 0) + this.pull[1], wr: (a.wr || 0) + this.pull[0] * .0005, door: a.door || 0 };
    if (F.shake && t > 3 && t < 60 && !this.still) { p.jaw = this.n % 4 < 2 ? .2 : .5; p.hy += this.n % 4 < 2 ? 4 : 0; }
    const follow = this.seen && this.n - this.seen < 46 && !a.look && !on; if (follow) { p.look = [...this.want]; p.yaw += this.want[0] * .15; p.pitch -= this.want[1] * .08; }
    if (on) { p.look = L.small ? [this.ball * .9, -1] : [.55 + this.ball * .45, -.8]; p.yaw += L.small ? this.ball * .12 : .12 + this.ball * .10; p.pitch += .12; p.jaw = Math.max(p.jaw * .6, this.n % 2 ? .05 : .13); p.wy += this.n % 2 ? 2 : 0; p.eye = p.eye.map((e) => [e[0], Math.min(.4, e[1]), e[2], Math.min(.3, e[3])]); }
    if (this.pressT > 0) { p.eye = E.map(() => [1.28, 0, 0, 0]); p.look = [L.small ? 0 : 1, -1]; p.hy += 6; p.pitch += .16; p.hair *= 1.1; }
    if (a.lid) p.eye = p.eye.map((e) => [e[0], 1, 0, 0]); if (this.grip || this.pull[0] || this.pull[1]) { const [x, y] = this.pull; p.look = [Math.sign(far(x, 60)), -1]; p.jaw = Math.min(.5, .06 + Math.hypot(x, y) * .004); p.hx += x * .1; p.hy += Math.max(0, y) * .1; p.roll += x * .0008; p.eye = p.eye.map((e) => [1.25, 0, e[2], 0]); }
    if (this.jig) { p.wx += (this.n % 2 ? 1 : -1) * this.jig * .6; p.hx += (this.n % 2 ? -1 : 1) * this.jig * .4; }
    // hands: on the machine, or wherever the script puts the left one. World units.
    const R = [L.cx / 100, -L.py / 100], th = -p.wr, cs = Math.cos(th), sn = Math.sin(th), at = ([x, y, z]) => [R[0] + p.wx / 100 + (x - R[0]) * cs - (y - R[1]) * sn, R[1] - p.wy / 100 + (x - R[0]) * sn + (y - R[1]) * cs, z];
    const drum = (i) => (a.drum ? [0, 1, 2, 3].map((j) => ((this.n + i + j) % 4 === 0 ? .7 : 0)) : [0, 0, 0, 0]), h0 = [this.home(0), this.home(1)]; const bd = this.reach && this.reach.body; if (bd) { const q = L.small ? .5 : 1; p.hx += bd[0] * q; p.hy += bd[1] * q; p.roll += bd[2]; p.wy += (this.reach.kick || 0) * L.s; p.jaw = Math.max(p.jaw, .16); } p.fr = this.frame(p);
    p.hands = [0, 1].map((i) => ({ p: at(i && L.small ? [2 * R[0] - h0[1].p[0], h0[1].p[1], h0[1].p[2]] : h0[i].p), a: th + (i && L.small ? Math.PI : 0), lift: drum(i ? 2 : 0) })); p.at = at;
    if (a.arms === 0) p.hands.forEach((h, i) => { const c = p.fr.sho[i], q = k / 100; h.p = [c[0] + q * (i ? .5 : .1), c[1] - q * 4.4, c[2] + .2]; h.a = -Math.PI / 2; });
    const q = a.hand; if (q) { p.hands[L.arm] = { p: [...q.p], a: q.a, lift: [q.lift, q.lift, q.lift, q.lift] }; const w = .50 * L.g / 100 + .32 * L.s; if (a.pack) p.pack = [q.p[0] + Math.cos(q.a) * w, q.p[1] + Math.sin(q.a) * w, q.p[2] + (L.kind === 1 ? .02 : -.05), L.s * .92]; }
    const G = this.reach; if (G && G.hand) { p.hands[G.i] = { p: [...G.hand.p], a: G.hand.a, lift: [...G.hand.lift], k: G.hand.k || 0, side: G.side }; if (!a.look || a.look[1] >= 0) p.look = L.small ? [G.side, -1] : [1, G.sheet ? -.4 : -1]; p.yaw += L.small ? 0 : .12; if (G.down != null) p.wy += 4; }
    return p;
  }

  // ---------- the hand that does things. It runs beside the scripts above: typing or fetching paper never waits for it.
  hands() {
    if (this.cuts.length) this.cut = this.cuts.shift();
    this.air = this.air.filter((f) => this.glide(f));
    const R = this.reach; if (R) { let end; try { end = R.g.next().done; } catch (e) { console.error('typist hand', e); this.settle(); return; } if (end && this.reach === R) this.reach = null; }
  }
  // Where an element stands, in pixels of the page before any zoom of the canvas around it.
  box(el) { const { root } = this.o, r = root.getBoundingClientRect(), z = r.width / this.L.W || 1, b = el.getBoundingClientRect(); return { x: (b.left - r.left) / z, y: (b.top - r.top) / z, w: b.width / z, h: b.height / z, px: this.point ? [(this.point[0] - r.left) / z, (this.point[1] - r.top) / z] : null }; }
  // Press something: the finger flies there, and only its touch makes the thing happen. then() goes on from the touch, fin() puts everything in its last place at once.
  press(el, fire, o = {}) {
    if (this.still || this.busy || !this.L || !el || !el.isConnected) { this.settle(); fire(); if (o.fin) o.fin(); this.point = null; return; }
    const from = this.reach && this.reach.hand, was = this.reach && this.reach.i; this.settle(o.nav); const L = this.L, b = this.box(el), idx = [...this.o.face.querySelectorAll('button, a')].filter((k) => k.offsetWidth).indexOf(el), key = L.keys[idx], q = b.px; this.point = null;
    const hit = q && q[0] >= b.x && q[0] <= b.x + b.w && q[1] >= b.y && q[1] <= b.y + b.h, x = key ? b.x + b.w * (L.small ? .5 : .62) : hit ? q[0] : b.x + Math.min(b.w * .5, 160), y = key ? b.y + b.h * .30 : hit ? q[1] : b.y + b.h * .6;
    const i = L.small ? (this.act && this.act.refill ? 1 : x < L.cx ? 0 : 1) : 0, R = this.reach = { i, side: L.small && i ? 1 : -1, fire, fin: o.fin, el: o.grab ? el : null, nav: !!o.nav, sheet: !key, noise: o.noise, hand: was === i && from ? from : { ...this.home(i), p: [...this.pose.hands[i].p], a: this.pose.hands[i].a, lift: [0, 0, 0, 0], k: 0 } };
    if (o.grab) el.dataset.picked = '1'; R.g = o.grab ? o.grab.call(this, R) : this.tap(R, x, y, key ? key.z : 0, key ? idx : null, o.then); this.rest = 60 + Math.random() * 60; requestAnimationFrame(() => { if (this.iv && this.reach === R && !R.went) this.step(); });
  }
  settle(nav) { const R = this.reach; if (!R) return; this.reach = null; const f = R.fire; R.fire = null; if (f && !(nav && R.nav)) f(); if (R.fin && !(f && nav && R.nav)) R.fin(); this.bits.forEach((e) => e.remove()); this.bits = []; this.veil = false; this.o.tape.style.visibility = ''; if (R.el) delete R.el.dataset.picked; if (!this.bare && (this.cuts.length || this.cut[0] > 0)) { this.cuts = []; this.cut = [0, 1]; } }
  inside(h) {
    const L = this.L, f = L.g / 100, c = Math.cos(h.a), s = Math.sin(h.a), lf = Array.isArray(h.lift) ? h.lift : [0, 0, 0, 0], at = (u, v) => this.pr([h.p[0] + (c * u - s * v) * f, h.p[1] + (s * u + c * v) * f, h.p[2]])[1];
    const ys = [at(.2, .62), at(.2, -.62), at(-.9, .3), at(-.9, -.3), ...[.76, .25, -.25, -.65].map((v, i) => at(lf[i] < -.3 ? .55 : 1.08, v))], lo = Math.max(...ys) - (L.H - 10), hi = 8 - Math.min(...ys), dy = lo > 0 ? -lo : hi > 0 ? hi : 0;
    if (!dy) return h; const [x, y] = this.pr(h.p); return { ...h, p: this.un(x, y + dy, h.p[2]) };
  }
  *move(R, g, n, up = .4) { const f = R.hand, l = g.lift || [0, 0, 0, 0]; let da = g.a - f.a; da -= Math.round(da / 6.2832) * 6.2832; for (let i = 1; i <= n; i++) { const t = i / n, w = i < n ? Math.sin(t * 3.1416) * up : 0; R.hand = { p: mix3(f.p, g.p, t).map((v, j) => v + (j === 2 ? w : 0)), a: f.a + da * t, lift: f.lift.map((v, j) => lerp(v, l[j], t)), k: lerp(f.k || 0, g.k || 0, t) }; yield; } }
  // A hand whose fingertip (or palm) is at a point of the screen.
  tip(R, x, y, z, key) {
    const L = this.L, f = L.g / 100, over = key, a = L.small && y < L.v.y * .6 && x > L.W - 90 ? .85 : L.small ? (R.side > 0 ? 3.1416 + (over ? .7 : -.25) : over ? -.7 : .25) : over ? -.95 : .12, t = this.un(x, y, z + .05), c = Math.cos(a), s = Math.sin(a), q = over ? [1.07, .25] : [1.02, .76];
    return { p: [t[0] - (c * q[0] - s * q[1]) * f, t[1] - (s * q[0] + c * q[1]) * f, z + .12], a, lift: over ? [-1, 0, -1, -1] : [0, -1, -1, -1], k: L.small || key ? 1 : 0 };
  }
  palm(R, x, y, z, a) { const L = this.L, f = L.g / 100, t = this.un(x, y, z), A = a ?? (L.small ? (R.side > 0 ? 3.0 : .14) : .12); return { p: [t[0] + Math.cos(A) * .4 * f, t[1] + Math.sin(A) * .4 * f, z], a: A, lift: [0, 0, 0, 0], k: L.small ? 1 : 0 }; }
  steps(R, g) { const f = R.hand.p, d = Math.hypot(f[0] - g.p[0], f[1] - g.p[1]); return d < 1.2 ? 1 : d < 6 ? 2 : 3; }
  *home_(R) { R.down = null; const h = this.home(R.i), L = this.L, g = this.pose.at(L.small && R.i ? [2 * L.cx / 100 - this.home(1).p[0], h.p[1], h.p[2]] : h.p); yield* this.move(R, { p: g, a: L.small && R.i ? 3.1416 : 0, lift: [0, 0, 0, 0], k: 0 }, 3, .5); }
  *tap(R, x, y, z, key, then) {
    const g = this.tip(R, x, y, z, key != null), over = { ...g, p: [g.p[0], g.p[1] + .10, g.p[2] + .40] }; yield* this.move(R, over, Math.max(1, this.steps(R, over) - 0)); R.went = true;
    R.hand = { ...g, lift: [...g.lift] }; R.down = key; R.at = [x, y]; this.sound(R.noise || (key != null ? 'key' : 'tap')); const f = R.fire; R.fire = null; if (f) f(); yield;
    if (then) yield* then.call(this, R); else { yield; R.hand = { ...over, lift: [...g.lift] }; R.down = null; yield; }
    yield* this.home_(R); R.fin = null;
  }
  // Take a copy of a piece of paper out of the page, so the hand can carry it.
  peel(el, layer) {
    const b = this.box(el), w = el.offsetWidth, h = el.offsetHeight, c = el.cloneNode(true), A = el.querySelectorAll('canvas'), cs = getComputedStyle(this.o.root); c.classList.add('loose'); c.querySelectorAll('canvas').forEach((q, i) => { if (A[i].width) q.getContext('2d').drawImage(A[i], 0, 0); }); c.querySelectorAll('[aria-live]').forEach((e) => e.removeAttribute('aria-live'));
    for (const v of ['--fs', '--lh']) c.style.setProperty(v, cs.getPropertyValue(v)); Object.assign(c.style, { position: 'absolute', margin: 0, left: b.x + b.w / 2 - w / 2 + 'px', top: b.y + b.h / 2 - h / 2 + 'px', width: w + 'px', height: h + 'px', overflow: 'hidden' }); this.o[layer].appendChild(c); this.bits.push(c); c.at = [b.x + b.w / 2, b.y + b.h / 2]; return c;
  }
  drop(c) { c.remove(); this.bits = this.bits.filter((e) => e !== c); }
  // ---------- paper that bends. A sheet is bent along parallel lines, like a page being turned: between two neighbouring lines it is flat, so each facet is the same picture, only tilted.
  flex(c, layer) {
    const w = c.offsetWidth, h = c.offsetHeight, r0 = parseFloat(getComputedStyle(c).rotate) || 0, box = document.createElement('div'), card = c.classList.contains('card'); box.className = 'sheet' + (card ? ' cardy' : '');
    const P = { box, w, h, r0, x: c.at[0] - w / 2, y: c.at[1] - h / 2, F: [], torn: 0, jag: Array.from({ length: 25 }, () => 1 + Math.random() * (card ? 7 : 13)), card }; Object.assign(c.style, { left: 0, top: 0, rotate: 'none' }); this.bits = this.bits.filter((e) => e !== c); c.remove(); P.c = c; this.o[layer].appendChild(box); this.bits.push(box); return P;
  }
  facet(P, i) {
    if (P.F[i]) return P.F[i]; const e = document.createElement('div'), f = P.c.cloneNode(true), b = document.createElement('div'), d = document.createElement('div'); e.className = 'fct'; e.style.width = P.w + 'px'; e.style.height = P.h + 'px'; b.className = 'bck'; d.className = 'shd'; e.append(f, b, d); P.box.appendChild(e);
    const a = P.c.querySelector('.flow'), q = f.querySelector('.flow'); if (a && q && this.page) q.scrollLeft = this.page * (q.clientWidth + (this.gap || 0)); return (P.F[i] = { e, f, b, d });
  }
  // A: the point of the paper that stays put, T: where it is on the screen, n: the direction across the bends, th(s): how steep the paper is at a distance s from A.
  bend(P, { A, T, n, th, r = 0, k = 1, ob = .2, marks = [], fit = false, dark }) {
    const { w, h } = P, m = [-n[1], n[0]], S = (x, y) => (x - A[0]) * n[0] + (y - A[1]) * n[1], cs = [S(0, 0), S(w, 0), S(0, h), S(w, h)], lo = Math.min(...cs), hi = Math.max(...cs), N = Math.max(24, Math.ceil((hi - lo) / 9)), ds = (hi - lo) / N;
    const pts = [[lo, 0, 0, th(lo)]]; for (let i = 1; i <= N; i++) { const a = pts[i - 1], s = lo + i * ds, t = th(s - ds / 2); pts.push([s, a[1] + Math.cos(t) * ds, a[2] + Math.sin(t) * ds, th(s)]); }
    const z = pts[clamp(Math.round(-lo / ds), 0, N)], u0 = z[1] - z[0], z0 = z[2], iz = clamp(Math.round(-lo / ds), 0, N), at = marks.map((s) => clamp(Math.round((s - lo) / ds), 0, N)).concat(iz);
    let cut; for (let tol = .27; ; tol *= 1.25) { cut = [0]; let sum = 0; for (let i = 1; i <= N; i++) { sum += Math.abs(pts[i][3] - pts[i - 1][3]); if (i === N || at.includes(i) || sum > tol) { cut.push(i); sum = 0; } } if (cut.length <= 15) break; }
    const ca = Math.cos(r * .01745), sa = Math.sin(r * .01745), rim = []; for (let i = 0; i <= 24; i++) { const x = i / 24 * w; rim.push([x, x < P.torn * w ? P.jag[i] : 0]); } rim.push([w, h], [0, h]);
    const half = (poly, v, sign) => { const out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = sign * (S(...p) - v), b = sign * (S(...q) - v); if (a >= 0) out.push(p); if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]); } }); return out; };
    const put = []; let X0 = 1e9, X1 = -1e9, Y0 = 1e9; P.M = [];
    for (let j = 0; j < cut.length - 1; j++) {
      const a = pts[cut[j]], b = pts[cut[j + 1]], len = b[0] - a[0]; if (len < .01) continue; const c = (b[1] - a[1]) / len, q = (b[2] - a[2]) / len, Ua = a[1] - u0, Za = a[2] - z0, base = Ua - a[0] * c, zb = Za - a[0] * q;
      const col = (dx, dy) => { const t = dx * m[0] + dy * m[1], s = dx * n[0] + dy * n[1], vx = m[0] * t + n[0] * s * c, vy = m[1] * t + n[1] * s * c; return [k * (ca * vx - sa * vy), k * (sa * vx + ca * vy - ob * q * s)]; }, cx = col(1, 0), cy = col(0, 1), o = [T[0] + k * (ca * n[0] * base - sa * n[1] * base), T[1] + k * (sa * n[0] * base + ca * n[1] * base - ob * zb)], e = o[0] - cx[0] * A[0] - cy[0] * A[1], f = o[1] - cx[1] * A[0] - cy[1] * A[1];
      P.M.push({ a: a[0], b: b[0], cx, cy, e, f }); const g = half(half(rim, a[0] - 1.4, 1), b[0] + 1.4, -1), det = cx[0] * cy[1] - cx[1] * cy[0]; if (g.length < 3 || Math.abs(det) < .012) continue;
      for (const [x, y] of g) { const X = cx[0] * x + cy[0] * y + e, Y = cx[1] * x + cy[1] * y + f; X0 = Math.min(X0, X); X1 = Math.max(X1, X); Y0 = Math.min(Y0, Y); }
      const v = Math.abs(c), mid = (a[0] + b[0]) / 2; put.push({ g, cx, cy, e, f, back: det < 0, z: Math.round((Za + b[2] - z0) / 2), l: Math.max(v > .9 ? 0 : v > .62 ? 1 : v > .3 ? 2 : 3, dark && mid > dark[0] && mid < dark[1] ? 2 : 0) });
    }
    let dx = 0, dy = 0; if (fit) { const W = this.L.W; if (X1 - X0 < W - 12) dx = X1 > W - 6 ? W - 6 - X1 : 0; if (Y0 < 4) dy = Math.min(4 - Y0, fit); } P.M.forEach((q) => { q.e += dx; q.f += dy; }); P.S = S;
    put.forEach((q, i) => { const { e, f, b, d } = this.facet(P, i), V = (v) => v.toFixed(1); e.style.zIndex = 2000 + q.z; e.style.transform = `matrix(${q.cx[0].toFixed(5)}, ${q.cx[1].toFixed(5)}, ${q.cy[0].toFixed(5)}, ${q.cy[1].toFixed(5)}, ${V(q.e + dx)}, ${V(q.f + dy)})`; e.style.clipPath = `polygon(${q.g.map(([x, y]) => V(x) + 'px ' + V(y) + 'px').join()})`; f.style.display = q.back ? 'none' : ''; b.style.display = q.back ? '' : 'none'; d.dataset.l = q.l; });
    for (let i = put.length; i < P.F.length; i++) P.F[i].e.style.clipPath = 'inset(50%)';
  }
  on(P, x, y) { const s = P.S(x, y), q = P.M.find((v) => s <= v.b) || P.M[P.M.length - 1]; return [q.cx[0] * x + q.cy[0] * y + q.e, q.cx[1] * x + q.cy[1] * y + q.f]; }
  // Torn along its top edge from left to right: the corner goes with the hand, the paper rolls over after it and shows its back. Then back over the shoulder, where it trails behind, and a throw that the air bends the other way.
  *yank(R, c, loose, big) {
    const L = this.L, sm = L.small, P = this.flex(c, 'fly'), { w, h, x, y } = P, g = big ? [Math.min(46, w * .07), 18] : [w * .12, 18], S1 = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, pi = Math.PI;
    const grip = (body, kick = 0) => { const [X, Y] = this.on(P, ...g); R.hand = { ...this.palm(R, clamp(X, sm ? -30 : 0, L.W - (sm ? 24 : 90)), Math.max(44, Y) + 8, .16), lift: [-.55, -.55, -.55, -.55] }; R.body = body; R.kick = kick; };
    this.sound('tap'); this.face('grump', 1); const rr = P.r0 * .01745, spot = (a, b) => [x + w / 2 + Math.cos(rr) * (a - w / 2) - Math.sin(rr) * (b - h / 2), y + h / 2 + Math.sin(rr) * (a - w / 2) + Math.cos(rr) * (b - h / 2)];
    for (const [p, q, rad] of big ? [[.13, .28, .05], [.30, .80, .075], [.35, .98, .07], [.57, 2.1, .10], [.80, 3.8, .115]] : [[.34, .60, .10], [.60, 1.5, .13], [.84, 2.8, .15]]) {
      const a = p * w, b = q * h, l = Math.hypot(a, b), Q = Math.max(14, rad * w), n = [-b / l, -a / l]; P.torn = p; this.bend(P, { A: [a, 0], T: spot(a, 0), n, r: P.r0, th: (s) => (s <= 0 ? 0 : Math.min(s / Q, 2.86)), marks: [-Q * 1.1], dark: [-Q * 1.1, 0] });
      this.sound('rip'); grip([lerp(-6, 34, p), lerp(10, 2, p), lerp(.04, -.07, p)], this.n % 2 ? 5 : -3); yield;
    }
    P.torn = 1.1; P.box.classList.add('off'); this.veil = sm && big; if (big) this.cuts = [[.12, 1], [.4, 1], [.8, 1], [2, 2]]; loose(); this.face('grin', 1);
    const held = (hx, hy, r, phi, th, body, kick) => { const f = phi * .01745; this.bend(P, { A: g, T: [x + (sm ? Math.max(.06, hx) : hx) * w, Math.max(48, y + hy)], n: [Math.cos(f), Math.sin(f)], r, k: .98, th: (s) => th(s / w), fit: 30 }); grip(body, kick); }, W = big ? 1 : 1.25;
    held(.56 * W, 10, 0, 24, (s) => -2.9 * (1 - S1((s - .10) / .42)), [10, 0, 0], -10); yield;
    held(.26, -4, 6, 14, (s) => -2.1 * (1 - S1(s / .55)) + .7 * S1((s - .5) / .5), [-14, 6, .06], 0); yield;
    held(big ? .05 : -.25, -6, 15, 4, (s) => -.75 * (1 - S1(s / .4)) + 1.25 * S1((s - .35) / .6), [-36, 12, .13], 0); yield;
    const aim = big ? [[21, .62], [23, .50], [22, .56]] : [[20, .6]]; for (const [r, v] of aim) { held(big ? .02 : -.34, -8, r, 2, (s) => v * Math.sin(s * 5.4 + .4), [-44, 17, .16], 0); yield; }
    this.sound('slap'); held(big ? .44 : .30, -14, 2, -8, (s) => .25 + 2.35 * S1((s - .12) / .75), [26, -6, -.06], 8); yield;
    held(big ? .80 : .85, -6, -6, -4, (s) => .35 + 2.75 * S1((s - .05) / .70), [44, -12, -.12], 4); yield;
    const C = this.on(P, w / 2, h / 2); this.launch(P, C, big); const p = R.hand.p; let e = [p[0] + (sm ? .5 * -R.side : 1.2), p[1] + .1, p[2] + .25]; if (!sm) { const [X, Y] = this.pr(e); e = this.un(Math.min(X, L.W - 90), Y, e[2]); } R.hand = { ...R.hand, p: e, a: R.hand.a + (sm ? 0 : -.25), lift: [.5, .5, .5, .5] }; R.body = [46, -4, -.12]; R.kick = 0; yield; R.body = [18, 0, -.03]; yield; R.body = null;
  }
  // Free flight: it springs open, flaps, turns its edge to us and goes straight down into the slot. Nothing waits for it.
  launch(P, C, big) { this.bits = this.bits.filter((e) => e !== P.box); this.air.push({ c: P.box, P, C, t: 0, n: big ? 9 : 7 }); this.glide(this.air[this.air.length - 1]); }
  glide(f) {
    const L = this.L, M = L.shr, top = M.y + M.H, { P, C } = f, { w, h } = P, [mx, my] = this.pr([M.x, top, M.z]), tw = (this.pr([M.x + M.hw * .7, top, M.z])[0] - mx) * 2, hh = Math.min(h * .62, L.H * .36, Math.max(50, my - 8)), u = ++f.t / f.n; if (f.t === 2) { this.veil = false; this.o.air.appendChild(P.box); }
    const tab = (T, v) => { const q = clamp(v, 0, 1) * (T.length - 1), i = Math.min(T.length - 2, Math.floor(q)); return lerp(T[i], T[i + 1], q - i); }, end = Math.acos(clamp(tw / (w * hh / h), .05, .98)), mid = [w / 2, h / 2], draw = (v, T) => { const e = v * v * (3 - 2 * v), psi = tab([1.5, .75, .15, -.15, .2, end * .6, end], v), bow = tab([2.9, 1.7, -.7, -1.9, 1.5, .9, 0], v), amp = tab([.2, .5, .7, .6, .5, .3, 0], v); this.bend(P, { A: mid, T, n: [Math.cos(tab([-.1, .1, .3, .2, -.15, 0, 0], v)), Math.sin(tab([-.1, .1, .3, .2, -.15, 0, 0], v))], r: tab([-4, 8, 13, 4, -8, -3, 0], v), k: lerp(.98, hh / h, v ** 1.15), ob: lerp(.2, 0, e), th: (s) => psi + bow * s / w + amp * Math.sin(s / w * 6.5 + f.t * 1.5), fit: v < 1 ? 60 : false }); };
    if (u <= 1) { const e = u * u * (3 - 2 * u); draw(u, [lerp(C[0], mx, e), lerp(C[1], my - hh / 2, e) - Math.sin(u * 3.1416) * L.H * (L.small ? .03 : .06)]); return true; }
    const s = (f.t - f.n) / 5; if (s >= 1) { P.box.remove(); return false; } // the slot pulls it in
    this.spill = 1; this.calm = 0; this.pile = Math.min(1, this.pile + .012); if (f.t === f.n + 1) this.sound('shred', 0, 1, 1); draw(1, [mx + (f.t % 2 ? 3 : -3), my - hh / 2 + hh * s]); P.box.style.clipPath = `inset(0 0 ${Math.round(L.H - my)}px 0)`; return true;
  }
  // Open a post: the sheet with the list is torn out of the machine, and the next one starts typing the moment it comes loose.
  *rip(R) {
    const L = this.L, v = L.v, g = { ...this.palm(R, v.x + Math.min(46, v.w * .07), v.y + 26, .16), lift: [.4, .4, .4, .4] }; yield* this.move(R, g, 3, .5); R.went = true;
    const c = this.peel(this.o.tape, 'fly'); this.o.tape.style.visibility = 'hidden'; yield* this.yank(R, c, () => { const f = R.fire; R.fire = null; this.o.tape.style.visibility = ''; R.el = null; if (f) f(); }, true); yield* this.home_(R); R.fin = null;
  }
  *pluck(R, el, hide) { if (!el) return; const b = this.box(el), g = { ...this.palm(R, b.x + b.w * .12, b.y + 30, .16), lift: [.4, .4, .4, .4] }; R.down = null; yield* this.move(R, g, Math.min(2, this.steps(R, g)), .3); const c = this.peel(el, 'fly'); hide(); yield* this.yank(R, c, () => {}, false); }
  // A card comes out of the chest behind the skeleton, curling as it goes, lands with a slap, and gets smoothed down.
  *stick(R, card, spot, show) {
    const L = this.L, b = this.box(spot), cx = b.x + b.w / 2, cy = b.y + b.h / 2, x0 = L.small ? (R.side > 0 ? L.W - 16 : 16) : L.v.x * .66, y0 = L.small ? cy + 20 : L.H * .60; R.down = null; const g = { ...this.palm(R, x0, y0, L.small ? .4 : .5), lift: [.5, .5, .5, .5] }; yield* this.move(R, g, Math.min(2, this.steps(R, g)), .2);
    const el = card(); if (!el) return; const P = this.flex(this.peel(el, 'air'), 'air'), { w, h } = P, mid = [w / 2, h / 2]; P.box.classList.add('off');
    for (const [t, up, a, s, psi, bow] of [[0, 0, -24, .30, .5, 2.6], [.34, .05, 12, .56, .35, 2.1], [.72, .09, -8, .92, -.15, -1.7], [1, .03, 3, 1.08, .1, 1.1]]) { const x = lerp(x0, cx, t), y = lerp(y0, cy, t) - up * L.H; this.bend(P, { A: mid, T: [x, y], n: [.96, .28], r: a, k: s, th: (v) => psi + bow * v / w }); R.hand = { ...this.palm(R, x - w * s * .30 * -R.side, y + 16, .5), lift: [-.2, -.2, -.2, -.2] }; R.body = [t * 22, -t * 8, 0]; yield; }
    this.o.fly.appendChild(P.box); this.sound('slap'); const flat = (q) => { const a = w * q, l = Math.SQRT1_2; this.bend(P, { A: [w - a, h], T: this.turn(P, cx, cy, w - a, h), n: [l, l], r: P.r0, th: (s) => (s <= 0 ? 0 : Math.min(s / (w * .12), 2.5)) }); };
    flat(.62); R.hand = this.palm(R, cx, cy - 10, .12); R.body = [26, 10, 0]; R.kick = 5; yield; R.kick = 0; flat(.28); R.hand = this.palm(R, cx + 10, cy + 40, .14); yield; show(); this.drop(P.box); R.hand = this.palm(R, cx + 24, cy + 76, .14); yield; R.body = null;
  }
  turn(P, cx, cy, a, b) { const r = P.r0 * .01745; a -= P.w / 2; b -= P.h / 2; return [cx + Math.cos(r) * a - Math.sin(r) * b, cy + Math.sin(r) * a + Math.cos(r) * b]; }
  // Put the strips of a list into their new order by hand. The page is already in that order: each strip is held at its old place until it is moved.
  hold_(list) { this.flip = new Map([...list.children].map((e) => [e.dataset.id, e.offsetTop])); this.flipList = list; }
  flipped() { if (!this.flip) return; const m = this.flip; this.flip = null; this.strips = [...this.flipList.children].map((e) => ({ e, to: e.offsetTop, y: m.get(e.dataset.id) ?? e.offsetTop })); for (const s of this.strips) s.e.style.transform = s.y === s.to ? '' : `translateY(${s.y - s.to}px)`; }
  unflip() { (this.strips || []).forEach((s) => { s.e.style.transform = ''; s.e.style.zIndex = ''; }); this.strips = null; this.flip = null; }
  *shuffle(R) {
    yield; const S = this.strips; if (!S) return; R.down = null; const slots = S.map((s) => s.to), rank = new Map(S.map((s, i) => [s, i])), cur = [...S].sort((a, b) => a.y - b.y);
    // what is already in the right order stays put; only the rest gets moved
    const len = cur.map(() => 1), prev = cur.map(() => -1); let end = 0; cur.forEach((s, i) => { for (let j = 0; j < i; j++) if (rank.get(cur[j]) < rank.get(s) && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j; } if (len[i] > len[end]) end = i; }); const set = new Set(); for (let i = end; i >= 0; i = prev[i]) set.add(cur[i]);
    const put = (s, y, extra = '') => { s.y = y; s.e.style.transform = y === s.to && !extra ? '' : `translateY(${Math.round(y - s.to)}px) ${extra}`; }, b = this.box(S[0].e.parentElement), top = b.y - S[0].e.parentElement.offsetTop * 0, off = S[0].e.parentElement.offsetTop, h = S[0].e.offsetHeight, base = S[0].e.offsetParent === S[0].e.parentElement ? 0 : off;
    for (const s of S.filter((q) => !set.has(q))) {
      const gx = b.x + b.w * (this.L.small ? (R.side > 0 ? .86 : .14) : .30), gy = (y) => top + y - base + h * .55, grab = this.palm(R, gx, gy(s.y), .16); yield* this.move(R, grab, Math.min(2, this.steps(R, grab)), .25); R.hand = { ...grab, lift: [-.35, -.35, -.35, -.35] }; s.e.style.zIndex = 3; this.sound('tap');
      cur.splice(cur.indexOf(s), 1); let at = 0; cur.forEach((q, i) => { if (set.has(q) && rank.get(q) < rank.get(s)) at = i + 1; }); cur.splice(at, 0, s); set.add(s); const y0 = s.y, y1 = slots[at];
      for (const t of [.45, 1]) { const y = lerp(y0, y1, t), x = t < 1 ? 14 : 4; put(s, y, `translateX(${x}px) rotate(${t < 1 ? -1.6 : .5}deg)`); R.hand = { ...this.palm(R, gx + x, gy(y), t < 1 ? .3 : .16), lift: [-.35, -.35, -.35, -.35] }; if (t < 1) cur.forEach((q, i) => { if (q !== s) put(q, lerp(q.y, slots[i], .6)); }); else cur.forEach((q, i) => { if (q !== s) put(q, slots[i]); }); yield; }
      put(s, y1); s.e.style.zIndex = ''; this.sound('slap', 0, .4);
    }
    this.unflip();
  }
  // The sizes a character can have here, from big to small, in screen pixels. Each one is a whole number of dots wide, so the tones stay even.
  sizes() {
    const L = this.L, small = !!(L && L.small), dpr = Math.min(devicePixelRatio || 1, 2), own = small ? 4 : 8, ok = [4, 6, ...Array.from({ length: 24 }, (_, i) => 8 + i * 4)], near = (v, a) => a.reduce((m, q) => (Math.abs(q - v) < Math.abs(m - v) ? q : m), a[0]);
    const mid = Math.max(1, Math.round((small ? 1 : 1.75) * dpr)) * 4, list = [mid]; let p = mid;
    for (const c of small ? [3, 2] : [6, 4, 3]) { const a = ok.filter((q) => q < p); if (!a.length || c * dpr < 3.5) break; p = near(c * dpr, a); list.push(p); }
    p = mid; for (const c of small ? [6, 8, 12, 16] : [12, 16, 24]) { p = near(c * dpr, ok.filter((q) => q > p)); list.unshift(p); }
    return { list: list.map((w) => ({ cw: w, css: w / dpr, big: w / dpr / own })), own: list.indexOf(mid) };
  }
  size() { const { list, own } = this.sizes(); return list[clamp(this.o.step == null ? 5 : own + this.o.step, 0, list.length - 1)]; }
  // The finger holds the slider's window for as long as it is being moved. The picture follows the finger.
  slide(el, fire) {
    this.late = fire; const go = () => { const f = this.late; this.late = null; if (f) f(); }, at = () => { const b = this.box(el), n = +el.max + 1; return [b.x + b.w * (+el.value + .5) / n, b.y + b.h * .62]; }; if (this.reach && this.reach.slide === el) return;
    const r = this.o.root.getBoundingClientRect(), z = r.width / (this.L ? this.L.W : r.width) || 1, [x, y] = this.L ? at() : [0, 0]; this.point = [r.left + x * z, r.top + y * z];
    this.press(el, go, { fin: go, then: function* (R) { for (let calm = 0, was = el.value; calm < 8 && el.isConnected; calm++) { if (el.value !== was) { was = el.value; calm = 0; this.sound('cog', 0, .5); } R.hand = { ...this.tip(R, ...at(), 0, false) }; go(); yield; } } }); if (this.reach) this.reach.slide = el;
  }
  set(o) { const f = o.feed !== this.o.feed, on = o.sound && !this.o.sound; Object.assign(this.o, o); if (on) this.sound('bell'); if (!o.sound && this.bus) this.bus.gain.value = 0; this.key = ''; if (f) this.layout(); else { this.compose(); this.draw(); this.pictures(); } }
  refresh() { this.flipped(); this.fit(); this.ink(); this.pictures(); }
  destroy() { clearInterval(this.iv); this.iv = 0; document.fonts.removeEventListener('loadingdone', this.fd); this.reel.removeEventListener('scroll', this.sc); this.pin.removeEventListener('scroll', this.ps); this.run.removeEventListener('focusin', this.fi); this.o.root.removeEventListener('wheel', this.wh); this.o.root.removeEventListener('pointerdown', this.skipPointer); this.ro.disconnect(); this.io.disconnect(); this.mq.removeEventListener('change', this.onMq); removeEventListener('pointerdown', this.pd, { capture: true }); this.reach = null; this.bits.forEach((e) => e.remove()); this.air.forEach((f) => f.c.remove()); removeEventListener('pointermove', this.mv); removeEventListener('pointerup', this.up); removeEventListener('pointercancel', this.up); this.dropGhosts(); if (this.ac) this.ac.close(); drop(this.s); drop(this.k); }
  // Play one of the noises: when, how loud, and from which side. They are built a few at a time between the ticks, so nothing stutters.
  sound(kind, wait = 0, loud = 1, side = 0) {
    if (!this.o.sound) return; try {
      const A = this.ac || (this.ac = new AudioContext()); if (A.state === 'suspended') A.resume();
      if (!this.bus) { const c = A.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; c.attack.value = .002; c.release.value = .09; this.bus = A.createGain(); this.bus.connect(c).connect(A.destination); this.made = {}; this.todo = voices(A.sampleRate); }
      this.bus.gain.value = 1.5; if (!(this.made[kind] || []).length) this.build(kind); const all = this.made[kind]; let i = Math.floor(Math.random() * all.length); if (all.length > 1 && i === this.was) i = (i + 1) % all.length; this.was = i;
      const s = A.createBufferSource(), g = A.createGain(), p = A.createStereoPanner(); s.buffer = all[i]; s.playbackRate.value = .97 + Math.random() * .06; g.gain.value = loud; p.pan.value = clamp(side, -1, 1) * .5; s.connect(g).connect(p).connect(this.bus); s.start(A.currentTime + wait);
    } catch (e) { console.error('typist sound', e); this.o.sound = false; }
  }
  build(kind) { const T = this.todo, k = kind || Object.keys(T).find((q) => T[q].length); if (!k || !T[k].length) return; const d = T[k].shift()(), b = this.ac.createBuffer(1, d.length, this.ac.sampleRate); b.copyToChannel(d, 0); (this.made[k] = this.made[k] || []).push(b); }

  // ---------- drawing
  // Used paper: out of the top of the sheet, one big bend to the right, and down into the shredder. On a narrow screen it just runs back to it.
  loose(p) {
    const L = this.L, S = L.shr, A = [], B = [], j = this.hit ? (this.n % 2 ? 5 : -4) : 0, top = L.O[1] + L.v.h / 100, sT = S.y + S.H - .10, hw = S.hw * .78, c = (x) => this.pr(p.at([L.O[0] + x * L.P, top, 0])), mL = this.pr([S.x - hw, sT, S.z + hw * .3]), mR = this.pr([S.x + hw, sT, S.z - hw * .3]);
    let a, b; if (L.small) { const q = c(.10), r = c(1), y = Math.min(mL[1], mR[1]); a = [q, [q[0], q[1] - 20], [mL[0], y - 30 + j], mL]; b = [r, [r[0], r[1] - 20], [mR[0], y - 30 + j], mR]; }
    else {
      // The sheet runs on past the top, rolls over a crest, and its reverse comes down behind it. The first 12 points are the front (left edge and crest, right edge), the other 13 the reverse (outer edge, inner edge).
      const l = c(-1), r = c(1), w = r[0] - l[0], up = l[1] * .80, gap = mR[0] - r[0], C = [r[0] + clamp(gap * .13, 8, 26), l[1] - up * .74 + j], D = [C[0] - 26, C[1] + 24];
      const P = [[l, [l[0] + w * .012, l[1] - up * 1.22 + j], [l[0] + w * .66, l[1] - up * 1.34 + j], C], [r, [r[0] + 1, r[1] - up * .34], [C[0] - 3, C[1] + up * .22], C], [C, [lerp(C[0], mR[0], .62), C[1] + up * .10], [mR[0] + gap * .06, lerp(C[1], mR[1], .34)], mR], [D, [r[0] - 22, r[1] + 10], [mL[0] - gap * .10, lerp(r[1], mL[1], .40)], mL]], q3 = (Q, t) => bez(Q.map(([x, y]) => [x, y, 0]), t);
      for (let i = 0; i <= 24; i++) { const f = i < 12, t = f ? i / 11 : (i - 12) / 12, u = q3(P[f ? 0 : 2], t), v = q3(P[f ? 1 : 3], t); A.push(u[0] / 100, -u[1] / 100, f ? lerp(-.02, -.22, t) : lerp(-.40, S.z, t)); B.push(v[0] / 100, -v[1] / 100, i / 10); }
      return [[...A, 0, 0, 0], [...B, 0, 0, 0]];
    }
    const q2 = (P, t) => bez(P.map(([x, y]) => [x, y, 0]), t); let len = 0, o = null;
    for (let i = 0; i <= 24; i++) { const t = i / 24, u = q2(a, t), v = q2(b, t), m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; if (o) len += Math.hypot(m[0] - o[0], m[1] - o[1]) / 100; o = m; A.push(u[0] / 100, -u[1] / 100, lerp(L.small ? -.2 : -.02, S.z, t)); B.push(v[0] / 100, -v[1] / 100, len); }
    return [[...A, 0, 0, 0], [...B, 0, 0, 0]];
  }
  high() { return Math.max(0, Math.ceil(clamp(this.left / PACK, 0, 1) * 10) / 10) * (this.squash || 1); }
  draw() {
    const p = this.pose, L = this.L; if (!p || !L) return; const { rigs, canvas: c } = this.o, C = this.o.colours, kz = L.keys[0] ? L.cam.d / (L.cam.d - (L.keys[0].z + L.keys[L.keys.length - 1].z) * 50) : 1;
    const key = JSON.stringify([p, this.ball, this.hit, this.keysDown, far(this.fed, .04), this.roll, this.high(), far(this.pile, .02), this.spill, this.rattle, this.cut, this.veil, this.bare && this.top(), this.bits.length, this.reach && this.reach.down, this.sec, this.o.lit, this.typing && this.n % 2, far((this.turned || 0) % .7854, .001)]); if (key === this.key) return; this.key = key;
    // the sheet moves with the machine; the names on the keys are nearer, so they move further
    const tf = (q, down) => (p.wx || p.wy || p.wr ? `translate(${Math.round(p.wx * q)}px, ${Math.round(p.wy * q)}px) rotate(${p.wr}rad)` : ''); rigs.forEach((e, i) => { const q = tf(i ? kz : 1); if (e.style.transform !== q) { const x = i ? L.cam.x + (L.cx - L.cam.x) * kz : L.cx, y = i ? L.cam.y + (L.py - L.cam.y) * kz : L.py; e.style.transformOrigin = `${x}px ${y}px`; e.style.transform = q; } });
    if (!init()) { this.o.root.dataset.nogl = '1'; return; }
    const dpr = Math.min(devicePixelRatio || 1, 2), { cw } = this.size(), ch = cw % 4 ? cw + 2 : cw * 1.5, fit = [L.W, L.H, dpr, ch].join();
    if (this.fitted !== fit) { this.fitted = fit; c.width = Math.round(L.W * dpr); c.height = Math.round(L.H * dpr); this.cols = Math.ceil(c.width / cw); this.rows = Math.ceil(c.height / ch); drop(this.s); drop(this.k); this.s = tex(this.cols * 2, this.rows * 3, true); this.k = tex(this.cols, this.rows); }
    const { s, k, cols, rows } = this, pw = cols * cw, ph = rows * ch, at = atlas(cw, ch), set = at.sets[this.o.set || 'blocks'], hk = p.hk / 100 * (L.cam.d - L.hz * 100) / L.cam.d, H0 = this.un(p.hx, p.hy, L.hz); let { p: g, u } = P.scene;
    gl.useProgram(g); gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.viewport(0, 0, s.w, s.h); const f1 = (n, v) => gl.uniform1f(u[n], v), f4 = (n, ...v) => gl.uniform4f(u[n], ...v), f3 = (n, ...v) => gl.uniform3f(u[n], ...v);
    gl.uniform2f(u.uRes, s.w, s.h); gl.uniform2f(u.uView, pw / dpr / 100, ph / dpr / 100); f3('uCam', L.cam.x / 100, -L.cam.y / 100, L.cam.d / 100); gl.uniform2f(u.uLook, ...p.look); f1('uJaw', p.jaw); f1('uHair', p.hair); f1('uSway', p.hx * .02 + p.hy * .03 + (this.typing ? this.n % 7 : 0));
    f4('uHead', ...H0, hk); f3('uRot', p.yaw, p.pitch, p.roll); gl.uniform4fv(u.uEye, p.eye.flat());
    f4('uRig', L.cx / 100 + p.wx / 100, -L.py / 100 - p.wy / 100, p.wr, -(L.py - L.type) / 100); f4('uPap', L.P, L.P + .02, L.v.h / 100, -.26 * L.s); f4('uMac', L.mw, 0, L.s, L.bed[3] + 1.5); f4('uBed', ...L.bed);
    f4('uGear', ...L.gear); f1('uSpin', this.turned || 0); f1('uPair', L.pair); f1('uCog', this.sec === 'settings' ? 1 : 0); const K = new Float32Array(40), KZ = new Float32Array(10), lit = this.o.lit; L.keys.slice(0, 10).forEach((q, i) => { const dn = lit === i || (this.o.held || []).includes(i) || (this.reach && this.reach.down === i); K.set([q.x, q.y - (dn ? .05 * L.s : 0), q.w, q.h], i * 4); KZ[i] = q.z - (dn ? .14 * L.s : 0); }); gl.uniform4fv(u.uKey, K); gl.uniform1fv(u.uKeyZ, KZ); gl.uniform1i(u.uLit, lit ?? -1);
    const deck = Math.hypot(L.keys[0].y + L.keys[0].h - L.bed[0], L.bed[1] - L.keys[0].z); f4('uKeyN', 0, Math.floor((L.mw - .85 * L.s) / (.33 * L.s)), ...this.keysDown); f1('uBall', this.ball <= -1 ? -L.P - .12 * L.s : this.ball * (L.P - .12)); f1('uHit', this.hit); f1('uFeed', this.fed % 1000); f1('uTurn', this.fed * 3.2);
    const D = L.cup, S = L.shr, sh = this.rattle > 0 && this.rattle % 2 ? .03 : 0, zz = this.spill > 0 && this.hit ? (this.n % 2 ? .015 : -.015) : 0; f4('uCup', D.x + sh, D.y, D.hw, D.H); const G = L.big; f4('uBig', ...(G ? [G.x + sh, G.y, G.hw, G.H] : [0, 0, 0, 0])); f1('uMir', L.mir); f1('uTop', (this.lead > 0 ? this.V() - this.lead : this.roll > 0 ? this.roll + this.row * 160 : this.V()) / 100); f4('uShr', S.x + zz, S.y, S.hw, S.H); f3('uFloor', L.F, D.z, S.z);
    f1('uDoor', p.door); f1('uStack', this.high()); f1('uLeft', this.left0); f1('uPile', far(this.pile, .02)); f1('uSpill', this.spill); f1('uLamp', this.spill > 0 ? (this.n % 4 < 2 ? 1 : 0) : 1); if (p.pack) f4('uPack', ...p.pack); else f4('uPack', 0, 0, 0, 0); f1('uKind', L.kind); f4('uFeedAt', ...L.feed, L.kind); f1('uLight', this.o.light ? 1 : 0); f1('uLift0', clamp(1 - p.wy / 240, 0, 1));
    f1('uNoTail', p.wy > L.H * .28 || this.a.off || this.cut[0] > 1 ? 1 : 0); gl.uniform2f(u.uCut, ...this.cut); f1('uTall', (this.V() - (this.veil ? 0 : this.top())) / 100); const [A, B] = this.loose(p); gl.uniform3fv(u.uA, A); gl.uniform3fv(u.uB, B); f1('uBack', L.small ? 1 : 0); f1('uPer', this.row * .04);
    // arms: shoulder, elbow, wrist, in depth: the hands are a good step nearer than the shoulders
    const fr = p.fr, so = [], el = [], wr = [], f = L.g / 100;
    const held = p.hands.map((h) => this.inside(h));
    held.forEach((h, i) => {
      const m = i ? 1 : -1, Wr = [h.p[0] - Math.cos(h.a) * 1.62 * f, h.p[1] - Math.sin(h.a) * 1.62 * f, h.p[2] - .15 * f], Q = fr.sho[i], d = Wr.map((v, j) => v - Q[j]), len = Math.hypot(...d) || .01, dir = d.map((v) => v / len), half = Math.max(1.5 * hk, len * (L.small ? .545 : .53)), bow = Math.sqrt(Math.max(0, half * half - len * len / 4));
      const pole = L.small ? [m * .1, .1, -1] : [.1, -1, .3], dot = pole.reduce((z, v, j) => z + v * dir[j], 0), nn = pole.map((v, j) => v - dir[j] * dot), nl = Math.hypot(...nn) || 1; so.push(...Q); 
      const E = Q.map((v, j) => v + d[j] / 2 + nn[j] / nl * bow), w = h.k || 0, low = w ? (L.small ? this.un(h.side > 0 ? L.W + 46 : -46, this.pr(Wr)[1] + (Math.sin(h.a) < -.3 ? -70 : 70), .7) : this.un(Math.min(L.v.x * .84, this.pr(Wr)[0] - 100), L.type + 6, 1.0)) : E, e = E.map((v, j) => lerp(v, low[j], w));
      if (!L.small || w) { const [ex, ey] = this.pr(e), cx = L.small ? ex : Math.max(24, ex), cy = Math.min(L.H - 30, ey); if (cx !== ex || cy !== ey) e.splice(0, 3, ...this.un(cx, cy, e[2])); } // the elbow stays in the picture
      el.push(...e); wr.push(...Wr);
    });
    f3('uChest', ...fr.chest); gl.uniform3fv(u.uSpine, fr.pts.flat()); gl.uniform3fv(u.uSpN, fr.nrm.flat()); gl.uniform3fv(u.uLeg, fr.leg.flat()); f3('uBodyC', ...fr.c); f3('uBodyH', ...fr.h); f1('uLean', fr.lean); gl.uniform3fv(u.uSho, so); gl.uniform3fv(u.uElb, el); gl.uniform3fv(u.uWri, wr); f1('uF', f); gl.uniform4fv(u.uHnd, held.flatMap((h) => [...h.p, -h.a])); gl.uniform1fv(u.uLift, held.flatMap((h) => h.lift)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.generateMipmap(gl.TEXTURE_2D);
    ({ p: g, u } = P.cells); gl.useProgram(g); gl.bindFramebuffer(gl.FRAMEBUFFER, k.f); gl.viewport(0, 0, cols, rows); gl.uniform1i(u.uS, 0); gl.uniform2f(u.uGrid, cols, rows); gl.uniform3fv(u.uG, set.vec); gl.uniform1iv(u.uId, set.ids); gl.uniform1i(u.uCount, set.ids.length); gl.uniform1i(u.uMode, this.o.set === 'shape' ? 0 : 1); gl.uniform1f(u.uInv, C.fill ? 1 : 0); gl.uniform1f(u.uDk, this.o.light ? 0 : 1); gl.uniform1f(u.uTk, PARTS0.indexOf(this.sec) * .7); gl.uniform1f(u.uQuiet, this.bits.length ? 1 : 0); gl.uniform1iv(u.uFid, new Int32Array(['.', '.', ':', '-'].map((q) => ALL.indexOf(q)))); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (glc.width < pw || glc.height < ph) { glc.width = Math.max(glc.width, pw); glc.height = Math.max(glc.height, ph); }
    ({ p: g, u } = P.print); gl.useProgram(g); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, pw, ph); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, k.t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, at.t); gl.uniform1i(u.uC, 1); gl.uniform1i(u.uAt, 2); gl.uniform2f(u.uGrid, cols, rows); gl.uniform2f(u.uCell, cw, ch); gl.uniform1f(u.uTop, ph);
    gl.uniform1f(u.uInv, C.fill ? 1 : 0); gl.uniform1f(u.uDk, this.o.light ? 0 : 1); gl.uniform3fv(u.uPal, C.pal.flatMap(hex)); gl.uniform3fv(u.uHot, hex(C.glow)); gl.uniform3fv(u.uBg, hex(C.bg)); gl.uniform3fv(u.uFill, (C.fill || Array(14).fill(C.bg)).flatMap(hex));
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); const x2 = c.getContext('2d'); x2.clearRect(0, 0, c.width, c.height); x2.drawImage(glc, 0, glc.height - ph, pw, ph, 0, 0, pw, ph);
  }
}
const PARTS0 = ['home', 'blog', 'projects', 'cv', 'gallery', 'files', 'contact'];
window.Typist = { mount: (o) => new Desk(o), get ok() { return init(); } };
})();
