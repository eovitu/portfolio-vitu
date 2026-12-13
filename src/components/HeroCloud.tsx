import { useEffect, useRef } from 'react';
import {
  CanvasTexture,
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
import { ScrollTrigger, whenRevealed } from '../lib/motion';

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
export default function HeroCloud({ ready = true }: { ready?: boolean }) {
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
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.z = 10;

    const fine = matchMedia('(pointer: fine)').matches;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let mobile = innerWidth < 768;

    // dois cartazes por projeto, um perto e um mais ao fundo, para a nuvem ter profundidade
    const list = mobile ? projects : [...projects, ...projects];
    const geo = new PlaneGeometry(1.3, 1.7);
    const textures = projects.map((p, i) => poster(p, i));
    // versão azul do cartaz, para quando o mouse está em cima
    const accents = projects.map((p, i) => poster(p, i, true));
    const backMat = new MeshBasicMaterial({ color: '#2a2a2a' });
    const cards: Card[] = list.map((p, i) => {
      const idx = i % projects.length;
      const far = i >= projects.length;
      const mesh = new Mesh(geo, new MeshBasicMaterial({ map: textures[idx], transparent: true }));
      // verso liso, para o texto não aparecer espelhado quando o anel gira
      const back = new Mesh(geo, backMat);
      back.rotation.y = Math.PI;
      mesh.add(back);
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
        const a = (i / cards.length) * Math.PI * 2 + rand(i + 1) * 0.5;
        const rx = halfW * (mobile ? 0.7 : far ? 0.86 : 0.72);
        const ry = halfH * (mobile ? 0.34 : far ? 0.7 : 0.56);
        c.cloud.set(Math.cos(a) * rx, Math.sin(a) * ry + (mobile ? 0.05 : 0.15), far ? -3 - rand(i + 7) * 2 : rand(i + 9) * 1.2);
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
      mobile = innerWidth < 768;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      layout();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(section);

    // progresso do scroll pela hero: 0 no topo, 1 quando ela sai
    const progress = { v: 0 };
    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: () => `+=${innerHeight}`,
      onUpdate: (s) => (progress.v = s.progress),
    });

    const mouse = new Vector2(9, 9);
    const smooth = new Vector2(0, 0);
    const ray = new Raycaster();
    let hovered: Card | null = null;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    const onLeave = () => mouse.set(9, 9);
    const onClick = (e: MouseEvent) => {
      if (!hovered || (e.target as HTMLElement).closest('a, button')) return;
      navigate(`/trabalhos/${hovered.slug}`, projects.find((p) => p.slug === hovered!.slug)?.name);
    };
    if (fine) {
      section.addEventListener('pointermove', onMove);
      section.addEventListener('pointerleave', onLeave);
      section.addEventListener('click', onClick);
    }

    const tmp = new Vector3();
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(section);
    const t0 = performance.now();
    let last = t0;
    // fator de lerp calibrado a 60 Hz, corrigido pelo tempo real do quadro
    let f60 = 1;
    const lerpK = (f: number) => 1 - Math.pow(1 - f, f60);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      f60 = Math.min(6, (now - last) / (1000 / 60));
      last = now;
      if (!sized || !visible || document.hidden) return;
      const t = reduce ? 0 : (now - t0) / 1000;
      // o anel se forma na primeira metade do scroll
      const p = Math.min(1, progress.v * 1.8);
      const ease = p * p * (3 - 2 * p);
      const spin = progress.v * Math.PI * 1.4 + t * 0.05;
      const R = mobile ? 1.7 : 2.6;

      if (mouse.x < 5) smooth.lerp(mouse, lerpK(0.08));
      else smooth.lerp(new Vector2(0, 0), lerpK(0.04));

      // qual cartaz está sob o mouse
      let hit: Card | null = null;
      if (fine && mouse.x < 5 && ease < 0.5) {
        ray.setFromCamera(mouse, camera);
        const found = ray.intersectObjects(cards.map((c) => c.mesh))[0];
        hit = cards.find((c) => c.mesh === found?.object) ?? null;
      }
      if (hit !== hovered) {
        if (hovered) (hovered.mesh.material as MeshBasicMaterial).map = textures[cards.indexOf(hovered) % projects.length];
        if (hit) (hit.mesh.material as MeshBasicMaterial).map = accents[cards.indexOf(hit) % projects.length];
        hovered = hit;
        section.style.cursor = hit ? 'pointer' : '';
        section.classList.toggle('is-card', !!hit);
      }

      cards.forEach((c, i) => {
        // empurrão: o cartaz foge do mouse em tela
        tmp.copy(c.mesh.position).project(camera);
        const dx = tmp.x - mouse.x;
        const dy = tmp.y - mouse.y;
        const d = Math.hypot(dx * camera.aspect, dy);
        const force = mouse.x < 5 && c !== hovered ? Math.max(0, 1 - d / 0.55) : 0;
        c.push.lerp(new Vector2((dx / (d || 1)) * force * 0.9, (dy / (d || 1)) * force * 0.9), lerpK(0.08));
        if (!Number.isFinite(c.push.x + c.push.y)) c.push.set(0, 0);
        c.hover += ((c === hovered ? 1 : 0) - c.hover) * lerpK(0.12);

        const float = Math.sin(t * 0.7 + c.phase) * 0.12;
        const cx = c.cloud.x + c.push.x - smooth.x * (0.25 + c.cloud.z * 0.05);
        const cy = c.cloud.y + c.push.y + float - smooth.y * 0.2;
        const a = (i / cards.length) * Math.PI * 2 + spin;
        const rx = Math.sin(a) * R;
        const rz = Math.cos(a) * R - 1.5;
        const ry = (i % 2 ? 0.25 : -0.25) * (mobile ? 0 : 1) + (mobile ? 0.3 : -0.1);

        c.mesh.position.set(
          cx + (rx - cx) * ease,
          cy + (ry - cy) * ease,
          c.cloud.z + c.hover * 1.2 + (rz - c.cloud.z) * ease,
        );
        c.mesh.rotation.set(
          (c.cloudRot.x + Math.sin(t * 0.5 + c.phase) * 0.08) * (1 - c.hover) * (1 - ease) + smooth.y * 0.15,
          (c.cloudRot.y - smooth.x * 0.3) * (1 - c.hover) * (1 - ease) + a * ease,
          c.cloudRot.z * (1 - c.hover) * (1 - ease),
        );
        const base = mobile ? 0.6 : i >= projects.length ? 0.6 : 0.82;
        // entrada: cada cartaz vem do fundo, um depois do outro
        const since = introAt.current === null ? -1 : performance.now() - introAt.current - 200 - i * 90;
        const k = reduce ? 1 : Math.min(1, Math.max(0, since / 1900));
        const e = 1 - Math.pow(1 - k, 4);
        c.mesh.position.z -= (1 - e) * 16;
        c.mesh.rotation.z += (1 - e) * (i % 2 ? 0.9 : -0.9);
        c.mesh.visible = k > 0;
        c.mesh.scale.setScalar(base * (1 + c.hover * 0.12));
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
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      st.kill();
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
      section.removeEventListener('click', onClick);
      section.style.cursor = '';
      geo.dispose();
      backMat.dispose();
      [...textures, ...accents].forEach((tx) => tx.dispose());
      cards.forEach((c) => (c.mesh.material as MeshBasicMaterial).dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [navigate]);

  return <div className="hero__canvas" ref={host} aria-hidden="true" />;
}
