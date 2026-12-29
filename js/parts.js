// Every part in the kit: its legs, how it plugs in, and how it behaves.
// Breadboard rows: 0-4 are the back half (a-e), 5-9 the front half (f-j).
export const HOLE_Z = [-5.5, -4.5, -3.5, -2.5, -1.5, 1.5, 2.5, 3.5, 4.5, 5.5];

class Duty { // average brightness of something that switches faster than the eye can see
  constructor(n) { this.on = new Float32Array(n); this.lv = new Float32Array(n); this.out = new Float32Array(n); this.t = 0; this.t0 = 0; }
  tick(t) { const d = t - this.t; if (d > 0) { for (let i = 0; i < this.lv.length; i++) this.on[i] += this.lv[i] * d; this.t = t; } else if (d < 0) this.clear(t); }
  take(t) { this.tick(t); const d = t - this.t0; if (d > 0) { for (let i = 0; i < this.lv.length; i++) { this.out[i] += (this.on[i] / d - this.out[i]) * (d > 30000 ? 1 : 0.55); this.on[i] = 0; } this.t0 = t; } return this.out; }
  clear(t = 0) { this.on.fill(0); this.lv.fill(0); this.out.fill(0); this.t = this.t0 = t; }
}
const lit = n => ({ duty: new Duty(n), off() { this.duty.clear(); }, frame() { this.vis = this.duty.take(this.R.t); } });
const LEG1 = { g: 'top edge, 1st leg', f: 'top edge, 2nd leg', a: 'top edge, 4th leg', b: 'top edge, 5th leg', e: 'bottom edge, 1st leg', d: 'bottom edge, 2nd leg', c: 'bottom edge, 4th leg', dp: 'bottom edge, 5th leg' };
const SEGS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'];
const sink = (R, p) => p === 'GND' ? 1 : typeof p === 'number' && R.pins[p].mode === 1 ? 1 - R.level(p) : 0;

export const REMOTE = [['CH-', 0x45], ['CH', 0x46], ['CH+', 0x47], ['|<<', 0x44], ['>>|', 0x40], ['>||', 0x43], ['-', 0x07], ['+', 0x15], ['EQ', 0x09], ['0', 0x16], ['100+', 0x19], ['200+', 0x0D], ['1', 0x0C], ['2', 0x18], ['3', 0x5E], ['4', 0x08], ['5', 0x1C], ['6', 0x5A], ['7', 0x42], ['8', 0x52], ['9', 0x4A]];
export const KEYS = ['123A', '456B', '789C', '*0#D'];

/* board(b, c, p): plug into the breadboard starting at column c.  mod: sits beside it on jumper wires. */
export const PARTS = {
  led: {
    name: 'LED', legs: { A: 9 }, w: 7, variants: ['red', 'green', 'yellow', 'blue', 'white'],
    title: p => `${p.color || 'red'} LED`,
    board(b, c, p) {
      b.place(p, `Push the ${p.title} into the breadboard with its two legs in different columns. The long leg goes on the left.`, { A: [c + 3, 6], K: [c + 4, 6] });
      b.res('220', [c, 8], [c + 3, 8], `Put one end of a 220 ohm resistor in the same column as the long leg of the ${p.title}. The other end goes in an empty column to the left.`);
      b.wire([c, 6], p.pins.A, `Join the free end of that resistor to ${b.pn(p.pins.A)} on the Uno.`);
      b.wire([c + 4, 8], '-', `Join the short leg of the ${p.title} to the blue (-) rail.`);
      p.net = { A: ['R', p.pins.A], K: ['GND'] };
    },
    sim: () => ({ ...lit(1), change() { this.duty.tick(this.R.t); const v = this.R.level(this.pins.A); if (v > .5 && this.duty.lv[0] <= .5) this.rises = (this.rises || 0) + 1; this.duty.lv[0] = v; } }),
  },
  button: {
    name: 'Push button', legs: { A: 2 }, w: 5,
    board(b, c, p) {
      b.place(p, `Press the ${p.title} in so it sits across the middle gap, with two legs on each side.`, { A: [c, 5], B: [c + 2, 5], A2: [c, 4], B2: [c + 2, 4] });
      b.wire([c, 7], p.pins.A, `Join the left leg of the ${p.title} to ${b.pn(p.pins.A)}.`);
      b.wire([c + 2, 7], '-', `Join the right leg of the ${p.title} to the blue (-) rail.`);
      p.net = { A: [p.pins.A], B: ['GND'], A2: [p.pins.A], B2: ['GND'] };
    },
    ui: [{ k: 'hold', key: 'down', label: 'Press' }],
    sim: () => ({ s: { down: false }, drive() { return this.s.down ? 0 : null; } }),
  },
  tilt: {
    name: 'Tilt switch', legs: { A: 2 }, w: 5,
    board(b, c, p) {
      b.place(p, 'Stand the tilt switch in the breadboard with its two legs in different columns. It works either way round.', { A: [c, 7], B: [c + 2, 7] });
      b.wire([c, 9], p.pins.A, `Join one leg of the tilt switch to ${b.pn(p.pins.A)}.`);
      b.wire([c + 2, 9], '-', 'Join its other leg to the blue (-) rail.');
      p.net = { A: [p.pins.A], B: ['GND'] };
    },
    ui: [{ k: 'toggle', key: 'tilted', label: 'Tip it over' }],
    sim: () => ({ s: { tilted: false }, drive() { return this.s.tilted ? null : 0; } }),
  },
  pot: {
    name: 'Potentiometer', legs: { W: 'A0' }, w: 7,
    board(b, c, p) {
      b.place(p, 'Push the potentiometer in with its three legs in three different columns.', { L: [c, 6], W: [c + 2, 6], R: [c + 4, 6] });
      b.wire([c, 8], '+', 'Join its left leg to the red (+) rail.');
      b.wire([c + 2, 8], p.pins.W, `Join its middle leg to ${b.pn(p.pins.W)}.`);
      b.wire([c + 4, 8], '-', 'Join its right leg to the blue (-) rail.');
      p.net = { L: ['5V'], W: [p.pins.W], R: ['GND'] };
    },
    ui: [{ k: 'range', key: 'v', label: 'Knob', min: 0, max: 100, unit: '%' }],
    sim: () => ({ s: { v: 40 }, drive() { return this.s.v / 20; } }),
  },
  ldr: {
    name: 'Photoresistor', legs: { S: 'A0' }, w: 7,
    board(b, c, p) {
      b.place(p, 'Push the photoresistor in with its two legs in different columns. It works either way round.', { P: [c, 6], S: [c + 2, 6] });
      b.wire([c, 8], '+', 'Join its left leg to the red (+) rail.');
      b.res('10k', [c + 2, 8], [c + 5, 8], 'Put a 10k ohm resistor from the column of its right leg to an empty column further right.');
      b.wire([c + 5, 9], '-', 'Join the free end of the 10k resistor to the blue (-) rail.');
      b.wire([c + 2, 7], p.pins.S, `Join the column where the photoresistor meets the 10k resistor to ${b.pn(p.pins.S)}.`);
      p.net = { P: ['5V'], S: [p.pins.S, 'R', 'GND'] };
    },
    ui: [{ k: 'range', key: 'light', label: 'Light', min: 0, max: 100, unit: '%' }],
    sim: () => ({ s: { light: 70 }, drive() { const r = 200 * 10 ** (-this.s.light / 100 * 2.6); return 50 / (r + 10) + (Math.random() - .5) * .01; } }),
  },
  lm35: {
    name: 'LM35 temperature sensor', legs: { OUT: 'A0' }, w: 5,
    board(b, c, p) {
      b.place(p, 'Push the LM35 in with its flat, printed side facing you and its three legs in three columns.', { V: [c, 6], OUT: [c + 1, 6], G: [c + 2, 6] });
      b.wire([c, 8], '+', 'Join its left leg to the red (+) rail.');
      b.wire([c + 1, 8], p.pins.OUT, `Join its middle leg to ${b.pn(p.pins.OUT)}.`);
      b.wire([c + 2, 8], '-', 'Join its right leg to the blue (-) rail. If the sensor gets hot, pull the power: it is in backwards.');
      p.net = { V: ['5V'], OUT: [p.pins.OUT], G: ['GND'] };
    },
    ui: [{ k: 'range', key: 'temp', label: 'Temperature', min: 5, max: 60, unit: '°C' }],
    sim: () => ({ s: { temp: 29 }, drive() { return this.s.temp / 100 + (Math.random() - .5) * .006; } }),
  },
  flame: {
    name: 'Flame sensor', legs: { S: 'A0' }, w: 7,
    board(b, c, p) {
      b.place(p, 'Push the flame sensor (the black, LED-shaped part) in with its short leg on the left.', { K: [c, 6], S: [c + 1, 6] });
      b.wire([c, 8], '+', 'Join its short leg to the red (+) rail. Yes, this is backwards compared to an LED.');
      b.res('10k', [c + 1, 8], [c + 4, 8], 'Put a 10k ohm resistor from the column of its long leg to an empty column further right.');
      b.wire([c + 4, 9], '-', 'Join the free end of the 10k resistor to the blue (-) rail.');
      b.wire([c + 1, 7], p.pins.S, `Join the column of its long leg to ${b.pn(p.pins.S)}.`);
      p.net = { K: ['5V'], S: [p.pins.S, 'R', 'GND'] };
    },
    ui: [{ k: 'range', key: 'fire', label: 'Flame', min: 0, max: 100, unit: '%' }],
    sim: () => ({ s: { fire: 0 }, drive() { const f = this.s.fire / 100; return .1 + 4.5 * f ** 1.3 + (f ? (Math.random() - .5) * .25 * f : Math.random() * .02); } }),
  },
  irrecv: {
    name: 'Infrared receiver', legs: { OUT: 2 }, w: 5,
    board(b, c, p) {
      b.place(p, 'Push the infrared receiver in with its round bump facing you.', { OUT: [c, 6], G: [c + 1, 6], V: [c + 2, 6] });
      b.wire([c, 8], p.pins.OUT, `Join its left leg (OUT) to ${b.pn(p.pins.OUT)}.`);
      b.wire([c + 1, 8], '-', 'Join its middle leg (GND) to the blue (-) rail.');
      b.wire([c + 2, 8], '+', 'Join its right leg (VCC) to the red (+) rail.');
      p.net = { OUT: [p.pins.OUT], G: ['GND'], V: ['5V'] };
    },
    ui: [{ k: 'remote' }],
    sim: () => ({ q: [], flash: 0, off() { this.q.length = 0; }, press(code) { if (this.R.running) this.q.push(code); this.flash = 1; }, drive() { return 5; }, frame(dt) { this.flash = Math.max(0, this.flash - dt * 4); } }),
  },
  buzzer: {
    name: 'Active buzzer', legs: { P: 8 }, w: 6,
    board(b, c, p) {
      b.place(p, 'Push the active buzzer in with its + leg (the longer one) on the left.', { P: [c, 6], N: [c + 3, 6] });
      b.wire([c, 9], p.pins.P, `Join its + leg to ${b.pn(p.pins.P)}.`);
      b.wire([c + 3, 9], '-', 'Join its other leg to the blue (-) rail.');
      p.net = { P: [p.pins.P], N: ['GND'] };
    },
    sim: () => ({ ...lit(1), change() { this.duty.tick(this.R.t); const q = this.R.pins[this.pins.P]; this.duty.lv[0] = q.tone ? .5 : this.R.level(this.pins.P) > .1 ? 1 : 0; }, sound() { return this.vis?.[0] > .08 ? { f: 2300, v: Math.min(1, this.vis[0]) } : null; } }),
  },
  piezo: {
    name: 'Passive buzzer', legs: { P: 8 }, w: 9,
    board(b, c, p) {
      b.place(p, 'Push the passive buzzer in with its + leg on the left. It is usually the one with the green board showing underneath.', { P: [c + 3, 6], N: [c + 6, 6] });
      b.res('220', [c, 8], [c + 3, 8], 'Put a 220 ohm resistor from the column of its + leg to an empty column on the left. It protects the Uno pin.');
      b.wire([c, 6], p.pins.P, `Join the free end of that resistor to ${b.pn(p.pins.P)}.`);
      b.wire([c + 6, 9], '-', 'Join the other leg of the buzzer to the blue (-) rail.');
      p.net = { P: ['R', p.pins.P], N: ['GND'] };
    },
    sim: () => ({ sound() { const t = this.R.pins[this.pins.P].tone; return t ? { f: t.f, v: 1 } : null; } }),
  },
  seg1: {
    name: '1-digit display', legs: { a: 2, b: 3, c: 4, d: 5, e: 6, f: 7, g: 8 }, w: 11,
    board(b, c, p) {
      const L = { e: [c, 7], d: [c + 1, 7], COM: [c + 2, 7], c: [c + 3, 7], dp: [c + 4, 7], g: [c, 3], f: [c + 1, 3], COM2: [c + 2, 3], a: [c + 3, 3], b: [c + 4, 3] };
      b.place(p, 'Push the 1-digit display in so it straddles the middle gap, with the dot at the bottom right.', L);
      b.res('220', [c + 2, 8], [c + 8, 8], 'Put a 220 ohm resistor from the middle leg on the bottom edge (the shared minus) to an empty column on the right.');
      b.wire([c + 8, 9], '-', 'Join the free end of that resistor to the blue (-) rail.');
      p.net = { COM: ['R', 'GND'], COM2: ['R', 'GND'] };
      for (const s of SEGS) if (p.pins[s] !== undefined) { b.wire([L[s][0], L[s][1] === 7 ? 9 : 1], p.pins[s], `Segment ${s} (${LEG1[s]}) to ${b.pn(p.pins[s])}.`); p.net[s] = [p.pins[s]]; }
    },
    sim: () => ({ ...lit(8), change() { this.duty.tick(this.R.t); SEGS.forEach((s, i) => { this.duty.lv[i] = this.pins[s] === undefined ? 0 : this.R.level(this.pins[s]); }); } }),
  },
  sr595: {
    name: '74HC595 with a digit', legs: { DS: 11, SHCP: 13, STCP: 12 }, w: 24,
    board(b, c, p) {
      const F = ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'GND'], B = ['VCC', 'Q0', 'DS', 'OE', 'STCP', 'SHCP', 'MR', 'Q7S'], L = {};
      F.forEach((n, i) => { L[n] = [c + i, 5]; }); B.forEach((n, i) => { L[n] = [c + i, 4]; });
      const d = c + 14;
      const D = { e: [d, 7], d: [d + 1, 7], COM: [d + 2, 7], c: [d + 3, 7], dp: [d + 4, 7], g: [d, 3], f: [d + 1, 3], COM2: [d + 2, 3], a: [d + 3, 3], b: [d + 4, 3] };
      b.place(p, 'Push the 74HC595 chip in across the middle gap, with the notch on its left end. Then plug the 1-digit display in further right, dot at the bottom right.', { ...L, ...D });
      b.wire([c, 2], '+', 'Chip power: top edge, 1st leg (VCC) to the red (+) rail.');
      b.wire([c + 6, 2], '+', 'Chip reset off: top edge, 7th leg (MR) to the red (+) rail.');
      b.wire([c + 3, 2], '-', 'Outputs on: top edge, 4th leg (OE) to the blue (-) rail.');
      b.wire([c + 7, 8], '-', 'Chip ground: bottom edge, last leg (GND) to the blue (-) rail.');
      b.wire([c + 2, 1], p.pins.DS, `Data: top edge, 3rd leg (DS) to ${b.pn(p.pins.DS)}.`);
      b.wire([c + 4, 1], p.pins.STCP, `Latch: top edge, 5th leg (STCP) to ${b.pn(p.pins.STCP)}.`);
      b.wire([c + 5, 1], p.pins.SHCP, `Clock: top edge, 6th leg (SHCP) to ${b.pn(p.pins.SHCP)}.`);
      p.net = { VCC: ['5V'], MR: ['5V'], OE: ['GND'], GND: ['GND'], DS: [p.pins.DS], STCP: [p.pins.STCP], SHCP: [p.pins.SHCP], COM: ['R', 'GND'], COM2: ['R', 'GND'] };
      SEGS.forEach((s, i) => { const q = 'Q' + i; b.wire([L[q][0], L[q][1] === 5 ? 7 + i % 2 : 0], [D[s][0], D[s][1] === 7 ? 9 - i % 2 : i % 2], `Chip output ${q} (${i ? `bottom edge, ${['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'][i - 1]} leg` : 'top edge, 2nd leg'}) to segment ${s === 'dp' ? 'dp, the dot' : s} of the display (${LEG1[s]}).`); p.net[q] = [['=', s]]; });
      b.res('220', [d + 2, 6], [d + 7, 6], 'Put a 220 ohm resistor from the middle leg on the bottom edge of the display to an empty column on the right.');
      b.wire([d + 7, 8], '-', 'Join the free end of that resistor to the blue (-) rail.');
    },
    sim: () => ({ ...lit(8), sh: 0, st: 0, c0: false, l0: false,
      change(leg) { const R = this.R; if (leg === 'DS') return; const c = R.hi(this.pins.SHCP), l = R.hi(this.pins.STCP);
        if (c && !this.c0) this.sh = (this.sh << 1 | (R.hi(this.pins.DS) ? 1 : 0)) & 255; this.c0 = c;
        if (l && !this.l0) { this.st = this.sh; this.duty.tick(R.t); for (let i = 0; i < 8; i++) this.duty.lv[i] = this.st >> i & 1; } this.l0 = l; } }),
  },
  seg4: {
    name: '4-digit display', legs: { a: 2, b: 3, c: 4, d: 5, e: 6, f: 7, g: 8, D1: 10, D2: 11, D3: 12, D4: 13 }, w: 18,
    board(b, c0, p) {
      const c = c0 + 5, L = { e: [c, 7], d: [c + 1, 7], dp: [c + 2, 7], c: [c + 3, 7], g: [c + 4, 7], D4: [c + 5, 7], D1: [c, 3], a: [c + 1, 3], f: [c + 2, 3], D2: [c + 3, 3], D3: [c + 4, 3], b: [c + 5, 3] };
      b.place(p, 'Push the 4-digit display in across the middle gap, with the dots along the bottom.', L);
      const T = { a: 'top edge, 2nd leg', f: 'top edge, 3rd leg', b: 'top edge, 6th leg', e: 'bottom edge, 1st leg', d: 'bottom edge, 2nd leg', dp: 'bottom edge, 3rd leg', c: 'bottom edge, 4th leg', g: 'bottom edge, 5th leg' };
      p.net = {};
      for (const s of SEGS) if (p.pins[s] !== undefined) { b.wire([L[s][0], L[s][1] === 7 ? 9 : 0], p.pins[s], `Segment ${s} (${T[s]}) to ${b.pn(p.pins[s])}.`); p.net[s] = [p.pins[s]]; }
      const R4 = { D1: [[c, 1], [c - 5, 1], 'top edge, 1st leg'], D2: [[c + 3, 1], [c + 8, 1], 'top edge, 4th leg'], D3: [[c + 4, 2], [c + 10, 2], 'top edge, 5th leg'], D4: [[c + 5, 8], [c + 10, 8], 'bottom edge, 6th leg'] };
      for (const [k, [x, y, w]] of Object.entries(R4)) { b.res('220', x, y, `Digit ${k[1]}: a 220 ohm resistor from its leg (${w}) to an empty column.`); b.wire([y[0], y[1] < 5 ? 0 : 9], p.pins[k], `Join the free end of that resistor to ${b.pn(p.pins[k])}.`); p.net[k] = ['R', p.pins[k]]; }
    },
    sim: () => ({ ...lit(32), change() { const R = this.R; this.duty.tick(R.t); for (let d = 0; d < 4; d++) { const k = sink(R, this.pins['D' + (d + 1)]); SEGS.forEach((s, i) => { this.duty.lv[d * 8 + i] = k && this.pins[s] !== undefined ? k * R.level(this.pins[s]) : 0; }); } } }),
  },

  /* ---- modules on their own little boards ---- */
  rgb: { name: 'RGB LED module', legs: { R: 9, G: 6, B: 5 }, mod: 'back', size: [8, 6], power: { '-': '-' },
    note: { R: 'R (red)', G: 'G (green)', B: 'B (blue)', '-': 'the - pin' },
    sim: () => ({ ...lit(3), change() { this.duty.tick(this.R.t); ['R', 'G', 'B'].forEach((k, i) => { this.duty.lv[i] = this.R.level(this.pins[k]); }); } }) },
  dht11: { name: 'DHT11 module', legs: { S: 2 }, mod: 'back', size: [7, 12], power: { '+': '+', '-': '-' }, note: { S: 'S (signal)', '+': 'the + pin (middle)', '-': 'the - pin' },
    ui: [{ k: 'range', key: 'temp', label: 'Temperature', min: 0, max: 50, unit: '°C' }, { k: 'range', key: 'hum', label: 'Humidity', min: 20, max: 90, unit: '%' }],
    sim: () => ({ s: { temp: 30, hum: 68 } }) },
  servo: { name: 'SG90 servo', legs: { S: 9 }, mod: 'back', size: [14, 14], power: { '+': '+', '-': '-' }, note: { S: 'the orange wire (signal)', '+': 'the red wire', '-': 'the brown wire' },
    sim: () => ({ ang: 90, frame(dt) { const t = this.R.pins[this.pins.S].servo; if (t === null || !this.R.running) return; const d = t - this.ang, m = 500 * dt; this.ang += Math.max(-m, Math.min(m, d)); } }) },
  stepper: { name: 'Stepper motor and driver', legs: { IN1: 8, IN2: 9, IN3: 10, IN4: 11 }, mod: 'back', size: [30, 14], power: { '+': '+', '-': '-' }, note: { '+': 'the driver\'s + pin', '-': 'the driver\'s - pin' },
    sim: () => ({ half: 0, ph: null, last: 0, coils: [0, 0, 0, 0], off() { this.ph = null; this.coils = [0, 0, 0, 0]; },
      change() { const k = [1, 2, 3, 4].map(i => this.R.hi(this.pins['IN' + i]) ? 1 : 0); this.coils = k; const ph = { 1000: 0, 1100: 1, '0100': 2, '0110': 3, '0010': 4, '0011': 5, '0001': 6, 1001: 7 }[k.join('')]; if (ph === undefined) return;
        if (this.ph !== null) { const d = ((ph - this.ph + 12) % 8) - 4; const dt = this.R.t - this.last; if (Math.abs(d) <= 2 && d && dt > 850 * Math.abs(d)) this.half += d; } if (ph !== this.ph) this.last = this.R.t; this.ph = ph; } }) },
  lcd: { name: 'LCD 1602 (I2C)', legs: { SDA: 'A4', SCL: 'A5' }, fixed: 1, mod: 'back', size: [32, 15], power: { GND: '-', VCC: '+' },
    sim: () => ({ ram: [[], []], cg: [], c: 0, r: 0, on: false, light: false, clear() { this.ram = [Array(40).fill(32), Array(40).fill(32)]; this.c = this.r = 0; }, off() { this.on = false; this.light = false; this.clear(); this.cg = []; }, text() { return this.ram.map(r => String.fromCharCode(...r.slice(0, 16))); } }) },
  matrix: { name: '8x8 dot matrix (MAX7219)', legs: { DIN: 12, CS: 10, CLK: 11 }, mod: 'back', size: [14, 21], power: { VCC: '+', GND: '-' },
    sim: () => ({ rows: Array(8).fill(0), on: false, bright: 8, off() { this.rows.fill(0); this.on = false; } }) },
  joystick: { name: 'Joystick module', legs: { VRX: 'A0', VRY: 'A1', SW: 2 }, mod: 'front', size: [11, 14], power: { GND: '-', '+5V': '+' },
    ui: [{ k: 'stick' }],
    sim: () => ({ s: { x: 0, y: 0, down: false }, drive(l) { return l === 'SW' ? (this.s.down ? 0 : null) : l === 'VRX' ? 2.5 + 2.5 * this.s.x : 2.5 + 2.5 * this.s.y; } }) },
  keypad: { name: '4x4 keypad', legs: { R1: 9, R2: 8, R3: 7, R4: 6, C1: 5, C2: 4, C3: 3, C4: 2 }, mod: 'front', size: [28, 32], power: {}, note: { R1: 'the 1st wire of the ribbon, counting from the left (row 1)', R2: 'the 2nd wire (row 2)', R3: 'the 3rd wire (row 3)', R4: 'the 4th wire (row 4)', C1: 'the 5th wire (column 1)', C2: 'the 6th wire (column 2)', C3: 'the 7th wire (column 3)', C4: 'the 8th wire (column 4)' },
    ui: [{ k: 'keypad' }], sim: () => ({ down: '' }) },
  rfid: { name: 'RFID reader RC522', legs: { SDA: 10, SCK: 13, MOSI: 11, MISO: 12, RST: 9 }, mod: 'front', size: [17, 25], power: { GND: '-', '3.3V': '3.3V' }, note: { '3.3V': 'the 3.3V pin (never 5V, that kills it)' },
    ui: [{ k: 'cards' }], sim: () => ({ card: null }) },
  relay: { name: 'Relay module', legs: { S: 7 }, mod: 'back', size: [11, 18], power: { '+': '+', '-': '-' }, note: { S: 'S (signal, sometimes marked IN)' },
    sim: () => ({ on: false, clicks: 0, off() { this.on = false; }, change() { const h = this.R.hi(this.pins.S); if (h !== this.on) this.clicks++; this.on = h; } }) },
  rtc: { name: 'DS1302 clock module', legs: { CLK: 7, DAT: 6, RST: 5 }, mod: 'back', size: [10, 18], power: { VCC: '+', GND: '-' },
    sim: () => ({ halted: true, base: Date.UTC(2000, 0, 1), at: 0, set(d) { this.base = d.getTime(); this.at = Date.now(); }, now() { return this.halted ? new Date(2000, 0, 1) : new Date(this.base + Date.now() - this.at); } }) },
  water: { name: 'Water level sensor', legs: { S: 'A0' }, mod: 'back', size: [9, 26], power: { '+': '+', '-': '-' }, note: { S: 'S (signal)' },
    ui: [{ k: 'range', key: 'lvl', label: 'Water', min: 0, max: 100, unit: '%' }], sim: () => ({ s: { lvl: 0 }, drive() { return 3.4 * Math.sqrt(this.s.lvl / 100) + Math.random() * .015; } }) },
  sound: { name: 'Sound sensor', legs: { AO: 'A0', DO: 7 }, mod: 'back', size: [8, 15], power: { G: '-', '+': '+' },
    ui: [{ k: 'tap', key: 'clap', label: 'Clap' }, { k: 'range', key: 'noise', label: 'Background noise', min: 0, max: 100, unit: '%' }],
    sim: () => ({ s: { noise: 8 }, at: -1e9, clap() { this.at = this.R.t; }, off() { this.at = -1e9; }, amp() { const d = (this.R.t - this.at) / 1000; return Math.min(1, this.s.noise / 130 + (d >= 0 && d < 160 ? 1 - d / 160 : 0)); }, drive(l) { const a = this.amp(); return l === 'DO' ? (a > .55 ? 5 : 0) : Math.max(0, Math.min(5, 2.5 + 2.4 * a * Math.sin(this.R.t / 310 + Math.random()))); } }) },
  sonar: { name: 'HC-SR04 distance sensor', legs: { TRIG: 9, ECHO: 10 }, mod: 'back', size: [18, 8], power: { VCC: '+', GND: '-' }, note: { TRIG: 'Trig', ECHO: 'Echo', VCC: 'Vcc', GND: 'Gnd' },
    ui: [{ k: 'range', key: 'cm', label: 'Distance', min: 2, max: 300, unit: 'cm' }],
    sim: () => ({ s: { cm: 80 }, up: 0, armed: -1e9, hi: false, change(l) { if (l !== 'TRIG') return; const h = this.R.hi(this.pins.TRIG); if (h && !this.hi) this.up = this.R.t; if (!h && this.hi && this.R.t - this.up >= 8) this.armed = this.R.t; this.hi = h; },
      pulse(l) { if (l !== 'ECHO') return 0; if (this.R.t - this.armed > 2000) { this.R.hint('trg', 'The sensor heard no trigger. Hold Trig HIGH for 10 microseconds, then LOW, then listen.'); return 0; } this.armed = -1e9; return (this.s.cm + (Math.random() - .5) * .3) * 58.3; }, drive(l) { return l === 'ECHO' ? 0 : null; } }) },
};
for (const [k, d] of Object.entries(PARTS)) d.type = k;

const SIG = ['#e8b92e', '#3f9e5a', '#3a7bd0', '#e9e6dc', '#8b5fc4', '#e07a2f', '#59b7b0', '#c65d93'];
export const pinNum = p => typeof p === 'string' && /^A\d$/.test(p) ? 14 + +p[1] : p;
export const pinText = p => p === 'GND' || p === '5V' || p === '3.3V' ? `${p} on the Uno` : `pin ${typeof p === 'number' && p > 13 ? 'A' + (p - 14) : p}`;

// Turn a parts list into breadboard positions, wires and build steps.
export function layout(spec) {
  const steps = [], parts = [], used = { f: new Set(), b: new Set() }; let col = 3, sig = 0, plus = false, minus = false, back = false, front = false;
  const list = spec.map((s, i) => { const d = PARTS[s.type]; const p = { ...s, id: s.id || s.type + (i + 1), d, pins: { ...d.legs, ...s.pins } }; p.title = s.title || (d.title ? d.title(p) : d.name); return p; });
  const main = list.some(p => !p.d.mod || p.d.mod === 'front' && Object.keys(p.d.power).length) ? 'f' : 'b';
  const rail = (side, pol, near) => { if (pol === '+') plus = true; else minus = true; if (side === 'f') front = true; else back = true; const s = used[side]; let c = Math.max(1, Math.round(near)); for (let k = 0; k < 70; k++) { for (const x of [c + k, c - k]) if (x > 1 && x < 62 && x % 6 && !s.has(pol + x)) { s.add(pol + x); return { k: 'r', side, pol, c: x }; } } };
  const end = (e, near, side = 'f') => Array.isArray(e) ? { k: 'h', c: e[0], r: e[1] } : e === '+' || e === '-' ? rail(side, e, near) : e?.k ? e : { k: 'u', p: String(typeof e === 'number' && e > 13 ? 'A' + (e - 14) : e) };
  const color = e => e === '+' ? '#d23b2f' : e === '-' ? '#23262a' : e === '3.3V' ? '#e07a2f' : SIG[sig++ % SIG.length];
  let cur;
  const b = {
    pn: pinText,
    place(p, text, legs) { p.holes = legs; steps.push({ text, items: [{ k: 'part', p }] }); },
    res(v, a, z, text) { steps.push({ text, items: [{ k: 'res', v, a: end(a), z: end(z), p: cur }] }); },
    wire(a, z, text) { const A = end(a, 0), side = A.k === 'h' && A.r < 5 ? 'b' : 'f'; steps.push({ text, items: [{ k: 'wire', a: A, z: end(z, A.c, side), color: color(z), p: cur }] }); },
  };
  for (const p of list) if (!p.d.mod) { cur = p; p.d.board(b, col, p); p.col = col; col += p.d.w; parts.push(p); }
  const cols = col > 31 ? 63 : 30;
  const rows = { back: list.filter(p => p.d.mod === 'back'), front: list.filter(p => p.d.mod === 'front') };
  for (const [side, ms] of Object.entries(rows)) {
    const W = ms.reduce((a, p) => a + p.d.size[0] + 4, -4); let x = Math.max(-30, (side === 'back' ? cols / 2 - 6 : cols / 2 - 8) - W / 2);
    for (const p of ms) { p.x = x + p.d.size[0] / 2; p.z = (side === 'back' ? -1 : 1) * (17 + p.d.size[1] / 2); x += p.d.size[0] + 4; }
  }
  for (const p of [...rows.back, ...rows.front]) {
    cur = p; parts.push(p); p.net = {}; const side = p.d.mod === 'back' ? 'b' : 'f';
    steps.push({ text: `Put the ${p.title} ${side === 'b' ? 'behind' : 'in front of'} the breadboard. It stays off the board and connects with jumper wires.`, items: [{ k: 'part', p }] });
    const go = (leg, to) => { const Z = end(to, p.x, side); steps.push({ text: `${p.title}: ${p.d.note?.[leg] || leg} to ${to === '+' ? 'the red (+) rail' : to === '-' ? 'the blue (-) rail' : pinText(pinNum(to))}.`, items: [{ k: 'wire', a: { k: 'm', p, leg }, z: Z, color: color(to), p }] }); p.net[leg] = [to === '+' ? '5V' : to === '-' ? 'GND' : to]; };
    for (const [leg, to] of Object.entries(p.d.power)) go(leg, to);
    for (const [leg, to] of Object.entries(p.pins)) go(leg, to);
  }
  const pw = [], m = front ? 'f' : main === 'f' && !back ? 'f' : 'b', U = p => ({ k: 'u', p }), rn = side => side === 'f' ? 'nearest you' : 'at the back';
  const both = front && back;
  if (minus) pw.push({ text: `Join GND on the Uno to the blue (-) rail ${rn(m)}. Every part that needs GND will share it.`, items: [{ k: 'wire', a: U('GND'), z: { k: 'r', side: m, pol: '-', c: 1 }, color: '#23262a' }] });
  if (plus) pw.push({ text: `Join 5V on the Uno to the red (+) rail ${rn(m)}.`, items: [{ k: 'wire', a: U('5V'), z: { k: 'r', side: m, pol: '+', c: 1 }, color: '#d23b2f' }] });
  if (both) {
    if (minus) pw.push({ text: 'Join the front blue (-) rail to the back blue (-) rail. The two sides are not connected inside the breadboard.', items: [{ k: 'wire', a: { k: 'r', side: 'f', pol: '-', c: cols }, z: { k: 'r', side: 'b', pol: '-', c: cols }, color: '#23262a' }] });
    if (plus) pw.push({ text: 'Do the same for the two red (+) rails.', items: [{ k: 'wire', a: { k: 'r', side: 'f', pol: '+', c: cols - 1 }, z: { k: 'r', side: 'b', pol: '+', c: cols - 1 }, color: '#d23b2f' }] });
  }
  return { cols, parts, steps: [...pw, ...steps] };
}

export function makeSims(parts) {
  return parts.map(p => { const s = p.d.sim(); s.type = p.type; s.id = p.id; s.part = p; if (p.set) Object.assign(s.s, p.set); s.pins = Object.fromEntries(Object.entries(p.pins).map(([k, v]) => [k, pinNum(v)])); p.sim = s; return s; });
}
