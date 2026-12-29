import * as T from '../vendor/three.min.js';
import { HOLE_Z } from './parts.js';
import { M, build, uno, breadboard, resistor, tube, bake, canvasTex, UNO_PINS, RAIL_Z } from './models.js';

const MAT = '#164a3e', FLOOR = '#0d3a30';
const small = () => Math.min(innerWidth, innerHeight) < 700;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function stage(el, fov) {
  const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, small() ? 1.6 : 2)); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  el.prepend(r.domElement);
  const s = new T.Scene(); s.background = new T.Color(MAT); const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new T.RoomEnvironment(), .03).texture; s.environmentIntensity = .5; pm.dispose();
  const cam = new T.PerspectiveCamera(fov, 1, 1, 900);
  s.add(new T.HemisphereLight('#fff6df', '#1c4a40', .5));
  const k = new T.DirectionalLight('#fff1d6', 2.7); k.castShadow = true; k.shadow.mapSize.setScalar(small() ? 1024 : 2048); k.shadow.bias = -.0004; k.shadow.normalBias = .06; s.add(k, k.target);
  const t = canvasTex(512, 512, x => { x.fillStyle = FLOOR; x.fillRect(0, 0, 512, 512); for (let i = 0; i <= 16; i++) { const p = i * 32; x.strokeStyle = i % 8 ? 'rgba(226,214,130,.09)' : 'rgba(226,214,130,.26)'; x.lineWidth = i % 8 ? 1 : 2; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, 512); x.moveTo(0, p); x.lineTo(512, p); x.stroke(); } });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(20, 20); t.anisotropy = 8;
  const f = new T.Mesh(new T.PlaneGeometry(800, 800), new T.MeshStandardMaterial({ map: t, roughness: 1, envMapIntensity: .35 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f); s.fog = new T.Fog(MAT, 160, 420);
  return { r, s, cam, k };
}
function sun(k, box) { const c = box.getCenter(new T.Vector3()), R = box.getSize(new T.Vector3()).length() / 2 + 6; k.target.position.copy(c); k.position.set(c.x - R * .5, R * 1.7, c.z + R * .35); Object.assign(k.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: R * 4 }); k.shadow.camera.updateProjectionMatrix(); }
function fit(cam, box, dir, pad = 1.04) { // closest distance at which every corner of the box is on screen
  const c = box.getCenter(new T.Vector3()); dir = dir.clone().normalize(); const f = dir.clone().negate(), rt = new T.Vector3().crossVectors(f, new T.Vector3(0, 1, 0)).normalize(), up = new T.Vector3().crossVectors(rt, f); const th = Math.tan(cam.fov * Math.PI / 360) / pad, tw = th * cam.aspect; let d = 0;
  for (let i = 0; i < 8; i++) { const v = new T.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c), z = v.dot(f); d = Math.max(d, Math.abs(v.dot(rt)) / tw - z, Math.abs(v.dot(up)) / th - z); }
  return { pos: c.clone().addScaledVector(dir, d), target: c };
}

export class Bench {
  constructor(el) {
    this.el = el; Object.assign(this, stage(el, 34)); this.root = new T.Group(); this.s.add(this.root); this.hits = []; this.models = []; this.dirty = true; this.fly = null;
    const c = this.c = new T.OrbitControls(this.cam, this.r.domElement); c.enableDamping = !calm; c.dampingFactor = .09; c.maxPolarAngle = 1.48; c.minDistance = 14; c.maxDistance = 220; c.zoomSpeed = .8; c.addEventListener('change', () => { this.dirty = true; }); c.addEventListener('start', () => { this.fly = null; });
    this.board = uno(); this.board.g.position.x = -17.5; bake(this.board.g, new Set(this.board.hits[0].o)); this.s.add(this.board.g);
    this.ray = new T.Raycaster(); const d = this.r.domElement; d.style.touchAction = 'none';
    d.addEventListener('pointerdown', e => { const h = this.pick(e); if (!h) return; c.enabled = false; d.setPointerCapture(e.pointerId); const [spec, hit] = h; this.act = { spec, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false }; if (spec.reset) this.onReset?.(); else spec.down?.(spec.sim, hit); this.touch(); }, true);
    d.addEventListener('pointermove', e => { if (this.act) { const a = this.act; if (Math.hypot(e.clientX - a.x0, e.clientY - a.y0) > 5) a.moved = true; a.spec.drag?.(a.spec.sim, e.clientX - a.x, e.clientY - a.y, e.clientX - a.x0, e.clientY - a.y0); a.x = e.clientX; a.y = e.clientY; this.touch(); } else if (e.pointerType === 'mouse' && !e.buttons) d.style.cursor = this.pick(e) ? 'pointer' : 'grab'; });
    const end = () => { if (!this.act) return; const a = this.act; this.act = null; c.enabled = true; a.spec.up?.(a.spec.sim, a.moved); this.touch(); }; d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(el); this.size();
  }
  touch() { this.dirty = true; this.onInput?.(); }
  pick(e) { const b = this.r.domElement.getBoundingClientRect(); this.ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1), this.cam); const all = this.hits.filter(h => h.o[0].parent && this.shown(h.o[0])), hit = this.ray.intersectObjects(all.flatMap(h => h.o), false)[0]; return hit && [all.find(h => h.o.includes(hit.object)), hit]; }
  shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
  size() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.r.setSize(w, h); const a = w / h, was = this.cam.aspect; this.cam.aspect = a; this.cam.updateProjectionMatrix(); this.dirty = true; if (this.home && Math.abs(a - was) > .08) this.view('home', true); }
  at(e) { if (e.k === 'h') return [e.c, 3.3, HOLE_Z[e.r]]; if (e.k === 'r') return [e.c, 3.3, RAIL_Z[e.side][e.pol]]; if (e.k === 'u') { const [x, y, z] = UNO_PINS[e.p]; return [x - 17.5, y, z]; } const l = this.byId.get(e.p).legs[e.leg]; return [e.p.x + l[0], l[1], e.p.z + l[2]]; }

  load({ cols, parts, steps }, sims) {
    this.root.traverse(o => { if (o.isMesh && o.geometry.type === 'TubeGeometry') o.geometry.dispose(); }); this.root.clear(); this.hits = this.board.hits.slice(); this.models = []; this.remote = null; this.byId = new Map(); this.items = [];
    if (parts.some(p => p.holes) || steps.some(s => s.items.some(i => i.k === 'wire'))) { const b = breadboard(cols); this.root.add(b); }
    parts.forEach((p, i) => {
      const m = build(p.type, p), g = m.g; m.sim = sims[i]; if (m.legs === undefined) m.legs = g.legs; this.byId.set(p, m);
      if (p.holes) { const [c, r] = Object.values(p.holes)[0]; g.position.set(c, 3.3, HOLE_Z[r]); } else g.position.set(p.x, 0, p.z);
      this.root.add(g); this.models.push(m); for (const h of m.hits || []) this.hits.push({ ...h, sim: sims[i] });
      if (p.type === 'irrecv') { const rm = build('remote'); rm.g.position.set(cols / 2 + 2, 0, 32); rm.g.rotation.y = -.25; this.root.add(rm.g); this.remote = rm; sims[i].rm = rm; for (const h of rm.hits) this.hits.push({ ...h, sim: sims[i] }); }
    });
    let n = 0; steps.forEach((s, i) => { for (const it of s.items) { let o; if (it.k === 'part') o = this.byId.get(it.p).g; else if (it.k === 'res') { o = resistor(it.v, it.z.c - it.a.c); o.position.set(...this.at(it.a)); if (it.z.c < it.a.c) { o.position.set(...this.at(it.z)); o.children && 0; const r = resistor(it.v, it.a.c - it.z.c); r.position.copy(o.position); o = r; } this.root.add(o); } else { o = this.jumper(it, n++); this.root.add(o); } this.items.push({ i, o, it, y: o.position.y }); } });
    this.setStep(null); const box = new T.Box3().setFromObject(this.root); box.expandByObject(this.board.g); box.min.y = 0; sun(this.k, box); this.box = box; this.home = true; this.view('home', true);
  }
  jumper(it, n) {
    const a = this.at(it.a), z = this.at(it.z), d = Math.hypot(a[0] - z[0], a[2] - z[2]), pts = [], g = new T.Group(), hs = M('#1b1c1f');
    const end = (e, p, first) => { const q = []; if (e.k === 'm') { const s = Math.sign(p[2] - e.p.z) || 1; const b = new T.Mesh(new T.BoxGeometry(.9, .9, 2.4), hs); b.position.set(p[0], p[1], p[2] + s * .3); b.castShadow = true; g.add(b); q.push([p[0], p[1], p[2] + s * 1.4], [p[0], p[1] + .3, p[2] + s * 2.6]); } else { const short = d < 9 && !(it.a.k === 'u' || it.z.k === 'u'); if (!short) { const b = new T.Mesh(new T.BoxGeometry(.84, 1.9, .84), hs); b.position.set(p[0], p[1] + 1.15, p[2]); b.castShadow = true; g.add(b); q.push([p[0], p[1] + 2, p[2]], [p[0], p[1] + 3, p[2]]); } else q.push([p[0], p[1] - .3, p[2]], [p[0], p[1] + .6, p[2]]); } return first ? q : q.reverse(); };
    const A = end(it.a, a, true), Z = end(it.z, z, false), h = Math.max(A[1][1], Z[0][1]) + Math.min(9, .5 + d * .13) + (n % 5) * .35, sk = ((n % 7) - 3) * .22; pts.push(...A, [a[0] * .72 + z[0] * .28 + sk, h * .92, a[2] * .72 + z[2] * .28 + sk], [a[0] * .28 + z[0] * .72 + sk, h * .92, a[2] * .28 + z[2] * .72 + sk], ...Z);
    const t = tube(pts, it.color, .24, d < 9 ? 20 : 40); t.material = t.material.clone(); g.wire = t; g.add(t); return g;
  }
  setStep(n) { // null shows the finished circuit
    this.step = n; const now = performance.now(); for (const x of this.items) { const on = n === null || x.i <= n; if (on && !x.o.visible && x.i === n) x.t0 = now; x.o.visible = on; const m = x.o.wire?.material; if (m) { m.emissive.set(n !== null && x.i === n ? it2(x.it.color) : '#000'); m.emissiveIntensity = .5; } if (x.it.k === 'part' && x.it.p === undefined) continue; }
    if (this.remote) this.remote.g.visible = n === null; if (n !== null && n >= 0) { const b = new T.Box3(); for (const x of this.items) if (x.i === n) b.expandByObject(x.o); if (!b.isEmpty()) { const c = b.getCenter(new T.Vector3()), r = Math.max(26, b.getSize(new T.Vector3()).length() * 1.05); const w = Math.max(1, 1.25 / this.cam.aspect); this.fly = { t: 0, p0: this.cam.position.clone(), q0: this.c.target.clone(), p1: c.clone().add(new T.Vector3(-.06, .95, .6).normalize().multiplyScalar(r * 1.5 * w)), q1: c }; } } else if (this.home) this.view('home'); this.dirty = true;
  }
  view(k, now) { if (!this.box) return; const b = this.box.clone(); const f = fit(this.cam, b, k === 'top' ? new T.Vector3(0, 1, .02) : new T.Vector3(0, .98, .78)); this.fly = { t: now ? 1 : 0, p0: this.cam.position.clone(), q0: this.c.target.clone(), p1: f.pos, q1: f.target }; if (now) this.flyTick(1); this.dirty = true; }
  flyTick(dt) { const f = this.fly; if (!f) return; f.t = Math.min(1, f.t + dt * (calm ? 99 : 1.9)); const e = 1 - (1 - f.t) ** 3; this.cam.position.lerpVectors(f.p0, f.p1, e); this.c.target.lerpVectors(f.q0, f.q1, e); this.cam.lookAt(this.c.target); if (f.t >= 1) this.fly = null; this.dirty = true; }
  frame(dt, R) {
    this.flyTick(dt); this.c.update(); const now = performance.now();
    for (const x of this.items || []) if (x.t0) { const t = calm ? 1 : Math.min(1, (now - x.t0) / 420), e = 1 - (1 - t) ** 3; if (x.o.wire) { const g = x.o.wire.geometry; g.setDrawRange(0, Math.ceil(g.index.count * e / 3) * 3); } else x.o.position.y = x.y + (1 - e) * 7; if (t >= 1) x.t0 = 0; this.dirty = true; }
    this.board.up(R); for (const m of this.models) if (m.up?.(m.sim, dt)) this.dirty = true; if (R.running) this.dirty = true;
    if (this.dirty) { this.dirty = false; const sh = this.r.shadowMap; if (small()) { sh.autoUpdate = false; sh.needsUpdate = (this.k5 = ((this.k5 || 0) + 1) % 5) === 1 || !R.running; } this.r.render(this.s, this.cam); }
  }
  snap() { this.r.render(this.s, this.cam); }
  dispose() { this.ro.disconnect(); this.c.dispose(); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove(); }
}
const it2 = c => c === '#23262a' ? '#4a525c' : c;

/* The home page: the kit box, open on the bench. */
export class Tray {
  constructor(el, items, { onPick, onHover }) {
    this.el = el; Object.assign(this, stage(el, 30)); this.items = []; this.t = 0; this.on = true; const wide = el.clientWidth / el.clientHeight > 1.15, N = 6, C = 11, rows = Math.ceil((items.length + 6) / N), g = new T.Group(); this.s.add(g);
    const wall = new T.MeshPhysicalMaterial({ color: '#dfeee6', transparent: true, opacity: .3, roughness: .15, depthWrite: false }), W = N * C, D = rows * C, geos = []; const add = (w, h, d, x, y, z) => { const b = new T.BoxGeometry(w, h, d).toNonIndexed(); b.translate(x, y, z); geos.push(b); };
    add(W + 1, .4, D + 1, 0, .2, 0); for (const s of [-1, 1]) { add(.6, 5, D + 1, s * W / 2, 2.6, 0); add(W, 5, .6, 0, 2.6, s * D / 2); }
    // the Uno takes six cells, everything else one
    const cells = [], big = wide ? [3, 2] : [3, 2]; for (let r = 0; r < rows; r++) for (let c = 0; c < N; c++) if (!(r < big[1] && c < big[0])) cells.push([c, r]);
    for (const [c, r] of cells) { if (c && !(r < big[1] && c === big[0])) add(.35, 3.6, C, c * C - W / 2, 1.9, (r + .5) * C - D / 2); if (r && !(r === big[1] && c < big[0])) add(C, 3.6, .35, (c + .5) * C - W / 2, 1.9, r * C - D / 2); } add(.35, 3.6, 2 * C, 3 * C - W / 2, 1.9, C - D / 2); add(3 * C, 3.6, .35, 1.5 * C - W / 2, 1.9, 2 * C - D / 2);
    const wm = new T.Mesh(T.mergeGeometries(geos), wall); wm.receiveShadow = true; g.add(wm);
    const put = (obj, x, z, max, it) => { const gl = []; obj.traverse(o => { if (o.material?.blending === T.AdditiveBlending && !it.uno) gl.push(o); }); gl.forEach(o => o.removeFromParent()); bake(obj, new Set()); const b = new T.Box3().setFromObject(obj), sz = b.getSize(new T.Vector3()), k = Math.min(max / Math.max(sz.x, sz.z, sz.y * 1.15), 1.55), h = new T.Group(); const c = b.getCenter(new T.Vector3()); obj.position.sub(new T.Vector3(c.x, b.min.y, c.z)); h.add(obj); h.scale.setScalar(k); h.position.set(x, .5, z); g.add(h); const pad = new T.Mesh(new T.PlaneGeometry(max * 1.15, max * (it.uno ? .78 : 1.15)), new T.MeshBasicMaterial({ color: '#f0d264', transparent: true, opacity: 0, depthWrite: false })); pad.rotation.x = -Math.PI / 2; pad.position.set(x, .48, z); g.add(pad); this.items.push({ h, pad, it, lift: 0, tall: sz.y * k }); };
    this.u = uno(); this.u.g.position.set(0, 0, 0); put(this.u.g, 1.5 * C - W / 2, C - D / 2, 29, { uno: true, id: 'uno', name: 'Uno R3 board' });
    items.forEach((it, i) => { const [c, r] = cells[i]; let o; if (it.make) o = it.make(T, { resistor, tube, breadboard }); else { const m = build(it.type, it); o = m.g; if (m.extra) o.children.filter(q => Math.abs(q.position.x) > 15).forEach(q => q.position.set(q.position.x > 20.5 ? 2 : -3, 2 + (q.position.z > 5 ? .6 : 0), q.position.z > 5 ? 6 : 2)); } put(o, (c + .5) * C - W / 2, (r + .5) * C - D / 2, 8.4, it); });
    const box = new T.Box3(new T.Vector3(-W / 2 - 1, 0, -D / 2 - 1), new T.Vector3(W / 2 + 1, 5, D / 2 + 1)); sun(this.k, box); this.box = box; this.wide = wide; this.mx = this.my = this.cx = this.cy = 0;
    const d = this.r.domElement, ray = new T.Raycaster(); const pick = e => { const b = d.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1), this.cam); const h = ray.intersectObjects(this.items.map(i => i.pad))[0]; return h && this.items.find(i => i.pad === h.object); };
    d.addEventListener('pointermove', e => { const b = d.getBoundingClientRect(); if (e.pointerType === 'mouse') { this.mx = (e.clientX - b.left) / b.width - .5; this.my = (e.clientY - b.top) / b.height - .5; } const p = pick(e); if (p !== this.hot) { this.hot = p; onHover(p?.it, e); } else if (p) onHover(p.it, e); d.style.cursor = p ? 'pointer' : ''; this.dirty = true; }); d.addEventListener('pointerleave', () => { this.hot = null; onHover(null); this.dirty = true; }); d.addEventListener('click', e => { const p = pick(e); if (p) onPick(p.it); });
    this.ro = new ResizeObserver(() => { this.size(); }); this.ro.observe(el); this.size(); let last = performance.now(); const loop = n => { if (!this.on) return; requestAnimationFrame(loop); const dt = Math.min(.05, (n - last) / 1000); last = n; const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && !document.hidden) this.frame(dt); }; requestAnimationFrame(loop);
  }
  size() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.r.setSize(w, h); this.cam.aspect = w / h; const wide = w / h > 1.15; if (wide && w > 900) this.cam.setViewOffset(w, h, -w * .175, 0, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); const c = this.cam.clone(); if (wide && w > 900) c.aspect = w * .64 / h; const f = fit(c, this.box, new T.Vector3(wide ? .06 : 0, 1.05, wide ? .5 : .42), .97); this.base = f; this.dirty = true; }
  frame(dt) {
    this.t += dt; const b = this.t % 2 < 1; if (b !== this.b) { this.b = b; this.u.up({ running: true, level: () => b ? 1 : 0, t: 1e9, txAt: 0, rxAt: 0 }); this.dirty = true; }
    for (const i of this.items) { const to = i === this.hot ? 1 : 0; if (Math.abs(to - i.lift) > .004) { i.lift += (to - i.lift) * Math.min(1, dt * 10); i.h.position.y = .5 + i.lift * (i.it.uno ? 1.5 : 4); i.h.rotation.y = i.lift * (i.it.uno ? 0 : .5); i.pad.material.opacity = i.lift * .4; this.dirty = true; } }
    const k = calm ? 0 : 1, nx = this.cx + (this.mx * k - this.cx) * Math.min(1, dt * 4), ny = this.cy + (this.my * k - this.cy) * Math.min(1, dt * 4); if (Math.abs(nx - this.cx) + Math.abs(ny - this.cy) > .0004) this.dirty = true; this.cx = nx; this.cy = ny;
    if (!this.dirty) return; this.dirty = false; const d = this.base.pos.clone().sub(this.base.target), L = d.length(); d.x += this.cx * L * .16; d.y -= this.cy * L * .07; this.cam.position.copy(this.base.target).add(d); this.cam.lookAt(this.base.target); this.r.render(this.s, this.cam);
  }
  dispose() { this.on = false; this.ro.disconnect(); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove(); }
}
