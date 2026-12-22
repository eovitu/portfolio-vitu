// Base dos comerciais. Tudo é função do tempo: o mesmo segundo dá sempre a mesma imagem.
const $ = (q) => document.querySelector(q);
const $$ = (q) => [...document.querySelectorAll(q)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = { out: (x) => 1 - (1 - x) ** 4, inOut: (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2), in: (x) => x ** 3 };
const rand = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const E = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };

const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 0.9 } });
const painters = [];
const paint = (fn) => painters.push(fn);

/** Mostra a cena entre dois tempos. */
const scene = (id, from, to) => {
  if (from === 0) gsap.set(id, { autoAlpha: 1 });
  else tl.set(id, { autoAlpha: 1 }, from);
  if (to) tl.set(id, { autoAlpha: 0 }, to);
};
/** Quebra o texto em letras com máscara. */
const chars = (q) =>
  $$(q).flatMap((el) => {
    if (!el.dataset.cut) {
      el.dataset.cut = 1;
      el.innerHTML = el.textContent.split(' ').map((w) => `<span class="w">${[...w].map((c) => `<span class="m"><i>${c}</i></span>`).join('')}</span>`).join(' ');
    }
    return [...el.querySelectorAll('.m > i')];
  });
const up = (q, at, o = {}) => tl.fromTo(chars(q), { yPercent: 125, rotate: 7 }, { yPercent: 0, rotate: 0, duration: 0.8, stagger: 0.022, ...o }, at);
const away = (q, at, o = {}) => tl.to(chars(q), { yPercent: -125, duration: 0.4, ease: 'power3.in', stagger: 0.01, ...o }, at);

/** Retícula: pontos crescem numa diagonal, cobrem a tela na troca e abrem do outro lado. */
const wipes = [];
const wipe = (at, color, o = {}) => wipes.push({ at, color, len: o.len ?? 0.5, dir: o.dir ?? 1 });
const dots = $('#dots');
if (dots) {
  const DW = $('#root').offsetWidth, DH = $('#root').offsetHeight;
  dots.width = DW; dots.height = DH;
  const x = dots.getContext('2d');
  paint((t) => {
    x.clearRect(0, 0, DW, DH);
    const w = wipes.find((w) => Math.abs(t - w.at) < w.len);
    if (!w) return;
    const p = (t - w.at) / w.len, cell = 40, max = cell * 0.74;
    x.fillStyle = w.color; x.beginPath();
    for (let r = -1; r <= DH / cell + 1; r++) for (let c = -1; c <= DW / cell + 1; c++) {
      const px = c * cell + (r % 2 ? cell / 2 : 0), py = r * cell;
      let d = (px + py * 0.45) / (DW + DH * 0.45 - 6); if (w.dir < 0) d = 1 - d;
      const v = p < 0 ? clamp(((p + 1) * 1.75 - d) / 0.7) : clamp(1 - (p * 1.75 - d) / 0.7);
      if (v > 0.02) { x.moveTo(px + v * max, py); x.arc(px, py, v * max, 0, 6.2832); }
    }
    x.fill();
  });
}

/** Fecha o filme na duração pedida e entrega a linha do tempo ao renderizador. */
const finish = (dur) => {
  // o cartão final nunca fica parado
  tl.fromTo('#root > .clip', { scale: 1 }, { scale: 1.035, duration: 3, ease: 'none' }, dur - 3);
  tl.set({}, {}, dur);
  const run = () => painters.forEach((f) => f(tl.time()));
  tl.eventCallback('onUpdate', run);
  run();
  window.__timelines = { main: tl };
};
