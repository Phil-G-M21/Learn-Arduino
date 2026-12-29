// A small Arduino C++ compiler that runs in the browser.
// It reads the sketch, checks types the way the Uno does (16-bit int, integer division,
// overflow) and turns it into a JavaScript generator the simulator can pause and resume.
import { LIB, CONSTS, FUNCS } from './arduino.js';

export class CppError extends Error {
  constructor(line, msg) { super(msg); this.line = line; }
}
const fail = (line, msg) => { throw new CppError(line, msg); };

/* ---------- words ---------- */
const PUNCT = ['<<=', '>>=', '...', '::', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||',
  '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^='];
const ESC = { n: 10, t: 9, r: 13, 0: 0, '\\': 92, "'": 39, '"': 34 };

export function lex(src) {
  const out = [], includes = [], macros = {};
  let i = 0, line = 1;
  const push = (k, v, extra) => out.push({ k, v, line, ...extra });
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const start = line; i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; }
      if (i >= src.length) fail(start, 'This comment starts with /* but never ends with */');
      i += 2; continue;
    }
    if (c === '#') {
      let j = i; while (j < src.length && src[j] !== '\n') j++;
      const t = src.slice(i, j).replace(/\/\/.*$/, '').trim(); let m;
      if ((m = t.match(/^#\s*include\s*[<"]([^>"]+)[>"]/))) includes.push({ name: m[1], line });
      else if ((m = t.match(/^#\s*define\s+(\w+)(\()?\s*(.*)$/))) {
        if (m[2]) fail(line, '#define with brackets (a function macro) is not in this simulator. Write a normal function.');
        if (/;\s*$/.test(m[3])) fail(line, 'Take the ; off the end of this #define. It gets pasted into your code as is.');
        if (/^=/.test(m[3])) fail(line, '#define does not use an = sign. Write: #define ' + m[1] + ' value');
        const l = line; macros[m[1]] = lex(m[3]).tokens.slice(0, -1).map(x => ({ ...x, line: l }));
      } else if (!/^#\s*(pragma|if|ifdef|ifndef|endif|else)/.test(t)) fail(line, 'I do not understand this # line. Did you mean #include or #define?');
      i = j; continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let m = src.slice(i).match(/^(0[xX][0-9a-fA-F]+|0[bB][01]+|(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)([uUlLfF]*)/);
      const raw = m[1], suf = m[4].toLowerCase(); i += m[0].length;
      if (/[A-Za-z_]/.test(src[i] || '')) fail(line, 'A name cannot start with a number: "' + m[0] + src.slice(i).match(/^\w*/)[0] + '"');
      const hexbin = /^0[xXbB]/.test(raw);
      if (!hexbin && (/[.eE]/.test(raw) || suf.includes('f'))) push('num', parseFloat(raw), { t: 'float' });
      else {
        const v = hexbin ? Number(raw) : (/^0\d/.test(raw) ? parseInt(raw, 8) : parseInt(raw, 10));
        let t = v <= 32767 ? 'int' : v <= 65535 && hexbin ? 'uint' : v <= 2147483647 ? 'long' : 'ulong';
        if (suf.includes('l')) t = 'long';
        if (suf.includes('u')) t = t === 'long' ? 'ulong' : v > 65535 ? 'ulong' : 'uint';
        push('num', v, { t });
      }
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const w = src.slice(i).match(/^\w+/)[0]; i += w.length;
      if (/^B[01]{1,8}$/.test(w)) { push('num', parseInt(w.slice(1), 2), { t: 'int' }); continue; }
      if (macros[w]) { for (const t of macros[w]) out.push({ ...t, line }); continue; }
      push('id', w); continue;
    }
    if (c === '"' || c === "'") {
      let s = '', j = i + 1;
      while (j < src.length && src[j] !== c) {
        if (src[j] === '\n') fail(line, c === '"' ? 'This text is missing its closing " mark' : "This character is missing its closing ' mark");
        if (src[j] === '\\') {
          j++;
          if (src[j] === 'x') { const h = src.slice(j + 1).match(/^[0-9a-fA-F]{1,2}/)[0]; s += String.fromCharCode(parseInt(h, 16)); j += h.length + 1; continue; }
          s += String.fromCharCode(ESC[src[j]] ?? src.charCodeAt(j)); j++;
        } else s += src[j++];
      }
      if (j >= src.length) fail(line, 'This text never closes. Add the missing ' + c);
      i = j + 1;
      if (c === "'") {
        if (s.length !== 1) fail(line, "Single quotes hold exactly one character. For text use double quotes: \"" + s + '"');
        push('num', s.charCodeAt(0), { t: 'char' });
      } else push('str', s);
      continue;
    }
    if ('\u201c\u201d\u2018\u2019'.includes(c)) fail(line, 'These are curly quotes, copied from a document. Retype them as plain " or \'');
    const p = PUNCT.find(p => src.startsWith(p, i)) || c;
    if (!/^[-+*/%=<>!&|^~?:;,.(){}\[\]]/.test(p)) fail(line, 'Unexpected character: ' + c);
    push('p', p); i += p.length;
  }
  push('eof', 'end of the sketch');
  return { tokens: out, includes };
}

/* ---------- types ---------- */
const INT = { bool: [1, 0, 0], char: [8, 1, 1], int8: [8, 1, 1], byte: [8, 0, 1], int: [16, 1, 2], uint: [16, 0, 3], long: [32, 1, 4], ulong: [32, 0, 5] };
const isInt = t => typeof t === 'string' && t in INT;
const isNum = t => isInt(t) || t === 'float';
const isStr = t => t === 'String' || t === 'cstr';
const isCharArr = t => t?.k === 'arr' && t.of === 'char';
const NICE = { cstr: 'text', byte: 'byte', uint: 'unsigned int', ulong: 'unsigned long', int8: 'int8_t' };
const nice = t => typeof t === 'string' ? (NICE[t] || t) : t.k === 'arr' ? 'array of ' + nice(t.of) : t.name;
const SIZE = { bool: 1, char: 1, int8: 1, byte: 1, int: 2, uint: 2, long: 4, ulong: 4, float: 4, String: 6, cstr: 2 };
const BASIC = {
  void: 'void', bool: 'bool', boolean: 'bool', char: 'char', byte: 'byte', int: 'int', word: 'uint', long: 'long', short: 'int', float: 'float', double: 'float',
  String: 'String', int8_t: 'int8', uint8_t: 'byte', int16_t: 'int', uint16_t: 'uint', int32_t: 'long', uint32_t: 'ulong', size_t: 'uint', auto: 'auto',
};
const wrap = (js, t) => ({
  bool: `(${js}?1:0)`, char: `((${js})<<24>>24)`, int8: `((${js})<<24>>24)`, byte: `((${js})&255)`, int: `((${js})<<16>>16)`, uint: `((${js})&65535)`,
  long: `((${js})|0)`, ulong: `((${js})>>>0)`, float: `Math.fround(${js})`,
})[t];
const common = (a, b) => {
  if (a === 'float' || b === 'float') return 'float';
  const ra = Math.max(2, INT[a][2]), rb = Math.max(2, INT[b][2]);
  return ['int', 'int', 'int', 'uint', 'long', 'ulong'][Math.max(ra, rb)];
};

/* ---------- grammar ---------- */
const PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);

function parse(tokens, known) {
  let p = 0;
  const structs = {}, enums = {};
  const cur = () => tokens[p], at = (v, o = 0) => { const t = tokens[p + o]; return t && t.k === 'p' && t.v === v; };
  const isId = (v, o = 0) => { const t = tokens[p + o]; return t?.k === 'id' && (v === undefined || t.v === v); };
  const next = () => tokens[p++];
  const prevLine = () => tokens[Math.max(0, p - 1)].line;
  const want = (v, why) => {
    if (at(v)) return next();
    if (v === ';') fail(prevLine(), 'Missing ; at the end of this line');
    if (cur().k === 'eof' && v === '}') fail(prevLine(), 'A { was opened but never closed. Count your curly brackets.');
    fail(v === ')' || v === ']' ? prevLine() : cur().line, why || `Expected ${v} but found ${cur().v}`);
  };
  const typeName = t => t?.k === 'id' && (t.v in BASIC || t.v in structs || t.v in enums || t.v in known || ['const', 'constexpr', 'static', 'unsigned', 'signed', 'volatile', 'struct'].includes(t.v));
  const startsType = () => {
    if (!typeName(cur())) return false;
    const v = cur().v;
    if (v in known && at('::', 1)) return isId(undefined, 3);
    if ((v in known || v in structs || v in BASIC) && at('(', 1)) return false;
    if ((v in known) && at('.', 1)) return false;
    return true;
  };

  function type() {
    const f = { const: false, static: false, line: cur().line };
    let uns = null, base = null;
    for (;;) {
      const t = cur();
      if (t.k !== 'id') break;
      if (t.v === 'const' || t.v === 'constexpr') { f.const = true; next(); } else if (t.v === 'static') { f.static = true; next(); }
      else if (t.v === 'volatile' || t.v === 'struct') next();
      else if (t.v === 'unsigned') { uns = true; next(); } else if (t.v === 'signed') { uns = false; next(); }
      else if (base === null && t.v in BASIC) { base = BASIC[t.v]; next(); }
      else if (base === 'long' && (t.v === 'long' || t.v === 'int')) next();
      else if (base === null && uns === null && (t.v in structs)) { base = { k: 'struct', name: t.v }; next(); }
      else if (base === null && uns === null && (t.v in enums)) { base = 'int'; next(); }
      else if (base === null && uns === null && (t.v in known)) {
        next();
        if (at('::')) { next(); const m = next().v; base = known[t.v].types?.[m] || fail(t.line, `${t.v} has no type called ${m}`); }
        else base = { k: 'obj', name: t.v };
      } else break;
    }
    if (uns !== null) base = uns ? ({ char: 'byte', long: 'ulong' })[base] || 'uint' : base || 'int';
    if (base === null) fail(cur().line, 'Expected a type such as int, before ' + cur().v);
    f.t = base; return f;
  }
  function pointer(f) {
    if (at('*')) {
      next(); if (isId('const')) next();
      if (f.t === 'char') f.t = 'cstr'; else if (f.t?.k !== 'obj') fail(prevLine(), 'Pointers (*) are not in this simulator, except const char* for text. Use an array or a normal variable.');
    }
    if (at('&')) { next(); f.ref = true; }
  }
  const dims = () => { const d = []; while (at('[')) { next(); d.push(at(']') ? null : expr()); want(']'); } return d; };

  function initList() {
    const n = { n: 'list', line: next().line, items: [], names: [] };
    while (!at('}')) {
      if (at('.')) { next(); n.names.push(next().v); want('='); } else n.names.push(null);
      n.items.push(at('{') ? initList() : assign());
      if (!at('}')) want(',', 'Separate the values in a list with commas');
    }
    next(); return n;
  }
  function declRest(f, name, line) {
    const out = [];
    for (;;) {
      const d = { n: 'var', line, name, t: f.t, const: f.const, static: f.static, ref: f.ref, dims: dims(), init: null, args: null };
      if (at('=')) { next(); d.init = at('{') ? initList() : assign(); }
      else if (at('{')) d.init = initList();
      else if (at('(')) { next(); d.args = args(); }
      out.push(d);
      if (!at(',')) break;
      next(); const g = { ...f }; pointer(g); line = cur().line;
      if (!isId()) fail(cur().line, 'Expected a variable name after the comma'); name = next().v;
    }
    want(';');
    return out.length === 1 ? out[0] : { n: 'vars', line, list: out };
  }
  function decl() {
    const f = type(); pointer(f);
    if (!isId()) fail(cur().line, `Expected a name after ${nice(f.t)}, but found ${cur().v}`);
    const t = next();
    if (at('(') && (f.t === 'void' || at(')', 1) || at('{', 2))) fail(t.line, `${t.v}() starts here, but the function above it was never closed. Add the missing } before this line.`);
    return declRest(f, t.v, t.line);
  }
  const args = () => { const a = []; while (!at(')')) { a.push(assign()); if (!at(')')) want(',', at(';') ? 'Missing ) before the ;' : `Expected , or ) but found ${cur().v}`); } next(); return a; };

  function expr() { let e = assign(); while (at(',')) { const l = next().line; e = { n: 'comma', line: l, a: e, b: assign() }; } return e; }
  function assign() {
    const l = tern();
    if (cur().k === 'p' && ASSIGN.has(cur().v)) { const o = next(); return { n: 'assign', op: o.v, line: o.line, l, r: assign() }; }
    return l;
  }
  function tern() {
    const c = bin(0);
    if (at('?')) { const l = next().line; const a = assign(); want(':'); return { n: 'tern', line: l, c, a, b: assign() }; }
    return c;
  }
  function bin(min) {
    let l = unary();
    for (;;) {
      const t = cur(), pr = t.k === 'p' && PREC[t.v];
      if (!pr || pr <= min) return l;
      next();
      if (t.v === '<' && at('=')) fail(t.line, 'Write <= with no space');
      if (t.v === '==' && at('=')) fail(t.line, 'That is three = signs. Compare with ==');
      l = { n: 'bin', op: t.v, line: t.line, l, r: bin(pr) };
    }
  }
  function unary() {
    const t = cur();
    if (t.k === 'p') {
      if (['!', '-', '+', '~', '&', '*'].includes(t.v)) { next(); return { n: 'un', op: t.v, line: t.line, e: unary() }; }
      if (t.v === '++' || t.v === '--') { next(); return { n: 'inc', op: t.v, pre: true, line: t.line, e: unary() }; }
      if (t.v === '(' && typeName(tokens[p + 1]) && !(tokens[p + 1].v in known)) {
        const save = p; next(); const f = type(); pointer(f);
        if (at(')')) { next(); return { n: 'cast', line: t.line, t: f.t, e: unary() }; }
        p = save;
      }
    }
    if (isId('sizeof')) { next(); want('('); const n = startsType() ? { n: 'sizet', line: t.line, t: type().t } : { n: 'sizeof', line: t.line, e: expr() }; want(')'); return n; }
    return postfix();
  }
  function postfix() {
    let e = primary();
    for (;;) {
      const t = cur();
      if (at('(')) { next(); e = { n: 'call', line: t.line, f: e, a: args() }; }
      else if (at('[')) { next(); e = { n: 'idx', line: t.line, e, i: expr() }; want(']'); }
      else if (at('.')) { next(); if (!isId()) fail(t.line, 'Expected a name after the dot'); e = { n: 'mem', line: t.line, e, name: next().v }; }
      else if (at('->')) fail(t.line, 'Use a dot here. Pointers (->) are not in this simulator.');
      else if (at('++') || at('--')) { next(); e = { n: 'inc', op: t.v, pre: false, line: t.line, e }; }
      else return e;
    }
  }
  function primary() {
    const t = next();
    if (t.k === 'num') return { n: 'num', line: t.line, v: t.v, t: t.t };
    if (t.k === 'str') { let v = t.v; while (cur().k === 'str') v += next().v; return { n: 'str', line: t.line, v }; }
    if (t.k === 'id') {
      if (at('::')) { next(); return { n: 'scoped', line: t.line, c: t.v, name: next().v }; }
      if ((t.v in BASIC) && at('(')) { next(); const a = args(); return { n: 'conv', line: t.line, t: BASIC[t.v], a }; }
      return { n: 'id', line: t.line, v: t.v };
    }
    if (t.v === '(') { const e = expr(); want(')'); return e; }
    if (t.v === '{') { p--; return initList(); }
    if (t.v === ')' ) fail(t.line, 'There is a ) here with nothing before it, or something is missing just before it');
    fail(t.k === 'eof' ? prevLine() : t.line, t.v === ';' ? 'Something is missing before the ;' : `Did not expect ${t.v} here`);
  }

  function block() { const l = want('{').line, b = []; while (!at('}')) { if (cur().k === 'eof') want('}'); b.push(stmt()); } const end = next().line; return { n: 'block', line: l, end, b }; }
  const cond = w => { want('(', `${w} needs its condition in round brackets`); const e = expr(); want(')'); return e; };
  function body(w) {
    if (at(';') && w !== 'while') fail(cur().line, `Remove this ; after the ${w}. It ends the ${w} early, so the lines below always run.`);
    return stmt();
  }
  function stmt() {
    const t = cur();
    if (at('{')) return block();
    if (at(';')) { next(); return { n: 'empty', line: t.line }; }
    if (t.k === 'id') switch (t.v) {
      case 'if': { next(); const c = cond('if'), a = body('if'); let b = null; if (isId('else')) { next(); b = body('else'); } return { n: 'if', line: t.line, c, a, b }; }
      case 'else': fail(t.line, 'This else has no matching if. Check the curly brackets just above it.'); break;
      case 'while': { next(); const c = cond('while'); return { n: 'while', line: t.line, c, b: body('while') }; }
      case 'do': { next(); const b = stmt(); if (!isId('while')) fail(cur().line, 'do needs a while (...) at the end'); next(); const c = cond('while'); want(';'); return { n: 'do', line: t.line, c, b }; }
      case 'for': {
        next(); want('('); let i = null, c = null, s = null;
        if (startsType()) {
          const save = p, f = type(); pointer(f); const nm = next();
          if (at(':')) { next(); const e = expr(); want(')'); return { n: 'each', line: t.line, t: f.t, name: nm.v, e, b: body('for') }; }
          p = save; i = decl();
        } else if (at(';')) next(); else { i = { n: 'expr', line: cur().line, e: expr() }; want(';'); }
        if (!at(';')) c = expr();
        if (!at(';')) fail(t.line, 'A for loop needs two ; inside its brackets: for (start; condition; step)'); next();
        if (!at(')')) s = expr(); want(')');
        return { n: 'for', line: t.line, i, c, s, b: body('for') };
      }
      case 'switch': {
        next(); const e = cond('switch'); want('{'); const cs = [];
        while (!at('}')) {
          const l = cur().line;
          if (isId('case')) { next(); const v = tern(); want(':', 'A case ends with a colon :'); cs.push({ v, line: l, b: [] }); }
          else if (isId('default')) { next(); want(':', 'default ends with a colon :'); cs.push({ v: null, line: l, b: [] }); }
          else if (!cs.length) fail(l, 'Expected case inside the switch'); else cs[cs.length - 1].b.push(stmt());
        }
        next(); return { n: 'switch', line: t.line, e, cs };
      }
      case 'return': { next(); const e = at(';') ? null : expr(); want(';'); return { n: 'return', line: t.line, e }; }
      case 'break': case 'continue': next(); want(';'); return { n: t.v, line: t.line };
    }
    if (startsType()) return decl();
    if (t.k === 'id' && isId(undefined, 1) ) {
      const lib = Object.entries(LIB).find(([k]) => k === t.v);
      fail(t.line, lib ? `${t.v} needs its library. Add #include <${lib[1].inc}> at the top.` : `"${t.v}" is not a type I know. Check the spelling, or a missing operator between ${t.v} and ${tokens[p + 1].v}.`);
    }
    const e = expr(); want(';'); return { n: 'expr', line: t.line, e };
  }

  const top = [];
  while (cur().k !== 'eof') {
    const t = cur();
    if (at(';')) { next(); continue; }
    if (at('}')) fail(t.line, 'There is one } too many. A block above was closed twice.');
    if (isId('struct') && at('{', 2)) {
      next(); const name = next().v; want('{'); const fields = [];
      structs[name] = { fields };
      while (!at('}')) { const d = decl(); for (const v of d.list || [d]) fields.push(v); }
      next(); want(';'); continue;
    }
    if (isId('enum')) {
      next(); if (isId('class')) fail(t.line, 'enum class is not in this simulator. Use a plain enum.');
      const name = isId() ? next().v : null; want('{'); let v = 0; const items = {};
      while (!at('}')) { const id = next().v; if (at('=')) { next(); const e = tern(); v = e.v; } items[id] = v++; if (at(',')) next(); }
      next(); want(';'); if (name) enums[name] = 1; top.push({ n: 'enum', line: t.line, items }); continue;
    }
    if (isId('class') || isId('template') || isId('typedef')) fail(t.line, `${t.v} is not in this simulator yet. A struct will do for the lessons here.`);
    if (!typeName(t)) {
      if (t.k === 'id' && t.v in LIB) fail(t.line, `${t.v} needs its library. Add #include <${LIB[t.v].inc}> at the top.`);
      if (t.k === 'id' && isId(undefined, 1)) fail(t.line, `"${t.v}" is not a type I know. Check the spelling (C++ cares about capitals).`);
      fail(t.line, t.k === 'id' ? `"${t.v}" sits outside every function. Move this line into setup() or loop(), or check for an extra } above.` : `Did not expect ${t.v} here, outside every function`);
    }
    const f = type(); pointer(f);
    if (!isId()) fail(cur().line, `Expected a name after ${nice(f.t)}`);
    const nm = next();
    const fnLike = at('(') && (at(')', 1) || typeName(tokens[p + 1]) || isId('void', 1));
    if (fnLike) {
      next(); const params = [];
      if (isId('void') && at(')', 1)) next();
      while (!at(')')) {
        const g = type(); pointer(g); const l = cur().line, name = isId() ? next().v : '_' + params.length; let d = 0;
        while (at('[')) { next(); if (!at(']')) expr(); want(']'); d++; }
        for (; d; d--) g.t = { k: 'arr', of: g.t };
        if (g.ref && isNum(g.t) ) fail(l, 'Passing a number by reference (&) is not in this simulator. Return the new value from the function.');
        params.push({ name, t: g.t, const: g.const }); if (!at(')')) want(',');
      }
      next();
      if (at(';')) { next(); top.push({ n: 'proto', line: nm.line, name: nm.v, t: f.t, params }); continue; }
      if (!at('{')) fail(cur().line, `Expected { to start the body of ${nm.v}()`);
      top.push({ n: 'fn', line: nm.line, name: nm.v, t: f.t, params, b: block() });
    } else top.push(declRest(f, nm.v, nm.line));
  }
  return { top, structs };
}

/* ---------- code generation ---------- */
export function compile(src) {
  const { tokens, includes } = lex(src);
  const known = {};
  const incs = new Set(includes.map(i => i.name));
  for (const { name, line } of includes) {
    if (!Object.values(LIB).some(l => l.inc === name || l.alt?.includes(name)) && !['Arduino.h', 'Wire.h', 'SPI.h', 'math.h', 'string.h'].includes(name))
      fail(line, `The library ${name} is not in this simulator. It may still work on your real board.`);
  }
  for (const [k, l] of Object.entries(LIB)) if (!l.inc || incs.has(l.inc) || l.alt?.some(a => incs.has(a))) known[k] = l;
  const { top, structs } = parse(tokens, known);
  const warnings = [], fns = {}, globals = [];
  let scopes = [new Map()], fn = null, tmp = 0, loopDepth = 0;
  const consts = { ...CONSTS };
  const find = n => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(n)) return scopes[i].get(n); };
  const T = () => { const n = '$' + (++tmp); fn.temps.add(n); return n; };

  const structOf = t => t.fields || structs[t.name].fields;
  function zero(t) {
    if (isNum(t)) return '0'; if (isStr(t)) return '""';
    if (t.k === 'struct') return `{${structOf(t).map(f => `${f.name}:${f.dims?.length ? arrInit(f) : f.init ? conv(gen(f.init), f.t, f.line) : zero(f.t)}`).join(',')}}`;
    return 'null';
  }
  const arrInit = d => `R.arr([${d.dims.map(x => conv(gen(x), 'long')).join(',')}],()=>(${zero(d.t)}),null)`;

  function text(e, line, extra) { // any value to a JS string, the way print() shows it
    if (isStr(e.t)) return e.js;
    if (isCharArr(e.t)) return `R.cstr(${e.js})`;
    if (isNum(e.t)) return `R.fmt(${e.js},"${e.t}"${extra ? ',' + extra : ''})`;
    if (e.t === 'void') fail(line, 'This function gives nothing back, so there is nothing to print or join');
    fail(line, `Cannot turn ${nice(e.t)} into text. Pick one value from it.`);
  }
  function conv(e, to, line = e.line) {
    if (e.t === to || to === 'any') return e.js;
    if (e.t === 'void') fail(line, 'This function returns nothing (void), so it cannot be used as a value');
    if (isNum(to)) {
      if (!isNum(e.t)) fail(line, isStr(e.t) ? `This is text, but a ${nice(to)} is needed here${e.t === 'String' ? '. Use .toInt() or .toFloat()' : ''}` : `Cannot use ${nice(e.t)} as a ${nice(to)}`);
      if (to === 'bool') return `(${e.js}?1:0)`;
      if (to === 'float') return isInt(e.t) && INT[e.t][0] < 32 ? e.js : `Math.fround(${e.js})`;
      if (e.t === 'float') return wrap(`Math.trunc(${e.js})`, to);
      const [fb, fs] = INT[e.t], [tb, ts] = INT[to];
      if (tb > fb && (ts || !fs)) return e.js;
      if (e.lit !== undefined && tb > 1) { const max = 2 ** (tb - ts), min = ts ? -(2 ** (tb - 1)) : 0; if (e.lit < max && e.lit >= min) return e.js; }
      return wrap(e.js, to);
    }
    if (to === 'String') { if (isStr(e.t) || isCharArr(e.t) || isNum(e.t)) return text(e, line); }
    if (to === 'cstr') { if (e.t === 'String') return e.js; if (isCharArr(e.t)) return `R.cstr(${e.js})`; if (e.t === 'char') fail(line, "This is one character in single quotes, but text in double quotes is needed"); }
    if (to?.k === 'arr' && e.t?.k === 'arr') { const a = to.of, b = e.t.of; if (nice(a) === nice(b) || (isInt(a) && isInt(b) && SIZE[a] === SIZE[b])) return e.js; }
    if (to?.k === 'arr' && to.of === 'char' && isStr(e.t)) return `R.chars(${e.js})`;
    if (to?.k && e.t?.k === to.k && to.name === e.t.name) return to.k === 'struct' ? `{...${e.js}}` : e.js;
    fail(line, `Cannot use ${nice(e.t)} where ${nice(to)} is needed`);
  }
  const truthy = (n) => {
    if (n.n === 'assign' && n.op === '=') warnings.push({ line: n.line, msg: 'A single = stores a value. To compare, use ==' });
    const e = gen(n); if (!isNum(e.t)) { if (e.t?.k === 'obj') return '1'; fail(n.line, `A condition must be a number or true/false, not ${nice(e.t)}`); } return e.js;
  };

  function listInit(t, dimsN, node, line) {
    if (dimsN > 0) {
      if (node.n === 'str') return `R.chars(${JSON.stringify(node.v)})`;
      if (node.n !== 'list') fail(line, 'An array needs its values in curly brackets: {1, 2, 3}');
      return `[${node.items.map(x => listInit(t, dimsN - 1, x, x.line)).join(',')}]`;
    }
    if (node.n === 'list' && t.k === 'struct') {
      const fs = structOf(t); let i = 0;
      if (node.items.length > fs.length) fail(line, `${t.name} has ${fs.length} fields but you gave ${node.items.length} values`);
      const set = node.items.map((x, j) => { const f = node.names[j] ? fs.find(f => f.name === node.names[j]) || fail(line, `${t.name} has no field ${node.names[j]}`) : fs[i]; i = fs.indexOf(f) + 1; return `${f.name}:${listInit(f.t, f.dims?.length || 0, x, x.line)}`; });
      return `{...${zero(t)},${set.join(',')}}`;
    }
    if (node.n === 'list') { if (node.items.length === 1) return listInit(t, 0, node.items[0], line); if (!node.items.length) return zero(t); fail(line, 'One variable takes one value, but this is a list'); }
    return conv(gen(node), t, line);
  }
  function construct(name, a, line) {
    const L = known[name], [lo, hi] = L.args;
    if (a.length < lo || a.length > hi) fail(line, `${name} needs ${lo === hi ? lo : lo + ' to ' + hi} value${hi === 1 ? '' : 's'} in brackets: ${L.sig}`);
    return `new R.lib.${name}(R,${a.map(x => gen(x).js).join(',')})`;
  }
  function declare(d, global) {
    const sc = scopes[scopes.length - 1];
    if (sc.has(d.name)) fail(d.line, `There is already a variable called ${d.name} here. To change it, drop the type and write ${d.name} = ...`);
    if (d.name in consts && d.name in CONSTS) fail(d.line, `${d.name} is a name Arduino already uses. Pick another.`);
    if (d.t === 'void') fail(d.line, 'A variable cannot be void');
    let t = d.t, js;
    if (t === 'auto') { if (!d.init) fail(d.line, 'auto needs a value to copy its type from'); t = gen(d.init).t; if (t === 'cstr') t = 'cstr'; }
    let at = t; for (let i = 0; i < d.dims.length; i++) at = { k: 'arr', of: at };
    if (d.dims.length) {
      const ds = d.dims.map(x => x ? conv(gen(x), 'long', d.line) : 'null').join(',');
      if (!d.init && d.dims[0] === null) fail(d.line, 'This array needs a size in the [ ] or a list of values');
      js = `R.arr([${ds}],()=>(${zero(t)}),${d.init ? listInit(t, d.dims.length, d.init, d.line) : 'null'},${d.line})`;
    } else if (t.k === 'obj') {
      let a = d.args;
      if (!a && d.init) { if (d.init.n === 'call' && d.init.f.v === t.name) a = d.init.a; else fail(d.line, `Create it like this: ${known[t.name].sig}`); }
      js = construct(t.name, a || [], d.line);
    } else if (d.args) js = t === 'String' ? genConv('String', d.args, d.line) : conv(gen(d.args[0]), t, d.line);
    else if (d.init) js = listInit(t, 0, d.init, d.line);
    else { if (d.const) fail(d.line, 'A const needs its value right away, because it can never change later'); js = zero(t); }
    const store = global || d.static;
    const key = global ? d.name : d.static ? `${fn.name}.${d.name}` : null;
    const ref = store ? `G[${JSON.stringify(key)}]` : 'v$' + d.name;
    sc.set(d.name, { js: ref, t: at, const: d.const, line: d.line, size: d.dims.length });
    if (store) globals.push({ name: key, t: at, const: d.const || t.k === 'obj' });
    if (global) return `R.l=${d.line};${ref}=${js};`;
    if (d.static) return `if(!(${JSON.stringify(key)} in G))${ref}=${js};`;
    return `let ${ref}=${js};`;
  }
  function genConv(t, a, line) {
    if (t === 'String') { if (!a.length) return '""'; return text(gen(a[0]), line, a[1] && gen(a[1]).js); }
    if (a.length !== 1) fail(line, `${nice(t)}( ) converts exactly one value`);
    return conv(gen(a[0]), t, line);
  }
  function lval(n) {
    const e = gen(n);
    if (!e.lv) fail(n.line, n.n === 'num' ? 'You cannot store into a number. The variable goes on the left of the =' : 'The left side of = must be a variable');
    if (e.const) fail(n.line, `${n.v || 'This'} is const, so it can never change. Remove const if you need to.`);
    return e;
  }
  // evaluate an lvalue's address once, so a[i++] += 1 behaves
  function stable(e) { if (!e.o) return { pre: '', js: e.js }; const a = T(), b = T(); return { pre: `${a}=${e.o},${b}=${e.i},`, js: `${a}[${b}]` }; }

  function arith(op, l, r, line) {
    if (isStr(l.t) || isStr(r.t) || isCharArr(l.t) || isCharArr(r.t)) {
      const S = l.t === 'String' || r.t === 'String';
      if (op === '+') {
        if (!S) fail(line, 'You cannot join text with + unless one side is a String. Write String("...") + value, or use separate print lines.');
        return { t: 'String', js: `(${text(l, line)}+${text(r, line)})` };
      }
      if (['==', '!=', '<', '>', '<=', '>='].includes(op)) {
        if (!S) fail(line, isNum(l.t) || isNum(r.t) ? 'You are comparing text with a number. One character goes in single quotes, like \'A\'' : 'Comparing two plain texts with == checks their addresses, not their letters. Use strcmp(a, b) == 0 or a String.');
        return { t: 'bool', js: `(${text(l, line)}${op === '==' ? '===' : op === '!=' ? '!==' : op}${text(r, line)}?1:0)` };
      }
      fail(line, `${op} does not work on text`);
    }
    if (!isNum(l.t) || !isNum(r.t)) fail(line, l.t === 'void' || r.t === 'void' ? 'One side of this gives nothing back (void)' : l.t?.k === 'arr' || r.t?.k === 'arr' ? 'This is a whole array. Pick one item with [ ]' : `${op} does not work with ${nice(isNum(l.t) ? r.t : l.t)}`);
    const t = common(l.t, r.t);
    if (['==', '!=', '<', '>', '<=', '>='].includes(op)) return { t: 'bool', js: `(${conv(l, t)}${op === '==' ? '===' : op === '!=' ? '!==' : op}${conv(r, t)}?1:0)` };
    if (op === '<<' || op === '>>') {
      if (t === 'float') fail(line, 'Shifting only works on whole numbers');
      const lt = common(l.t, 'int'); return { t: lt, js: wrap(op === '<<' ? `${l.js}<<${r.js}` : INT[lt][1] ? `${l.js}>>${r.js}` : `${l.js}>>>${r.js}`, lt) };
    }
    if ('&|^%'.includes(op) && t === 'float') fail(line, op === '%' ? '% (remainder) only works on whole numbers' : `${op} only works on whole numbers`);
    const a = conv(l, t), b = conv(r, t);
    if (op === '/') return t === 'float' ? { t, js: `Math.fround(${a}/${b})` } : { t, js: wrap(`R.div(${a},${b})`, t) };
    if (op === '%') return { t, js: `R.mod(${a},${b})` };
    if (op === '*' && (t === 'long' || t === 'ulong')) return { t, js: wrap(`Math.imul(${a},${b})`, t) };
    return { t, js: wrap(`${a}${op}${b}`, t) };
  }

  function gen(n) { const e = gen0(n); e.line = n.line; return e; }
  function gen0(n) {
    switch (n.n) {
      case 'num': return { t: n.t, js: String(n.v), lit: n.v };
      case 'str': return { t: 'cstr', js: JSON.stringify(n.v) };
      case 'id': {
        const v = find(n.v);
        if (v) return { t: v.t, js: v.js, lv: v.t?.k !== 'arr' && v.t?.k !== 'obj', const: v.const };
        if (n.v in consts) { const [t, x] = consts[n.v]; return { t, js: String(x), lit: x }; }
        if (n.v in fns || n.v in FUNCS) fail(n.line, `${n.v} is a function. Call it with brackets: ${n.v}()`);
        if (known[n.v]?.single) return { t: { k: 'obj', name: n.v }, js: `R.${n.v}` };
        if (LIB[n.v]?.single) fail(n.line, `${n.v} needs its library. Add #include <${LIB[n.v].inc}> at the top.`);
        const near = [...scopes.flatMap(s => [...s.keys()]), ...Object.keys(CONSTS), ...Object.keys(FUNCS)].find(k => k.toLowerCase() === n.v.toLowerCase());
        fail(n.line, near ? `"${n.v}" was not found. Did you mean ${near}? C++ cares about capital letters.` : `"${n.v}" was never declared. Check the spelling, or create it first (for example: int ${n.v} = 0;)`);
        break;
      }
      case 'scoped': { const v = known[n.c]?.statics?.[n.name]; if (v === undefined) fail(n.line, `${n.c} has no ${n.name}`); return { t: 'int', js: String(v), lit: v }; }
      case 'conv': return { t: n.t, js: genConv(n.t, n.a, n.line) };
      case 'cast': return { t: n.t, js: conv(gen(n.e), n.t, n.line) };
      case 'comma': return { t: gen(n.b).t, js: `(${gen(n.a).js},${gen(n.b).js})` };
      case 'sizet': return { t: 'uint', js: String(SIZE[n.t] || 1) };
      case 'sizeof': { const e = gen(n.e); let t = e.t; while (t?.k === 'arr') t = t.of; return { t: 'uint', js: e.t?.k === 'arr' ? `(R.count(${e.js})*${SIZE[t] || 1})` : String(SIZE[t] || 1) }; }
      case 'tern': { const a = gen(n.a), b = gen(n.b), t = isNum(a.t) && isNum(b.t) ? (a.t === b.t ? a.t : common(a.t, b.t)) : a.t === b.t ? a.t : isStr(a.t) && isStr(b.t) ? 'String' : fail(n.line, 'Both sides of the : must be the same kind of value'); return { t, js: `(${truthy(n.c)}?${conv(a, t)}:${conv(b, t)})` }; }
      case 'un': {
        const e = gen(n.e);
        if (n.op === '!') { if (e.t?.k === 'obj') return { t: 'bool', js: '0' }; if (!isNum(e.t)) fail(n.line, '! needs a true/false value'); return { t: 'bool', js: `(${e.js}?0:1)` }; }
        if (n.op === '&') return { ...e, lv: false };
        if (n.op === '*') fail(n.line, 'Pointers (*) are not in this simulator. Use the array with [ ].');
        if (!isNum(e.t)) fail(n.line, `${n.op} needs a number`);
        const t = common(e.t, 'int');
        if (n.op === '~') { if (t === 'float') fail(n.line, '~ only works on whole numbers'); return { t, js: wrap(`~${e.js}`, t) }; }
        if (n.op === '+') return { t, js: e.js };
        return e.lit !== undefined ? { t, js: `(-${e.js})`, lit: -e.lit } : { t, js: t === 'float' ? `(-${e.js})` : wrap(`-${e.js}`, t) };
      }
      case 'inc': {
        const e = lval(n.e); if (!isNum(e.t)) fail(n.line, `${n.op} needs a number`);
        const s = stable(e), add = wrap(`${s.js}${n.op[0]}1`, e.t === 'bool' ? 'int' : e.t);
        if (n.pre) return { t: e.t, js: `(${s.pre}${s.js}=${add})` };
        const k = T(); return { t: e.t, js: `(${s.pre}${k}=${s.js},${s.js}=${add},${k})` };
      }
      case 'bin': {
        if (n.op === '&&' || n.op === '||') return { t: 'bool', js: `((${truthy(n.l)})${n.op}(${truthy(n.r)})?1:0)` };
        if ((n.l.n === 'bin' && ['<', '>', '<=', '>='].includes(n.l.op)) && ['<', '>', '<=', '>='].includes(n.op)) fail(n.line, 'C++ cannot chain comparisons like 1 < x < 5. Write: x > 1 && x < 5');
        return arith(n.op, gen(n.l), gen(n.r), n.line);
      }
      case 'assign': {
        const l = lval(n.l); 
        if (n.r.n === 'list') return { t: l.t, js: `(${l.js}=${listInit(l.t, 0, n.r, n.line)})` };
        const r = gen(n.r);
        if (n.op === '=') return { t: l.t, js: l.set ? l.set(conv(r, l.t, n.line)) : `(${l.js}=${conv(r, l.t, n.line)})` };
        const s = stable(l), v = arith(n.op.slice(0, -1), { t: l.t, js: s.js }, r, n.line);
        return { t: l.t, js: `(${s.pre}${s.js}=${conv(v, l.t, n.line)})` };
      }
      case 'idx': {
        const e = gen(n.e), i = conv(gen(n.i), 'long', n.line);
        if (isStr(e.t)) return { t: 'char', js: `R.at(${e.js},${i})` };
        if (e.t?.k !== 'arr') fail(n.line, `[ ] works on arrays, but this is ${nice(e.t)}`);
        const o = e.js, k = `R.ix(${o},${i})`;
        const v = n.e.n === 'id' && find(n.e.v);
        return { t: e.t.of, js: `${o}[${k}]`, o, i: k, lv: e.t.of?.k !== 'arr', const: v?.const };
      }
      case 'mem': {
        const e = gen(n.e);
        if (e.t?.k === 'struct') { const f = structOf(e.t).find(f => f.name === n.name) || fail(n.line, `${e.t.name} has no field called ${n.name}`); let t = f.t; for (const _ of f.dims || []) t = { k: 'arr', of: t }; return { t, js: `${e.js}.${n.name}`, lv: t.k !== 'arr', const: e.const }; }
        if (e.t?.k === 'obj') { const f = LIB[e.t.name].fields?.[n.name]; if (f) return { t: f, js: `${e.js}.${n.name}` }; fail(n.line, LIB[e.t.name].m[n.name] ? `${n.name} is a function. Add brackets: ${n.name}()` : `${e.t.name} has no ${n.name}`); }
        fail(n.line, e.t === 'String' ? `Add brackets: .${n.name}()` : `${nice(e.t)} has nothing called ${n.name}`);
        break;
      }
      case 'call': return call(n);
      case 'list': fail(n.line, 'A list in { } can only be used when creating or setting a variable');
    }
    fail(n.line, 'This is not in the simulator');
  }

  const STR = { // mutating methods return the new text
    length: ['uint', 0, 0, s => `${s}.length`], charAt: ['char', 1, 1, (s, a) => `R.at(${s},${a[0].js})`], toInt: ['long', 0, 0, s => `R.toInt(${s})`], toFloat: ['float', 0, 0, s => `R.toFloat(${s})`],
    indexOf: ['int', 1, 2, (s, a, L) => `${s}.indexOf(${text(a[0], L)}${a[1] ? ',' + a[1].js : ''})`], substring: ['String', 1, 2, (s, a) => `${s}.substring(${a.map(x => x.js)})`],
    startsWith: ['bool', 1, 1, (s, a, L) => `(${s}.startsWith(${text(a[0], L)})?1:0)`], endsWith: ['bool', 1, 1, (s, a, L) => `(${s}.endsWith(${text(a[0], L)})?1:0)`],
    equals: ['bool', 1, 1, (s, a, L) => `(${s}===${text(a[0], L)}?1:0)`], equalsIgnoreCase: ['bool', 1, 1, (s, a, L) => `(${s}.toLowerCase()===${text(a[0], L)}.toLowerCase()?1:0)`], c_str: ['cstr', 0, 0, s => s],
    trim: ['void', 0, 0, s => `${s}=${s}.trim()`, 1], toUpperCase: ['void', 0, 0, s => `${s}=${s}.toUpperCase()`, 1], toLowerCase: ['void', 0, 0, s => `${s}=${s}.toLowerCase()`, 1],
    concat: ['void', 1, 1, (s, a, L) => `${s}+=${text(a[0], L)}`, 1], replace: ['void', 2, 2, (s, a, L) => `${s}=${s}.split(${text(a[0], L)}).join(${text(a[1], L)})`, 1],
    remove: ['void', 1, 2, (s, a) => `${s}=${s}.slice(0,${a[0].js})+${a[1] ? `${s}.slice(${a[0].js}+${a[1].js})` : '""'}`, 1], reserve: ['void', 1, 1, () => '0'],
  };
  function count(n, lo, hi, name, sig) { if (n.a.length < lo || n.a.length > hi) fail(n.line, `${name}() needs ${lo === hi ? (lo || 'no') : `${lo} to ${hi}`} value${hi === 1 ? '' : 's'}, but you gave ${n.a.length}${sig ? '. Like this: ' + sig : ''}`); }
  function call(n) {
    const f = n.f, L = n.line;
    if (f.n === 'mem') {
      const o = gen(f.e), m = f.name;
      if (o.t === 'String') {
        const d = STR[m] || fail(L, `String has no function called ${m}`); count(n, d[1], d[2], m);
        if (d[4] && !o.lv) fail(L, `${m}() changes the text itself, so it needs a String variable`);
        return { t: d[0], js: `(${d[3](o.js, n.a.map(gen), L)})` };
      }
      if (o.t?.k !== 'obj') fail(L, `${f.e.v || 'This'} is ${nice(o.t)}, it has no function called ${m}`);
      const C = LIB[o.t.name], d = C.m[m];
      if (!d) { const near = Object.keys(C.m).find(k => k.toLowerCase() === m.toLowerCase()); fail(L, `${o.t.name} has no function called ${m}${near ? `. Did you mean ${near}?` : ''}`); }
      count(n, d[1], d[2], m);
      const a = n.a.map(gen); let js;
      if (d[3] === 'print') { const x = a[0] ? text(a[0], L, a[1]?.js) : '""'; js = `${o.js}.${m}(${x})`; }
      else if (m === 'write' && a[0] && isStr(a[0].t)) js = `${o.js}.print(${a[0].js})`;
      else js = `${o.js}.${m}(${a.map(x => isNum(x.t) || isStr(x.t) || x.t?.k ? x.js : conv(x, 'int')).join(',')})`;
      return { t: d[0], js: d[3] === 'gen' ? `(yield* ${js})` : js };
    }
    if (f.n !== 'id') fail(L, 'This cannot be called like a function');
    const name = f.v;
    if (name in fns) {
      const d = fns[name]; count(n, d.params.length, d.params.length, name);
      return { t: d.t, js: `(yield* f$${name}(${n.a.map((x, i) => { const e = gen(x), p = d.params[i]; return conv(e, p.t, L); }).join(',')}))` };
    }
    if (name in known) return { t: { k: 'obj', name }, js: construct(name, n.a, L) };
    const d = FUNCS[name];
    if (!d) {
      const near = [...Object.keys(FUNCS), ...Object.keys(fns)].find(k => k.toLowerCase() === name.toLowerCase());
      fail(L, near ? `There is no ${name}(). Did you mean ${near}()? Capital letters matter.` : find(name) ? `${name} is a variable, not a function` : `There is no function called ${name}(). Check the spelling or write it yourself.`);
    }
    count(n, d.lo, d.hi, name, d.sig);
    const a = n.a.map(gen);
    if (d.special) return d.special({ a, n, conv, text, wrap, common, lval, isNum, fail: m => fail(L, m), stable });
    const js = `R.${d.js || name}(${a.map((x, i) => conv(x, d.a[i] || d.a[d.a.length - 1], L)).join(',')})`;
    return { t: d.t, js: d.gen ? `(yield* ${js})` : js };
  }

  const S = l => `R.l=${l};R.t+=1;if(R.slow)yield 1;`;
  const EDGE = 'if(R.t>=R.lim||(++R.n&255)===0)yield 0;';
  const scoped = f => { scopes.push(new Map()); try { return f(); } finally { scopes.pop(); } };
  function stmt(n) {
    switch (n.n) {
      case 'empty': return ';';
      case 'block': return scoped(() => `{${n.b.map(stmt).join('')}}`);
      case 'var': return S(n.line) + declare(n);
      case 'vars': return S(n.line) + n.list.map(d => declare(d)).join('');
      case 'expr': {
        if (n.e.n === 'bin' && n.e.op === '==') warnings.push({ line: n.line, msg: '== only compares, it changes nothing here. To store a value use a single =' });
        return S(n.line) + gen(n.e).js + ';';
      }
      case 'if': return `${S(n.line)}if(${truthy(n.c)}){${scoped(() => stmt(n.a))}}${n.b ? `else{${scoped(() => stmt(n.b))}}` : ''}`;
      case 'while': loopDepth++; try { return `while(true){${S(n.line)}if(!(${truthy(n.c)}))break;${EDGE}${scoped(() => stmt(n.b))}}`; } finally { loopDepth--; }
      case 'do': loopDepth++; try { return `do{${EDGE}${scoped(() => stmt(n.b))}}while(${truthy(n.c)});`; } finally { loopDepth--; }
      case 'for': loopDepth++; try { return scoped(() => `{${n.i ? stmt(n.i) : ''}for(;${n.c ? truthy(n.c) : ''};${n.s ? gen(n.s).js : ''}){${EDGE}${scoped(() => stmt(n.b))}${S(n.line)}}}`); } finally { loopDepth--; }
      case 'each': loopDepth++; try { return scoped(() => { const e = gen(n.e); if (e.t?.k !== 'arr') fail(n.line, 'This kind of for loop walks through an array'); const t = n.t === 'auto' ? e.t.of : n.t; scopes[scopes.length - 1].set(n.name, { js: 'v$' + n.name, t }); return `for(let v$${n.name} of ${e.js}){${S(n.line)}${EDGE}${stmt(n.b)}}`; }); } finally { loopDepth--; }
      case 'switch': {
        const e = gen(n.e); if (!isInt(e.t)) fail(n.line, 'switch works on whole numbers and single characters only');
        loopDepth++;
        try { return scoped(() => `${S(n.line)}switch(${e.js}){${n.cs.map(c => `${c.v ? `case ${conv(gen(c.v), 'long')}` : 'default'}:${c.b.map(stmt).join('')}`).join('')}}`); } finally { loopDepth--; }
      }
      case 'return': {
        if (n.e && fn.t === 'void') fail(n.line, `${fn.name}() is void, so it cannot return a value. Change void to the type you return.`);
        if (!n.e && fn.t !== 'void') fail(n.line, `${fn.name}() promised to return ${nice(fn.t)}, so return needs a value`);
        return `${S(n.line)}return ${n.e ? conv(gen(n.e), fn.t, n.line) : ''};`;
      }
      case 'break': case 'continue': if (!loopDepth) fail(n.line, `${n.n} only works inside a loop`); return S(n.line) + n.n + ';';
    }
  }

  for (const d of top) {
    if (d.n === 'fn' || d.n === 'proto') {
      if (d.n === 'fn' && fns[d.name]?.b) fail(d.line, `There are two functions called ${d.name}(). Each name can be used once.`);
      if (d.name in FUNCS) fail(d.line, `${d.name}() is already built into Arduino. Pick another name.`);
      if (d.n === 'fn' || !fns[d.name]) fns[d.name] = d;
    }
    if (d.n === 'enum') for (const [k, v] of Object.entries(d.items)) consts[k] = ['int', v];
  }
  for (const w of ['setup', 'loop']) if (!fns[w]?.b) {
    const near = Object.keys(fns).find(k => k.toLowerCase() === w);
    fail(near ? fns[near].line : tokens[tokens.length - 1].line, near ? `Spell it ${w}() with small letters` : `Every sketch needs a void ${w}() function`);
  }
  for (const f of Object.values(fns)) if (!f.b) fail(f.line, `${f.name}() is announced here but its body is missing`);
  fn = { name: 'globals', temps: new Set(), t: 'void' };
  let init = '';
  for (const d of top) if (d.n === 'var' || d.n === 'vars') for (const v of d.list || [d]) init += declare(v, true);
  const initT = [...fn.temps];
  let code = '';
  for (const f of Object.values(fns)) {
    fn = { name: f.name, t: f.t, temps: new Set() }; loopDepth = 0;
    const body = scoped(() => { for (const p of f.params) scopes[scopes.length - 1].set(p.name, { js: 'v$' + p.name, t: p.t, const: p.const }); return stmt(f.b); });
    if (f.t !== 'void' && !/return /.test(body)) fail(f.line, `${f.name}() says it returns ${nice(f.t)}, but it has no return line`);
    code += `function* f$${f.name}(${f.params.map(p => 'v$' + p.name)}){${fn.temps.size ? `let ${[...fn.temps]};` : ''}${body}${f.t !== 'void' ? `return ${zero(f.t)};` : ''}}\n`;
  }
  const js = `"use strict";const G=R.G;\n${code}return function*(){${initT.length ? `let ${initT};` : ''}${init}yield* f$setup();for(;;){yield* f$loop();R.t+=90;${EDGE}}}`;
  return { js, globals, warnings, libs: [...incs], make: R => load(js)(R)() };
}
// Some hosts forbid new Function. An inline script does the same job there.
function load(js) {
  try { return new Function('R', js); } catch (e) {
    if (typeof document === 'undefined' || e instanceof SyntaxError) throw e;
    const s = document.createElement('script'); s.textContent = `window.__sketch=function(R){${js}}`; document.head.append(s); s.remove();
    const f = window.__sketch; delete window.__sketch; if (!f) throw e; return f;
  }
}
export { nice };
