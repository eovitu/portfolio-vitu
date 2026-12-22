/**
 * Física 2D enxuta para os cartazes da hero: caixas giradas que batem umas nas
 * outras, nas bordas e nos blocos de texto. Sem dependência externa.
 */
export interface Body {
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  va: number;
  /** meia largura e meia altura */
  hw: number;
  hh: number;
  /** inverso da massa; 0 deixa o corpo parado */
  im: number;
  /** inverso da inércia de rotação */
  ii: number;
}

export function box(x: number, y: number, hw: number, hh: number, fixed = false): Body {
  const m = hw * hh * 4;
  return {
    x,
    y,
    a: 0,
    vx: 0,
    vy: 0,
    va: 0,
    hw,
    hh,
    im: fixed ? 0 : 1 / m,
    ii: fixed ? 0 : 3 / (m * (hw * hw + hh * hh)),
  };
}

type P = [number, number];

export function corners(b: Body): P[] {
  const c = Math.cos(b.a);
  const s = Math.sin(b.a);
  return [
    [-b.hw, -b.hh],
    [b.hw, -b.hh],
    [b.hw, b.hh],
    [-b.hw, b.hh],
  ].map(([x, y]) => [b.x + x * c - y * s, b.y + x * s + y * c]);
}

export interface Hit {
  /** direção de A para B */
  nx: number;
  ny: number;
  depth: number;
  points: { x: number; y: number; depth: number }[];
}

/** Teorema do eixo separador: devolve o contato, ou null se não se tocam. */
export function collide(a: Body, b: Body): Hit | null {
  const reach = Math.hypot(a.hw, a.hh) + Math.hypot(b.hw, b.hh);
  if (Math.abs(a.x - b.x) > reach || Math.abs(a.y - b.y) > reach) return null;
  const ca = corners(a);
  const cb = corners(b);
  let best = Infinity;
  let nx = 0;
  let ny = 0;
  for (const body of [a, b]) {
    for (let k = 0; k < 2; k++) {
      const an = body.a + (k * Math.PI) / 2;
      let ax = Math.cos(an);
      let ay = Math.sin(an);
      if ((b.x - a.x) * ax + (b.y - a.y) * ay < 0) {
        ax = -ax;
        ay = -ay;
      }
      const maxA = Math.max(...ca.map((p) => p[0] * ax + p[1] * ay));
      const minB = Math.min(...cb.map((p) => p[0] * ax + p[1] * ay));
      const depth = maxA - minB;
      if (depth <= 0) return null;
      if (depth < best) {
        best = depth;
        nx = ax;
        ny = ay;
      }
    }
  }
  // pontos de contato: cantos de uma caixa que estão dentro da outra
  const inside = (p: P, o: Body) => {
    const c = Math.cos(o.a);
    const s = Math.sin(o.a);
    const dx = p[0] - o.x;
    const dy = p[1] - o.y;
    return (
      Math.abs(dx * c + dy * s) <= o.hw + 1e-3 && Math.abs(-dx * s + dy * c) <= o.hh + 1e-3
    );
  };
  const points = [...ca.filter((p) => inside(p, b)), ...cb.filter((p) => inside(p, a))];
  if (!points.length) points.push([(a.x + b.x) / 2, (a.y + b.y) / 2]);
  return {
    nx,
    ny,
    depth: best,
    points: points.map(([x, y]) => ({ x, y, depth: best })),
  };
}

/** Impulso aplicado num ponto do corpo (empurra e faz girar). */
export function impulse(b: Body, ix: number, iy: number, px: number, py: number) {
  b.vx += ix * b.im;
  b.vy += iy * b.im;
  b.va += ((px - b.x) * iy - (py - b.y) * ix) * b.ii;
}

function resolve(a: Body, b: Body, h: Hit, bounce: number) {
  const share = 1 / h.points.length;
  for (const p of h.points) {
    const ax = p.x - a.x;
    const ay = p.y - a.y;
    const bx = p.x - b.x;
    const by = p.y - b.y;
    const vx = b.vx - b.va * by - a.vx + a.va * ay;
    const vy = b.vy + b.va * bx - a.vy - a.va * ax;
    const vn = vx * h.nx + vy * h.ny;
    if (vn > 0) continue;
    const ra = ax * h.ny - ay * h.nx;
    const rb = bx * h.ny - by * h.nx;
    const k = a.im + b.im + ra * ra * a.ii + rb * rb * b.ii;
    if (!k) continue;
    // encostado devagar não quica, senão a pilha treme
    const j = ((-(1 + (vn < -0.35 ? bounce : 0)) * vn) / k) * share;
    impulse(a, -j * h.nx, -j * h.ny, p.x, p.y);
    impulse(b, j * h.nx, j * h.ny, p.x, p.y);
    const tx = -h.ny;
    const ty = h.nx;
    const ta = ax * ty - ay * tx;
    const tb = bx * ty - by * tx;
    const kt = a.im + b.im + ta * ta * a.ii + tb * tb * b.ii;
    const f = Math.max(-0.45 * j, Math.min(0.45 * j, (-(vx * tx + vy * ty) / kt) * share));
    impulse(a, -f * tx, -f * ty, p.x, p.y);
    impulse(b, f * tx, f * ty, p.x, p.y);
  }
}

export interface World {
  bodies: Body[];
  /** blocos parados: textos da hero */
  walls: Body[];
  /** limites da tela */
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Anda um passo de tempo. Devolve a força da batida mais forte entre cartazes. */
export function step(w: World, dt: number, bounce = 0.55): number {
  let knock = 0;
  for (const b of w.bodies) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.a += b.va * dt;
  }
  for (let it = 0; it < 6; it++) {
    // sem nenhum contato, as próximas voltas não mudariam nada
    let touched = false;
    for (let i = 0; i < w.bodies.length; i++) {
      const a = w.bodies[i];
      const near = w.bodies.length - i - 1;
      for (let k = 0; k < near + w.walls.length; k++) {
        const b = k < near ? w.bodies[i + 1 + k] : w.walls[k - near];
        const h = collide(a, b);
        if (!h) continue;
        touched = true;
        if (!it && b.im)
          knock = Math.max(knock, -((b.vx - a.vx) * h.nx + (b.vy - a.vy) * h.ny));
        resolve(a, b, h, bounce);
        const fix = h.depth / (a.im + b.im || 1);
        a.x -= h.nx * fix * a.im;
        a.y -= h.ny * fix * a.im;
        b.x += h.nx * fix * b.im;
        b.y += h.ny * fix * b.im;
      }
      // bordas da tela
      const ps = corners(a);
      const xs = ps.map((p) => p[0]);
      const ys = ps.map((p) => p[1]);
      const edge = (over: number, nx: number, ny: number, at: P[]) => {
        if (over <= 0) return;
        touched = true;
        a.x += nx * over;
        a.y += ny * over;
        const still = box(a.x, a.y, 1, 1, true);
        resolve(
          still,
          a,
          {
            nx,
            ny,
            depth: over,
            points: at.map(([x, y]) => ({
              x: x + nx * over,
              y: y + ny * over,
              depth: over,
            })),
          },
          bounce,
        );
      };
      edge(
        w.left - Math.min(...xs),
        1,
        0,
        ps.filter((p) => p[0] < w.left),
      );
      edge(
        Math.max(...xs) - w.right,
        -1,
        0,
        ps.filter((p) => p[0] > w.right),
      );
      edge(
        w.bottom - Math.min(...ys),
        0,
        1,
        ps.filter((p) => p[1] < w.bottom),
      );
      edge(
        Math.max(...ys) - w.top,
        0,
        -1,
        ps.filter((p) => p[1] > w.top),
      );
    }
    if (!touched) break;
  }
  return knock;
}

/**
 * Espalha n pontos pela área livre, o mais longe possível uns dos outros
 * (relaxamento de Lloyd numa grade). Devolve também a área livre.
 */
export function spread(w: World, n: number) {
  const free: P[] = [];
  const N = 44;
  const dx = (w.right - w.left) / N;
  const dy = (w.top - w.bottom) / N;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const x = w.left + (i + 0.5) * dx;
      const y = w.bottom + (j + 0.5) * dy;
      if (!w.walls.some((b) => Math.abs(x - b.x) < b.hw && Math.abs(y - b.y) < b.hh))
        free.push([x, y]);
    }
  const spots = Array.from(
    { length: n },
    (_, i) => [...(free[Math.floor(((i + 0.5) / n) * free.length)] ?? [0, 0])] as P,
  );
  for (let it = 0; it < 24; it++) {
    const sum = spots.map(() => [0, 0, 0]);
    for (const p of free) {
      let k = 0;
      let best = Infinity;
      spots.forEach((s, i) => {
        const d = (s[0] - p[0]) ** 2 + (s[1] - p[1]) ** 2;
        if (d < best) {
          best = d;
          k = i;
        }
      });
      sum[k][0] += p[0];
      sum[k][1] += p[1];
      sum[k][2]++;
    }
    sum.forEach(([x, y, c], i) => c && (spots[i] = [x / c, y / c]));
  }
  return { spots, area: free.length * dx * dy };
}
