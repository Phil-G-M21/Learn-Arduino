// The simulated Uno: pins, time, Serial, and the libraries the kit needs.
export class RunError extends Error { constructor(line, msg) { super(msg); this.line = line; } }

/* ---------- names the compiler knows ---------- */
export const CONSTS = {
  HIGH: ['int', 1], LOW: ['int', 0], INPUT: ['int', 0], OUTPUT: ['int', 1], INPUT_PULLUP: ['int', 2], LED_BUILTIN: ['int', 13],
  true: ['bool', 1], false: ['bool', 0], PI: ['float', Math.PI], TWO_PI: ['float', 2 * Math.PI], NULL: ['int', 0],
  A0: ['int', 14], A1: ['int', 15], A2: ['int', 16], A3: ['int', 17], A4: ['int', 18], A5: ['int', 19], SDA: ['int', 18], SCL: ['int', 19], SS: ['int', 10],
  DEC: ['int', 10], HEX: ['int', 16], BIN: ['int', 2], OCT: ['int', 8], MSBFIRST: ['int', 1], LSBFIRST: ['int', 0],
  DHT11: ['int', 11], DHT22: ['int', 22], USE_DEFAULT_FEEDBACK_LED_PIN: ["int", 0], ENABLE_LED_FEEDBACK: ['bool', 1], DISABLE_LED_FEEDBACK: ['bool', 0], NO_KEY: ['char', 0],
};
const f = (t, a, lo, hi, x = {}) => ({ t, a, lo, hi, ...x });
const num2 = op => ({ lo: 2, hi: 2, special: ({ a, conv, common, isNum, fail }) => { if (!isNum(a[0].t) || !isNum(a[1].t)) fail('This needs two numbers'); const t = a[0].t === a[1].t ? a[0].t : common(a[0].t, a[1].t); return { t, js: `Math.${op}(${conv(a[0], t)},${conv(a[1], t)})` }; } });
const bitop = (fn, n) => ({ lo: n, hi: n, special: ({ a, n: node, lval, wrap, conv, stable }) => { const e = lval(node.a[0]), s = stable(e); return { t: 'void', js: `(${s.pre}${s.js}=${wrap(fn(s.js, a.slice(1).map(x => conv(x, 'int'))), e.t)})` }; } });
export const FUNCS = {
  pinMode: f('void', ['int', 'int'], 2, 2, { sig: 'pinMode(13, OUTPUT)' }),
  digitalWrite: f('void', ['int', 'int'], 2, 2, { sig: 'digitalWrite(13, HIGH)' }),
  digitalRead: f('int', ['int'], 1, 1, { sig: 'digitalRead(2)' }),
  analogRead: f('int', ['int'], 1, 1, { sig: 'analogRead(A0)' }),
  analogWrite: f('void', ['int', 'int'], 2, 2, { sig: 'analogWrite(9, 128)' }),
  delay: f('void', ['ulong'], 1, 1, { gen: 1, sig: 'delay(1000)' }), delayMicroseconds: f('void', ['uint'], 1, 1),
  millis: f('ulong', [], 0, 0), micros: f('ulong', [], 0, 0),
  tone: f('void', ['int', 'uint', 'ulong'], 2, 3, { sig: 'tone(8, 440)' }), noTone: f('void', ['int'], 1, 1),
  pulseIn: f('ulong', ['int', 'int', 'ulong'], 2, 3, { gen: 1 }), shiftOut: f('void', ['int', 'int', 'int', 'byte'], 4, 4),
  map: f('long', ['long'], 5, 5, { sig: 'map(value, 0, 1023, 0, 255)' }), random: f('long', ['long'], 1, 2),
  randomSeed: { lo: 1, hi: 1, special: ({ a, conv }) => ({ t: 'void', js: `(R.quiet=true,R.randomSeed(${conv(a[0], 'ulong')}),R.quiet=false)` }) }, // an empty pin is fine here
  pow: f('float', ['float'], 2, 2), sqrt: f('float', ['float'], 1, 1), sin: f('float', ['float'], 1, 1), cos: f('float', ['float'], 1, 1), log: f('float', ['float'], 1, 1),
  round: f('long', ['float'], 1, 1), floor: f('float', ['float'], 1, 1), ceil: f('float', ['float'], 1, 1), isnan: f('bool', ['float'], 1, 1),
  bitRead: f('int', ['ulong', 'int'], 2, 2), bit: f('ulong', ['int'], 1, 1), highByte: f('byte', ['uint'], 1, 1), lowByte: f('byte', ['uint'], 1, 1),
  bitWrite: bitop((x, [i, v]) => `((${x}&~(1<<${i}))|((${v})?1<<${i}:0))`, 3), bitSet: bitop((x, [i]) => `(${x}|(1<<${i}))`, 2), bitClear: bitop((x, [i]) => `(${x}&~(1<<${i}))`, 2),
  isDigit: f('bool', ['char'], 1, 1), isAlpha: f('bool', ['char'], 1, 1),
  min: num2('min'), max: num2('max'),
  abs: { lo: 1, hi: 1, special: ({ a, isNum, fail }) => { if (!isNum(a[0].t)) fail('abs() needs a number'); return { t: a[0].t, js: `Math.abs(${a[0].js})` }; } },
  sq: { lo: 1, hi: 1, special: ({ a, common, wrap }) => { const t = common(a[0].t, 'int'); return { t, js: wrap(`(${a[0].js})*(${a[0].js})`, t) }; } },
  constrain: { lo: 3, hi: 3, special: ({ a, conv, common }) => { const t = a.map(x => x.t).reduce((p, q) => common(p, q)); const c = a.map(x => conv(x, t)); return { t, js: `Math.min(Math.max(${c[0]},${c[1]}),${c[2]})` }; } },
  F: { lo: 1, hi: 1, special: ({ a }) => ({ t: 'cstr', js: a[0].js }) }, makeKeymap: { lo: 1, hi: 1, special: ({ a }) => ({ t: { k: 'arr', of: 'char' }, js: `${a[0].js}.flat()` }) },
  strcmp: { lo: 2, hi: 2, special: ({ a, conv }) => ({ t: 'int', js: `R.strcmp(${conv(a[0], 'cstr')},${conv(a[1], 'cstr')})` }) },
  strlen: { lo: 1, hi: 1, special: ({ a, conv }) => ({ t: 'uint', js: `${conv(a[0], 'cstr')}.length` }) },
  sprintf: { lo: 2, hi: 12, special: ({ a, conv }) => ({ t: 'int', js: `R.sprintf(${a[0].js},999,${conv(a[1], 'cstr')},[${a.slice(2).map(x => x.t?.k === 'arr' ? `R.cstr(${x.js})` : x.js)}])` }) },
  snprintf: { lo: 3, hi: 12, special: ({ a, conv }) => ({ t: 'int', js: `R.sprintf(${a[0].js},${a[1].js},${conv(a[2], 'cstr')},[${a.slice(3).map(x => x.t?.k === 'arr' ? `R.cstr(${x.js})` : x.js)}])` }) },
  dtostrf: { lo: 4, hi: 4, special: ({ a }) => ({ t: 'void', js: `R.put(${a[3].js},999,(${a[0].js}).toFixed(${a[2].js}).padStart(${a[1].js}))` }) },
};
const P = ['void', 0, 2, 'print'];
const v = (lo, hi = lo, x) => ['void', lo, hi, x], r = (t, lo, hi = lo, x) => [t, lo, hi, x];
const DT = { k: 'struct', name: 'DateTime', fields: ['year', 'month', 'day', 'hour', 'minute', 'second', 'dow'].map(name => ({ name, t: 'byte' })) };
const IRD = { k: 'struct', name: 'IRData', fields: [{ name: 'command', t: 'uint' }, { name: 'address', t: 'uint' }, { name: 'decodedRawData', t: 'ulong' }, { name: 'flags', t: 'byte' }] };
const UID = { k: 'struct', name: 'Uid', fields: [{ name: 'size', t: 'byte' }, { name: 'uidByte', t: 'byte', dims: [0] }] };
export const LIB = {
  Serial: { single: 1, args: [0, 0], m: { begin: v(1), print: P, println: P, write: r('uint', 1), available: r('int', 0), read: r('int', 0), peek: r('int', 0), parseInt: r('long', 0, 0, 'gen'), parseFloat: r('float', 0, 0, 'gen'), readString: r('String', 0, 0, 'gen'), readStringUntil: r('String', 1, 1, 'gen'), setTimeout: v(1), flush: v(0) } },
  Wire: { single: 1, inc: 'Wire.h', args: [0, 0], m: { begin: v(0) } },
  SPI: { single: 1, inc: 'SPI.h', args: [0, 0], m: { begin: v(0) } },
  IrReceiver: { single: 1, inc: 'IRremote.hpp', alt: ['IRremote.h'], args: [0, 0], fields: { decodedIRData: IRD }, m: { begin: v(1, 3), decode: r('bool', 0), resume: v(0), printIRResultShort: v(1) } },
  Servo: { inc: 'Servo.h', args: [0, 0], sig: 'Servo myServo;', m: { attach: v(1, 3), write: v(1), writeMicroseconds: v(1), read: r('int', 0), detach: v(0), attached: r('bool', 0) } },
  Stepper: { inc: 'Stepper.h', args: [5, 5], sig: 'Stepper motor(2048, 8, 10, 9, 11);', m: { setSpeed: v(1), step: v(1, 1, 'gen') } },
  LiquidCrystal_I2C: { inc: 'LiquidCrystal_I2C.h', args: [3, 3], sig: 'LiquidCrystal_I2C lcd(0x27, 16, 2);', m: { init: v(0), begin: v(0, 2), backlight: v(0), noBacklight: v(0), clear: v(0), home: v(0), setCursor: v(2), print: P, write: v(1), createChar: v(2) } },
  DHT: { inc: 'DHT.h', args: [2, 2], sig: 'DHT dht(2, DHT11);', m: { begin: v(0), readTemperature: r('float', 0, 1), readHumidity: r('float', 0) } },
  LedControl: { inc: 'LedControl.h', args: [4, 4], sig: 'LedControl matrix(12, 11, 10, 1);', m: { shutdown: v(2), setIntensity: v(2), clearDisplay: v(1), setLed: v(4), setRow: v(3), setColumn: v(3) } },
  MFRC522: { inc: 'MFRC522.h', args: [2, 2], sig: 'MFRC522 reader(10, 9);', fields: { uid: UID }, m: { PCD_Init: v(0), PICC_IsNewCardPresent: r('bool', 0), PICC_ReadCardSerial: r('bool', 0), PICC_HaltA: v(0), PCD_StopCrypto1: v(0) } },
  Keypad: { inc: 'Keypad.h', args: [5, 5], sig: 'Keypad pad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);', m: { getKey: r('char', 0) } },
  Ds1302: { inc: 'Ds1302.h', args: [3, 3], sig: 'Ds1302 rtc(5, 7, 6);', types: { DateTime: DT }, statics: Object.fromEntries(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d, i) => ['DOW_' + d, i + 1])), m: { init: v(0), isHalted: r('bool', 0), setDateTime: v(1), getDateTime: v(1), start: v(0), halt: v(0) } },
};

/* ---------- the board ---------- */
const PWM = new Set([3, 5, 6, 9, 10, 11]);
export const pinName = p => p >= 14 ? 'A' + (p - 14) : String(p);

export class Uno {
  constructor(hooks = {}) { this.hooks = hooks; this.parts = []; this.lib = LIBS; this.reset(); }
  wire(parts) { // parts: [{sim, pins:{leg:pin}}]
    this.parts = parts; this.net = Array.from({ length: 20 }, () => []);
    for (const p of parts) for (const [leg, pin] of Object.entries(p.pins)) if (typeof pin === 'number') this.net[pin].push({ p, leg });
    for (const p of parts) p.R = this;
  }
  reset() {
    this.t = 0; this.lim = 0; this.n = 0; this.l = 0; this.slow = false; this.G = {}; this.running = this.quiet = false; this.gen = null; this.hinted = new Set();
    this.pins = Array.from({ length: 20 }, () => ({ mode: 0, v: 0, pwm: null, tone: null, servo: null }));
    this.rx = []; this.baud = 0; this.txEnd = 0; this.seed = 7; this.timer1 = this.timer2 = false; this.rxAt = this.txAt = -1e9;
    this.Serial = new SerialPort(this); this.IrReceiver = new IrRx(this); this.SPI = { begin() {} }; this.Wire = { begin() {} };
    for (const p of this.parts) p.off?.();
  }
  start(prog) { this.reset(); this.gen = prog.make(this); this.running = true; }
  stop() { this.running = false; this.gen = null; this.pins.forEach((p, i) => { p.mode = 0; p.v = 0; p.pwm = p.tone = p.servo = null; }); for (const p of this.parts) p.off?.(); }
  // run until virtual time catches up with real time, or this frame's CPU budget is gone
  advance(us, budget = 9) {
    if (!this.running) return 'off';
    this.lim = Math.max(Math.min(this.lim, this.t) + us, this.lim < this.t ? this.lim + us : 0);
    const end = performance.now() + budget;
    while (this.t < this.lim) {
      const r = this.gen.next();
      if (r.done) { this.running = false; return 'done'; }
      if (r.value === 1) return 'step';
      if (performance.now() > end) break;
    }
    for (const p of this.pins) if (p.tone?.end && this.t > p.tone.end) p.tone = null;
    return 'ok';
  }
  err(msg) { throw new RunError(this.l, msg); }
  hint(key, msg) { if (this.quiet || this.hinted.has(key)) return; this.hinted.add(key); this.hooks.hint?.(msg, this.l); }
  pin(p) { return this.pins[p] || this.err(`There is no pin ${p} on the Uno`); }
  used(p) { if (p !== 13 && !this.net[p].length) this.hint('np' + p, `Your code uses pin ${pinName(p)}, but nothing on the bench is wired to it.`); }
  notify(p) { for (const { p: part, leg } of this.net[p]) part.change?.(leg); }

  pinMode(p, m) { const q = this.pin(p); this.used(p); q.mode = m; if (m !== 1) { q.pwm = null; q.v = 0; } this.t += 4; this.notify(p); }
  digitalWrite(p, x) { const q = this.pin(p); q.pwm = null; q.v = x ? 1 : 0; this.t += 4; if (q.mode !== 1) this.hint('pm' + p, `Pin ${pinName(p)} was never set with pinMode(${pinName(p)}, OUTPUT), so it can barely power anything.`); this.used(p); this.notify(p); }
  analogWrite(p, x) {
    const q = this.pin(p); q.mode = 1; this.t += 6; this.used(p); x = Math.max(0, Math.min(255, x & 255 | (x > 255 ? 0 : 0)));
    const ok = PWM.has(p) && !((p === 9 || p === 10) && this.timer1) && !((p === 3 || p === 11) && this.timer2);
    if (!ok) { this.hint('pwm' + p, PWM.has(p) ? `Pin ${p} cannot fade right now, because a library in this sketch is using its timer. Try pin 5 or 6.` : `Pin ${pinName(p)} has no ~ mark, so analogWrite can only switch it fully on or off.`); q.pwm = null; q.v = x > 127 ? 1 : 0; }
    else { q.pwm = x; q.v = x > 127 ? 1 : 0; }
    this.notify(p);
  }
  level(p) { if (p === '5V' || p === '3.3V') return 1; if (typeof p !== 'number') return 0; const q = this.pins[p]; return q.mode === 1 ? (q.pwm !== null ? q.pwm / 255 : q.v) : q.mode === 2 || q.v ? 0.03 : 0; }
  hi(p) { return this.level(p) > 0.5; }
  volts(p) {
    const q = this.pins[p]; let low = null;
    for (const { p: part, leg } of this.net[p]) { const x = part.drive?.(leg); if (x !== null && x !== undefined) low = low === null ? x : Math.min(low, x); }
    if (low !== null) return low;
    if (q.mode === 1) return this.level(p) * 5;
    if (q.mode === 2 || q.v) return 4.9;
    this.hint('fl' + p, `Pin ${pinName(p)} is floating: nothing is holding it at HIGH or LOW, so it reads random values.`);
    return 1.6 + 1.5 * Math.sin(this.t / 9100 + p) + Math.random() * 1.2;
  }
  digitalRead(p) { this.pin(p); this.t += 4; this.used(p); return this.volts(p) > 2.5 ? 1 : 0; }
  analogRead(p) { if (p < 6) p += 14; if (p < 14 || p > 19) this.err('analogRead only works on pins A0 to A5'); this.t += 112; this.used(p); return Math.max(0, Math.min(1023, Math.round(this.volts(p) / 5 * 1023))); }
  *delay(ms) { const end = this.t + ms * 1000; while (this.t < end) { if (end <= this.lim) this.t = end; else { this.t = Math.max(this.t, this.lim); yield 2; } } }
  delayMicroseconds(us) { this.t += us; }
  millis() { return Math.floor(this.t / 1000) >>> 0; }
  micros() { return Math.floor(this.t / 4) * 4 >>> 0; }
  tone(p, fr, ms) { this.pin(p); this.used(p); this.timer2 = true; const q = this.pins[p]; q.mode = 1; q.tone = { f: fr, end: ms ? this.t + ms * 1000 : 0 }; this.notify(p); }
  noTone(p) { this.pin(p).tone = null; this.notify(p); }
  *pulseIn(p, lvl, timeout = 1000000) { let us = 0; this.used(p); for (const { p: part, leg } of this.net[p]) us = part.pulse?.(leg) || us; if (!us || us > timeout) { yield* this.delay(Math.min(timeout, 38000) / 1000); return us > timeout ? 0 : us; } yield* this.delay(us / 1000); return Math.round(us); }
  shiftOut(d, c, order, val) { for (let i = 0; i < 8; i++) { this.digitalWrite(d, (order ? val >> (7 - i) : val >> i) & 1); this.digitalWrite(c, 1); this.digitalWrite(c, 0); } }

  map(x, a, b, c, d) { return b === a ? -1 : Math.trunc((x - a) * (d - c) / (b - a)) + c | 0; }
  random(a, b) { if (b === undefined) { b = a; a = 0; } this.seed = (this.seed * 16807) % 2147483647; return b <= a ? a : a + this.seed % (b - a); }
  randomSeed(s) { this.seed = (s * 7919 + 13) % 2147483646 + 1; }
  pow(a, b) { return Math.fround(a ** b); } sqrt(a) { return Math.fround(Math.sqrt(a)); } sin(a) { return Math.fround(Math.sin(a)); } cos(a) { return Math.fround(Math.cos(a)); } log(a) { return Math.fround(Math.log(a)); }
  round(a) { return a < 0 ? -Math.round(-a) : Math.round(a); } floor(a) { return Math.floor(a); } ceil(a) { return Math.ceil(a); } isnan(a) { return Number.isNaN(a) ? 1 : 0; }
  bitRead(x, i) { return x >>> i & 1; } bit(i) { return (1 << i) >>> 0; } highByte(x) { return x >> 8 & 255; } lowByte(x) { return x & 255; }
  isDigit(c) { return c >= 48 && c <= 57 ? 1 : 0; } isAlpha(c) { return /[A-Za-z]/.test(String.fromCharCode(c)) ? 1 : 0; }
  div(a, b) { if (b === 0) this.err('Dividing by zero. Check the number after the / before you divide.'); return Math.trunc(a / b); }
  mod(a, b) { if (b === 0) this.err('Remainder (%) by zero is not possible'); return a % b; }

  arr(dims, zero, init, line) {
    const [n, ...rest] = dims, len = n ?? init.length;
    if (len > 4000) this.err('This array is too big for the Uno, which has only 2048 bytes of memory');
    if (init && init.length > len + (typeof init[0] === 'number' && init[init.length - 1] === 0 ? 1 : 0)) throw new RunError(line || this.l, `This array has ${len} slots but you gave it ${init.length} values`);
    return Array.from({ length: len }, (_, i) => rest.length ? this.arr(rest, zero, init?.[i] || null, line) : init && i < init.length ? init[i] : zero());
  }
  ix(a, i) { if (i < 0 || i >= a.length) this.err(`Slot ${i} does not exist. This array has ${a.length} slot${a.length === 1 ? '' : 's'}, numbered 0 to ${a.length - 1}.`); return i; }
  count(a) { return Array.isArray(a[0]) ? a.length * this.count(a[0]) : a.length; }
  chars(s) { return [...s].map(c => c.charCodeAt(0)).concat(0); }
  cstr(a) { let s = ''; for (const c of a) { if (!c) break; s += String.fromCharCode(c & 255); } return s; }
  at(s, i) { return i >= 0 && i < s.length ? s.charCodeAt(i) << 24 >> 24 : 0; }
  toInt(s) { return parseInt(s, 10) | 0 || 0; } toFloat(s) { return parseFloat(s) || 0; }
  strcmp(a, b) { return a === b ? 0 : a < b ? -1 : 1; }
  put(a, n, s) { const m = Math.min(n, a.length) - 1; if (s.length > a.length - 1 && n > a.length) this.err(`The text "${s}" needs ${s.length + 1} slots but this char array has ${a.length}`); for (let i = 0; i < a.length; i++) a[i] = i < Math.min(m, s.length) ? s.charCodeAt(i) : 0; }
  sprintf(buf, n, fm, a) {
    let i = 0; const s = fm.replace(/%([-0]*)(\d*)(?:\.\d+)?l?([diuxXcsf%])/g, (_, fl, w, c) => {
      if (c === '%') return '%'; const x = a[i++]; if (c === 'f') this.hint('pf', 'On a real Uno, %f inside sprintf prints a ? instead of the number. Print floats another way.');
      let o = c === 'c' ? String.fromCharCode(x) : c === 's' ? x : c === 'x' ? (x >>> 0).toString(16) : c === 'X' ? (x >>> 0).toString(16).toUpperCase() : c === 'f' ? '?' : String(Math.trunc(x));
      return fl.includes('-') ? o.padEnd(+w) : o.padStart(+w, fl.includes('0') ? '0' : ' ');
    });
    this.put(buf, n, s); return s.length;
  }
  fmt(x, t, arg) {
    if (t === 'char') return String.fromCharCode(x & 255);
    if (t === 'float') return Number.isNaN(x) ? 'nan' : Math.abs(x) > 4294967040 ? 'ovf' : x.toFixed(arg ?? 2);
    if (arg && arg !== 10) return (x < 0 ? x >>> 0 : x).toString(arg).toUpperCase();
    return String(x);
  }
  find(type, pins) { return this.parts.find(p => p.type === type && Object.entries(pins).every(([leg, n]) => p.pins[leg] === n)); }
  need(type, pins, what) { const p = this.find(type, pins); if (!p) this.hint('lib' + type, this.parts.some(q => q.type === type) ? `The ${what} is on the bench, but the pins in your code do not match its wires.` : `There is no ${what} on the bench.`); return p; }
}

class SerialPort {
  constructor(R) { this.R = R; }
  begin(b) { this.R.baud = b; this.R.hooks.baud?.(b); }
  out(s) { const R = this.R; if (!R.baud) { R.hint('sb', 'Serial.print does nothing until Serial.begin(9600) runs in setup().'); return; }
    const per = 10e6 / R.baud; R.txEnd = Math.max(R.txEnd, R.t) + s.length * per; if (R.txEnd - R.t > 64 * per) R.t = R.txEnd - 64 * per; R.txAt = R.t; R.hooks.serial?.(s); }
  print(s) { this.out(s); return s.length; } println(s) { this.out(s + '\n'); return s.length + 2; } write(c) { this.out(String.fromCharCode(c & 255)); return 1; }
  available() { this.R.t += 2; return this.R.rx.length; } read() { return this.R.rx.length ? this.R.rx.shift() : -1; } peek() { return this.R.rx[0] ?? -1; } setTimeout() {} flush() {}
  *parse(re) { const R = this.R; yield* R.delay(4); while (R.rx.length && !/[-\d]/.test(String.fromCharCode(R.rx[0]))) R.rx.shift(); let s = ''; while (R.rx.length && re.test(String.fromCharCode(R.rx[0]))) s += String.fromCharCode(R.rx.shift()); if (!R.rx.length) yield* R.delay(996); return s; }
  *parseInt() { return parseInt(yield* this.parse(/[-\d]/), 10) || 0; } *parseFloat() { return parseFloat(yield* this.parse(/[-\d.]/)) || 0; }
  *readString() { yield* this.R.delay(1000); return String.fromCharCode(...this.R.rx.splice(0)); }
  *readStringUntil(c) { const R = this.R; yield* R.delay(4); const i = R.rx.indexOf(c); if (i < 0) { yield* R.delay(996); return String.fromCharCode(...R.rx.splice(0)); } const s = String.fromCharCode(...R.rx.splice(0, i)); R.rx.shift(); return s; }
}
class IrRx {
  constructor(R) { this.R = R; this.decodedIRData = { command: 0, address: 0, decodedRawData: 0, flags: 0 }; this.busy = false; }
  begin(p) { this.part = this.R.need('irrecv', { OUT: p }, 'IR receiver'); this.R.timer2 = true; }
  decode() { const q = this.part?.q; this.R.t += 5; if (!q?.length) return 0; if (this.busy) { q.length = 0; this.R.hint('irr', 'Call IrReceiver.resume() after each signal, or the receiver never listens again.'); return 0; } const c = q.shift(); this.decodedIRData = { command: c, address: 0, decodedRawData: (((~c & 255) << 24) | (c << 16) | 0xFF00) >>> 0, flags: 0 }; this.busy = true; return 1; }
  resume() { this.busy = false; }
  printIRResultShort() { const d = this.decodedIRData; this.R.Serial.println(`Protocol=NEC Address=0x0 Command=0x${d.command.toString(16).toUpperCase()} Raw-Data=0x${d.decodedRawData.toString(16).toUpperCase()} 32 bits LSB first`); }
}
const LIBS = {
  Servo: class { constructor(R) { this.R = R; this.a = 90; this.p = -1; }
    attach(p) { this.p = p; this.R.pin(p).mode = 1; this.R.timer1 = true; this.R.pins[p].servo = this.a; this.R.used(p); }
    write(a) { this.a = a > 200 ? Math.max(0, Math.min(180, (a - 544) / 10.3)) : Math.max(0, Math.min(180, a)); if (this.p < 0) return this.R.hint('sv', 'Call attach(pin) before write(), so the servo knows its pin.'); this.R.pins[this.p].servo = this.a; }
    writeMicroseconds(u) { this.write(Math.max(201, u)); } read() { return Math.round(this.a); } detach() { if (this.p >= 0) this.R.pins[this.p].servo = null; this.p = -1; } attached() { return this.p >= 0 ? 1 : 0; } },
  Stepper: class { constructor(R, n, ...p) { this.R = R; this.n = n; this.p = p; this.k = 0; this.us = 60e6 / n / 10; for (const q of p) { R.pin(q).mode = 1; } }
    setSpeed(rpm) { this.us = 60e6 / this.n / Math.max(1, rpm); }
    *step(s) { const R = this.R, d = Math.sign(s); for (let i = Math.abs(s); i > 0; i--) { yield* R.delay(this.us / 1000); this.k = (this.k + d + 4) % 4; const x = [[1, 0, 1, 0], [0, 1, 1, 0], [0, 1, 0, 1], [1, 0, 0, 1]][this.k]; this.p.forEach((q, j) => { R.pins[q].v = x[j]; R.pins[q].pwm = null; }); R.used(this.p[0]); R.notify(this.p[0]); if ((i & 15) === 0 && R.t >= R.lim) yield 0; } } },
  LiquidCrystal_I2C: class { constructor(R, addr) { this.R = R; this.addr = addr; }
    init() { this.d = this.R.need('lcd', { SDA: 18, SCL: 19 }, 'LCD'); if (this.d && this.addr !== 0x27) { this.R.hint('la', 'This LCD answers at address 0x27. Your code calls a different address.'); this.d = null; } if (this.d) { this.d.on = true; this.d.clear(); } } begin() { this.init(); }
    backlight() { if (this.d) this.d.light = true; } noBacklight() { if (this.d) this.d.light = false; }
    clear() { this.R.t += 2000; this.d?.clear(); } home() { this.setCursor(0, 0); } setCursor(c, r) { if (this.d) { this.d.c = c; this.d.r = Math.min(1, r); } }
    print(s) { for (const c of s) this.write(c.charCodeAt(0)); } write(c) { this.R.t += 400; if (!this.d) return; if (this.d.c < 40) this.d.ram[this.d.r][this.d.c++] = c & 255; }
    createChar(i, a) { if (this.d) this.d.cg[i & 7] = a.slice(0, 8); } },
  DHT: class { constructor(R, p) { this.R = R; this.pin = p; } begin() { this.d = this.R.need('dht11', { S: this.pin }, 'DHT11'); }
    get(k) { this.R.t += 24000; if (!this.d) return NaN; if (this.last === undefined || this.R.t - this.last > 2e6) { this.last = this.R.t; this.v = { temp: Math.round(this.d.s.temp), hum: Math.round(this.d.s.hum) }; } return this.v[k]; }
    readTemperature(F) { const c = this.get('temp'); return F ? c * 1.8 + 32 : c; } readHumidity() { return this.get('hum'); } },
  LedControl: class { constructor(R, din, clk, cs) { this.R = R; this.pins = { DIN: din, CLK: clk, CS: cs }; for (const p of [din, clk, cs]) R.pin(p).mode = 1; }
    get d() { return this._d ??= this.R.need('matrix', this.pins, 'dot matrix') || null; } shutdown(a, s) { this.R.t += 60; if (this.d) this.d.on = !s; } setIntensity(a, i) { if (this.d) this.d.bright = Math.max(0, Math.min(15, i)); }
    clearDisplay() { this.d?.rows.fill(0); } setLed(a, r, c, s) { this.R.t += 60; if (this.d && r >= 0 && r < 8 && c >= 0 && c < 8) this.d.rows[r] = this.d.rows[r] & ~(128 >> c) | (s ? 128 >> c : 0); }
    setRow(a, r, b) { this.R.t += 60; if (this.d && r >= 0 && r < 8) this.d.rows[r] = b & 255; } setColumn(a, c, b) { for (let r = 0; r < 8; r++) this.setLed(a, r, c, b >> (7 - r) & 1); } },
  MFRC522: class { constructor(R, ss, rst) { this.R = R; this.p = { SDA: ss, RST: rst, SCK: 13, MOSI: 11, MISO: 12 }; this.uid = { size: 0, uidByte: Array(10).fill(0) }; this.halted = null; }
    PCD_Init() { this.d = this.R.need('rfid', this.p, 'RFID reader'); }
    PICC_IsNewCardPresent() { this.R.t += 2000; const c = this.d?.card; if (!c) { this.halted = null; return 0; } return this.halted === c ? 0 : 1; }
    PICC_ReadCardSerial() { this.R.t += 2000; const c = this.d?.card; if (!c) return 0; this.uid.size = 4; CARDS[c].forEach((b, i) => { this.uid.uidByte[i] = b; }); return 1; }
    PICC_HaltA() { this.halted = this.d?.card; } PCD_StopCrypto1() {} },
  Keypad: class { constructor(R, map, rows, cols, nr, nc) { Object.assign(this, { R, map, rows, cols, nr, nc, last: '' }); }
    getKey() { this.R.t += 30; const d = this.d ??= this.R.parts.find(p => p.type === 'keypad'); if (!d) { this.R.hint('kp', 'There is no keypad on the bench.'); return 0; }
      if (!d.down) { this.last = ''; return 0; } if (d.down === this.last) return 0; this.last = d.down; const [r, c] = d.down.split(',').map(Number);
      const i = this.rows.indexOf(d.pins['R' + (r + 1)]), j = this.cols.indexOf(d.pins['C' + (c + 1)]); if (i < 0 || j < 0) { this.R.hint('kp2', 'The row or column pins in your code do not match the keypad wires.'); return 0; } return this.map[i * this.nc + j] || 0; } },
  Ds1302: class { constructor(R, ena, clk, dat) { this.R = R; this.p = { RST: ena, CLK: clk, DAT: dat }; } get d() { return this._d ??= this.R.need('rtc', this.p, 'clock module') || null; }
    init() { this.d; } isHalted() { return this.d?.halted ? 1 : 0; } start() { if (this.d) this.d.halted = false; } halt() { if (this.d) this.d.halted = true; }
    setDateTime(x) { if (!this.d) return; this.d.set(new Date(2000 + x.year, x.month - 1, x.day, x.hour, x.minute, x.second)); this.d.halted = false; }
    getDateTime(o) { this.R.t += 300; const x = this.d?.now(); if (!x) return; Object.assign(o, { year: x.getFullYear() - 2000, month: x.getMonth() + 1, day: x.getDate(), hour: x.getHours(), minute: x.getMinutes(), second: x.getSeconds(), dow: x.getDay() || 7 }); } },
};
export const CARDS = { card: [0x43, 0x8A, 0x1F, 0x2C], fob: [0x9C, 0x27, 0xB1, 0x53] };
