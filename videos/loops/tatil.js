// Os blocos de cor da loja: as peças giram um quarto de volta por vez e os produtos flutuam por cima.
const V = '#A9C3AE', CORAL = '#ff7f52', SOL = '#f7cb4d', CEU = '#bfe3f7', LILAS = '#d3c5f4', LIMAO = '#c9f24b', L = 250, X0 = -75;
const foto = (id) => document.getElementById(id);
// q: quarto de círculo, o: círculo, t: triângulo, b: bloco cheio, v: vazio. [forma, cor, fundo]
const GRADE = [
  [['q', LIMAO], ['v'], ['o', LILAS], ['b', SOL], ['v'], ['q', CORAL], ['b', CEU]],
  [['v'], ['q', CORAL], ['v'], ['q', CEU, V], ['b', LIMAO], ['v'], ['q', SOL]],
  [['t', V], ['v'], ['q', V], ['v'], ['o', CORAL], ['q', LILAS], ['v']],
  [['v'], ['t', BONE], ['v'], ['q', LIMAO], ['v'], ['t', CEU], ['o', V]],
];
const peca = ([f, cor, fundo], cx, cy, g) => { if (f === 'v') return; if (fundo) box(cx - L / 2, cy - L / 2, L, L, 0, fundo); if (f === 'b') return box(cx - L / 2, cy - L / 2, L, L, 0, cor); if (f === 'o') return dot(cx, cy, L / 2, cor);
  at(cx, cy, g, 1, () => { x.beginPath(); if (f === 'q') { x.moveTo(-L / 2, L / 2); x.arc(-L / 2, L / 2, L, -Math.PI / 2, 0); } else { x.moveTo(-L / 2, L / 2); x.lineTo(L / 2, L / 2); x.lineTo(L / 2, -L / 2); } x.closePath(); x.fillStyle = cor; x.fill(); }); };
// [foto, x, y, largura, giro, fase]
const COISAS = [['fones-sem-fio-creme', 800, 300, 430, -0.1, 0], ['cabo-trancado', 1190, 330, 400, 0.12, 0.3], ['teclado-edicao-limitada', 330, 250, 470, -0.2, 0.55], ['fones-sem-fio-preto', 1440, 640, 400, 0.1, 0.8], ['mouse-sem-fio', 930, 660, 330, -0.25, 0.45], ['fone-salvia', 520, 640, 340, 0.14, 0.15], ['microfone-estudio', 130, 720, 380, -0.08, 0.7]];
run((t) => { const p = t / T; x.fillStyle = INK; x.fillRect(0, 0, 1600, 1000);
  GRADE.forEach((l, j) => l.forEach((q, i) => { const passo = mod(p + rand(i + j * 7) , 1) * 4, g = (Math.floor(passo) + smooth((passo % 1) * 2.6)) * (Math.PI / 2) * (rand(i * 3 + j) > 0.5 ? 1 : -1); peca(q, X0 + i * L + L / 2, j * L + L / 2, g + Math.floor(rand(i + j * 11) * 4) * (Math.PI / 2)); }));
  COISAS.forEach(([id, px, py, w, g, f]) => { const im = foto(id); if (!im || !im.naturalWidth) return; const h = (w * im.naturalHeight) / im.naturalWidth, a = (p + f) * TAU; at(px + Math.cos(a) * 14, py + Math.sin(a) * 26, g + Math.sin(a + 1) * 0.07, 1, () => { x.shadowColor = '#0009'; x.shadowBlur = 40; x.shadowOffsetY = 26; x.drawImage(im, -w / 2, -h / 2, w, h); x.shadowColor = 'transparent'; }); });
  const s = x.createLinearGradient(0, 1000, 420, 200); s.addColorStop(0, INK + 'e6'); s.addColorStop(1, INK + '00'); x.fillStyle = s; x.fillRect(0, 0, 1600, 1000); });
