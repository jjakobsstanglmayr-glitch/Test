// ---------- Fußball elf gegen elf: Stadion und Zeichenprogramme. Alles auf Tempo gebaut: der Rasen ist eine einzige Fläche ohne Überdeckung,
// Linien und Mähstreifen werden je Bildpunkt gerechnet und bleiben in jeder Entfernung scharf ----------
let ELF_WR = null;
/** Eigener Zeichner nur für das große Spiel, damit das Gerät die schnelle Grafikeinheit nimmt */
function elfZeichner() { if (ELF_WR) return ELF_WR; const c = document.createElement('canvas'); ELF_WR = new DREI.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance', stencil: false }); ELF_WR.shadowMap.enabled = false; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Spielfeld'); return ELF_WR }
/** Material mit eigenem Programm. u: feste und bewegliche Werte */
function elfStoff(name, V, F, u = {}, o = {}) { const m = new DREI.MeshStandardMaterial(o); m.onBeforeCompile = s => { for (const k in u) s.uniforms[k] = u[k]; s.vertexShader = V; s.fragmentShader = F }; m.customProgramCacheKey = () => name; return m }
const ELF_V = `varying vec3 vP;varying vec2 vU;attribute vec2 fl;varying vec2 vF;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vU=fl;gl_Position=projectionMatrix*viewMatrix*w;}`,
  ELF_AUS = `\n#include <colorspace_fragment>\n}`,
  ELF_H = `float zuf(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n`;
const ELF_RASEN = `varying vec3 vP;varying vec2 vU;uniform sampler2D ra;uniform vec3 hell,dunkel,bahn,licht;
float li(float d){float a=fwidth(d);return 1.-smoothstep(.062-a*.35,.062+a*.75,abs(d));}
float ka(vec2 p,vec2 h){vec2 q=abs(p)-h;return length(max(q,0.))+min(max(q.x,q.y),0.);}
void main(){vec2 p=vP.xz;float z=52.5-abs(p.y-52.5);vec2 f=vec2(p.x,z);
 float weit=clamp(length(fwidth(p))*5.,0.,1.);
 vec4 gr=texture2D(ra,p*.031),fe=texture2D(ra,p*vec2(.62,.41));
 float s=sin(p.y/5.25*3.14159265),k=smoothstep(-1.,1.,s/(fwidth(s)*1.2+.05));
 vec3 c=mix(dunkel,hell,k);
 c*=.93+.14*gr.r;c=mix(c,c*vec3(1.13,1.04,.72),(gr.g-.5)*.55);
 c*=1.+(fe.b-.5)*mix(.55,.16,weit);
 float ab=exp(-dot(vec2(p.x*.22,(z-4.)*.3),vec2(p.x*.22,(z-4.)*.3)))*.5+exp(-dot(vec2(p.x*.5,(z-11.)*.6),vec2(p.x*.5,(z-11.)*.6)))*.25;
 c=mix(c,vec3(.2,.19,.05),ab*gr.b*.55);
 float L=li(ka(p-vec2(0.,52.5),vec2(34.,52.5)));
 L=max(L,li(ka(f-vec2(0.,8.25),vec2(20.16,8.25))));
 L=max(L,li(ka(f-vec2(0.,2.75),vec2(9.16,2.75))));
 L=max(L,li(p.y-52.5)*step(abs(p.x),34.));
 float m=length(p-vec2(0.,52.5));L=max(L,li(m-9.15));
 float e=length(f-vec2(0.,11.));L=max(L,li(e-9.15)*step(16.5,z));
 L=max(L,li(length(vec2(abs(p.x)-34.,z))-1.)*step(abs(p.x),34.)*step(0.,z));
 float a=fwidth(m)+.001;L=max(L,1.-smoothstep(.14,.14+a,min(m,e)));
 c=mix(c,vec3(.86,.9,.82)*(.9+.2*fe.b),L*.93);
 float r=ka(p-vec2(0.,52.5),vec2(36.2,56.4));float g=smoothstep(-.03,.03,r);
 vec3 t=bahn*(.86+.28*gr.r)*(1.+(fe.b-.5)*.3);float bl=abs(fract((abs(p.x)-37.2)/1.05)-.5)-.465;
 t=mix(t,vec3(.62,.6,.56),step(0.,bl)*step(38.2,abs(p.x))*step(abs(p.x),44.)*.5);
 c=mix(c,t,g);
 c*=licht*(1.04-.16*smoothstep(20.,60.,length((p-vec2(0.,52.5))*vec2(1.,.62))));
 gl_FragColor=vec4(c,1.);` + ELF_AUS;
/** Zuschauer: je Platz ein anderer Mensch aus dem Bilderbogen. Rot: Figur, Grün: Kleidung, Blau: Haut */
const ELF_FANS = ELF_H + `varying vec3 vP;varying vec2 vU;uniform sampler2D leute;uniform float uZ,uS,seite;uniform vec3 f1,f2,licht;uniform float rang;
void main(){vec2 q=vec2(vU.x/.56,vU.y);float r=floor(q.y);q.x+=mod(r,2.)*.5;float s=floor(q.x);vec2 k=vec2(s,r+seite*37.);float h=zuf(k),h2=zuf(k+7.7),h3=zuf(k+3.1);
 vec2 gx=dFdx(q),gy=dFdy(q);float j=max(0.,sin(uZ*(3.4+h*3.2)+h2*40.))*uS*uS*.34;vec2 f=vec2(fract(q.x),fract(q.y)-j);if(h>.5)f.x=1.-f.x;
 float n=floor(h3*31.99),arm=step(.55-uS*.5,h2);n=mod(n,16.)+arm*16.*step(.45,uS);
 vec2 uv=(vec2(mod(n,8.),floor(n/8.))+vec2(clamp(f.x,.02,.98),clamp(f.y,.015,.985)))/vec2(8.,4.);
 vec3 a=textureGrad(leute,uv,gx/vec2(8.,4.),gy/vec2(8.,4.)).rgb;if(h2>.95)a*=0.;
 vec3 kl=h<.56?f1*(.75+.5*h3):h<.7?f2:h<.82?vec3(.62,.62,.6):h<.9?vec3(.06,.07,.1):vec3(.32*h3+.05,.1+.2*h2,.3*fract(h*9.));
 vec3 ha=mix(vec3(.52,.3,.19),vec3(.2,.1,.06),step(.72,h3)*h2),haar=mix(vec3(.03,.02,.015),vec3(.2,.12,.05),fract(h*17.));
 vec3 c=mix(vec3(.018,.02,.028)*(1.+fract(q.y)),haar,a.r);c=mix(c,kl,a.g);c=mix(c,ha,a.b);
 float g=fract(vU.x/13.2);float au=smoothstep(.0,.004,g)*(1.-smoothstep(.07,.074,g));c=mix(c,vec3(.13,.135,.15)*(.6+.8*step(.5,fract(q.y*2.))),au);
 c*=licht*rang*(.6+.34*smoothstep(0.,3.,vU.y));gl_FragColor=vec4(c,1.);` + ELF_AUS;
/** LED-Bande: ganze Länge zeigt dieselbe Werbung und blättert weiter */
const ELF_LED = `varying vec3 vP;varying vec2 vU;uniform sampler2D tafel;uniform float uZ;void main(){float t=uZ/8.,k=floor(t),b=smoothstep(.93,1.,fract(t)),y=vU.y+b,n=k+step(1.,y);y=fract(min(y,1.9999));n=mod(n,6.);
 vec2 g=vec2(vU.x/9.,vU.y);vec2 uv=vec2(vU.x/9.+uZ*.012,(n+.02+y*.96)/6.);vec3 c=textureGrad(tafel,uv,dFdx(g)/vec2(1.,6.),dFdy(g)/vec2(1.,6.)).rgb;gl_FragColor=vec4(c*1.12+.012,1.);` + ELF_AUS;
const ELF_BILD_F = `varying vec3 vP;varying vec2 vU;uniform sampler2D bild;uniform vec3 licht;void main(){gl_FragColor=vec4(texture2D(bild,vU).rgb*licht,1.);` + ELF_AUS;
const ELF_FARBE_F = `varying vec3 vP;varying vec2 vU;uniform vec3 farbe;void main(){gl_FragColor=vec4(farbe*(.7+.3*vU.y),1.);` + ELF_AUS;
/** Flächen aus Vierecken in einem Netz. L: [[a, b, c, d], [u0, v0, u1, v1]] */
function elfNetz(L) { const P = [], N = [], U = [], I = []; for (const [E, [u0, v0, u1, v1], fre] of L) { const n = P.length / 3; P.push(...E.flat()); for (let i = 0; i < 4; i++) N.push(0, 1, 0); if (fre) U.push(...fre); else U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(n, n + 1, n + 2, n, n + 2, n + 3) } const g = new DREI.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['fl', U, 2]]) g.setAttribute(k, new DREI.BufferAttribute(new Float32Array(a), s)); g.setIndex(new DREI.BufferAttribute(new Uint16Array(I), 1)); return g }
/** Baut alles rund um das Feld. Liefert { netz: Netzstoff, takt(zeit, stimmung), nah(an) } */
function elfStadion(SZ, { f, gf, name = 'ECHTLEBEN', abend = 0 }) {
  const T = DREI, C = (r, g, b) => new T.Color(`rgb(${r},${g},${b})`), W = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }])), uZ = { value: 0 }, uS = { value: .2 }, li = { value: abend ? new T.Color(.74, .84, 1.0) : new T.Color(1.02, 1, .95) }, setz = (g, m) => { const q = new T.Mesh(g, m); q.frustumCulled = false; SZ.add(q); return q };
  const roh = (b, h, mal, wdh) => { const t = wTextur(b, h, mal, wdh); t.colorSpace = ''; t.anisotropy = 4; return t };
  // Rasenstruktur: Rot und Grün große Flecken, Blau Halme. Nahtlos kachelbar
  const ra = roh(256, 256, (x, w, h) => { const D = x.createImageData(w, h), fl = q => { const G = Array.from({ length: q * q }, Math.random); return (X, Y) => { const u = X / w * q, v = Y / h * q, i = Math.floor(u), j = Math.floor(v), s = t => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), g = (m, n) => G[(n % q) * q + m % q]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b } }, a = fl(5), b = fl(13), c = fl(7), d = fl(19); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; D.data[k] = 255 * (.6 * a(i, j) + .4 * b(i, j)); D.data[k + 1] = 255 * (.55 * c(i, j) + .45 * d(i, j)); D.data[k + 2] = 90 + Math.random() * 76; D.data[k + 3] = 255 } x.putImageData(D, 0, 0); for (let i = 0; i < 5200; i++) { const v = Math.random() < .5 ? 40 : 220; x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgba(128,128,${v},.3)`; x.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 4) } }, 1);
  setz(elfNetz([[[[-62, 0, 150], [62, 0, 150], [62, 0, -45], [-62, 0, -45]], [0, 0, 1, 1]]]), elfStoff('elfRasen', ELF_V, ELF_RASEN, { ...W({ ra, hell: C(108, 173, 58), dunkel: C(84, 149, 38), bahn: C(122, 66, 58) }), licht: li }, { side: 2 })).renderOrder = -3;
  // Tore, Fahnen, Bänke, Ordner: ein Netz
  const B = new FBau(), { b, h } = WTOR; for (const [z, v] of [[0, -1], [105, 1]]) { for (const s of [1, -1]) B.rohr([[s * (b + .06), 0, z], [s * (b + .06), h + .06, z]], .06, 'matt', '#ffffff', 12).rohr([[s * (b + .06), h + .06, z], [s * (b + .06), h + .02, z + v * .9], [s * (b + .06), 0, z + v * 2]], .025, 'matt', '#c9ced4', 6); B.rohr([[-b - .1, h + .06, z], [b + .1, h + .06, z]], .06, 'matt', '#ffffff', 12).rohr([[-b, .02, z + v * 2], [b, .02, z + v * 2]], .025, 'matt', '#c9ced4', 6) }
  for (const x of [-34, 34]) for (const z of [0, 105]) B.rohr([[x, 0, z], [x, 1.5, z]], .03, 'matt', '#f4f4f2', 6).gitter([[[x, 1.5, z], [x + .5, 1.42, z]], [[x, 1.15, z], [x + .5, 1.2, z]]], 'matt', '#ff7a2a');
  for (const z of [38, 67]) { B.kasten(1.5, .1, 9, 'matt', '#2a3038', -39.2, .3, z).kasten(.08, 1.6, 9, 'klar', '#cfe0ea', -39.9, 1.0, z).kasten(1.6, .07, 9.1, 'klar', '#cfe0ea', -39.2, 1.95, z); for (const q of [-4.5, 0, 4.5]) B.kasten(1.5, 1.7, .05, 'matt', '#e9edf0', -39.2, 1.05, z + q, { ob: .8 }); for (let i = 0; i < 6; i++) B.kasten(.5, .55, .62, 'matt', z < 50 ? gf : f, -39.4, .65, z - 3.6 + i * 1.44) }
  const mensch = (x, z, w) => { const v = '#f07a1e'; B.leib([[z - .1, .5, .1, .5, .6], [z + .1, .5, .1, .5, .6]], 'matt', '#1c2030', { x, n: 8, m: 2 }).leib([[z - .13, 1.18, .17, .3, .7], [z + .13, 1.18, .17, .3, .7]], 'matt', v, { x, n: 8, m: 2 }).kugel(x, 1.62, z, .1, .13, .1, 'matt', ['#f0c8a8', '#a8744e', '#d9a883'][w % 3], 8, 6) }; for (let i = 0; i < 11; i++) mensch(-41.4, 2 + i * 10.1, i); for (let i = 0; i < 6; i++) for (const z of [-7.4, 112.4]) mensch(-24 + i * 9.6, z, i + 1); SZ.add(B.bau(1));
  // Netze wie bisher: Rückwand kommt als bewegliches Gitter aus elf_bild.js
  const nt = wTextur(64, 64, x => { x.clearRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 5; x.strokeRect(0, 0, 64, 64) }, 1); nt.anisotropy = 4; const netz = new T.MeshStandardMaterial({ map: nt, transparent: true, side: 2, roughness: .9, depthWrite: false, emissive: '#5a5f64' }); for (const [z, v] of [[0, -1], [105, 1]]) { SZ.add(wFlaeche([[-b, h, z + v * .9], [b, h, z + v * .9], [b, h, z], [-b, h, z]], netz, 40, 5)); for (const s of [1, -1]) SZ.add(wFlaeche([[s * b, 0, z + v * 2], [s * b, 0, z], [s * b, h, z], [s * b, h, z + v * .9]], netz, 11, 15)) }
  // Ränge als Schüssel mit schrägen Ecken. Die Kameraseite ist getrennt, weil die Fernsehkamera durch sie hindurchschaut
  const ecke = (x, z, c) => [[x, 52.5 + z - c], [x - c, 52.5 + z], [-x + c, 52.5 + z], [-x, 52.5 + z - c], [-x, 52.5 - z + c], [-x + c, 52.5 - z], [x - c, 52.5 - z], [x, 52.5 - z + c]], ring = (i, y0, a, y1, v0, v1, nah, liste) => { const L = []; let u = 0; for (let k = 0; k < 8; k++) { const m = (k + 1) % 8, istNah = k === 7; const l = Math.hypot(i[m][0] - i[k][0], i[m][1] - i[k][1]); if (istNah === !!nah) L.push([[[i[k][0], y0, i[k][1]], [i[m][0], y0, i[m][1]], [a[m][0], y1, a[m][1]], [a[k][0], y1, a[k][1]]], [u, v0, u + l, v1], (() => { /* Länge am Rang entlang messen, damit nichts schräg gezogen wird */ const dx = (i[m][0] - i[k][0]) / (l || 1), dz = (i[m][1] - i[k][1]) / (l || 1), e = p => u + 40 + (p[0] - i[k][0]) * dx + (p[1] - i[k][1]) * dz; return [e(i[k]), v0, e(i[m]), v0, e(a[m]), v1, e(a[k]), v1] })()]); u += l } return liste ? L : elfNetz(L) };
  const E0 = ecke(43, 62.5, 9), E1 = ecke(60, 79.5, 15), E2 = ecke(59, 78.5, 14.6), E3 = ecke(77, 96.5, 21), nahe = [];
  const leute = roh(1024, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let n = 0; n < 32; n++) { const X = (n % 8) * 128, Y = h - (Math.floor(n / 8) + 1) * 128, arm = n >= 16, q = i => { const v = Math.sin(n * 12.9 + i * 78.2) * 43758.5; return v - Math.floor(v) }, r = (f, a, b, c, d, e = 14) => { x.fillStyle = f; x.beginPath(); x.roundRect(X + a, Y + b, c, d, e); x.fill() }, g = v => `rgb(255,${v},0)`, ha = v => `rgb(255,0,${v})`; const kx = 64 + (q(1) - .5) * 14, ky = 36 + q(2) * 8, br = 58 + q(3) * 16; x.save(); x.beginPath(); x.rect(X, Y, 128, 128); x.clip(); r(g(150), kx - br / 2, ky + 24, br, 92, 20); r(g(215), kx - br / 2 + 5, ky + 26, br - 18, 88, 18); if (arm) { for (const s of [-1, 1]) { x.strokeStyle = g(190); x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); x.moveTo(X + kx + s * br * .42, Y + ky + 36); x.lineTo(X + kx + s * (br * .5 + 6), Y + ky + 2); x.stroke(); x.strokeStyle = ha(225); x.lineWidth = 12; x.beginPath(); x.moveTo(X + kx + s * (br * .5 + 6), Y + ky); x.lineTo(X + kx + s * (br * .36 + 6), Y + 8); x.stroke() } if (n % 4 === 0) { r(g(255), 8, 2, 112, 15, 3) } } else { for (const s of [-1, 1]) r(g(178), kx + s * br * .44 - 8, ky + 32, 16, 60, 8); r(ha(200), kx - 13, ky + 78, 26, 13, 6) } r(ha(170), kx - 8, ky + 12, 16, 18, 5); r('rgb(255,0,0)', kx - 19, ky - 20, 38, 40, 18); r(ha(235), kx - 15, ky - 10, 30, 34, 14); if (q(5) > .7) r(g(235), kx - 19, ky - 22, 38, 13, 6); if (q(6) > .62) r(g(245), kx - 22, ky + 19, 44, 12, 5); x.fillStyle = 'rgba(120,0,40,.9)'; x.fillRect(X + kx - 8, Y + ky + 1, 4, 3); x.fillRect(X + kx + 4, Y + ky + 1, 4, 3); x.restore() } }), fan = (seite, a, c) => elfStoff('elfFans', ELF_V, ELF_FANS, { ...W({ leute, seite, f1: new T.Color(a), f2: new T.Color(c), rang: abend ? .5 : 1 }), uZ, uS, licht: li }, { side: 2 });
  const heim = fan(0, f, '#e9e9ee'), oben = fan(1, f, gf); /* Echte Stufen: je Reihe eine senkrechte Wand mit Menschen, darunter eine dunkle Schräge gegen Lücken */
  const stufen = (a, y0, b_, y1, n, nah) => { const T_ = []; for (let r = 0; r < n; r++) { const f = r / n, m = a.map((p, k) => [p[0] + (b_[k][0] - p[0]) * f, p[1] + (b_[k][1] - p[1]) * f]), y = y0 + (y1 - y0) * f; T_.push(...ring(m, y, m, y + (y1 - y0) / n * 1.6, r + .004, r + .996, nah, 1)) } return elfNetz(T_) };
  const grund = elfStoff('elfFarbe', ELF_V, ELF_FARBE_F, { farbe: { value: new T.Color('#14161d') } }, { side: 2 });
  for (const n of [0, 1]) for (const [a, y0, c, y1, z, m] of [[E0, 1.5, E1, 11.4, 13, heim], [E2, 14.2, E3, 28, 17, oben]]) { const q = [setz(stufen(a, y0, c, y1, z, n), m), setz(ring(a, y0 - .1, c, y1 - .1, 0, 1, n), grund)]; if (n) nahe.push(...q) }
  // Brüstung mit Fanbannern, Kante des Oberrangs, dunkle Rückwand
  const txt = (wer, a, c, hoch = 96) => { const t = wTextur(2048, hoch, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = c; x.fillRect(0, 0, w, h * .07); x.fillRect(0, h * .93, w, h * .07); x.font = `800 ${h * .62}px Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const L = wer; L.forEach((q, i) => { x.fillStyle = i % 2 ? c : a; const b = w / L.length; if (i % 2 === 0) { x.fillStyle = c; x.fillRect(i * b + 14, h * .12, b - 28, h * .76); x.fillStyle = a } x.fillText(q, (i + .5) * b, h * .54, b - 60) }) }, 1); t.anisotropy = 4; return t }, dk = wHell(f) > 150 ? '#1a1d26' : '#f2f2f4', nm = name.toUpperCase(), bild = t => elfStoff('elfBild', ELF_V, ELF_BILD_F, { bild: { value: t }, licht: li }, { side: 2 }), farbe = c => elfStoff('elfFarbe', ELF_V, ELF_FARBE_F, { farbe: { value: new T.Color(c) } }, { side: 2 });
  const teil = (g, m) => { const P = g.attributes.fl; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) / 46); return m }, w1 = bild(txt([nm, 'WIR SIND LAUT', 'SÜDKURVE', 'IMMER WEITER'], f, dk)), w2 = bild(txt([nm + ' ★ ' + nm, 'ECHTLEBEN ARENA'], abend ? '#10131b' : '#20242e', '#dfe3ea')); for (const n of [0, 1]) { const g1 = ring(E0, 0, E0, 1.5, 0, 1, n), g2 = ring(E1, 11.4, E2, 14.2, 0, 1, n), a = setz(g1, teil(g1, w1)), c = setz(g2, teil(g2, w2)), r = setz(ring(E3, 28, E3, 36, 0, 1, n), farbe(abend ? '#0b0e15' : '#5a6474')); if (n) nahe.push(a, c, r) }
  // LED-Banden
  const tafel = wTextur(1024, 384, (x, w, h) => [['ECHTLEBEN', '#0c6a72', '#ffffff'], ['PINELLO AUTOS', '#f0c81e', '#15181f'], ['RAXON', '#101218', '#ff8a3c'], ['FERNWEH REISEN', '#1f7fb0', '#ffffff'], ['MAREVENTO', '#1a2560', '#ffffff'], ['VOLTARO', '#12a05a', '#ffffff']].forEach(([t, a, c], i) => { const y = h - (i + 1) * 64; x.fillStyle = a; x.fillRect(0, y, w, 64); x.fillStyle = c; x.font = 'italic 900 44px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w * .27, y + 34, w * .46); x.fillText(t, w * .77, y + 34, w * .46); x.fillRect(w * .505, y + 14, 6, 36); x.fillRect(w * .005, y + 14, 6, 36) }), 1); tafel.anisotropy = 4;
  const lm = elfStoff('elfLed', ELF_V, ELF_LED, { tafel: { value: tafel }, uZ }, { side: 2 }), X = 37.4, A = -5.2, Z = 110.2, hb = .98; setz(elfNetz([[[[-X, 0, Z], [-X, 0, A], [-X - .16, hb, A], [-X - .16, hb, Z]], [0, 0, Z - A, 1]], [[[-X, 0, A], [X, 0, A], [X, hb, A - .16], [-X, hb, A - .16]], [0, 0, X * 2, 1]], [[[X, 0, Z], [-X, 0, Z], [-X, hb, Z + .16], [X, hb, Z + .16]], [0, 0, X * 2, 1]]]), lm); nahe.push(setz(elfNetz([[[[X, 0, A], [X, 0, Z], [X + .16, hb, Z], [X + .16, hb, A]], [0, 0, Z - A, 1]]]), lm));
  return { netz, takt(t, s) { uZ.value = t; uS.value = s }, nah(an) { for (const m of nahe) m.visible = an } }
}

// ---------- Spielerhaut: Trikot mit Webmuster, Bündchen, Streifen an Hose und Stutzen, Licht mit Kantenglanz ----------
const ELF_SP_V = `uniform mat4 gel[11];attribute float gelenk;varying vec3 vN,vC,vR,vW;varying float vG;void main(){mat4 g=gel[int(gelenk+.5)];vec4 w=g*vec4(position,1.);vN=mat3(g)*normal;vC=color;vR=position;vG=gelenk;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const ELF_SP_F = `varying vec3 vN,vC,vR,vW;varying float vG;uniform vec3 sonne,sf,hf,bf,saum;uniform float art;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=vC;float g=floor(vG+.5),r=max(max(abs(vC.r-vC.g),abs(vC.g-vC.b)),0.);
 if(g==1.&&vR.y<.47){float s=art<.5?sin(vR.x*62.):sin(vR.y*58.);c*=.9+.13*smoothstep(-.35,.35,s);c=mix(c,saum,smoothstep(.148,.152,abs(vR.x))*step(vR.y,.33)*step(-.04,vR.y)*.85);c*=1.-.16*smoothstep(.0,-.06,vR.y)-.05*sin(vR.y*44.+vR.x*26.);}
 else if(g==3.||g==5.){float b=step(-.172,vR.y)*step(vR.y,-.143);c=mix(c,saum,b);}
 else if(g==7.||g==9.){float a=abs(vR.x)*step(-.242,vR.y);c=mix(c,saum,0.);c*=1.-.1*sin(vR.y*36.+vR.x*20.)*step(-.24,vR.y);if(vR.y>-.242&&vR.y<-.215)c=mix(c,vC*.8,1.);}
 else if(g==8.||g==10.){float b=step(-.105,vR.y)*step(vR.y,-.062);c=mix(c,saum,b);}
 vec3 V=normalize(cameraPosition-vW);float d=dot(n,sonne),l=smoothstep(-.18,.95,d),h=.5+.5*n.y;
 vec3 L=mix(bf,hf,h)+sf*l;c*=L*(.66+.34*smoothstep(-.05,.9,vW.y));
 float k=1.-max(dot(n,V),0.);c+=(vC*.5+.12)*hf*k*k*k*.55;c+=sf*pow(max(dot(n,normalize(sonne+V)),0.),26.)*.05;
 gl_FragColor=vec4(c,1.);` + ELF_AUS;
const ELF_SCH_F = `uniform float st;void main(){gl_FragColor=vec4(.004,.016,.006,st);}`;
