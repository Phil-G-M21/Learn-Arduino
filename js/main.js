import { SITE } from './config.js'; import { $, $$, esc, store, bands } from './ui.js';
import { LESSONS } from './lessons.js'; import { PROJECTS } from './projects.js'; import { PARTS } from './parts.js';
import { Work, Lab } from './work.js'; import { cppPage, setupPage, ohmTool } from './pages.js';

const main = $('#main'), nav = $('#nav'), menu = $('.menu'); let view = null;
$$('[data-site]').forEach(e => { e.textContent = SITE.name; });
menu.addEventListener('click', () => { const o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });

const GROUPS = [['Light and sound', 0, 8], ['First sensors', 8, 12], ['Displays and motors', 12, 18], ['Modules', 18, 25], ['Switching and measuring', 25, 29]];
const done = () => store.get('done', {});
const lessonRow = (l, i, d) => `<li><a class="les" href="#lesson-${l.id}">${bands(i + 1)}<span><b>${l.title}</b><small>${esc(l.make)}</small></span><i class="led${d['lesson-' + l.id] ? ' on' : ''}" title="${d['lesson-' + l.id] ? 'Done' : 'Not done yet'}"></i></a></li>`;

function home() {
  const d = done(), nx = LESSONS.find(l => !d['lesson-' + l.id]) || LESSONS[0], began = Object.keys(d).length > 0;
  main.innerHTML = `<section class="hero"><div class="tray"></div><div class="say"><h1>The manual your Arduino kit came without</h1><p>Every part in the box, one lesson each. Wire it in 3D, run the code right here, then build it for real. You learn C++ on the way.</p><div class="row"><a class="btn main" href="#lesson-${nx.id}">${began ? 'Carry on: ' + nx.title : 'Start with lesson 1'}</a><a class="btn" href="#setup">Set up a real board</a></div></div><div class="tip" hidden></div></section>
  <section class="band dk" id="lessons"><h2>Lessons</h2><p class="lead"><span>Go in order if C++ is new to you, since each lesson adds one idea. The stripes are the real resistor colour code: lesson 22 is a 22 ohm resistor. The light comes on when you finish.</span></p>${GROUPS.map(([n, a, b]) => `<div class="grp"><h3>${n}</h3><ul class="list">${LESSONS.slice(a, b).map((l, i) => lessonRow(l, a + i, d)).join('')}</ul></div>`).join('')}</section>
  <section class="band" id="projects"><h2>Projects</h2><p class="lead"><span>Two or more parts working together. Each one lists the lessons it builds on.</span></p><ul class="prj">${PROJECTS.map(p => `<li><a href="#project-${p.id}"><b>${p.title}</b>${esc(p.make)}<small>${p.level}. Uses ${[...new Set(p.parts.map(x => PARTS[x.type].name))].map(n => /^(LED|LCD|DHT|LM|RGB|DS|SG|HC|IR|RFID|8x8|4x4|1-|4-)/.test(n) ? n : n[0].toLowerCase() + n.slice(1)).join(', ')}.</small></a></li>`).join('')}</ul></section>
  <section class="band dk"><div class="two"><div><h2>Lab</h2><p>An empty bench. Add any parts, pick the pins, and write whatever you like. It works out the wiring for you.</p><a class="btn" href="#lab">Open the Lab</a></div><div><h2>C++ notes</h2><p>Every idea from the lessons on one page, with a quick reference and the usual error messages in plain words.</p><a class="btn" href="#cpp">Read the notes</a></div></div></section>
  <footer><p>${SITE.name} by <a href="${SITE.byUrl}">${SITE.by}</a>. Free to use. Not connected to Arduino or any kit maker. The simulator covers what the lessons need, so always trust your real board over it.</p></footer>`;
  const host = $('.tray', main), tip = $('.tip', main); let dead = false, tray = null;
  import('./scene.js').then(async ({ Tray }) => {
    await document.fonts?.ready; if (dead) return; const seen = new Set(), items = [];
    LESSONS.forEach((l, i) => { if (!seen.has(l.part)) { seen.add(l.part); items.push({ type: l.part, id: 'lesson-' + l.id, name: PARTS[l.part].name, color: 'red', n: i + 1 }); } });
    items.push({ id: 'setup', to: 'ohms', name: 'Resistors', make: (T, k) => { const g = new T.Group(); for (let i = 0; i < 5; i++) { const r = k.resistor(i % 2 ? '10k' : '220', 7); r.position.set(-3.5, 0, i * 1.5); g.add(r); } return g; } },
      { id: 'setup', to: 'bread', name: 'Breadboard', make: (T, k) => k.breadboard(30) },
      { id: 'setup', to: 'bread', name: 'Jumper wires', make: (T, k) => { const g = new T.Group(); ['#d23b2f', '#23262a', '#e8b92e', '#3f9e5a', '#3a7bd0', '#e07a2f'].forEach((c, i) => { const a = i * 1.05; g.add(k.tube([[-4, .3 + i * .1, -3 + i], [-1, .5 + i * .12, -4.4 + a], [2.6, .6 + i * .1, -1.5 + i * .4], [.5, .7 + i * .1, 3 - i * .3], [-2.6, .5 + i * .1, 1 + i * .5], [4, .3, 3.4 - i * 1.1]], c, .3)); }); return g; } });
    try { tray = new Tray(host, items, { onPick: it => { if (it.uno) location.hash = 'setup'; else { pend = it.to; location.hash = it.id; } }, onHover: (it, e) => { tip.hidden = !it; if (it) { const b = host.getBoundingClientRect(); tip.textContent = it.n ? `Lesson ${it.n}: ${it.name}` : it.name; tip.style.left = Math.max(90, Math.min(b.width - 90, e.clientX - b.left)) + 'px'; tip.style.top = Math.max(60, e.clientY - b.top) + host.offsetTop + 'px'; } } }); window.__tray = tray; } catch (e) { console.warn(e); host.remove(); $('.hero', main).style.cssText = 'height:auto;min-height:420px'; }
  });
  return { dispose() { dead = true; tray?.dispose(); } };
}
let pend = null;
function doc(html) { main.innerHTML = html; const go = id => { const t = document.getElementById(id); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 70 }); }; main.firstElementChild.addEventListener('click', e => { const a = e.target.closest('[data-to]'); if (a) { e.preventDefault(); go(a.dataset.to); } }); const o = $('#ohm', main); if (o) ohmTool(o); if (pend) { const p = pend; pend = null; requestAnimationFrame(() => go(p)); } return { dispose() {} }; }

let cur = null;
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home', sec = ['home', 'lessons', 'projects'].includes(h); nav.classList.remove('open'); menu.setAttribute('aria-expanded', false);
  if (!(sec && cur === 'home')) {
    view?.dispose(); view = null; window.scrollTo(0, 0); let m; document.body.style.overflow = '';
    const it = (m = h.match(/^lesson-(.+)/)) ? LESSONS.find(l => l.id === m[1]) : (m = h.match(/^project-(.+)/)) ? PROJECTS.find(p => p.id === m[1]) : null;
    if (it) { view = new Work(main, it, h.split('-')[0]); cur = h; } else if (h === 'lab') { view = new Lab(main); cur = h; } else if (h === 'cpp') { view = doc(cppPage()); cur = h; } else if (h === 'setup') { view = doc(setupPage()); cur = h; } else { view = home(); cur = 'home'; }
    document.title = (it?.title || { lab: 'Lab', cpp: 'C++ notes', setup: 'Real board' }[h] || 'Arduino Uno R3 starter kit guide') + ' | ' + SITE.name; main.focus({ preventScroll: true });
  }
  if (sec) { if (h === 'home') window.scrollTo(0, 0); else $('#' + h)?.scrollIntoView(); }
  $$('a', nav).forEach(a => { const t = a.hash.slice(1), on = t === h || (t === 'lessons' && h.startsWith('lesson-')) || (t === 'projects' && h.startsWith('project-')); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
}
addEventListener('hashchange', route); route(); window.__view = () => view;
