import { useEffect, useRef } from 'react';
import {
  CanvasTexture,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { loadModel } from '../lib/models';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Onde o objeto fica em cada cena da home (x, y em unidades da câmera; s = escala). */
const poses: Record<string, { x: number; y: number; s: number }> = {
  Início: { x: 1.7, y: 0.55, s: 1.15 },
  Quem: { x: 3.1, y: -0.1, s: 0.7 },
  Serviços: { x: 2.6, y: 1.1, s: 0.55 },
  Contato: { x: 2.1, y: 0.4, s: 1.0 },
};
const hidden = { x: 0, y: -4, s: 0 };

const stack = ['Java', 'Spring', 'Python', 'Postgres', 'MySQL', 'Azure', 'AWS', 'React', 'React Native'];

function tokenTexture(label: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(100, 90, 10, 128, 128, 128);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#e6dfd3');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#ff4a1c';
  const lines = label.split(' ');
  const size = lines.length > 1 ? 40 : label.length > 5 ? 46 : 58;
  ctx.font = `700 ${size}px "Inter Tight Variable", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, 128, 132 + (i - (lines.length - 1) / 2) * size * 1.05));
  const t = new CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = SRGBColorSpace;
  return t;
}

/**
 * O protagonista da home, como a mão do site da Zero: uma bolha cromada que
 * respira, muda de lugar a cada cena e carrega a stack orbitando em volta.
 */
export default function World3D() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    const mobile = innerWidth < 768;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.02).texture;
    const key = new DirectionalLight('#ffd2c2', 2.2);
    key.position.set(-3, 4, 5);
    scene.add(key);

    const camera = new PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.z = 9;

    const rig = new Group();
    scene.add(rig);

    // fichas da stack
    const tokens: { mesh: Group; r: number; speed: number; tilt: number; phase: number }[] = [];
    // a ficha vem do Blender (public/models/token.glb): `Rim` é o corpo, `Face` o disco do rótulo
    loadModel('/models/token.glb').then((model) => {
      if (disposed) return;
      stack.forEach((label, i) => {
        const m = model.clone(true);
        m.traverse((o) => {
          if (o instanceof Mesh && o.name.startsWith('Face')) {
            o.material = new MeshStandardMaterial({ map: tokenTexture(label), roughness: 0.4 });
          }
        });
        rig.add(m);
        tokens.push({ mesh: m, r: 1.9, speed: 0.18, tilt: 0, phase: (i / stack.length) * Math.PI * 2 });
      });
    });

    const resize = () => {
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    const mouse = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX / innerWidth - 0.5;
      mouse.y = e.clientY / innerHeight - 0.5;
    };
    window.addEventListener('pointermove', onMove);

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pose = { x: 1.7, y: 0.55, s: 0 };
    let lastY = scrollY;
    let velocity = 0;
    let raf = 0;
    let scenes: HTMLElement[] = [];
    let scenesAt = -Infinity;
    let cleared = false;
    let disposed = false;
    const t0 = performance.now();

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const t = (performance.now() - t0) / 1000;

      // mistura as poses das cenas pela distância do centro da tela
      const target = { x: 0, y: 0, s: 0 };
      let wsum = 0;
      if (performance.now() - scenesAt > 1000) {
        scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
        scenesAt = performance.now();
      }
      scenes.forEach((s) => {
        const r = s.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        const w = Math.max(0, 1 - d);
        if (!w) return;
        const p = poses[s.dataset.scene ?? ''] ?? hidden;
        target.x += p.x * w;
        target.y += p.y * w;
        target.s += p.s * w;
        wsum += w;
      });
      if (wsum) {
        target.x /= wsum;
        target.y /= wsum;
        target.s /= wsum;
      }
      if (mobile) {
        target.x = 0;
        target.s *= 0.42;
        target.y += 0.9;
      }
      const k = reduce ? 1 : 0.06;
      pose.x += (target.x - pose.x) * k;
      pose.y += (target.y - pose.y) * k;
      pose.s += (target.s - pose.s) * k;

      velocity += (scrollY - lastY - velocity) * 0.1;
      void velocity;
      lastY = scrollY;

      rig.position.set(pose.x + mouse.x * 0.3, pose.y - mouse.y * 0.3 + Math.sin(t * 0.9) * 0.08, 0);
      rig.scale.setScalar(Math.max(0.0001, pose.s));
      rig.visible = pose.s > 0.01;
      if (!reduce) {
        tokens.forEach((tk) => {
          const a = tk.phase + t * tk.speed + scrollY * 0.001;
          tk.mesh.position.set(Math.cos(a) * tk.r, Math.sin(a) * tk.r * 0.42 + Math.sin(t * 1.3 + tk.phase) * 0.05, Math.sin(a) * tk.r * 0.7);
          tk.mesh.lookAt(camera.position);
          tk.mesh.rotateX(Math.PI / 2);
          tk.mesh.rotateY(Math.sin(t * 0.8 + tk.phase) * 0.25);
        });
      }
      if (rig.visible) {
        renderer.render(scene, camera);
        cleared = false;
      } else if (!cleared) {
        renderer.clear();
        cleared = true;
      }
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      scene.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className="world" ref={host} aria-hidden="true" />;
}
