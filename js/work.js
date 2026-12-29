// The workbench: 3D view, controls, serial output, and the reading / wiring / code tabs.
import { $, $$, esc, store, bands, copy } from './ui.js';
import { LESSONS } from './lessons.js'; import { PROJECTS } from './projects.js';
import { PARTS, REMOTE, KEYS, layout, makeSims, pinNum } from './parts.js';
import { compile, nice } from './cpp.js'; import { Uno, pinName } from './arduino.js';
import { Editor, paint } from './editor.js'; import * as audio from './audio.js';

const STEP_MS = 420;
export class Work {
  constructor(root, item, kind) { // kind: lesson | project | lab
    this.item = item; this.kind = kind; this.n = kind === 'lesson' ? LESSONS.indexOf(item) + 1 : 0; this.key = `${kind}-${item.id}`;
    root.innerHTML = `<div class="work"><section class="pane" aria-label="Instructions"><div class="phead"><h1>${this.n ? bands(this.n) : ''}<span>${esc(item.title)}</span></h1></div><div class="tabs" role="tablist"></div><div class="body" role="tabpanel" tabindex="0"></div></section>
    <section class="stage" aria-label="Bench"><div class="view"><p class="stepcap" aria-live="polite"></p><div class="cams"><button class="btn sm" data-v="home">Whole view</button><button class="btn sm" data-v="top">From above</button></div></div>
    <div class="dash"><button class="btn main run">Run</button><label class="ctl"><input type="checkbox" class="slow"> Slow motion</label><span class="uis" style="display:contents"></span><label class="ctl snd" hidden><input type="checkbox" class="mute" checked> Sound</label></div>
    <div class="out shut"><div class="outh" role="tablist"><button role="tab" aria-selected="true" data-o="log">Serial</button><button role="tab" aria-selected="false" data-o="vars">Variables</button><button class="fold" aria-expanded="false">Open</button></div><pre class="log" data-e="Whatever your sketch prints with Serial.println shows up here."></pre><form class="send" hidden><input aria-label="Send to the Uno" placeholder="Type here to send to the Uno" autocomplete="off"><button class="btn sm">Send</button></form><div class="vars" hidden><p>Run the sketch to watch its global variables change.</p></div></div></section></div>`;
    this.root = root.firstChild; const q = s => $(s, this.root); this.q = q; this.body = q('.body'); this.logEl = q('.log'); this.runBtn = q('.run'); this.cap = q('.stepcap');
    this.R = new Uno({ serial: s => this.log(s), hint: (m, l) => this.hint(m, l) }); this.alive = true; this.m = {}; this.holds = {}; this.ser = ''; this.hints = [];
    this.tabs = kind === 'lesson' ? [['read', 'Read'], ['wire', 'Wire'], ['code', 'Code'], ['test', 'Challenge']] : kind === 'project' ? [['read', 'Plan'], ['wire', 'Wire'], ['code', 'Code'], ['test', 'Take it further']] : [['parts', 'Parts'], ['wire', 'Wire'], ['code', 'Code']];
    q('.tabs').innerHTML = this.tabs.map(([k, n]) => `<button role="tab" data-t="${k}">${n}</button>`).join('');
    q('.tabs').addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (t) this.tab(t.dataset.t); }); q('.tabs').addEventListener('keydown', e => { const i = this.tabs.findIndex(t => t[0] === this.t), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { this.tab(this.tabs[(i + d + this.tabs.length) % this.tabs.length][0]); $('[aria-selected=true]', q('.tabs')).focus(); } });
    this.src = store.get('code.' + this.key, null) ?? item.code; this.edHost = document.createElement('div'); this.ed = new Editor(this.edHost, this.src, v => { this.src = v; store.set('code.' + this.key, v === item.code ? null : v); this.err(null); });
    this.ed.ta.addEventListener('focus', () => { if (innerWidth < 821) this.root.classList.add('typing'); }); this.ed.ta.addEventListener('blur', () => setTimeout(() => this.root.classList.remove('typing'), 150));
    this.runBtn.addEventListener('click', () => this.R.running ? this.stop() : this.run()); q('.mute').addEventListener('change', e => audio.mute(!e.target.checked));
    $$('.cams button', this.root).forEach(b => b.addEventListener('click', () => { this.bench?.view(b.dataset.v); }));
    q('.outh').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('fold')) this.fold(!q('.out').classList.contains('shut')); else { this.fold(false); this.outTab(b.dataset.o); } });
    q('.send').addEventListener('submit', e => { e.preventDefault(); const i = $('input', e.target); if (this.R.running) { for (const c of i.value + '\n') this.R.rx.push(c.charCodeAt(0)); this.R.rxAt = this.R.t; } i.value = ''; });
    this.body.addEventListener('click', e => this.click(e)); this.build(item.parts); this.tab(this.tabs[0][0]);
    this.boot(); let last = performance.now(); const loop = n => { if (!this.alive) return; requestAnimationFrame(loop); const dt = Math.min(.06, (n - last) / 1000); last = n; if (!document.hidden) this.frame(dt, n); }; requestAnimationFrame(loop);
  }
  async boot() {
    try { const { Bench } = await import('./scene.js'); await document.fonts?.ready; if (!this.alive) return; this.bench = new Bench(this.q('.view')); this.bench.onReset = () => { if (this.R.running) this.run(); }; this.bench.load(this.lay, this.sims); if (this.step !== undefined && this.t === 'wire') this.bench.setStep(this.step); }
    catch (e) { console.warn(e); const p = document.createElement('p'); p.className = 'no3d'; p.textContent = 'This browser cannot show the 3D bench (it needs WebGL). The code, the controls and Serial below still work.'; this.q('.view').prepend(p); }
  }
  dispose() { this.alive = false; this.R.stop(); audio.play(null); this.bench?.dispose(); }
  build(parts) {
    this.stop(); this.lay = layout(parts); this.sims = makeSims(this.lay.parts); this.s = Object.fromEntries(this.sims.map(s => [s.id, s])); this.R.wire(this.sims); this.R.reset(); this.bench?.load(this.lay, this.sims); this.controls(); this.q('.snd').hidden = !this.sims.some(s => s.sound || s.type === 'relay');
  }

  /* ---- controls for buttons, sliders and so on ---- */
  controls() {
    const host = this.q('.uis'); host.innerHTML = ''; this.live = []; const many = {}; for (const s of this.sims) many[s.type] = (many[s.type] || 0) + 1;
    for (const s of this.sims) for (const u of s.part.d.ui || []) {
      const el = document.createElement('div'); el.className = 'ctl'; const nm = (many[s.type] > 1 ? s.part.title + ': ' : '') + (u.label || ''); const press = (b, dn, up) => { b.addEventListener('pointerdown', e => { b.setPointerCapture?.(e.pointerId); b.classList.add('dn'); dn(); this.touch(); }); const f = () => { b.classList.remove('dn'); up?.(); this.touch(); }; b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f); b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); b.classList.add('dn'); dn(); this.touch(); } }); b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') f(); }); };
      if (u.k === 'range') { el.innerHTML = `<label>${esc(nm)} <input type="range" min="${u.min}" max="${u.max}" value="${s.s[u.key]}"></label><output></output>`; const i = $('input', el), o = $('output', el); const show = () => { const v = Math.round(s.s[u.key]); if (+i.value !== v && document.activeElement !== i) i.value = v; const t = v + (u.unit === '%' ? '%' : ' ' + u.unit); if (o.textContent !== t) o.textContent = t; }; i.addEventListener('input', () => { s.s[u.key] = +i.value; show(); this.touch(); }); i.addEventListener('change', () => i.blur()); show(); this.live.push(show); }
      else if (u.k === 'hold') { el.innerHTML = `<button class="btn hold">${esc(nm)}</button>`; const b = el.firstChild; press(b, () => { s.s[u.key] = true; }, () => { s.s[u.key] = false; }); }
      else if (u.k === 'tap') { el.innerHTML = `<button class="btn hold">${esc(nm)}</button>`; press(el.firstChild, () => s[u.key]()); }
      else if (u.k === 'toggle') { el.innerHTML = `<button class="btn" aria-pressed="false">${esc(nm)}</button>`; const b = el.firstChild; b.addEventListener('click', () => { s.s[u.key] = !s.s[u.key]; this.touch(); }); this.live.push(() => { const t = s.s[u.key] ? 'Stand it up' : nm; if (b.textContent !== t) { b.textContent = t; b.setAttribute('aria-pressed', !!s.s[u.key]); } }); }
      else if (u.k === 'cards') { el.innerHTML = '<button class="btn" data-c="card">White card</button><button class="btn" data-c="fob">Blue tag</button>'; el.addEventListener('click', e => { const c = e.target.dataset.c; if (c) { s.card = s.card === c ? null : c; this.touch(); } }); this.live.push(() => $$('button', el).forEach(b => b.classList.toggle('main', s.card === b.dataset.c))); }
      else if (u.k === 'stick') { el.innerHTML = '<div class="stick" role="application" tabindex="0" aria-label="Joystick. Use the arrow keys."><i></i></div><button class="btn hold">Click</button>'; const [p, b] = el.children, k = p.firstChild; const mv = e => { const r = p.getBoundingClientRect(); s.s.x = Math.max(-1, Math.min(1, (e.clientX - r.left - 34) / 26)); s.s.y = Math.max(-1, Math.min(1, (e.clientY - r.top - 34) / 26)); this.touch(); }, z = () => { s.s.x = s.s.y = 0; this.touch(); }; let on = false; p.addEventListener('pointerdown', e => { on = true; p.setPointerCapture(e.pointerId); mv(e); }); p.addEventListener('pointermove', e => on && mv(e)); p.addEventListener('pointerup', () => { on = false; z(); }); p.addEventListener('pointercancel', () => { on = false; z(); }); p.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); [s.s.x, s.s.y] = d; } }); p.addEventListener('keyup', z); press(b, () => { s.s.down = true; }, () => { s.s.down = false; }); this.live.push(() => { k.style.transform = `translate(${s.s.x * 20}px,${s.s.y * 20}px)`; }); }
      else if (u.k === 'keypad') { el.innerHTML = `<details class="pop k"><summary class="btn">Keys</summary><div>${KEYS.map((r, i) => [...r].map((c, j) => `<button class="btn hold" data-k="${i},${j}">${c}</button>`).join('')).join('')}</div></details>`; $$('[data-k]', el).forEach(b => press(b, () => { s.down = b.dataset.k; }, () => { s.down = ''; })); }
      else if (u.k === 'remote') { el.innerHTML = `<details class="pop r"><summary class="btn">Remote</summary><div>${REMOTE.map(([n, c]) => `<button class="btn hold" data-r="${c}">${esc(n)}</button>`).join('')}</div></details>`; $$('[data-r]', el).forEach(b => press(b, () => { s.press(+b.dataset.r); s.rm?.flash(+b.dataset.r); })); }
      host.append(el);
    }
  }
  touch() { if (this.bench) this.bench.dirty = true; }

  /* ---- running ---- */
  run() {
    audio.wake(); this.err(null); this.hints = []; this.ser = ''; this.logEl.textContent = ''; this.m = {}; this.holds = {}; for (const s of this.sims) s.rises = 0;
    let p; try { p = compile(this.src); } catch (e) { if (e.line === undefined) { console.error(e); this.err({ line: 0, message: 'The simulator could not read this sketch.' }); } else this.err(e); this.stop(); return; }
    this.prog = p; for (const w of p.warnings) this.hint(w.msg, w.line); this.ed.mark('hi', []);
    try { this.R.start(p); } catch (e) { this.err(e); return; }
    this.R.slow = this.q('.slow').checked; this.nextStep = 0; if (this.t === 'wire') this.setStep(null); this.runBtn.textContent = 'Stop'; this.runBtn.classList.add('on'); if (/Serial\.print/.test(this.src)) this.fold(false); if (/Serial\.(read|parse|available)/.test(this.src)) this.q('.send').hidden = this.outK === 'vars';
  }
  stop() { this.R.stop(); audio.play(null); if (this.runBtn) { this.runBtn.textContent = 'Run'; this.runBtn.classList.remove('on'); this.ed?.running(0); } this.touch?.(); }
  frame(dt, now) {
    const R = this.R; if (R.running) {
      const slow = this.q('.slow').checked; if (slow !== R.slow) { R.slow = slow; if (!slow) this.ed.running(0); }
      try { if (!slow) R.advance(dt * 1e6); else if (now >= this.nextStep) { const r = R.advance(dt * 1e6); if (r === 'step') { this.nextStep = now + STEP_MS; this.ed.running(R.l); } } }
      catch (e) { if (e.line === undefined) console.error(e); this.err(e.line === undefined ? { line: R.l, message: 'The simulator tripped over this line. It may still work on a real board.' } : e); this.stop(); }
      if (now - (this.vt || 0) > 125) { this.vt = now; if (this.outK === 'vars') this.vars(); }
      const c = this.item.challenge?.check; if (c && !this.passed && R.running && c({ R, s: this.s, m: this.m, ser: this.ser, on: id => this.s[id].vis?.[0] > .6, hold: (k, v) => { if (!v) { delete this.holds[k]; return false; } this.holds[k] ??= R.t; return R.t - this.holds[k] > 5e5; } }) && this.src.trim() !== this.item.code.trim()) this.pass();
    }
    let snd = null; for (const s of this.sims) { s.frame?.(dt); if (R.running) { snd ||= s.sound?.(); if (s.type === 'relay' && s.clicks !== s.c0) { if (s.c0 !== undefined) audio.click(); s.c0 = s.clicks; } } } audio.play(snd);
    if (this.logDirty) { this.logDirty = false; const l = this.logEl, end = l.scrollHeight - l.scrollTop - l.clientHeight < 40; l.textContent = this.ser.slice(-6000); if (end) l.scrollTop = l.scrollHeight; }
    for (const f of this.live) f(); this.bench?.frame(dt, R);
  }
  log(s) { this.ser += s; if (this.ser.length > 24000) this.ser = this.ser.slice(-12000); this.logDirty = true; }
  hint(m, l) { this.hints.push([m, l]); this.msgs(); }
  err(e) { this.error = e; this.hints = []; this.ed.mark('bad', e?.line ? [e.line] : [], !!e); if (e) { this.tab('code'); this.ed.show(e.line); } this.msgs(); }
  msgs() { const h = $('.msgs', this.body); if (!h) return; h.innerHTML = (this.error ? `<p class="msg" role="alert">${this.error.line ? `<button data-line="${this.error.line}">Line ${this.error.line}</button>: ` : ''}${esc(this.error.message)}</p>` : '') + this.hints.slice(0, 4).map(([m, l]) => `<p class="msg tip2">${l ? `<button data-line="${l}">Line ${l}</button>: ` : ''}${esc(m)}</p>`).join(''); }
  fold(shut) { this.q('.out').classList.toggle('shut', shut); const f = this.q('.fold'); f.textContent = shut ? 'Open' : 'Close'; f.setAttribute('aria-expanded', !shut); }
  outTab(k) { this.outK = k; $$('.outh [data-o]', this.root).forEach(b => b.setAttribute('aria-selected', b.dataset.o === k)); this.logEl.hidden = k !== 'log'; this.q('.vars').hidden = k !== 'vars'; this.q('.send').hidden = k !== 'log' || !/Serial\.(read|parse|available)/.test(this.src); if (k === 'vars') this.vars(); }
  vars() {
    if (!this.prog) return; const G = this.R.G, show = (v, t) => t?.k === 'arr' ? '{' + v.slice(0, 16).map(x => show(x, t.of)).join(', ') + (v.length > 16 ? ', ...' : '') + '}' : t?.k === 'struct' ? '{' + Object.entries(v).map(([k, x]) => k + ': ' + (typeof x === 'object' ? '...' : x)).join(', ') + '}' : t === 'bool' ? (v ? 'true' : 'false') : t === 'char' ? (v ? `'${String.fromCharCode(v)}'` : '0') : t === 'float' ? v.toFixed(2) : t === 'String' || t === 'cstr' ? `"${v}"` : String(v);
    const rows = this.prog.globals.filter(g => g.t?.k !== 'obj' && g.name in G).sort((a, b) => a.const - b.const); this.q('.vars').innerHTML = rows.length ? `<table>${rows.map(g => `<tr><td>${esc(g.name)}</td><td>${g.const ? 'const ' : ''}${esc(nice(g.t))}</td><td>${esc(show(G[g.name], g.t))}</td></tr>`).join('')}</table>` : '<p>This sketch has no global variables. Create one above setup() to watch it here.</p>';
  }
  pass() { this.passed = true; this.done(true); if (this.t === 'test') this.draw(); else { this.cap.textContent = 'Challenge solved. Nice work.'; setTimeout(() => { if (this.alive && this.t !== 'wire') this.cap.textContent = ''; }, 5000); } }
  done(v) { const d = store.get('done', {}); if (v) d[this.key] = 1; else delete d[this.key]; store.set('done', d); }

  /* ---- tabs ---- */
  tab(k) { if (this.t === k && k !== 'parts') return; this.t = k; $$('.tabs button', this.root).forEach(b => { const on = b.dataset.t === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }); this.draw(); this.body.scrollTop = 0; if (k === 'wire') this.setStep(this.step ?? 0); else this.setStep(undefined); }
  draw() { this.body.replaceChildren(); this.body.insertAdjacentHTML('afterbegin', this['p_' + this.t]()); if (this.t === 'code') { $('.edhost', this.body).replaceWith(this.edHost); this.edHost.classList.add('edhost'); this.msgs(); } }
  p_read() {
    const i = this.item, P = this.kind === 'project'; return `<p class="make">${esc(i.make)}</p>${i.extra ? `<p>${esc(i.extra)}</p>` : ''}` +
      (P ? `<h2>The plan</h2><ul>${i.plan.map(p => `<li>${esc(p)}</li>`).join('')}</ul><h2>Do these lessons first</h2><ul>${i.needs.map(n => { const l = LESSONS.find(l => l.id === n); return `<li><a href="#lesson-${n}">${l.title}</a>, for ${esc(l.cpp.name.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()))}</li>`; }).join('')}</ul>`
        : `<h2>What it is</h2>${i.what.map(p => `<p>${esc(p)}</p>`).join('')}<h2>How it works</h2><p>${esc(i.how)}</p>`) +
      `<section class="idea"><h2>C++: ${esc(i.cpp.name)}</h2><p>${esc(i.cpp.text)}</p></section><div class="endnav"><button class="btn main" data-go="wire">Wire it up</button><button class="btn" data-go="code">Skip to the code</button></div>`;
  }
  p_wire() {
    const L = this.lay, n = {}; for (const p of L.parts) n[p.title] = (n[p.title] || 0) + 1; let w = 0; const r = {}; for (const s of L.steps) for (const i of s.items) if (i.k === 'wire') w++; else if (i.k === 'res') r[i.v] = (r[i.v] || 0) + 1;
    if (!L.steps.length) return '<p>Add a part first, and its wiring steps appear here.</p>';
    return `<p>Do each step on your own breadboard while you follow it in 3D. Drag to turn the view, pinch or scroll to zoom. Keep the USB unplugged while you wire.</p><h2>Take out of the box</h2><ul class="need"><li>Uno and breadboard</li>${Object.entries(n).map(([k, v]) => `<li><b>${v}</b> ${esc(k)}</li>`).join('')}${Object.entries(r).map(([k, v]) => `<li><b>${v}</b> ${k === '10k' ? '10k' : k} ohm resistor${v > 1 ? 's' : ''}</li>`).join('')}<li><b>${w}</b> jumper wire${w > 1 ? 's' : ''}</li></ul><ol class="steps">${L.steps.map((s, i) => `<li data-s="${i}"><button>${esc(s.text)}</button>${s.items[0].color ? `<i style="background:${s.items[0].color}"></i>` : '<span></span>'}</li>`).join('')}</ol><div class="stepnav"><button class="btn" data-d="-1">Back</button><button class="btn main" data-d="1">Next step</button><button class="btn" data-d="all">Show it finished</button></div>${this.item.trouble ? `<h2>If it does not work</h2><dl class="fix">${this.item.trouble.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}`;
  }
  p_code() {
    const i = this.item; return `${i.go ? `<p>${esc(i.go)}</p>` : ''}${i.lib ? `<p class="lib">Library for the real board: <b>${esc(i.lib)}</b>. <a href="#setup">How to install it</a></p>` : ''}<div class="msgs"></div><div class="edbar"><button class="btn sm" data-a="copy">Copy code</button><button class="btn sm" data-a="ino">Save .ino</button>${i.code ? '<button class="btn sm" data-a="reset">Put the original back</button>' : ''}</div><div class="edhost"></div>${i.walk ? `<h2>What each part does</h2><p>Tap a line to find it in the code.</p><ul class="walk">${i.walk.map(([a, b], n) => `<li><button data-w="${n}">${esc(a)}</button><p>${esc(b)}</p></li>`).join('')}</ul>` : ''}${this.kind !== 'lab' ? `<div class="endnav"><button class="btn main" data-go="test">${this.kind === 'lesson' ? 'Try the challenge' : 'Take it further'}</button></div>` : ''}`;
  }
  p_test() {
    const i = this.item; if (this.kind === 'project') { const n = PROJECTS[PROJECTS.indexOf(i) + 1]; return `<p>It works. Now make it yours.</p><ul>${i.next.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p>The <a href="#lab">Lab</a> lets you add more parts and write your own version.</p><div class="endnav">${this.dbtn()}${n ? `<a class="btn main" href="#project-${n.id}">Next: ${n.title}</a>` : '<a class="btn main" href="#lab">Open the Lab</a>'}</div>`; }
    const c = i.challenge, sol = c.sol.reduce((s, [a, b]) => s.replace(a, () => b), i.code), q = i.quiz, nx = LESSONS[this.n]; this.order ??= q.a.map((_, k) => (k + this.n) % q.a.length);
    return `<h2>Your turn</h2><p class="make">${esc(c.text)}</p><div class="chk${this.passed ? ' ok' : ''}"><i class="led${this.passed ? ' on' : ''}"></i><span>${this.passed ? 'Solved. The bench saw it happen.' : c.check ? 'Change the code and press Run. This light comes on when it works.' : 'Change the code, press Run and judge with your own eyes.'}</span></div><details class="more"><summary>Give me a hint</summary><p>${esc(c.hint)}</p></details><details class="more"><summary>Show one possible answer</summary><pre>${paint(sol)}</pre><button class="btn sm" data-a="sol">Put it in the editor</button></details>
    <h2>Check yourself</h2><p>${esc(q.q)}</p><div class="quiz">${this.order.map(k => `<button data-q="${k}"${this.ans !== undefined ? ' disabled' : ''} class="${this.ans !== undefined ? (k === q.ok ? 'y' : k === this.ans ? 'n' : '') : ''}">${esc(q.a[k])}</button>`).join('')}</div>${this.ans !== undefined ? `<p role="status"><b>${this.ans === q.ok ? 'Right.' : 'Not quite.'}</b> ${esc(q.why)}</p>` : ''}<div class="endnav">${this.dbtn()}${nx ? `<a class="btn main" href="#lesson-${nx.id}">Next: ${nx.title}</a>` : '<a class="btn main" href="#projects">On to the projects</a>'}</div>`;
  }
  dbtn() { const d = store.get('done', {})[this.key]; return `<button class="btn" data-a="done" aria-pressed="${!!d}"><i class="led${d ? ' on' : ''}"></i>${d ? 'Done' : 'Mark as done'}</button>`; }
  click(e) {
    const t = e.target.closest('button,li[data-s]'); if (!t) return; const d = t.dataset, L = this.lay;
    if (d.go) this.tab(d.go); else if (d.line) this.ed.show(+d.line); else if (d.d) { const last = L.steps.length - 1; this.setStep(d.d === 'all' ? null : this.step === null ? (d.d === '1' ? 0 : last) : this.step + +d.d > last ? null : Math.max(0, this.step + +d.d)); }
    else if (d.w) { const [s] = this.item.walk[d.w], k = this.src.indexOf(s); if (k < 0) return; const a = this.src.slice(0, k).split('\n').length; this.ed.mark('hi', [a], true); }
    else if (d.q) { this.ans = +d.q; this.draw(); } else if (d.a === 'copy') copy(this.src).then(ok => { t.textContent = ok ? 'Copied' : 'Select and copy by hand'; setTimeout(() => { t.textContent = 'Copy code'; }, 1600); });
    else if (d.a === 'ino') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([this.src], { type: 'text/plain' })); a.download = this.item.id.replace(/-/g, '_') + '.ino'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    else if (d.a === 'reset') this.setCode(this.item.code); else if (d.a === 'sol') { this.setCode(this.item.challenge.sol.reduce((s, [a, b]) => s.replace(a, () => b), this.item.code)); this.tab('code'); }
    else if (d.a === 'done') { this.done(!store.get('done', {})[this.key]); t.outerHTML = this.dbtn(); } else { const li = t.closest('li[data-s]'); if (li) this.setStep(+li.dataset.s); else this.extra?.(t); }
  }
  setCode(c) { this.stop(); this.src = c; this.ed.set(c); store.set('code.' + this.key, c === this.item.code ? null : c); this.err(null); }
  setStep(n) { // undefined: not wiring
    if (n !== undefined) { this.step = n; if (n !== null && this.R.running) this.stop(); } const s = n ?? null; if (this.bench && this.bench.step !== s) this.bench.setStep(s); this.cap.textContent = n !== undefined && n !== null ? this.lay.steps[n]?.text || '' : '';
    if (this.t === 'wire') { $$('.steps li', this.body).forEach((li, i) => { li.classList.toggle('now', i === s); li.classList.toggle('was', s !== null && i < s); if (i === s) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); }); const li = $('.now', this.body); if (li && s) { const r = li.getBoundingClientRect(), b = this.body.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom - 80) this.body.scrollBy({ top: r.top - b.top - b.height / 3, behavior: 'smooth' }); } const nb = $('[data-d="1"]', this.body); if (nb) nb.textContent = s === null ? 'Start again' : s === this.lay.steps.length - 1 ? 'Finish' : 'Next step'; }
  }
}

/* ---- the free lab ---- */
const START = `// Your own sketch. Add parts on the Parts tab, then write code here.

void setup() {

}

void loop() {

}`;
export class Lab extends Work {
  constructor(root) { const sv = store.get('lab', { parts: [{ type: 'led', pins: { A: 13 }, color: 'red' }, { type: 'button', pins: { A: 2 } }] }); super(root, { id: 'lab', title: 'Lab', parts: sv.parts, code: START }, 'lab'); this.item.code = null; this.body.addEventListener('change', e => this.change(e)); }
  get parts() { return this.lay.parts.map(p => ({ type: p.type, pins: p.d.fixed ? undefined : Object.fromEntries(Object.keys(p.pins).map(k => [k, p.pins[k]])), color: p.color })); }
  save(ps) { store.set('lab', { parts: ps }); this.step = undefined; this.build(ps); this.draw(); }
  clash() { const u = {}; for (const p of this.lay.parts) for (const [l, v] of Object.entries(p.pins)) (u[pinNum(v)] ??= []).push(`${p.title} ${l}`); return Object.entries(u).filter(([, v]) => v.length > 1); }
  p_parts() {
    const opts = (v) => [...Array(20).keys()].map(n => `<option value="${n}"${pinNum(v) === n ? ' selected' : ''}>${pinName(n)}${[3, 5, 6, 9, 10, 11].includes(n) ? ' ~' : ''}</option>`).join('');
    return `<p>Put any parts on the bench, choose their pins, and write your own code. The wiring steps are worked out for you.</p><div class="addp"><select id="add" aria-label="Part to add">${Object.values(PARTS).map(d => `<option value="${d.type}">${d.name}</option>`).join('')}</select><button class="btn main" data-l="add">Add part</button></div><div class="addp"><select id="from" aria-label="Lesson or project to start from"><option value="">Or start from a lesson or project</option>${LESSONS.map((l, i) => `<option value="lesson-${l.id}">Lesson ${i + 1}: ${l.title}</option>`).join('')}${PROJECTS.map(l => `<option value="project-${l.id}">Project: ${l.title}</option>`).join('')}</select></div><p class="labmsg msg" hidden></p>${this.clash().map(([p, v]) => `<p class="msg">Pin ${pinName(+p)} is used twice: ${v.map(esc).join(' and ')}. Give one of them another pin.</p>`).join('')}
    ${this.lay.parts.map((p, i) => `<div class="lp"><header><b>${esc(p.d.name)}</b><span class="row">${p.d.variants ? `<select data-c="${i}" aria-label="Colour">${p.d.variants.map(c => `<option${c === (p.color || 'red') ? ' selected' : ''}>${c}</option>`).join('')}</select>` : ''}<button class="btn sm" data-l="del" data-i="${i}" aria-label="Remove ${esc(p.title)}">Remove</button></span></header>${p.d.fixed ? '<p style="margin:0">Always on A4 (SDA) and A5 (SCL).</p>' : `<div class="pins">${Object.entries(p.pins).map(([l, v]) => `<label>${l} <select data-p="${i}" data-leg="${l}">${opts(v)}</select></label>`).join('')}</div>`}</div>`).join('') || '<p>The bench is empty. Add a part to begin.</p>'}<div class="endnav"><button class="btn main" data-go="wire">See the wiring</button><button class="btn" data-go="code">Write the code</button><button class="btn" data-l="clear">Clear the bench</button></div>`;
  }
  extra(t) {
    const k = t.dataset.l, ps = this.parts; if (k === 'del') { ps.splice(+t.dataset.i, 1); this.save(ps); } else if (k === 'clear') this.save([]);
    else if (k === 'add') { const type = $('#add', this.body).value, d = PARTS[type], m = $('.labmsg', this.body), no = s => { m.hidden = false; m.textContent = s; }; if (d.fixed && ps.some(p => p.type === type)) return no('One LCD is enough. A second one would need another address.'); const used = new Set(this.lay.parts.flatMap(p => Object.values(p.pins).map(pinNum))); const pins = {}; for (const [l, v] of Object.entries(d.legs)) { let n = pinNum(v); if (used.has(n) && !d.fixed) { const pool = n > 13 ? [14, 15, 16, 17, 18, 19] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]; n = pool.find(x => !used.has(x) && (n > 13 || ![3, 5, 6, 9, 10, 11].includes(n) || [3, 5, 6, 9, 10, 11].includes(x))) ?? pool.find(x => !used.has(x)); if (n === undefined) return no('The Uno has no free pin left for this part. Remove something first.'); } used.add(n); pins[l] = n; }
      const next = [...ps, { type, pins, color: d.variants?.[ps.filter(p => p.type === type).length % 5] }]; if (next.reduce((a, p) => a + (PARTS[p.type].mod ? 0 : PARTS[p.type].w), 3) > 62) return no('The breadboard is full.'); this.save(next); }
  }
  change(e) { const d = e.target.dataset, ps = this.parts; if (d.p !== undefined) { ps[d.p].pins[d.leg] = +e.target.value; this.save(ps); } else if (d.c !== undefined) { ps[d.c].color = e.target.value; this.save(ps); } else if (e.target.id === 'from' && e.target.value) { const [k, ...r] = e.target.value.split('-'), it = (k === 'lesson' ? LESSONS : PROJECTS).find(x => x.id === r.join('-')); this.setCode(it.code); this.save(it.parts.map(p => ({ type: p.type, pins: { ...PARTS[p.type].legs, ...p.pins }, color: p.color }))); } }
}
