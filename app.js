// One screen, nine entries. Choosing one changes the colours, the dotted backdrop and the 3D object together.
{
const $ = s => document.querySelector(s), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('#menu'), links = [...menu.querySelectorAll('a')], ids = links.map(a => a.hash.slice(1)), pages = ids.map(i => document.getElementById(i));
// Top, middle and bottom colour of each scene. The picture deepens them a little behind the white text.
const SKY = [
  ['#0048d8', '#0f7bff', '#1c9cf0'], ['#1512a0', '#2a35ea', '#4565ff'], ['#3f0aa8', '#6d1ae0', '#8d3cf5'],
  ['#c42e00', '#e85408', '#e45f0c'], ['#006f86', '#00a2a6', '#07a081'], ['#c0002f', '#ee1f48', '#e63a3a'],
  ['#00733c', '#0a9a48', '#35a02e'], ['#0048d8', '#0f7bff', '#1c9cf0'], ['#0a56ee', '#4aa8ff', '#0a78c8']
];
const LAST = ids.length - 1;
let now = 0, before = 0, onPick = () => {}, fit = () => {};

function pick(i, quiet) {
  i = Math.max(0, Math.min(ids.length - 1, i));
  if (i === now && !quiet) return;
  const from = now; now = i; if (i === LAST && from !== LAST) before = from;
  root.classList.toggle('ground', i === LAST); $('#hi').textContent = i === LAST ? 'Back' : 'Say hello'; $('#hi').hash = i === LAST ? ids[before] : 'hello';
  $('meta[name=theme-color]').content = SKY[i][0];
  links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  pages.forEach((p, k) => p.classList.toggle('on', k === i));
  SKY[i].forEach((c, k) => root.style.setProperty('--' + 'abc'[k], c));
  if (menu.scrollWidth > menu.clientWidth) { const a = links[i].getBoundingClientRect(); menu.scrollTo({ left: menu.scrollLeft + a.left + a.width / 2 - innerWidth / 2, behavior: quiet || calm.matches ? 'auto' : 'smooth' }); }
  if (!quiet) { $('#hint').classList.add('off'); try { history.replaceState(null, '', '#' + ids[i]); } catch {} chime(i); }
  onPick(from, i);
}

// --- Ways to move: links, keys, wheel, swipe ----------------------------
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const i = ids.indexOf(a.hash.slice(1)); if (i >= 0) { e.preventDefault(); pick(i); } });
addEventListener('hashchange', () => { const i = ids.indexOf(location.hash.slice(1)); if (i >= 0) pick(i); });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT/.test(e.target.tagName)) return;
  const to = { ArrowDown: now + 1, ArrowRight: now + 1, PageDown: now + 1, ArrowUp: now - 1, ArrowLeft: now - 1, PageUp: now - 1, Home: 0, End: ids.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault(); pick(to); if (menu.contains(document.activeElement)) links[now].focus({ preventScroll: true });
});
let sum = 0, hold = 0, lastD = 0, lastT = 0;
addEventListener('wheel', e => {
  if (e.ctrlKey) return;
  const list = e.target.closest && e.target.closest('#asked'); if (list && list.scrollHeight > list.clientHeight) return;
  e.preventDefault();
  const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, t = e.timeStamp, size = Math.abs(d);
  // A trackpad keeps sending ever smaller steps after a flick: those don't count as a new scroll.
  const coasting = t - lastT < 90 && size < lastD; if (t - lastT > 220) sum = 0;
  lastD = size; lastT = t;
  if (t < hold || coasting) return;
  sum += d; if (Math.abs(sum) > 24) { pick(now + Math.sign(sum)); sum = 0; hold = t + 620; }
}, { passive: false });
let sx = 0, sy = 0, swipe = false;
addEventListener('touchstart', e => { swipe = e.touches.length === 1 && !menu.contains(e.target) && !e.target.closest('form, #asked'); sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', e => { if (!swipe) return; swipe = false; const x = e.changedTouches[0].clientX - sx, y = e.changedTouches[0].clientY - sy, d = Math.abs(x) > Math.abs(y) ? x : y; if (Math.abs(d) > 40) pick(now - Math.sign(d)); }, { passive: true });

// --- The contact card ----------------------------------------------------
const swap = on => { $('#ways').hidden = on; $('#asked').hidden = !on; $('#hello').classList.toggle('asking', on); fit(); (on ? $('#back') : $('#ask')).focus({ preventScroll: true }); };
$('#ask').addEventListener('click', () => swap(true)); $('#back').addEventListener('click', () => swap(false));
$('#asked').addEventListener('toggle', () => fit(), true);
$('#write').addEventListener('click', () => $('#words').focus());
$('#note').addEventListener('submit', e => {
  e.preventDefault(); const words = $('#words').value.trim(); if (!words) return $('#words').focus();
  location.href = 'mailto:mawais9171@gmail.com?subject=' + encodeURIComponent('Hello Awais') + '&body=' + encodeURIComponent(words);
  $('#sent').textContent = 'Your email app should be open now. If not, write to mawais9171@gmail.com.'; fit();
});

// --- Sound: one soft note per entry, off until asked for -----------------
let audio = null, loud = false;
$('#sound').addEventListener('click', e => { loud = !loud; e.currentTarget.setAttribute('aria-pressed', loud); if (loud) { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); chime(now); } });
function chime(i) {
  if (!loud || !audio) return;
  const t = audio.currentTime, hz = 220 * 2 ** ([0, 3, 5, 7, 10][i % 5] / 12 + Math.floor(i / 5));
  for (const [m, v] of [[1, .07], [2.01, .025]]) { const o = audio.createOscillator(), g = audio.createGain(); o.type = 'sine'; o.frequency.value = hz * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .9); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .95); }
}
pick(Math.max(0, ids.indexOf(location.hash.slice(1))), true);

// --- The picture ---------------------------------------------------------
// The library comes from one of two places. Without it the page still works on plain colour.
const FROM = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/0.159.0/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js'];
const load = (n = 0) => { const s = document.createElement('script'); s.src = FROM[n]; s.onload = () => { try { build(window.THREE); } catch (e) { console.warn('3D view unavailable', e); } }; s.onerror = () => { if (FROM[n + 1]) load(n + 1); }; document.head.append(s); };
load();

function build(T) {
  const V = (x, y, z = 0) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
  const NU = 132, NV = 32;
  // Open shapes close themselves over the last two grid steps, so their tips land exactly on a point.
  const BU = (NU - 2) / NU, BV = (NV - 2) / NV;

  // --- Outlines ---------------------------------------------------------
  // A path through points with rounded corners, read by distance (0 to 1).
  function path(pts, r, closed) {
    const p = pts.map(a => V(...a)), out = [], n = p.length;
    p.forEach((c, i) => {
      if (!closed && (i === 0 || i === n - 1)) return out.push(c);
      const a = p[(i + n - 1) % n], b = p[(i + 1) % n], da = a.clone().sub(c), db = b.clone().sub(c);
      const d = Math.min(r, da.length() * .48, db.length() * .48), s = c.clone().add(da.setLength(d)), e = c.clone().add(db.setLength(d));
      for (let k = 0; k <= 10; k++) { const t = k / 10; out.push(s.clone().multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(e, t * t)); }
    });
    return walk(out, closed);
  }
  function walk(pts, closed) {
    if (closed) pts = [...pts, pts[0]];
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const total = len[len.length - 1];
    return s => { const d = Math.min(Math.max(s, 0), 1) * total; let i = 1; while (i < len.length - 1 && len[i] < d) i++; const g = len[i] - len[i - 1] || 1; return pts[i - 1].clone().lerp(pts[i], (d - len[i - 1]) / g); };
  }
  // --- Surfaces: each takes u and v from 0 to 1 -------------------------
  const around = (c, s, side, v, rad) => { const a = v * TAU, l = Math.hypot(side.x, side.y) || 1; return V(c.x - side.y / l * Math.cos(a) * rad, c.y + side.x / l * Math.cos(a) * rad, c.z + Math.sin(a) * rad); };
  const loop = (at, rad) => (u, v) => { const e = .004; return around(at(u % 1), u, at((u + e) % 1).sub(at((u + 1 - e) % 1)), v, rad); };
  const line = (at, rad) => (u, v) => {
    const cap = .045, back = BU;
    if (u > back + 1e-6) return at(1).lerp(at(0), (u - back) / (1 - back));
    const s = Math.min(Math.max((u - cap) / (back - 2 * cap), 0), 1), e = .006, dir = at(Math.min(s + e, 1)).sub(at(Math.max(s - e, 0))).normalize();
    const w = u < cap ? 1 - u / cap : u > back - cap ? (u - back + cap) / cap : 0, a = w * Math.PI / 2;
    return around(at(s).addScaledVector(dir, (u < cap ? -1 : 1) * Math.sin(a) * rad), s, dir, v, Math.cos(a) * rad);
  };
  const ring = (R, rad) => loop(s => V(Math.cos(s * TAU) * R, Math.sin(s * TAU) * R), rad);
  const turn = (at, bend) => (u, v) => { const b = BV, p = v > b + 1e-6 ? at(1).lerp(at(0), (v - b) / (1 - b)) : at(v / b), a = u * TAU, q = V(p.x * Math.cos(a), p.y, p.x * Math.sin(a)); return bend ? bend(q, a, p) : q; };
  const ball = r => turn(s => V(Math.sin(s * Math.PI) * r, -Math.cos(s * Math.PI) * r));

  const dome = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; dome.push([Math.cos(a) * 1.16, .3 + Math.sin(a) * 1.16]); }
  const ghost = turn(path([[0, -1.12], [1.26, -1.3], ...dome], .16), (q, a, p) => { const low = Math.min(Math.max((-.35 - p.y) / .8, 0), 1), rim = Math.min(p.x / 1.1, 1); q.y += Math.cos(a * 6) * .17 * low * rim; q.z *= .7; return q; });
  const drop = turn(s => { const t = Math.PI * (1 - s), k = Math.sin(t) * Math.pow(Math.sin(t / 2), 1.5); return V(k * .98, Math.cos(t) * 1.25 + .5); });
  const link = loop(walk(Array.from({ length: 80 }, (_, i) => { const a = i / 80 * TAU; return V(Math.cos(a) * .46 + (Math.cos(a) > 0 ? 1 : -1) * Math.min(Math.abs(Math.cos(a)) * 9, 1) * .36, Math.sin(a) * .5); }), true), .145);
  const slab = path([[0, -.23], [.62, -.2], [.62, .2], [0, .23]], .15);
  const tile = (u, v) => { const b = BV, p = v > b + 1e-6 ? slab(1).lerp(slab(0), (v - b) / (1 - b)) : slab(v / b), a = u * TAU, c = Math.cos(a), s = Math.sin(a), k = p.x / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, .2); return V(k * c, k * s, p.y); };
  const beat = line(path([[-1.95, 0], [-1.02, 0], [-.78, .36], [-.54, 0], [-.36, -.12], [-.06, 1.4], [.28, -1.2], [.52, 0], [.82, 0], [1.06, .42], [1.32, 0], [1.95, 0]], .24), .095);
  const aPts = []; for (let i = 0; i <= 26; i++) { const a = -.1 - i / 26 * (TAU - .18); aPts.push(V(Math.cos(a) * .58, Math.sin(a) * .62)); }
  aPts.push(V(.6, -.28), V(.7, -.5), V(.92, -.6), V(1.18, -.5), V(1.4, -.2));
  for (let i = 0; i <= 30; i++) { const a = .06 + i / 30 * (TAU - 1.02); aPts.push(V(Math.cos(a) * 1.48, Math.sin(a) * 1.48)); }
  const atSign = line(walk(new T.CatmullRomCurve3(aPts, false, 'centripetal').getPoints(300)), .125);

  // --- Objects, in menu order: up to four pieces each; spare pieces hide inside the first ---
  const KIND = [0, 1, 2, 3, 4, 5, 7, 10, 11];
  const P = (f, pos = [0, 0, 0], rot = [0, 0, 0]) => ({ f, pos: V(...pos), q: new T.Quaternion().setFromEuler(new T.Euler(...rot)) });
  const flat = [Math.PI / 2, 0, 0];
  const SHAPES = [
    { parts: [P(ring(1.42, .3))] },
    { parts: [P(ghost)], pitch: .06, sway: .5 },
    { parts: [P(ring(1.78, .085), [0, 0, 0], [1.24, .2, 0]), P(ball(.98)), P(ball(.2), [1.5, .92, .5])], pitch: .1, sway: .5, roll: -.12 },
    { parts: [P(link), P(link, [-1.13, 0, 0], flat), P(link, [1.13, 0, 0], flat)], pitch: .42, sway: .4, roll: .62 },
    { parts: [P(drop), P(ring(.55, .06), [0, -1.32, 0], flat), P(ring(1.06, .055), [0, -1.32, 0], flat), P(ring(1.6, .05), [0, -1.32, 0], flat)], pitch: .34, sway: .4 },
    { parts: [P(beat)], pitch: .05, sway: .45 },
    { parts: [P(tile, [-.78, .78, 0], [.1, .16, 0]), P(tile, [.78, .78, 0], [.1, -.16, 0]), P(tile, [-.78, -.78, 0], [-.1, .16, 0]), P(tile, [.78, -.78, 0], [-.1, -.16, 0])], pitch: .22, sway: .5 },
    { parts: [P(line(path([[.3, 1.05], [-.3, -1.05]], .1), .17)), P(line(path([[.42, .82], [-.42, 0], [.42, -.82]], .2), .17), [-1.3, 0, 0]), P(line(path([[-.42, .82], [.42, 0], [-.42, -.82]], .2), .17), [1.3, 0, 0])], pitch: .08, sway: .5 },
    { parts: [P(ghost)], pitch: .02, sway: .34 }
  ];
  const cache = new Map();
  function skin(f) {
    if (cache.has(f)) return cache.get(f);
    const make = flip => { const g = []; for (let i = 0; i <= NU; i++) { const row = []; for (let j = 0; j <= NV; j++) row.push(f(flip ? 1 - (i % NU) / NU : (i % NU) / NU, (j % NV) / NV)); g.push(row); } return g; };
    const size = g => { let s = 0; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = g[i][j], b = g[i + 1][j], c = g[i + 1][j + 1], d = g[i][j + 1]; s += a.dot(b.clone().cross(c)) + a.dot(c.clone().cross(d)); } return s; };
    let g = make(false); if (size(g) < 0) g = make(true);
    const N = g.map((_, i) => g[0].map((_, j) => { const a = g[(i + 1) % NU][j % NV].clone().sub(g[(i + NU - 1) % NU][j % NV]), b = g[i % NU][(j + 1) % NV].clone().sub(g[i % NU][(j + NV - 1) % NV]); const n = a.cross(b); return n.lengthSq() > 1e-12 ? n.normalize() : null; }));
    // Tips and poles have no slope of their own: borrow the average of the nearest row.
    const mean = l => { const s = V(0, 0); l.forEach(n => n && s.add(n)); return s.lengthSq() > 1e-6 ? s.normalize() : null; };
    const fill = [];
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) if (!N[i][j]) {
      let n = null;
      for (const d of [1, -1, 2, -2]) { const col = (j + d + NV) % NV, row = (i + d + NU) % NU; if (!n && N.every(r => !r[j])) n = mean(N.map(r => r[col])); if (!n && N[i].every(x => !x)) n = mean(N[row]); }
      fill.push([i, j, n || V(0, 0, 1)]);
    }
    fill.forEach(([i, j, n]) => N[i][j] = n);
    const out = { p: new T.Float32BufferAttribute(g.flat().flatMap(a => [a.x, a.y, a.z]), 3), n: new T.Float32BufferAttribute(N.flat().flatMap(a => [a.x, a.y, a.z]), 3) };
    cache.set(f, out); return out;
  }
  const idx = []; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); }

  // --- Three small pictures: the object, the backdrop dots, then both drawn as ink on the sky ---
  const canvas = $('#sky'), gl = new T.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: 'high-performance' });
  gl.autoClear = true; gl.setClearColor(0, 0);
  let dpr = Math.min(devicePixelRatio || 1, 2);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 60), body = new T.Group(); scene.add(body);
  const own = (s, i) => SHAPES[s].parts[i] || SHAPES[s].parts[0], skinMat = new T.MeshNormalMaterial();
  const pieces = [0, 1, 2, 3].map(i => {
    const g = new T.BufferGeometry(), sk = SHAPES.map((_, s) => skin(own(s, i).f));
    g.setAttribute('position', sk[0].p); g.setAttribute('normal', sk[0].n); g.setIndex(idx);
    g.morphAttributes.position = sk.slice(1).map(k => k.p); g.morphAttributes.normal = sk.slice(1).map(k => k.n);
    const m = new T.Mesh(g, skinMat); m.frustumCulled = false; body.add(m); return m;
  });
  const hole = new T.MeshBasicMaterial({ color: 0 }), eyes = [-1, 1].map(k => { const e = new T.Mesh(new T.SphereGeometry(1, 16, 12), hole); e.position.set(k * .4, .42, .77); body.add(e); return e; });

  const shot = () => new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, samples: 4 }), solid = shot();
  const field = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
  const flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new T.PlaneGeometry(2, 2);
  const u = { t: { value: 0 }, res: { value: new T.Vector2() }, dpr: { value: 1 }, big: { value: 12 }, fine: { value: 6 }, bigGrid: { value: new T.Vector2() }, fineGrid: { value: new T.Vector2() }, A: { value: KIND[now] }, B: { value: KIND[now] }, prog: { value: 1 }, mid: { value: new T.Vector2() }, hor: { value: .8 }, box: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }, span: { value: 300 }, sand: { value: 0 }, rise: { value: 0 }, tide: { value: 0 }, mouse: { value: new T.Vector3(-999, -999, 0) }, stir: { value: 0 }, intro: { value: 0 }, skyA: { value: [V(0, 0), V(0, 0), V(0, 0)] }, skyB: { value: [V(0, 0), V(0, 0), V(0, 0)] }, solid: { value: solid.texture }, field: { value: field.texture } };
  const tone = (to, i) => SKY[i].forEach((c, k) => { const n = parseInt(c.slice(1), 16); to.value[k].set((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); });
  const NOISE = `
    uniform float sand, rise, tide;
    float crest(float x, vec2 res){ float q = x / res.y; return sand + res.y * (.006 * sin(q * 5.1 + tide) + .004 * sin(q * 11.3 - tide * 1.4) + (1. - rise) * .85); }
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
  const pass = (frag, depth) => { const s = new T.Scene(); s.add(new T.Mesh(sheet, new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: frag }))); return s; };
  // One texel per backdrop dot: how big it is, and how far the new scene has spread there.
  const dots = pass(`precision highp float;
    uniform vec2 res, bigGrid, mid; uniform float t, big, prog, hor, intro; uniform int A, B; uniform vec4 box[3]; uniform float span; uniform vec3 mouse;
    ${NOISE}
    float stars(vec2 c, float few){ float h = hash(c + 7.); return h > few ? .12 + .3 * pow(.5 + .5 * sin(t * (.6 + h * 40. - 38.) + h * 900.), 2.) : 0.; }
    float cloud(vec2 p, float cut){ vec2 q = p / 210. + vec2(t * .03, 0.); float n = noise(q * vec2(.8, 1.5)) * .6 + noise(q * vec2(2., 3.2) + 9.) * .4; return smoothstep(cut, cut + .22, n); }
    float hush(vec2 p){ return mix(.22, 1., smoothstep(span * .42, span * .74, distance(p, mid))); }
    float scene(int k, vec2 c, vec2 p){ vec2 v = p / res; float beat, s, w, row;
      if (k == 0) { vec2 q = p / res.y; s = 0.; for (int i = 0; i < 3; i++) { float n = float(i), y = .5 + .13 * n + .16 * sin(q.x * (1.7 + n * .35) + t * (.16 + n * .05) + n * 1.9) + .06 * sin(q.x * 4.1 - t * .21 + n), wide = .035 + .075 * (.5 + .5 * sin(q.x * 2.3 + t * .13 + n * 2.4)), e = (q.y - y) / wide; s = max(s, abs(e) < 1. ? (.12 + .75 * (.5 + .5 * e)) * sqrt(1. - e * e) : 0.); } return s * mix(.0, 1., smoothstep(span * .36, span * .62, distance(p, mid))); }
      if (k == 1) { vec2 d = p - res * vec2(.83, .2); float R = min(res.x, res.y) * .085; float moon = smoothstep(R, R * .8, length(d)) * smoothstep(R * .75, R, length(d + vec2(R * .5, R * .2))); return max(moon, max(stars(c, .975), cloud(p, .62) * smoothstep(.35, 1., v.y) * .8)); }
      if (k == 2) { vec2 d = p - mid; d = mat2(.94, .34, -.34, .94) * d; d.y *= 2.7; float r = length(d) / min(res.x, res.y), a = atan(d.y, d.x); s = 0.; for (int i = 0; i < 3; i++) { float R = .62 + float(i) * .26; s = max(s, smoothstep(.022, 0., abs(r - R)) * (.22 + .6 * pow(.5 + .5 * cos(a + t * (.24 - float(i) * .06) + float(i) * 2.), 6.))); } return max(s, stars(c, .97)); }
      if (k == 3) { row = c.y; w = hash(vec2(row, 3.)); float x = c.x - t * (1.2 + w * 5.) + w * 90., cell = floor(x / 9.); float len = 2. + 5. * hash(vec2(cell, row)); return mod(row, 3.) < .5 && fract(x / 9.) * 9. < len ? .16 + .5 * step(.86, hash(vec2(cell, row + 50.))) : 0.; }
      if (k == 4) { float y = v.y - (hor - .22) - .02 * sin(t * .5); w = sin(p.x * .011 + t * .9 + sin(p.y * .02 + t * .3)) + sin(p.x * .006 - t * .6 + p.y * .035); return y < .018 * w ? 0. : (.24 + .34 * smoothstep(-.6, 1.8, w) + .4 * smoothstep(.05, 0., y - .018 * w)) ; }
      if (k == 5) { float r = length(p - mid) / 150.; beat = t * 1.15; s = fract(r * .5 - beat * .5); return smoothstep(.8, 1., s) * smoothstep(5.4, .8, r) * .75 + .035; }
      if (k == 7) { vec2 g = floor(c / 6.), f = mod(c, 6.); float h = hash(g), on = smoothstep(.5, 1., sin(t * .5 + h * 30.)); return max(f.x, f.y) < 4.5 ? .1 + .6 * on * step(.45, h) : 0.; }
      if (k == 10) { row = c.y + floor(t * 1.1); if (mod(row, 2.) > .5) return 0.; float r = floor(row / 2.), tab = floor(2.5 + 2.5 * sin(r * .7)) * 3., x = c.x - tab - 1., word = hash(vec2(floor(x / 4.), r)); return x > 0. && word > .28 && x < 8. + 34. * hash(vec2(r, 6.)) * (res.x / 1280. + .3) ? .13 + .5 * step(.84, word) : 0.; }
      w = p.y - crest(p.x, res); if (w < big * 2.) return 0.; s = length(vec2((p.x - mid.x) / span, w / span * 2.6)); return smoothstep(.86, 1., cos((s - t * .1) * 15.)) * smoothstep(3., .5, s) * .75; }
    float clear(vec2 p, vec4 b){ vec2 d = max(max(b.xy - p, p - b.zw), 0.); return smoothstep(0., 70., length(d)); }
    void main(){ vec2 c = floor(gl_FragCoord.xy); c.y = bigGrid.y - 1. - c.y; vec2 p = (c + .5) * big;
      float d = distance(p, mid) / length(res), g = clamp((prog * 1.36 - d + .06 * (hash(c) - .5)) / .3, 0., 1.);
      int k = g > .5 ? B : A; float s = scene(k, c, p) * (k == 3 || k == 7 || k == 10 ? hush(p) : 1.) * abs(g * 2. - 1.);
      s *= clamp(intro * 2.4 - d * 1.5, 0., 1.);
      s = max(s, mouse.z * .5 * smoothstep(75., 0., distance(p, mouse.xy)));
      s *= min(min(clear(p, box[0]), clear(p, box[1])), smoothstep(-16., 44., p.y - box[2].w + 16.));
      gl_FragColor = vec4(s, g, 0., 1.); }`);
  const ink = pass(`precision highp float;
    uniform vec2 res, bigGrid, fineGrid; uniform float t, dpr, big, fine, stir, intro; uniform int A, B; uniform vec4 box[3];
    float clear(vec2 p, vec4 b){ vec2 d = max(max(b.xy - p, p - b.zw), 0.); return smoothstep(-40., 300., length(d)); } uniform vec3 skyA[3], skyB[3]; uniform sampler2D solid, field;
    ${NOISE}
    vec3 sky(vec3 k[3], float y, float n){ y = clamp(y + (n - .5) * .24, 0., 1.); return y < .55 ? mix(k[0], k[1], smoothstep(0., .55, y)) : mix(k[1], k[2], smoothstep(.55, 1., y)); }
    float disc(vec2 f, float r, float soft){ return r <= 0. ? 0. : smoothstep(r + soft, r - soft, length(f)); }
    // Clear water with light moving across it. Its top edge breaks up into dots.
    vec3 ground(vec2 p){ float d = max((p.y - crest(p.x, res)) / res.y, 0.); vec2 q = vec2((p.x - res.x * .5) / (.5 + d * 1.1), 520. * d / (.42 + d)) * .021; float T = t * .42;
      float a = noise(q * 1.3 + vec2(T, -T * .7)), b = noise(q * 1.3 + vec2(-T * .8, T) + 17.), net = pow(1. - abs(a - b), 9.), fine2 = pow(1. - abs(noise(q * 2.7 - T) - noise(q * 2.7 + T * .9 + 31.)), 12.);
      vec3 col = mix(vec3(.08, .62, .93), vec3(.0, .4, .8), smoothstep(0., .5, d)); return col + vec3(.32, .36, .2) * (net * .5 + fine2 * .28) * (.45 + .55 * smoothstep(0., .2, d)) + .35 * smoothstep(.025, 0., d); }
    vec3 place(vec3 k[3], int id, vec2 p, vec2 c, vec2 f, float n, float soft){ vec3 s = sky(k, p.y / res.y, n); if (id != 11) return s;
      float deep = ((c.y + .5) * big - crest((c.x + .5) * big, res)) / big; return mix(s, ground(p), deep > 5. ? 1. : disc(f, clamp(deep / 5. + .12 * (hash(c) - .3), 0., 1.) * big * .78, soft)); }
    void main(){ vec2 p = gl_FragCoord.xy / dpr; p.y = res.y - p.y; float soft = .6 / dpr;
      vec2 c = floor(p / big), f = p - (c + .5) * big; vec4 b = texture2D(field, vec2(c.x + .5, bigGrid.y - c.y - .5) / bigGrid);
      float n = noise(p / 420. + vec2(t * .035, -t * .02));
      // The new scene arrives as dots that swell until they touch.
      vec3 col = mix(b.g > .995 ? vec3(0.) : place(skyA, A, p, c, f, n, soft), place(skyB, B, p, c, f, n, soft), b.g > .995 ? 1. : disc(f, b.g * big * .76, soft));
      if (B != 11) col = pow(max(col, 0.), vec3(mix(1.7, 1., clear(p, box[0]) * clear(p, box[1]))));
      col += (hash(gl_FragCoord.xy + fract(t) * 61.) - .5) * .035;
      vec2 k = floor(p / fine), e = p - (k + .5) * fine; vec4 s = texture2D(solid, vec2(k.x + .5, fineGrid.y - k.y - .5) / fineGrid);
      vec2 kb = floor((c + .5) * big / fine); float under = texture2D(solid, vec2(kb.x + .5, fineGrid.y - kb.y - .5) / fineGrid).a;
      float back = disc(f, sqrt(b.r) * big * .43, soft) * (1. - under);
      col = mix(col, vec3(1., .97, .93), back * .8);
      if (B == 11) s *= clamp((crest((k.x + .5) * fine, res) + big * 2.6 - (k.y + .5) * fine) / fine + .5, 0., 1.);
      if (s.a > .02) { vec3 m = s.rgb / s.a * 2. - 1.; float eye = step(length(s.rgb), .15 * s.a); m = normalize(m + 1e-4);
        float lit = max(dot(m, normalize(vec3(-.45, .65, .62))), 0.), shine = pow(max(dot(m, normalize(vec3(-.25, .4, .9))), 0.), 14.), rim = pow(1. - max(m.z, 0.), 3.);
        float a = (.1 + .62 * lit + .4 * shine + .22 * rim) * s.a * (1. - eye);
        a *= mix(1., step(.45, hash(k + floor(t * 12.))), stir) * smoothstep(0., 1., intro * 2.6 - hash(k + 5.) * 1.4);
        col = mix(col, vec3(1., .985, .96), disc(e, sqrt(clamp(a, 0., 1.)) * fine * .54, soft)); }
      gl_FragColor = vec4(col, 1.); }`);

  // --- Movement ----------------------------------------------------------
  const mix = SHAPES.map((_, i) => i === now ? 1 : 0), pose = { x: .9, y: 0, z: 0 };
  let W = 0, H = 0, t = 0, px = 0, py = 0, tx = 0, ty = 0, lift = 0, raf = 0, last = 0, slow = 0, n = 0, over = 0;
  tone(u.skyA, now); tone(u.skyB, now);
  pieces.forEach((m, i) => { const o = own(now, i); m.position.copy(o.pos); m.quaternion.copy(o.q); });
  if (matchMedia('(hover: hover)').matches) { addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; u.mouse.value.x = e.clientX; u.mouse.value.y = e.clientY; over = 1; }, { passive: true }); root.addEventListener('pointerleave', () => { over = 0; tx = ty = 0; }); }

  const small = () => innerWidth <= 900 || innerHeight <= 620;
  function boxes() { [pages[now], menu, $('header')].forEach((e, i) => { const r = e.getBoundingClientRect(); u.box.value[i].set(r.left, r.top, r.right, r.bottom); }); }
  // The object sits in the open space above or beside the text.
  function aim() {
    const s = small(), wide = s && W > H, top = 64;
    if (now === LAST) { const f = u.sand.value = wide ? H * .7 : Math.max(u.box.value[0].y - (H > 700 ? 50 : 30), 112), d = wide ? Math.min(W * .42, H * .95) : Math.min(W * .95, (f - 70) * 1.8, 520); return { x: wide ? W * .21 : W / 2, y: f - d * .13, span: d }; }
    const floor = s && !wide ? u.box.value[0].y : H;
    const x = wide ? W * .27 : W * .5, y = s && !wide ? (top + floor) / 2 : H * (s ? .5 : .44), span = s ? Math.min(wide ? W * .46 : W * .74, (wide ? H - 130 : floor - top) * .92) : Math.min(H * .56, W * .36);
    return { x, y, span };
  }
  let spot = null;
  function frameUp(k) {
    const a = aim(); if (!spot) spot = a; else for (const q of ['x', 'y', 'span']) spot[q] += (a[q] - spot[q]) * k;
    const cw = u.fineGrid.value.x * u.fine.value, ch = u.fineGrid.value.y * u.fine.value;
    cam.aspect = W / H; cam.position.z = 4.1 / 2 / Math.tan(cam.fov * Math.PI / 360) * H / Math.max(spot.span, 40);
    cam.setViewOffset(W, H, W / 2 - spot.x, H / 2 - spot.y, cw, ch); u.mid.value.set(spot.x, spot.y); u.span.value = spot.span;
  }
  function draw(dt, snap) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 4.4), S = SHAPES[now]; t += dt; u.t.value = t + 20; u.tide.value = t * .8;
    px += (tx - px) * k; py += (ty - py) * k; u.mouse.value.z += (over - u.mouse.value.z) * k;
    u.rise.value = snap ? +(now === LAST) : u.rise.value + ((now === LAST ? 1 : u.A.value === 11 && u.prog.value < 1 ? 1 : 0) - u.rise.value) * k;
    u.prog.value = snap ? 1 : Math.min(1, u.prog.value + dt / 1.05); u.intro.value = snap ? 1 : Math.min(1, u.intro.value + dt / 1.5);
    let sum = 0; mix.forEach((m, i) => { const d = (i === now ? 1 : 0) - m; mix[i] = m + (snap ? d : Math.sign(d) * Math.min(Math.abs(d), Math.abs(d) * (1 - Math.exp(-dt * 5)) + dt * .3)); if (mix[i] < .0015) mix[i] = 0; sum += mix[i]; }); mix.forEach((m, i) => mix[i] = m / sum);
    u.stir.value = Math.min(1, (1 - mix[now]) * 1.3);
    if (!now) { pose.x += (.95 + Math.sin(t * .23) * .3 - pose.x) * k; pose.y += snap ? 0 : dt * .32; pose.z += (0 - pose.z) * k; }
    else { const near = Math.round(pose.y / TAU) * TAU; pose.x += (S.pitch + Math.sin(t * .5) * .07 - pose.x) * k; pose.y += (near + Math.sin(t * .6) * S.sway - pose.y) * k; pose.z += ((S.roll || 0) - pose.z) * k; }
    body.rotation.set(pose.x + py * .4, pose.y + px * .7, pose.z); body.position.y = Math.sin(t * .8) * (now === LAST ? .11 : .05);
    pieces.forEach((m, i) => { for (let s = 1; s < mix.length; s++) m.morphTargetInfluences[s - 1] = mix[s]; const o = own(now, i); m.position.lerp(o.pos, k); m.quaternion.slerp(o.q, k); if (i) m.visible = mix.some((v, s) => v > .004 && SHAPES[s].parts[i]); });
    const e = Math.max(0, (mix[1] + mix[LAST] - .7) / .3); eyes.forEach(o => { o.visible = e > 0; o.scale.set(.15 * e + .001, .24 * e * (t % 4.6 > 4.45 ? .1 : 1) + .001, .12 * e + .001); });
    frameUp(k);
    gl.setRenderTarget(solid); gl.render(scene, cam); gl.setRenderTarget(field); gl.render(dots, flatCam); gl.setRenderTarget(null); gl.render(ink, flatCam);
    canvas.classList.add('on');
  }
  function size() {
    W = innerWidth; H = innerHeight; const big = small() ? 10 : 12, fine = small() ? 5 : 6;
    gl.setPixelRatio(dpr); gl.setSize(W, H, false); u.dpr.value = canvas.width / W; u.res.value.set(W, H); u.big.value = big; u.fine.value = fine;
    u.bigGrid.value.set(Math.ceil(W / big), Math.ceil(H / big)); u.fineGrid.value.set(Math.ceil(W / fine), Math.ceil(H / fine));
    field.setSize(u.bigGrid.value.x, u.bigGrid.value.y); solid.setSize(u.fineGrid.value.x, u.fineGrid.value.y);
    u.hor.value = small() && W < H ? .6 : .74; spot = null; boxes(); draw(0, calm.matches);
  }
  function tick(at) {
    raf = 0; const raw = last ? at - last : 16; last = at;
    // If a device struggles, trade sharpness for smoothness. Resizing wipes the canvas, so it happens before drawing.
    if (raw < 250 && ++n > 12) { slow = slow * .94 + raw * .06; if (n > 50 && slow > 23 && dpr > .75) { dpr = Math.max(.75, dpr * .8); n = 0; slow = 0; gl.setPixelRatio(dpr); gl.setSize(W, H, false); u.dpr.value = canvas.width / W; } }
    draw(calm.matches ? 0 : Math.min(raw, 50) / 1000, calm.matches); if (!calm.matches) go();
  }
  const go = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); };
  onPick = (from, to) => { if (u.prog.value > .5) { u.A.value = KIND[from]; tone(u.skyA, from); } u.B.value = KIND[to]; tone(u.skyB, to); u.prog.value = 0; boxes(); go(); };
  fit = () => { boxes(); go(); };
  addEventListener('resize', size); document.addEventListener('visibilitychange', () => { last = 0; go(); }); calm.addEventListener('change', go);
  if (document.fonts) document.fonts.ready.then(() => { boxes(); go(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; canvas.classList.remove('on'); });
  canvas.addEventListener('webglcontextrestored', () => { size(); go(); });
  size(); go();
}
}
