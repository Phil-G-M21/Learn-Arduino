const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const KW = 'if|else|for|while|do|switch|case|default|break|continue|return|const|static|struct|enum|void|int|long|float|double|char|byte|bool|boolean|unsigned|String|true|false|sizeof|uint8_t|uint16_t|uint32_t|auto';
const AK = 'HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A[0-5]|HEX|BIN|DEC|MSBFIRST|LSBFIRST|DHT11|Serial|IrReceiver|SPI|Wire';
const RE = new RegExp(`(\\/\\/.*|\\/\\*[\\s\\S]*?(?:\\*\\/|$))|("(?:\\\\.|[^"\\\\\\n])*"?|'(?:\\\\.|[^'\\\\\\n])*'?|<[\\w.]+\\.hp?p?>)|(#\\s*\\w+)|\\b(0[xXbB][0-9a-fA-F]+|\\d+\\.?\\d*)\\b|\\b(${KW})\\b|\\b(${AK})\\b|\\b([A-Za-z_]\\w*)(?=\\s*\\()`, 'g');
const CLS = ['c-c', 'c-s', 'c-p', 'c-n', 'c-k', 'c-a', 'c-f'];
export function paint(src) {
  let out = '', i = 0;
  for (const m of src.matchAll(RE)) { out += esc(src.slice(i, m.index)); const k = m.slice(1).findIndex(x => x !== undefined); out += m[0].split('\n').map(p => `<span class="${CLS[k]}">${esc(p)}</span>`).join('\n'); i = m.index + m[0].length; }
  return out + esc(src.slice(i));
}
export class Editor {
  constructor(el, value, onChange) {
    el.classList.add('ed'); el.innerHTML = '<div class="in"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Sketch code" wrap="off"></textarea></div>';
    this.el = el; this.pre = el.querySelector('pre'); this.ta = el.querySelector('textarea'); this.marks = {}; this.onChange = onChange;
    this.ta.addEventListener('input', () => { this.marks = {}; this.draw(); onChange?.(this.value); });
    this.ta.addEventListener('keydown', e => {
      const t = this.ta, a = t.selectionStart, b = t.selectionEnd, v = t.value;
      if (e.key === 'Tab' && !this.free) { e.preventDefault(); this.ins(e.shiftKey ? '' : '  '); }
      else if (e.key === 'Escape') this.free = true; // lets keyboard users Tab out
      else if (e.key === 'Enter' && a === b) { e.preventDefault(); const ln = v.slice(v.lastIndexOf('\n', a - 1) + 1, a), ind = ln.match(/^\s*/)[0], open = /[{]\s*(\/\/.*)?$/.test(ln); if (open && v[a] === '}') { this.ins('\n' + ind + '  \n' + ind); t.selectionStart = t.selectionEnd = a + ind.length + 3; } else this.ins('\n' + ind + (open ? '  ' : '')); }
      else if (e.key === '}' && a === b) { const s = v.lastIndexOf('\n', a - 1) + 1; if (a - s >= 2 && /^\s+$/.test(v.slice(s, a))) { e.preventDefault(); t.setSelectionRange(a - 2, a); this.ins('}'); } }
      if (e.key !== 'Escape') this.free = false;
    });
    this.set(value);
  }
  ins(s) { if (!document.execCommand?.('insertText', false, s)) { this.ta.setRangeText(s, this.ta.selectionStart, this.ta.selectionEnd, 'end'); this.ta.dispatchEvent(new Event('input')); } }
  get value() { return this.ta.value; }
  set(v) { this.ta.value = v; this.marks = {}; this.draw(); }
  draw() { const m = this.marks; this.pre.innerHTML = paint(this.value).split('\n').map((l, i) => `<span class="ln${m[i + 1] ? ' ' + m[i + 1] : ''}" data-n="${i + 1}">${l || ' '}</span>`).join(''); this.runEl = null; }
  mark(kind, lines, show) { for (const k in this.marks) if (this.marks[k] === kind) delete this.marks[k]; for (const l of lines) this.marks[l] = kind; this.draw(); if (show && lines[0]) this.show(lines[0]); }
  show(n) { const l = this.pre.children[n - 1]; if (!l) return; const s = this.el.closest('.body'), r = l.getBoundingClientRect(), b = s.getBoundingClientRect(); if (r.top < b.top + 40 || r.bottom > b.bottom - 40) s.scrollBy({ top: r.top - b.top - b.height / 3 }); }
  running(n) { if (this.runN === n) return; this.runEl?.classList.remove('run'); this.runN = n; this.runEl = n ? this.pre.children[n - 1] : null; if (this.runEl) { this.runEl.classList.add('run'); this.show(n); } }
}
