const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Largura da faixa em que os pontos crescem, em fração da tela. */
const SOFT = 0.45;

/**
 * Onda de retícula: os pontos crescem na diagonal até cobrir a tela (t = 0,5)
 * e depois encolhem na mesma direção, revelando o que está embaixo.
 */
export function drawHalftone(canvas: HTMLCanvasElement, t: number, color: string) {
  const ctx = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  if (t <= 0 || t >= 1) return;
  const covering = t < 0.5;
  const front = (covering ? t * 2 : t * 2 - 1) * (1 + SOFT);
  const cell = w < 768 ? 18 : 26;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      const along = (x / w) * 0.72 + (1 - y / h) * 0.28;
      const grown = clamp((front - along) / SOFT);
      const size = covering ? grown : 1 - grown;
      if (size <= 0.02) continue;
      // cheio vira quadrado: cobre a célula inteira e custa menos que um arco
      if (size > 0.94) ctx.rect(x, y, cell, cell);
      else {
        const r = size * cell * 0.62;
        ctx.moveTo(x + cell / 2 + r, y + cell / 2);
        ctx.arc(x + cell / 2, y + cell / 2, r, 0, Math.PI * 2);
      }
    }
  }
  ctx.fill();
}
