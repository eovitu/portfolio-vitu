// Vagas vazias passam pelo meio, recebem uma pessoa e saem fechadas.
const C = '#FF8A4C', GAP = 440;
run((t) => { glow(C); at(800, 420, -0.12, 1, () => { for (let r = -2; r <= 2; r++) { const dir = r % 2 ? -1 : 1; for (let i = -4; i <= 4; i++) { const k = i * GAP + (mod(r, 2) ? GAP / 2 : 0) + (t / T) * GAP, px = k * dir, s = (k + 150) / 260, inn = smooth(s), ok = back((s - 0.8) / 0.45);
  at(px, r * 235, 0, 1, () => { box(-190, -95, 380, 190, 34, inn > 0.98 ? C : null, C, 4); if (inn <= 0.98) { x.globalAlpha = inn ** 6; box(-190, -95, 380, 190, 34, C); x.globalAlpha = 1; } const ink = inn > 0.85 ? INK : C;
    x.globalAlpha = inn > 0.85 ? 0.85 : 0.55; box(-40, -42, 180, 20, 10, ink); box(-40, 0, 130, 16, 8, ink); box(-40, 32, 90, 16, 8, ink); x.globalAlpha = 1;
    x.setLineDash([10, 9]); x.beginPath(); x.arc(-112, 0, 50, 0, TAU); x.strokeStyle = ink; x.lineWidth = 3; x.stroke(); x.setLineDash([]);
    if (s > -0.6) { const py = -(1 - inn) * 140 * dir; x.globalAlpha = clamp((s + 0.6) * 3); dot(-112, py, 50, BONE); x.save(); x.beginPath(); x.arc(-112, py, 50, 0, TAU); x.clip(); dot(-112, py - 11, 17, INK); dot(-112, py + 48, 34, INK); x.restore(); x.globalAlpha = 1; }
    if (s > 0.8) at(150, -58, 0, ok, () => { dot(0, 0, 34, INK); x.beginPath(); x.moveTo(-14, 0); x.lineTo(-4, 11); x.lineTo(15, -10); x.strokeStyle = C; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(); }); }); } } }); });
