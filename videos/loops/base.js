// Base dos loops: 1600x1000, 6 s, começo igual ao fim. O miolo (570 a 1030) é o que aparece no celular.
const T = 6, TAU = Math.PI * 2, INK = '#0b0b0b', BONE = '#ededeb';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const back = (x) => { x = clamp(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };
const mod = (a, n) => ((a % n) + n) % n;
const rand = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const cv = document.querySelector('#c'), x = cv.getContext('2d');
const at = (px, py, r, s, fn) => { x.save(); x.translate(px, py); x.rotate(r); x.scale(s, s); fn(); x.restore(); };
const box = (a, b, w, h, r, fill, stroke, lw = 3) => { x.beginPath(); x.roundRect(a, b, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } };
const dot = (a, b, r, fill) => { x.beginPath(); x.arc(a, b, Math.max(0, r), 0, TAU); x.fillStyle = fill; x.fill(); };
const poly = (pts, fill, stroke, lw = 3) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.lineJoin = 'round'; x.stroke(); } };
const glow = (c, a = '55') => { x.fillStyle = INK; x.fillRect(0, 0, 1600, 1000); const g = x.createRadialGradient(900, 260, 0, 900, 260, 1100); g.addColorStop(0, c + a); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 1600, 1000); };
const run = (draw) => { const tl = gsap.timeline({ paused: true }); tl.set({}, {}, T); const go = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; draw(tl.time() % T); }; tl.eventCallback('onUpdate', go); document.fonts.ready.then(go); go(); window.__timelines = { main: tl }; };
