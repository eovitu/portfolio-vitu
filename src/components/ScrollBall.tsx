import { useEffect, useRef } from 'react';
import {
  AmbientLight,
  DirectionalLight,
  CanvasTexture,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { scrollToY } from '../lib/motion';
import { loadModel } from '../lib/models';

function mark() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ededeb';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#0b0b0b';
  ctx.font = '700 72px "Inter Tight Variable", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('V', 64, 70);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.flipY = false;
  return t;
}

const SIZE = 44;

/**
 * Barra de rolagem que é uma esfera 3D. Ela desce com a página, gira com a
 * velocidade do scroll e pode ser arrastada. Clicar no trilho pula para o
 * ponto clicado. A barra nativa fica escondida pelo CSS.
 */
export default function ScrollBall() {
  const rail = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const railEl = rail.current!;
    const ballEl = ball.current!;
    let disposed = false;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      ballEl.classList.add('ball--flat');
      renderer = null as unknown as WebGLRenderer;
    }

    const scene = new Scene();
    const camera = new PerspectiveCamera(30, 1, 0.1, 10);
    camera.position.z = 4.2;
    const coin = new Group();
    const mesh = renderer ? coin : null;
    if (renderer) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(SIZE, SIZE);
      ballEl.appendChild(renderer.domElement);
      const pmrem = new PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      // a mesma ficha da home (public/models/token.glb), com o V na face
      loadModel('/models/token.glb').then((model) => {
        const m = model.clone(true);
        m.traverse((o) => {
          if (o instanceof Mesh && o.name.startsWith('Face')) o.material = new MeshStandardMaterial({ map: mark(), roughness: 0.4 });
        });
        m.scale.setScalar(2.6);
        m.rotation.x = Math.PI / 2;
        if (disposed) return;
        coin.add(m);
        update();
      });
      scene.add(coin, new AmbientLight('#ffffff', 0.4));
      const key = new DirectionalLight('#ffffff', 2);
      key.position.set(2, 3, 4);
      scene.add(key);
    }

    const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const travel = () => railEl.clientHeight - SIZE;
    let lastY = window.scrollY;
    let spin = 0;
    let dragging = false;
    let drawn = NaN;
    let drawnKids = -1;

    const update = () => {
      const y = window.scrollY;
      const p = Math.min(1, Math.max(0, y / maxScroll()));
      ballEl.style.transform = `translate3d(0, ${p * travel()}px, 0)`;
      spin += (y - lastY) * 0.004;
      lastY = y;
      const moved = Math.abs(spin - drawn) > 0.0005 || coin.children.length !== drawnKids;
      if (mesh && !document.hidden && moved) {
        drawn = spin;
        drawnKids = coin.children.length;
        coin.rotation.z = -spin;
        coin.rotation.y = Math.sin(spin * 0.5) * 0.35;
        renderer.render(scene, camera);
      }
    };
    const ro = new ResizeObserver(update);
    ro.observe(document.body);
    ro.observe(railEl);
    window.addEventListener('scroll', update, { passive: true });
    document.addEventListener('visibilitychange', update);
    update();

    const toPos = (clientY: number) => {
      const r = railEl.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (clientY - r.top - SIZE / 2) / travel()));
      scrollToY(p * maxScroll());
    };
    const down = (e: PointerEvent) => {
      dragging = true;
      railEl.setPointerCapture(e.pointerId);
      railEl.classList.add('is-dragging');
      toPos(e.clientY);
    };
    const move = (e: PointerEvent) => dragging && toPos(e.clientY);
    const up = () => {
      dragging = false;
      railEl.classList.remove('is-dragging');
    };
    railEl.addEventListener('pointerdown', down);
    railEl.addEventListener('pointermove', move);
    railEl.addEventListener('pointerup', up);
    railEl.addEventListener('pointercancel', up);

    return () => {
      disposed = true;
      ro.disconnect();
      window.removeEventListener('scroll', update);
      document.removeEventListener('visibilitychange', update);
      railEl.removeEventListener('pointerdown', down);
      railEl.removeEventListener('pointermove', move);
      railEl.removeEventListener('pointerup', up);
      railEl.removeEventListener('pointercancel', up);
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, []);

  return (
    <div className="ball-rail" ref={rail} aria-hidden="true" data-cursor="Arraste">
      <div className="ball" ref={ball} />
    </div>
  );
}
