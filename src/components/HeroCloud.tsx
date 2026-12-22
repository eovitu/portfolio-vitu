import { useEffect, useRef } from 'react';
import {
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  type Intersection,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { projects, type Project } from '../data/projects';
import { useRouter } from '../lib/useRouter';
import { prefersReduced, whenRevealed } from '../lib/motion';
import { box, impulse, spread, step, type Body, type World } from '../lib/physics';
import { getSave } from '../lib/xp';

const CW = 520;
const CH = 680;

/** Fontes dos cartazes. Desenhar antes delas daria trabalho em dobro. */
const fontsReady = () =>
  Promise.allSettled([
    document.fonts.load('700 100px "Inter Tight Variable"'),
    document.fonts.load('italic 34px "Instrument Serif"'),
    document.fonts.load('500 26px "JetBrains Mono"'),
  ]);

/** Cartazes prontos, para a volta à home não desenhar tudo outra vez. */
const drawn = new Map<string, HTMLCanvasElement>();

/** Cartaz de um projeto: número, nome grande, categoria e ano. Desenhado em canvas. */
function poster(p: Project, i: number, accent = false, skin = '') {
  const id = `${p.slug}:${accent ? 'azul' : skin}`;
  const ready = drawn.get(id);
  if (ready) return ready;
  const c = document.createElement('canvas');
  c.width = CW;
  c.height = CH;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = accent ? '#2f4bff' : skin === 'neon' ? '#0b0b0b' : p.color;
  if (skin === 'holo' && !accent) {
    const g = ctx.createLinearGradient(0, 0, CW, CH);
    ['#ffd1f0', '#c9c2ff', '#b5f3ff', '#d6ffc9', '#fff3b0', '#ffc6d9'].forEach((c, k) =>
      g.addColorStop(k / 5, c),
    );
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, CW, CH);
  if (skin === 'neon' && !accent) {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.roundRect(12, 12, CW - 24, CH - 24, 34);
    ctx.stroke();
  }
  ctx.fillStyle = accent ? '#ffffff' : skin === 'neon' ? p.color : '#0b0b0b';
  ctx.font = '500 26px "JetBrains Mono", monospace';
  ctx.fillText(String(i + 1).padStart(2, '0'), 34, 58);
  ctx.textAlign = 'right';
  ctx.fillText(String(p.year), CW - 34, 58);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 0.35;
  ctx.fillRect(34, 84, CW - 68, 2);
  ctx.globalAlpha = 1;

  // nome em blocos, do tamanho que couber
  const words = p.name.split(/\s+/);
  let size = 120;
  ctx.font = `700 ${size}px "Inter Tight Variable", sans-serif`;
  while (size > 50 && words.some((w) => ctx.measureText(w).width > CW - 68)) {
    size -= 6;
    ctx.font = `700 ${size}px "Inter Tight Variable", sans-serif`;
  }
  words.forEach((w, k) =>
    ctx.fillText(w, 30, CH - 120 - (words.length - 1 - k) * size * 0.92),
  );

  ctx.font = 'italic 34px "Instrument Serif", Georgia, serif';
  ctx.fillText(p.category, 34, CH - 52);
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('VER ↗', CW - 34, CH - 56);

  drawn.set(id, c);
  return c;
}

function posterTexture() {
  const t = new CanvasTexture(document.createElement('canvas'));
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Números pseudoaleatórios estáveis, para a nuvem sair sempre igual. */
function rand(seed: number) {
  const x = Math.sin(seed * 999.1) * 43758.5453;
  return x - Math.floor(x);
}

interface Card {
  mesh: Mesh<ExtrudeGeometry, MeshBasicMaterial[]>;
  slug: string;
  body: Body;
  /** para onde o cartaz tende a voltar */
  home: [number, number];
  tilt: Vector2;
  hover: number;
  phase: number;
}

/** Cartão com espessura e cantos redondos, com a frente mapeada de 0 a 1. */
function slab(w: number, h: number, r: number, depth: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  const geo = new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 });
  geo.translate(0, 0, -depth / 2);
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return geo;
}

/**
 * A hero da home: os projetos de verdade como cartões em 3D, com física. Eles
 * flutuam, batem uns nos outros e no texto, e dá para pegar e arremessar com o
 * mouse. Ao rolar, se juntam num anel que gira.
 */
export default function HeroCloud({
  ready = true,
  progress,
}: {
  ready?: boolean;
  progress: { v: number };
}) {
  const host = useRef<HTMLDivElement>(null);
  // instante em que a abertura terminou; os cartazes entram voando a partir daí
  const introAt = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    whenRevealed().then(() => {
      if (alive && introAt.current === null) introAt.current = performance.now();
    });
    return () => {
      alive = false;
    };
  }, [ready]);
  const { navigate } = useRouter();

  useEffect(() => {
    const el = host.current!;
    const section = el.parentElement!;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }
    // a conferência de erros espera a placa de vídeo e trava a tela
    renderer.debug.checkShaderErrors = import.meta.env.DEV;
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.z = 10;

    const fine = matchMedia('(pointer: fine)').matches;
    const reduce = prefersReduced();
    let mobile = false;
    let radius = 0;
    let scale = 0;
    let lift = 0;
    let size = 1;
    const count = projects.length;

    const geo = slab(1.3, 1.7, 0.09, 0.15);
    let skin = getSave().worn.cartaz ?? '';
    const textures = projects.map(posterTexture);
    // versão azul do cartaz, para quando o mouse está em cima (no toque não existe)
    const accents = fine ? projects.map(posterTexture) : [];
    // cartazes já desenhados e na placa de vídeo
    let painted = 0;
    const cards: Card[] = projects.map((p, i) => {
      const mesh = new Mesh(geo, [
        new MeshBasicMaterial({ map: textures[i] }),
        // lateral: a mesma cor, mais escura, para dar volume
        new MeshBasicMaterial({ color: new Color(p.color).multiplyScalar(0.42) }),
      ]);
      scene.add(mesh);
      return {
        mesh,
        slug: p.slug,
        body: box(0, 0, 0.5, 0.5),
        home: [0, 0],
        tilt: new Vector2(),
        hover: 0,
        phase: rand(i + 3) * Math.PI * 2,
      };
    });
    const world: World = {
      bodies: cards.map((c) => c.body),
      walls: [],
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
    };

    /** Mede a tela: bordas, textos (que viram obstáculos) e o tamanho dos cartões. */
    const layout = () => {
      const halfH = Math.tan((camera.fov / 2) * (Math.PI / 180)) * camera.position.z;
      const unit = (halfH * 2) / section.clientHeight;
      const W = section.clientWidth;
      const H = section.clientHeight;
      const toX = (x: number) => (x - W / 2) * unit;
      const toY = (y: number) => (H / 2 - y) * unit;
      world.left = toX(mobile ? 10 : 20);
      world.right = toX(W - (mobile ? 24 : 60));
      world.top = toY(78);
      world.bottom = toY(H - (mobile ? 96 : 104));
      world.walls = [];
      // offset* ignora as animações de entrada, então a medida não muda no meio delas
      const wall = (x: number, y: number, w: number, h: number, gap: number) =>
        world.walls.push(
          box(
            toX(x + w / 2),
            toY(y + h / 2),
            (w / 2 + gap) * unit,
            (h / 2 + gap) * unit,
            true,
          ),
        );
      const title = section.querySelector<HTMLElement>('.hero__title');
      const word = title?.querySelector<HTMLElement>('.word');
      if (title && word)
        wall(
          title.offsetLeft + word.offsetLeft,
          title.offsetTop + word.offsetTop,
          // a última letra passa um pouco da caixa, por causa do espaço negativo.
          // No celular o vão ao lado do nome é do boneco, então o obstáculo vai até a borda
          mobile
            ? W
            : word.offsetWidth + parseFloat(getComputedStyle(title).fontSize) * 0.05,
          word.offsetHeight + 200,
          6,
        );
      section
        .querySelectorAll<HTMLElement>('.hero__fade')
        .forEach((n) => wall(n.offsetLeft, n.offsetTop, n.offsetWidth, n.offsetHeight, 10));

      const { spots, area } = spread(world, count);
      const next = Math.min(
        0.92,
        Math.sqrt(((mobile ? 0.25 : 0.3) * area) / (count * 1.3 * 1.7)),
      );
      const first = size === 1 && cards[0].body.x === 0;
      size = next;
      cards.forEach((c, i) => {
        c.home = spots[i];
        Object.assign(c.body, box(c.body.x, c.body.y, 0.65 * size, 0.85 * size), {
          a: c.body.a,
        });
        if (first) {
          [c.body.x, c.body.y] = spots[i];
          c.body.a = (rand(i + 17) - 0.5) * 0.5;
        }
      });
      // acomoda antes do primeiro quadro
      for (let i = 0; i < 40; i++) step(world, 1 / 120, 0);
    };

    let sized = '';
    const resize = () => {
      const w = section.clientWidth;
      const h = section.clientHeight;
      if (!w || !h || sized === `${w}x${h}`) return;
      sized = `${w}x${h}`;
      mobile = w < 768 || w < h;
      // Limita o custo em telas 4K e reserva espaço para os controles inferiores.
      renderer.setDrawingBufferSize(
        w,
        h,
        Math.min(devicePixelRatio, 1.75, Math.sqrt(3600000 / (w * h))),
      );
      const aspect = w / h;
      scale = Math.min(mobile ? 0.6 : 0.86, aspect * 1.17);
      radius = Math.min(4.3, aspect * 3.07 - scale * 0.8);
      lift = Math.min(0.84, ((w > 900 && h > 680 ? 155 : 94) * 3.15) / h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      layout();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(section);

    const mouse = new Vector2(9, 9);
    const smooth = new Vector2(0, 0);
    const ray = new Raycaster();
    let hovered: Card | null = null;
    const meshes = cards.map((c) => c.mesh);
    const hits: Intersection[] = [];
    const pick = (point: Vector2) => {
      if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return null;
      ray.setFromCamera(point, camera);
      hits.length = 0;
      ray.intersectObjects(meshes, false, hits);
      return cards.find((c) => c.mesh.visible && c.mesh === hits[0]?.object) ?? null;
    };
    const point = new Vector2();
    const locate = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      return point.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
    };
    /** Onde o cartaz aparece na tela, para a cor crescer a partir dele. */
    const bounds = (mesh: Mesh) => {
      const r = el.getBoundingClientRect();
      const xs: number[] = [];
      const ys: number[] = [];
      for (const [x, y] of [
        [-0.65, -0.85],
        [0.65, -0.85],
        [0.65, 0.85],
        [-0.65, 0.85],
      ]) {
        const v = new Vector3(x, y, 0).applyMatrix4(mesh.matrixWorld).project(camera);
        xs.push(r.left + ((v.x + 1) / 2) * r.width);
        ys.push(r.top + ((1 - v.y) / 2) * r.height);
      }
      return {
        left: Math.min(...xs),
        right: Math.max(...xs),
        top: Math.min(...ys),
        bottom: Math.max(...ys),
      };
    };
    const blocked = (e: Event) => (e.target as Element).closest('a, button');
    let pointer: PointerEvent | null = null;
    // cartão na mão do mouse: ponto em que foi pego, no espaço do próprio cartão
    let held: { card: Card; gx: number; gy: number } | null = null;
    const toWorld = (v: Vector2) => {
      const h = Math.tan((camera.fov / 2) * (Math.PI / 180)) * camera.position.z;
      return [v.x * h * camera.aspect, v.y * h];
    };
    const drop = () => {
      held = null;
    };
    const onMove = (e: PointerEvent) => {
      pointer = e.pointerType === 'touch' || blocked(e) ? null : e;
    };
    const onLeave = () => {
      pointer = null;
    };
    // Guarda o cartaz visto no início do clique, mesmo se o anel girar.
    let pressed: { card: Card; x: number; y: number } | null = null;
    const cancel = () => {
      pressed = null;
    };
    const onDown = (e: PointerEvent) => {
      const card =
        e.isPrimary && e.button === 0 && !blocked(e) && pick(locate(e.clientX, e.clientY));
      pressed = card ? { card, x: e.clientX, y: e.clientY } : null;
      if (card && e.pointerType !== 'touch' && !reduce && scroll < 0.02) {
        e.preventDefault(); // sem seleção de texto enquanto arrasta
        const [x, y] = toWorld(point);
        const { body } = card;
        const dx = x - body.x;
        const dy = y - body.y;
        const co = Math.cos(body.a);
        const si = Math.sin(body.a);
        held = { card, gx: dx * co + dy * si, gy: -dx * si + dy * co };
      }
    };
    const onClick = (e: MouseEvent) => {
      const start = pressed;
      cancel();
      if (!start || blocked(e) || Math.hypot(start.x - e.clientX, start.y - e.clientY) > 9)
        return;
      const project = projects.find((p) => p.slug === start.card.slug)!;
      navigate(
        `/trabalhos/${project.slug}`,
        project.name,
        project.color,
        bounds(start.card.mesh),
      );
    };
    section.addEventListener('pointermove', onMove);
    section.addEventListener('pointerleave', onLeave);
    section.addEventListener('pointerdown', onDown);
    section.addEventListener('pointercancel', cancel);
    section.addEventListener('click', onClick);
    addEventListener('pointerup', drop);

    const zero = new Vector2();
    let last: number[] | null = null;
    let swapAt = 4;
    let rest = 0;

    /** Forças de cada cartão e um passo da física. */
    const simulate = (dt: number, hit: Card | null) => {
      const gravity = getSave().worn.poder === 'gravidade';
      const now = pointer ? toWorld(mouse) : null;
      const mvx = now && last ? (now[0] - last[0]) / dt : 0;
      const mvy = now && last ? (now[1] - last[1]) / dt : 0;
      last = now;
      // de tempos em tempos dois cartões trocam de lugar, e o caminho rende batidas
      if (t > swapAt) {
        swapAt = t + 2.6;
        const i = Math.floor(rand(t) * count);
        const j = (i + 1 + Math.floor(rand(t + 1) * (count - 1))) % count;
        [cards[i].home, cards[j].home] = [cards[j].home, cards[i].home];
      }
      // passada rápida do mouse dá um tapa no cartão
      const speedM = Math.min(14, Math.hypot(mvx, mvy));
      if (hit && !held && now && speedM > 3) {
        const m = 0.1 / hit.body.im;
        impulse(hit.body, mvx * m, mvy * m, now[0], now[1]);
      }
      rest += dt;
      const h = 1 / 120;
      let n = 0;
      while (rest >= h && n++ < 8) {
        rest -= h;
        cards.forEach((c, i) => {
          const b = c.body;
          if (gravity) {
            b.vy -= 9 * h;
            b.vx *= 0.996;
            b.va *= 0.99;
          } else {
            const tx = c.home[0] + Math.sin(t * 0.45 + c.phase) * 0.35;
            const ty = c.home[1] + Math.cos(t * 0.37 + c.phase * 2) * 0.25;
            const calm = c === hit ? 0.25 : 1;
            b.vx += (tx - b.x) * 1.5 * calm * h;
            b.vy += (ty - b.y) * 1.5 * calm * h;
            const lean = (rand(i + 17) - 0.5) * 0.35;
            // o caminho curto de volta: um cartão que girou inteiro não desenrola
            const turn = Math.atan2(Math.sin(lean - b.a), Math.cos(lean - b.a));
            b.va += turn * 9 * h;
            const drag = c === hit && speedM < 3 ? 0.95 : 0.992;
            b.vx *= drag;
            b.vy *= drag;
            b.va *= 0.982;
          }
          if (held?.card === c && now) {
            const co = Math.cos(b.a);
            const si = Math.sin(b.a);
            const px = b.x + held.gx * co - held.gy * si;
            const py = b.y + held.gx * si + held.gy * co;
            const m = 1 / b.im;
            impulse(
              b,
              ((now[0] - px) * 260 - b.vx * 24) * m * h,
              ((now[1] - py) * 260 - b.vy * 24) * m * h,
              px,
              py,
            );
            b.va *= 0.94;
          }
          const v = Math.hypot(b.vx, b.vy);
          if (v > 16) {
            b.vx *= 16 / v;
            b.vy *= 16 / v;
          }
          b.va = Math.max(-9, Math.min(9, b.va));
        });
        step(world, h, gravity ? 0.35 : 0.6);
      }
      if (n >= 8) rest = 0;
    };
    let raf = 0;
    let visible = true;

    let previous = performance.now();
    let t = 0;
    let scroll = progress.v;
    let lead = scroll;
    // no toque a rolagem chega em saltos e pede uma suavização mais longa
    const follow = fine ? 28 : 15;
    let phase = 0;
    let speed = 0.32;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!sized || !visible || document.hidden) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      // suavização igual em telas de 60 e de 144 Hz
      const k60 = (f: number) => 1 - Math.pow(1 - f, dt * 60);
      if (!reduce) t += dt;
      // duas etapas: com uma só, cada salto virava um tranco seguido de freada
      const pull = reduce ? 1 : 1 - Math.exp(-follow * dt);
      lead += (progress.v - lead) * pull;
      scroll += (lead - scroll) * pull;
      const p = Math.min(1, scroll * 2.2);
      const ease = p * p * (3 - 2 * p);

      if (pointer) mouse.copy(locate(pointer.clientX, pointer.clientY));
      else mouse.set(9, 9);
      smooth.lerp(pointer ? mouse : zero, k60(pointer ? 0.08 : 0.04));
      const hit = held?.card ?? (fine && pointer ? pick(mouse) : null);
      speed += ((hit ? 0.065 : 0.32) - speed) * (1 - Math.exp(-9 * dt));
      if (!reduce) phase += dt * speed * ease;
      const spin = scroll * Math.PI * 1.15 + phase;
      if (hit !== hovered) {
        if (hovered) hovered.mesh.material[0].map = textures[cards.indexOf(hovered)];
        if (hit) hit.mesh.material[0].map = accents[cards.indexOf(hit)];
        hovered = hit;
        section.style.cursor = hit ? 'pointer' : '';
        section.classList.toggle('is-card', !!hit);
      }

      const wanted = getSave().worn.cartaz ?? '';
      if (wanted !== skin) {
        skin = wanted;
        paint();
      }
      if (!reduce && ease < 1) simulate(dt || 1 / 120, ease ? null : hit);

      cards.forEach((c, i) => {
        const b = c.body;
        c.hover += ((c === hovered ? 1 : 0) - c.hover) * k60(0.12);
        // o cartão em destaque cresce de verdade: empurra os vizinhos em vez de cobrir
        const grow = 1 + c.hover * 0.1;
        // folga de 3%, por causa da espessura e da inclinação
        b.hw = 0.65 * 1.03 * size * grow;
        b.hh = 0.85 * 1.03 * size * grow;
        // inclina na direção em que anda
        const lim = (v: number) => Math.max(-0.42, Math.min(0.42, v));
        c.tilt.x += (lim(-b.vy * 0.16) - c.tilt.x) * k60(0.1);
        c.tilt.y += (lim(b.vx * 0.16) - c.tilt.y) * k60(0.1);

        const a = (i / count) * Math.PI * 2 + spin;
        const depth = Math.cos(a);
        const ringX = Math.sin(a) * radius;
        const ringY = lift - depth * (mobile ? 1.48 : 1.25) + Math.sin(a) * 0.25;
        const ringZ = depth * 2.5 - 1.5;

        // entrada: cada cartão vem do fundo, um depois do outro
        const since = introAt.current === null ? -1 : now - introAt.current - 200 - i * 90;
        const k = reduce ? 1 : Math.min(1, Math.max(0, since / 1900));
        const e = 1 - Math.pow(1 - k, 4);
        const flat = 1 - ease;
        c.mesh.position.set(
          b.x + (ringX - b.x) * ease,
          b.y + (ringY - b.y) * ease,
          ringZ * ease - (1 - e) * 16,
        );
        c.mesh.rotation.set(
          c.tilt.x * flat + smooth.y * 0.12 * ease,
          c.tilt.y * flat - Math.sin(a) * 0.54 * ease * (1 - c.hover),
          Math.atan2(Math.sin(b.a), Math.cos(b.a)) * flat + (1 - e) * (i % 2 ? 0.9 : -0.9),
        );
        c.mesh.visible = k > 0 && i < painted;
        c.mesh.scale.setScalar((size + (scale - size) * ease) * grow);
      });

      renderer.render(scene, camera);
    };
    let alive = true;
    let queue: (() => void)[] = [];
    /** Desenha e sobe um cartaz por quadro. Todos de uma vez travariam a animação. */
    const paint = () => {
      const put = (texture: CanvasTexture, canvas: HTMLCanvasElement) => {
        texture.image = canvas;
        texture.needsUpdate = true;
        renderer.initTexture(texture);
      };
      queue = [
        ...projects.map((p, i) => () => {
          put(textures[i], poster(p, i, false, skin));
          painted = Math.max(painted, i + 1);
        }),
        ...accents.map((texture, i) => () => put(texture, poster(projects[i], i, true))),
      ];
    };
    let raf2 = 0;
    const work = () => {
      raf2 = requestAnimationFrame(work);
      queue.shift()?.();
    };
    fontsReady().then(() => {
      if (!alive) return;
      // com a fonte certa, o obstáculo do título muda de tamanho
      sized = '';
      resize();
      paint();
      work();
    });
    // compila os shaders agora, atrás do loader, sem parar a tela
    void renderer.compileAsync(scene, camera);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) loop();
    });
    io.observe(section);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(raf2);
      ro.disconnect();
      io.disconnect();
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
      section.removeEventListener('pointerdown', onDown);
      section.removeEventListener('pointercancel', cancel);
      section.removeEventListener('click', onClick);
      removeEventListener('pointerup', drop);
      section.style.cursor = '';
      geo.dispose();
      section.classList.remove('is-card');
      [...textures, ...accents].forEach((tx) => tx.dispose());
      cards.forEach((c) => c.mesh.material.forEach((m) => m.dispose()));
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [navigate, progress]);

  return <div className="hero__canvas" ref={host} aria-hidden="true" />;
}
