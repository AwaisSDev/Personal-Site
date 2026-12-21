// A polished ring that melts into a different object for each section of the page.
// Every object is drawn on the same grid of points, so the graphics chip can blend between them.
{
const stage = document.getElementById('stage'), head = document.querySelector('header');
const marks = [...document.querySelectorAll('[data-s]')], links = [...document.querySelectorAll('nav a')], opens = [...document.querySelectorAll('.hold')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const NAMES = ['ring', 'ghost', 'chain', 'planet', 'drop', 'pulse', 'tiles', 'code', 'at', 'gears'];
let shape = 0, wake = () => {};

// Which part is being read: picks the object and the highlighted link, and folds the bar into a pill.
let queued = false;
function read() {
  queued = false;
  const small = innerWidth <= 860, line = innerHeight * (small ? .66 : .58), end = scrollY + innerHeight > document.documentElement.scrollHeight - 8;
  let at = marks[0];
  for (const m of marks) if (m.getBoundingClientRect().top < line) at = m;
  if (end && scrollY > 40) at = marks[marks.length - 1];
  shape = Math.max(0, NAMES.indexOf(at.dataset.s));
  const sec = at.closest('section'), id = sec.dataset.n || sec.id;
  for (const a of links) a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  head.classList.toggle('pill', scrollY > 40);
  place(small);
  wake();
}
// On wide screens the object glides to the middle for each centred heading, sits above it, then returns to the side.
function place(small) {
  const H = innerHeight; let x = 0, y = 0, z = 1;
  for (const o of opens) {
    const b = o.getBoundingClientRect(), r = b.top / H, w = Math.max(0, 1 - Math.abs(r) / .62), e = small ? 0 : w * w * (3 - 2 * w);
    o.style.opacity = small ? '' : Math.min(1, Math.max(0, 1 - (-r - .06) / .18));
    if (e) { x = e * (b.left + b.width / 2 - stage.offsetLeft - stage.offsetWidth / 2); y = e * (r - .14) * H; z = 1 - e * .2; }
  }
  stage.style.transform = z < 1 ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${z.toFixed(4)})` : '';
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(read); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
read();

// The 3D library comes from one of two places, so a hiccup at the first doesn't leave a still picture behind.
const FROM = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/0.159.0/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js'];
const load = (n = 0) => { const s = document.createElement('script'); s.src = FROM[n]; s.onload = () => { try { build(window.THREE); } catch (e) { console.warn('3D view unavailable', e); } }; s.onerror = () => { if (FROM[n + 1]) load(n + 1); }; document.head.append(s); };
if (document.readyState === 'complete') setTimeout(load, 60); else addEventListener('load', () => setTimeout(load, 60));

function build(T) {
  const V = (x, y, z = 0) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
  const phone = Math.min(screen.width, screen.height) < 700, NU = phone ? 150 : 210, NV = phone ? 32 : 40;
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

  // A gear wheel: a rounded slab swept round a centre hole, with the outer edge pushed in and out for the teeth.
  const gear = (teeth, R, hole) => { const cut = path([[0, -.24], [R - hole, -.24], [R - hole, .24], [0, .24]], .1, true); return (u, v) => { const a = u * TAU, p = cut(v), k = p.x / (R - hole), out = R + Math.tanh(Math.cos(a * teeth) * 2.6) * .13, l = hole + k * (out - hole); return V(Math.cos(a) * l, Math.sin(a) * l, p.y); }; };
  const MEET = -.66;

  // --- Objects: up to four pieces each; spare pieces hide inside the first ---
  const P = (f, pos = [0, 0, 0], rot = [0, 0, 0]) => ({ f, pos: V(...pos), q: new T.Quaternion().setFromEuler(new T.Euler(...rot)) });
  const flat = [Math.PI / 2, 0, 0];
  const SHAPES = [
    { parts: [P(ring(1.5, .2))] },
    { parts: [P(ghost)], pitch: .06, sway: .42 },
    { parts: [P(link), P(link, [-1.13, 0, 0], flat), P(link, [1.13, 0, 0], flat)], pitch: .42, sway: .4, roll: .62 },
    { parts: [P(ring(1.72, .05), [0, 0, 0], [1.24, .2, 0]), P(ball(.92)), P(ball(.17), [1.42, .86, .5])], pitch: .1, sway: .5, roll: -.12 },
    { parts: [P(drop), P(ring(.55, .05), [0, -1.32, 0], flat), P(ring(1.06, .042), [0, -1.32, 0], flat), P(ring(1.6, .034), [0, -1.32, 0], flat)], pitch: .34, sway: .3 },
    { parts: [P(beat)], pitch: .05, sway: .5 },
    { parts: [P(tile, [-.78, .78, 0], [.1, .16, 0]), P(tile, [.78, .78, 0], [.1, -.16, 0]), P(tile, [-.78, -.78, 0], [-.1, .16, 0]), P(tile, [.78, -.78, 0], [-.1, -.16, 0])], pitch: .22, sway: .5 },
    { parts: [P(line(path([[.3, 1.05], [-.3, -1.05]], .1), .135)), P(line(path([[.42, .82], [-.42, 0], [.42, -.82]], .2), .135), [-1.3, 0, 0]), P(line(path([[-.42, .82], [.42, 0], [-.42, -.82]], .2), .135), [1.3, 0, 0])], pitch: .08, sway: .5 },
    { parts: [P(atSign)], pitch: .06, sway: .46 },
    // Two wheels whose teeth meet along the line between them, and turn each other as the page moves.
    { parts: [P(gear(10, 1.05, .46), [-.52, .4, 0]), P(gear(6, .63, .24), [-.52 + Math.cos(MEET) * 1.7, .4 + Math.sin(MEET) * 1.7, 0])], pitch: .34, sway: .42, spin: [[MEET, 1], [MEET + Math.PI - Math.PI / 6, -10 / 6]] }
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

  // --- Scene ------------------------------------------------------------
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  gl.toneMapping = T.ACESFilmicToneMapping;
  let dpr = Math.min(devicePixelRatio || 1, 2);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 60);
  {
    const st = new T.Scene(), pm = new T.PMREMGenerator(gl);
    st.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.MeshBasicMaterial({ color: 0x1c1c1d, side: T.BackSide })));
    [[-8, 7, 6, 4, 13, 8], [9, 3, 5, 1.6, 12, 11], [0, 12, -2, 14, 4, 6], [2, -9, 5, 12, 2, 2], [-11, -2, -4, 3, 9, 3]].forEach(([x, y, z, w, h, p]) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(p, p, p), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m);
    });
    scene.environment = pm.fromScene(st, .012).texture; pm.dispose();
  }
  const metal = new T.MeshStandardMaterial({ color: 0xe9e9ea, metalness: 1, roughness: .09 });
  const body = new T.Group(); scene.add(body);
  const part = (s, i) => SHAPES[s].parts[i] || SHAPES[s].parts[0];
  const pieces = [0, 1, 2, 3].map(i => {
    const g = new T.BufferGeometry(), base = skin(part(0, i).f);
    g.setIndex(idx); g.setAttribute('position', base.p); g.setAttribute('normal', base.n);
    const rest = SHAPES.slice(1).map((_, s) => skin(part(s + 1, i).f));
    g.morphAttributes.position = rest.map(r => r.p); g.morphAttributes.normal = rest.map(r => r.n);
    const m = new T.Mesh(g, metal); m.frustumCulled = false; body.add(m); return m;
  });
  const white = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const eyes = [-.36, .36].map(x => { const e = new T.Mesh(new T.SphereGeometry(1, 20, 16), white); e.position.set(x, .38, .74); e.rotation.x = -.06; e.scale.setScalar(.001); body.add(e); return e; });

  let W = 0, H = 0, raf = 0, last = 0, t = 0, seen = true, tx = 0, ty = 0, px = 0, py = 0, slow = 0, n = 0, sy = scrollY;
  const mix = NAMES.map((_, i) => i === shape ? 1 : 0), pose = { x: .95, y: .55, z: 0 };
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5) * .6; ty = (e.clientY / innerHeight - .5) * .4; }, { passive: true });

  const axis = V(0, 0, 1), turnQ = new T.Quaternion();
  function step(dt, snap) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 4.2), S = SHAPES[shape], old = sy;
    t += dt; px += (tx - px) * k; py += (ty - py) * k; sy += (scrollY - sy) * k;
    let sum = 0; mix.forEach((m, i) => { const d = (i === shape ? 1 : 0) - m; mix[i] = m + (snap ? d : Math.sign(d) * Math.min(Math.abs(d), Math.abs(d) * (1 - Math.exp(-dt * 5)) + dt * .3)); if (mix[i] < .0015) mix[i] = 0; sum += mix[i]; });
    mix.forEach((m, i) => mix[i] = m / sum);
    if (!shape) { pose.x += (.95 + Math.sin(t * .23) * .35 - pose.x) * k; pose.y += snap ? 0 : dt * .22 + (sy - old) * .0011; pose.z += (0 - pose.z) * k; }
    else { const near = Math.round(pose.y / TAU) * TAU; pose.x += (S.pitch + Math.sin(t * .5) * .07 - pose.x) * k; pose.y += (near + Math.sin(t * .55) * S.sway - pose.y) * k; pose.z += ((S.roll || 0) - pose.z) * k; }
    body.rotation.set(pose.x + py, pose.y + px, pose.z);
    pieces.forEach((m, i) => {
      const w = m.morphTargetInfluences; for (let s = 1; s < mix.length; s++) w[s - 1] = mix[s];
      const to = part(shape, i), g = S.spin && S.spin[i]; m.position.lerp(to.pos, k); m.quaternion.slerp(g ? turnQ.setFromAxisAngle(axis, g[0] + (t * .3 + sy * .0022) * g[1]) : to.q, k);
      // A spare piece is only drawn while it still has a shape of its own.
      if (i) m.visible = mix.some((v, s) => v > .004 && SHAPES[s].parts[i]);
    });
    const e = Math.max(0, (mix[1] - .7) / .3); eyes.forEach(o => { o.visible = e > 0; o.scale.set(.115 * e + .001, .19 * e * (t % 4.6 > 4.47 ? .12 : 1) + .001, .06 * e + .001); });
    gl.render(scene, cam); stage.classList.add('live');
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    W = w; H = h; gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h;
    cam.position.z = 2.15 / Math.tan(cam.fov * Math.PI / 360) / Math.min(1, cam.aspect); cam.updateProjectionMatrix(); step(0, calm.matches);
  }
  function frame(now) {
    raf = 0;
    const raw = last ? now - last : 16; last = now;
    // If a device struggles, trade sharpness for smoothness. Resizing wipes the canvas, so it happens before drawing.
    if (raw < 250 && ++n > 12) { slow = slow * .94 + raw * .06; if (n > 50 && slow > 23 && dpr > .8) { dpr = Math.max(.8, dpr * .8); n = 0; slow = 0; gl.setPixelRatio(dpr); gl.setSize(W, H, false); } }
    step(calm.matches ? 0 : Math.min(raw, 50) / 1000, calm.matches);
    if (!calm.matches) go();
  }
  const go = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame); };
  wake = go;
  stage.prepend(canvas);
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; go(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { last = 0; go(); });
  calm.addEventListener('change', go);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; seen = false; stage.classList.remove('live'); });
  canvas.addEventListener('webglcontextrestored', () => { seen = true; size(); go(); });
}
}
