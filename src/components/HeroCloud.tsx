import { useEffect, useRef } from 'react';
import {
  CanvasTexture,
  type Intersection,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { projects, type Project } from '../data/projects';
import { useRouter } from '../lib/router';
import { whenRevealed } from '../lib/motion';

const CW = 520;
const CH = 680;

/** Cartaz de um projeto: número, nome grande, categoria e ano. Desenhado em canvas. */
function poster(p: Project, i: number, accent = false) {
  const c = document.createElement('canvas');
  c.width = CW;
  c.height = CH;
  const ctx = c.getContext('2d')!;
  const r = 26;
  ctx.beginPath();
  ctx.roundRect(0, 0, CW, CH, r);
  ctx.fillStyle = accent ? '#2f4bff' : p.color;
  ctx.fill();
  ctx.fillStyle = accent ? '#ffffff' : p.ink;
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
  words.forEach((w, k) => ctx.fillText(w, 30, CH - 120 - (words.length - 1 - k) * size * 0.92));

  ctx.font = 'italic 34px "Instrument Serif", Georgia, serif';
  ctx.fillText(p.category, 34, CH - 52);
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('VER ↗', CW - 34, CH - 56);

  const t = new CanvasTexture(c);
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
  mesh: Mesh;
  slug: string;
  cloud: Vector3;
  cloudRot: Vector3;
  push: Vector2;
  hover: number;
  phase: number;
}

/**
 * A hero da home: os projetos de verdade flutuando como cartazes em 3D.
 * O mouse empurra os cartazes; ao rolar, eles se juntam num anel que gira.
 */
export default function HeroCloud({ ready = true, progress }: { ready?: boolean; progress: { v: number } }) {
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
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.z = 10;

    const fine = matchMedia('(pointer: fine)').matches;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let mobile = false;
    let count = projects.length;
    let radius = 0;
    let scale = 0;
    let lift = 0;

    // dois cartazes por projeto, um perto e um mais ao fundo, para a nuvem ter profundidade
    const list = [...projects, ...projects];
    const geo = new PlaneGeometry(1.3, 1.7);
    const textures = projects.map((p, i) => poster(p, i));
    // versão azul do cartaz, para quando o mouse está em cima
    const accents = projects.map((p, i) => poster(p, i, true));
    const cards: Card[] = list.map((p, i) => {
      const idx = i % projects.length;
      const far = i >= projects.length;
      const mesh = new Mesh(geo, new MeshBasicMaterial({ map: textures[idx], transparent: true }));
      mesh.scale.setScalar(far ? 0.72 : 1);
      scene.add(mesh);
      return {
        mesh,
        slug: p.slug,
        cloud: new Vector3(),
        cloudRot: new Vector3(),
        push: new Vector2(),
        hover: 0,
        phase: rand(i + 3) * Math.PI * 2,
      };
    });

    /** Espalha os cartazes numa elipse em volta do centro, deixando o meio livre. */
    const layout = () => {
      const halfH = Math.tan((camera.fov / 2) * (Math.PI / 180)) * camera.position.z;
      const halfW = halfH * camera.aspect;
      cards.forEach((c, i) => {
        const far = i >= projects.length;
        const a = (i / count) * Math.PI * 2 + rand(i + 1) * 0.5;
        const rx = halfW * (mobile ? 0.7 : far ? 0.86 : 0.72);
        const ry = halfH * (mobile ? 0.22 : far ? 0.7 : 0.56);
        c.cloud.set(Math.cos(a) * rx, Math.sin(a) * ry + (mobile ? 0.48 : 0.15), far ? -3 - rand(i + 7) * 2 : rand(i + 9) * 1.2);
        c.cloudRot.set((rand(i + 11) - 0.5) * 0.5, (rand(i + 13) - 0.5) * 0.9, (rand(i + 17) - 0.5) * 0.4);
        if (mobile) c.mesh.scale.setScalar(0.6);
      });
    };

    let sized = false;
    const resize = () => {
      const w = section.clientWidth;
      const h = section.clientHeight;
      if (!w || !h) return;
      sized = true;
      mobile = w < 768 || w < h;
      count = mobile ? projects.length : cards.length;
      cards.forEach((c, i) => { if (i >= count) c.mesh.visible = false; });
      // Limita o custo em telas 4K e reserva espaço para os controles inferiores.
      renderer.setDrawingBufferSize(w, h, Math.min(devicePixelRatio, 1.75, Math.sqrt(3600000 / (w * h))));
      const aspect = w / h;
      scale = Math.min(mobile ? 0.68 : 0.79, aspect * 1.17);
      radius = Math.min(5.6, aspect * 3.07 - scale * 0.8);
      lift = Math.min(0.84, (w > 900 && h > 680 ? 155 : 94) * 3.15 / h);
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
    const compactMeshes = meshes.slice(0, projects.length);
    const hits: Intersection[] = [];
    const pick = (point: Vector2) => {
      if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return null;
      ray.setFromCamera(point, camera);
      hits.length = 0;
      ray.intersectObjects(mobile ? compactMeshes : meshes, false, hits);
      return cards.find((c) => c.mesh.visible && c.mesh === hits[0]?.object) ?? null;
    };
    const point = new Vector2();
    const locate = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      return point.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
    };
    const blocked = (e: Event) => (e.target as Element).closest('a, button');
    let pointer: PointerEvent | null = null;
    const onMove = (e: PointerEvent) => {
      pointer = e.pointerType === 'touch' || blocked(e) ? null : e;
    };
    const onLeave = () => { pointer = null; };
    // Guarda o cartaz visto no início do clique, mesmo se o anel girar.
    let pressed: { card: Card; x: number; y: number } | null = null;
    const cancel = () => { pressed = null; };
    const onDown = (e: PointerEvent) => {
      const card = e.isPrimary && e.button === 0 && !blocked(e) && pick(locate(e.clientX, e.clientY));
      pressed = card ? { card, x: e.clientX, y: e.clientY } : null;
    };
    const onClick = (e: MouseEvent) => {
      const start = pressed;
      cancel();
      if (!start || blocked(e) || Math.hypot(start.x - e.clientX, start.y - e.clientY) > 9) return;
      const { slug } = start.card;
      navigate(`/trabalhos/${slug}`, projects.find((p) => p.slug === slug)?.name);
    };
    section.addEventListener('pointermove', onMove);
    section.addEventListener('pointerleave', onLeave);
    section.addEventListener('pointerdown', onDown);
    section.addEventListener('pointercancel', cancel);
    section.addEventListener('click', onClick);

    const zero = new Vector2();
    const push = new Vector2();
    const tmp = new Vector3();
    let raf = 0;
    let visible = true;

    let previous = performance.now();
    let t = 0;
    let scroll = progress.v;
    let phase = 0;
    let speed = 0.32;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!sized || !visible || document.hidden) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      if (!reduce) t += dt;
      scroll += (progress.v - scroll) * (reduce ? 1 : 1 - Math.exp(-14 * dt));
      const p = Math.min(1, scroll * 2.2);
      const ease = p * p * (3 - 2 * p);

      if (pointer) mouse.copy(locate(pointer.clientX, pointer.clientY));
      else mouse.set(9, 9);
      smooth.lerp(pointer ? mouse : zero, pointer ? 0.08 : 0.04);
      const hit = fine && pointer ? pick(mouse) : null;
      speed += ((hit ? 0.065 : 0.32) - speed) * (1 - Math.exp(-9 * dt));
      if (!reduce) phase += dt * speed * ease;
      const spin = scroll * Math.PI * 1.15 + phase;
      if (hit !== hovered) {
        if (hovered) (hovered.mesh.material as MeshBasicMaterial).map = textures[cards.indexOf(hovered) % projects.length];
        if (hit) (hit.mesh.material as MeshBasicMaterial).map = accents[cards.indexOf(hit) % projects.length];
        hovered = hit;
        section.style.cursor = hit ? 'pointer' : '';
        section.classList.toggle('is-card', !!hit);
      }

      cards.forEach((c, i) => {
        if (i >= count) return;
        // empurrão: o cartaz foge do mouse em tela
        if (pointer && ease < 1 && c !== hovered) {
          tmp.copy(c.mesh.position).project(camera);
          const dx = tmp.x - mouse.x;
          const dy = tmp.y - mouse.y;
          const d = Math.hypot(dx * camera.aspect, dy);
          const force = Math.max(0, 1 - d / 0.55) * 0.9 / (d || 1);
          c.push.lerp(push.set(dx * force, dy * force), 0.08);
        } else c.push.lerp(zero, 0.08);
        if (!Number.isFinite(c.push.x + c.push.y)) c.push.set(0, 0);
        c.hover += ((c === hovered ? 1 : 0) - c.hover) * 0.12;

        const float = Math.sin(t * 0.7 + c.phase) * 0.12;
        const cx = c.cloud.x + c.push.x - smooth.x * (0.25 + c.cloud.z * 0.05);
        const cy = c.cloud.y + c.push.y + float - smooth.y * 0.2;
        const a = (i / count) * Math.PI * 2 + spin;
        const rx = Math.sin(a) * radius;
        const depth = Math.cos(a);
        const rz = depth * 2.5 - 1.5;
        const ry = lift - depth * (mobile ? 1.48 : 1.25) + Math.sin(a) * 0.25;

        c.mesh.position.set(
          cx + (rx - cx) * ease,
          cy + (ry - cy) * ease,
          c.cloud.z + c.hover * (1.2 - ease) + (rz - c.cloud.z) * ease,
        );
        c.mesh.rotation.set(
          (c.cloudRot.x + Math.sin(t * 0.5 + c.phase) * 0.08) * (1 - c.hover) * (1 - ease) + smooth.y * 0.15,
          (c.cloudRot.y - smooth.x * 0.3) * (1 - c.hover) * (1 - ease) - Math.sin(a) * 0.54 * ease * (1 - c.hover),
          c.cloudRot.z * (1 - c.hover) * (1 - ease),
        );
        const base = mobile ? Math.min(0.54, camera.aspect * 0.94) : i >= projects.length ? 0.6 : 0.82;
        // entrada: cada cartaz vem do fundo, um depois do outro
        const since = introAt.current === null ? -1 : now - introAt.current - 200 - i * 90;
        const k = reduce ? 1 : Math.min(1, Math.max(0, since / 1900));
        const e = 1 - Math.pow(1 - k, 4);
        c.mesh.position.z -= (1 - e) * 16;
        c.mesh.rotation.z += (1 - e) * (i % 2 ? 0.9 : -0.9);
        c.mesh.visible = k > 0;
        c.mesh.scale.setScalar((base + (scale - base) * ease) * (1 + c.hover * 0.12));
      });

      renderer.render(scene, camera);
    };
    // espera as fontes para o texto dos cartazes sair certo
    document.fonts.ready.then(() => {
      textures.forEach((tx, i) => {
        tx.image = poster(projects[i], i).image;
        tx.needsUpdate = true;
        accents[i].image = poster(projects[i], i, true).image;
        accents[i].needsUpdate = true;
      });
    });
    // sobe texturas e compila os shaders agora, atrás do loader, para o primeiro
    // hover e o primeiro scroll não engasgarem
    [...textures, ...accents].forEach((tx) => renderer.initTexture(tx));
    renderer.compile(scene, camera);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) loop();
    });
    io.observe(section);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
      section.removeEventListener('pointerdown', onDown);
      section.removeEventListener('pointercancel', cancel);
      section.removeEventListener('click', onClick);
      section.style.cursor = '';
      geo.dispose();
      section.classList.remove('is-card');
      [...textures, ...accents].forEach((tx) => tx.dispose());
      cards.forEach((c) => (c.mesh.material as MeshBasicMaterial).dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [navigate, progress]);

  return <div className="hero__canvas" ref={host} aria-hidden="true" />;
}
