// Mar de pontos com o barco da Vela; as mensagens passam boiando.
const C = '#00C8F8';
const onda = (px, z, t) => Math.sin(px / 210 + z * 1.7 + (t / T) * TAU) * 26 + Math.sin(px / 95 - z * 2.3 + (t / T) * TAU * 2) * 9;
const BRANCA = new Path2D('M11 1v19H1.5C6 15 9.6 8.5 11 1z'), AZUL = new Path2D('M13.5 6c1.2 6 4.3 10.7 9 14h-9z');
const barco = () => { x.translate(-12, -22); x.fillStyle = '#fff'; x.fill(BRANCA); x.fillStyle = C; x.fill(AZUL); x.beginPath(); x.moveTo(2, 23.5); x.lineTo(22, 23.5); x.strokeStyle = '#fff'; x.lineWidth = 2; x.lineCap = 'round'; x.stroke(); };
// balão do cliente (azul), da resposta (branco) ou digitando
const balao = (w, h, tipo, t) => { const claro = tipo !== 0; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, claro ? [30, 30, 30, 8] : [30, 30, 8, 30]); x.fillStyle = claro ? BONE : C; x.fill(); if (tipo === 2) { for (let i = 0; i < 3; i++) dot((i - 1) * 30, -Math.max(0, Math.sin((t / T) * TAU * 6 - i * 0.9)) * 12, 9, INK); return; } for (let i = 0; i < 2; i++) box(-w / 2 + 30, -20 + i * 26, (w - 60) * (i ? 0.62 : 1), 12, 6, INK + 'b0'); };
const mar = (de, ate, t) => { for (let k = de; k < ate; k++) { const z = k / 15, py = 470 + z * z * 560 + z * 70, passo = 20 + z * 22; for (let i = -1; i < 1640 / passo; i++) { const px = i * passo + (k % 2) * passo * 0.5, y = onda(px, z, t) * (0.35 + z); dot(px, py + y, (4 + z * 9) * (0.62 - y / 90), C + (k < 3 ? '77' : 'cc')); } } };
const FILA = [[0, 330, 235, 110, 0, 1], [0.27, 165, 300, 116, 1, 1], [0.52, 300, 150, 92, 2, 1], [0.76, 150, 250, 110, 0, 0.9]];
run((t) => {
  glow(C, '4a'); const p = t / T;
  FILA.forEach(([f, py, w, h, tipo, s]) => { const px = mod(f + p, 1) * 2100 - 250; at(px, py + Math.sin(p * TAU * 2 + f * 9) * 14, Math.sin(p * TAU + f * 7) * 0.06, s, () => balao(w, h, tipo, t)); });
  mar(0, 5, t);
  at(800, 545 + onda(800, 0.33, t) * 0.8, Math.sin(p * TAU + 0.6) * 0.09, 17, barco);
  mar(5, 16, t);
});
