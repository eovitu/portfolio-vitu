// Trilha e efeitos sintetizados em código. Uso: node som.mjs <filme> <saida.wav>
import { writeFileSync } from 'node:fs';
import { filmes } from './partituras.mjs';
const [, , nome, saida] = process.argv;
const f = filmes[nome];
const SR = 48000, N = Math.ceil(f.dur * SR);
const L = new Float32Array(N), R = new Float32Array(N), sL = new Float32Array(N), sR = new Float32Array(N), pump = new Float32Array(N).fill(1);
let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 1073741823.5) - 1;
const hz = (n) => 440 * 2 ** ((n - 69) / 12), T = 2 * Math.PI;
/** g(i, tempo) devolve a amostra; pan de -1 a 1; send manda para a sala. */
function add(at, len, g, { v = 1, pan = 0, send = 0, duck = false } = {}) {
  const a = Math.round(at * SR), n = Math.round(len * SR), l = v * Math.cos((pan + 1) * Math.PI / 4), r = v * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < n; i++) { const k = a + i; if (k < 0) continue; if (k >= N) break; const s = g(i / SR) * (duck ? pump[k] : 1); L[k] += s * l; R[k] += s * r; sL[k] += s * l * send; sR[k] += s * r * send; }
}
const lp = (c) => { let y = 0; return (x, cut = c) => (y += (1 - Math.exp(-T * cut / SR)) * (x - y)); };
const saw = (p) => 2 * (p - Math.floor(p + 0.5));
const I = {
  kick: (t, v = 0.9) => { let p = 0; add(t, 0.35, (s) => { p += (46 + 130 * Math.exp(-s * 38)) / SR; return Math.sin(T * p) * Math.exp(-s * 9) + (s < 0.004 ? rnd() * 0.3 : 0); }, { v }); const a = Math.round(t * SR); for (let i = 0; i < 0.26 * SR && a + i < N; i++) pump[a + i] = Math.min(pump[a + i], 0.25 + 0.75 * (i / (0.26 * SR)) ** 0.8); },
  hat: (t, v = 0.13, pan = 0.2, len = 0.05) => { const f1 = lp(6500); add(t, len * 4, (s) => { const n = rnd(); return (n - f1(n)) * Math.exp(-s / len * 2.2); }, { v, pan, send: 0.05 }); },
  clap: (t, v = 0.4) => { const a = lp(900), b = lp(5200); add(t, 0.28, (s) => { const n = rnd(), e = (s < 0.03 ? 1 - (s % 0.01) * 70 : Math.exp(-(s - 0.03) * 20)); const m = b(n); return (m - a(m)) * e * 1.6; }, { v, send: 0.35 }); },
  bass: (t, n, len, v = 0.34) => { const f1 = lp(400); let p = 0; add(t, len, (s) => { p += hz(n) / SR; return f1(saw(p) * 0.7 + Math.sin(T * p) * 0.9, 180 + 900 * Math.exp(-s * 9)) * Math.min(1, s * 200) * Math.min(1, (len - s) * 60); }, { v, duck: true }); },
  pluck: (t, n, v = 0.16, pan = 0, dec = 7) => { const f1 = lp(2000); let p = 0, q = 0; add(t, 0.9, (s) => { p += hz(n) / SR; q += hz(n) * 1.006 / SR; return f1(saw(p) + saw(q), 500 + 4200 * Math.exp(-s * 14)) * Math.exp(-s * dec) * Math.min(1, s * 400); }, { v, pan, send: 0.4, duck: true }); },
  bell: (t, n, v = 0.12, pan = 0) => { const w = hz(n); add(t, 2.2, (s) => (Math.sin(T * w * s + 1.6 * Math.sin(T * w * 3.5 * s) * Math.exp(-s * 5))) * Math.exp(-s * 2.4) * Math.min(1, s * 300), { v, pan, send: 0.7 }); },
  keys: (t, ns, len, v = 0.09) => ns.forEach((n, j) => { const w = hz(n); add(t + j * 0.012, len, (s) => (Math.sin(T * w * s) + 0.35 * Math.sin(T * w * 2 * s) * Math.exp(-s * 4) + 0.12 * Math.sin(T * w * 5 * s) * Math.exp(-s * 12)) * Math.exp(-s * 1.7) * Math.min(1, s * 220) * Math.min(1, (len - s) * 20), { v, pan: (j - 1.5) * 0.25, send: 0.35 }); }),
  pad: (t, ns, len, v = 0.045) => ns.forEach((n, j) => { const f1 = lp(900); let p = rand(j), q = 0; add(t, len, (s) => { p += hz(n) * 0.997 / SR; q += hz(n) * 1.004 / SR; return f1(saw(p) + saw(q), 700 + 500 * Math.sin(s * 0.8 + j)) * Math.min(1, s * 1.6) * Math.min(1, (len - s) * 1.6); }, { v, pan: (j - 1.5) * 0.45, send: 0.5, duck: true }); }),
  // efeitos
  whoosh: (t, v = 0.3, len = 0.7) => { const a = lp(300), b = lp(1500); add(t - len * 0.6, len, (s) => { const x = s / len, e = x < 0.6 ? (x / 0.6) ** 2.4 : (1 - (x - 0.6) / 0.4) ** 1.6; const m = b(rnd(), 500 + 5500 * e); return (m - a(m)) * e * 1.8; }, { v, send: 0.25 }); },
  hit: (t, v = 0.8) => { let p = 0; const f1 = lp(1800); add(t, 1.4, (s) => { p += (34 + 70 * Math.exp(-s * 16)) / SR; return Math.sin(T * p) * Math.exp(-s * 3.4) + f1(rnd()) * 0.6 * Math.exp(-s * 24); }, { v, send: 0.3 }); },
  stamp: (t, v = 0.8) => { let p = 0; const f1 = lp(2600); add(t, 0.3, (s) => { p += (70 + 150 * Math.exp(-s * 60)) / SR; return Math.sin(T * p) * Math.exp(-s * 18) + f1(rnd()) * Math.exp(-s * 70); }, { v, send: 0.2 }); },
  click: (t, v = 0.2, n = 1900) => add(t, 0.04, (s) => (Math.sin(T * n * s) + rnd() * 0.5) * Math.exp(-s * 160), { v, send: 0.15 }),
  tick: (t, v = 0.13) => add(t, 0.03, (s) => (Math.sin(T * 3100 * s) * 0.7 + rnd() * 0.3) * Math.exp(-s * 220), { v, pan: -0.2, send: 0.1 }),
  print: (t, v = 0.16, len = 0.3) => { const a = lp(1400), b = lp(5200); add(t, len, (s) => { const m = b(rnd()); return (m - a(m)) * (Math.sin(T * 62 * s) > 0 ? 1 : 0.15) * Math.min(1, (len - s) * 40); }, { v, pan: 0.15 }); },
  ball: (t, v = 0.35) => add(t, 0.09, (s) => (Math.sin(T * 820 * s) * 0.8 + Math.sin(T * 1730 * s) * 0.4 + rnd() * 0.3) * Math.exp(-s * 75), { v, send: 0.3 }),
  fuse: (t, len, v = 0.09) => { const a = lp(3500); add(t, len, (s) => { const n = rnd(); return (n - a(n)) * (0.5 + 0.5 * Math.abs(rnd()) ** 6 * 3) * Math.min(1, s * 8) * Math.min(1, (len - s) * 12); }, { v, pan: 0.25 }); },
  riser: (t, len, v = 0.18) => { const b = lp(400); let p = 0; add(t, len, (s) => { const x = s / len; p += (110 * 2 ** (x * 2)) / SR; return (b(rnd(), 300 + 7000 * x * x) + saw(p) * 0.18) * x ** 2.2; }, { v, send: 0.2 }); },
  // o boneco falando: sílabas curtas e tortas
  voz: (t, n, v = 0.2) => { let p = 0; const f1 = lp(1500); add(t, 0.085, (s) => { p += (hz(n) * (1 + 0.16 * Math.sin(s * 60)) ) / SR; return f1(saw(p) * 0.7 + Math.sin(T * p) * 0.6, 700 + 1900 * Math.sin(Math.min(1, s / 0.085) * Math.PI)) * Math.sin(Math.min(1, s / 0.085) * Math.PI); }, { v, send: 0.08 }); },
  ok: (t, v = 0.14) => { I.bell(t, 84, v, -0.1); I.bell(t + 0.09, 91, v, 0.15); },
};
const rand = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
f.toca(I);
// sala simples: atrasos realimentados com filtro
for (const [buf, out, ds] of [[sL, L, [1557, 1867, 2293, 2731]], [sR, R, [1613, 1931, 2357, 2797]]])
  for (const d of ds) { const line = new Float32Array(d); let k = 0, y = 0; for (let i = 0; i < N; i++) { const w = line[k]; y += 0.35 * (w - y); line[k] = buf[i] + y * 0.8; k = (k + 1) % d; out[i] += w * 0.16; } }
let peak = 0; for (let i = 0; i < N; i++) { const e = Math.min(1, i / 240, (N - i) / (0.5 * SR)); L[i] = Math.tanh(L[i] * 1.15) * e; R[i] = Math.tanh(R[i] * 1.15) * e; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const o = Buffer.alloc(44 + N * 4); o.write('RIFF', 0); o.writeUInt32LE(36 + N * 4, 4); o.write('WAVEfmt ', 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(2, 22); o.writeUInt32LE(SR, 24); o.writeUInt32LE(SR * 4, 28); o.writeUInt16LE(4, 32); o.writeUInt16LE(16, 34); o.write('data', 36); o.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { o.writeInt16LE(Math.round(L[i] / peak * 0.89 * 32767), 44 + i * 4); o.writeInt16LE(Math.round(R[i] / peak * 0.89 * 32767), 46 + i * 4); }
writeFileSync(saida, o); console.log(nome, 'pico', peak.toFixed(2));
