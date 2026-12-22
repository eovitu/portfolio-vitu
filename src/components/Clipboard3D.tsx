import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  AmbientLight,
  CanvasTexture,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { gsap, prefersReduced } from '../lib/motion';
import { loadModel } from '../lib/models';

export interface Note {
  name: string;
  email: string;
  msg: string;
  active: 'name' | 'email' | 'msg' | null;
}

export type Field = 'name' | 'email' | 'msg';

export interface ClipboardHandle {
  send: () => Promise<void>;
  reset: () => void;
}

const PW = 1024;
const PH = 1325;

/** O modelo não segura a prancheta além disso. */
const MODEL_WAIT = 2500;

/** Desenha o papel: pautas, campos e o texto que a pessoa digitou. */
function drawPaper(ctx: CanvasRenderingContext2D, note: Note, caretOn: boolean) {
  ctx.fillStyle = '#f4f4f2';
  ctx.fillRect(0, 0, PW, PH);

  // pautas
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 2;
  for (let y = 330; y < PH - 40; y += 64) {
    ctx.beginPath();
    ctx.moveTo(60, y);
    ctx.lineTo(PW - 60, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.moveTo(150, 0);
  ctx.lineTo(150, PH);
  ctx.stroke();

  ctx.fillStyle = '#0a0908';
  ctx.font = '600 76px "Inter Tight Variable", sans-serif';
  ctx.fillText('Para: Vitu', 180, 150);
  ctx.font = '600 36px "JetBrains Mono", monospace';
  ctx.fillStyle = '#111111';
  ctx.fillText('UM RECADO RÁPIDO', 180, 210);

  const hand = (size: number) => `italic ${size}px "Instrument Serif", Georgia, serif`;
  const caret = (x: number, y: number, h: number) => {
    if (!caretOn) return;
    ctx.fillStyle = '#2f4bff';
    ctx.fillRect(x + 4, y - h * 0.78, 4, h * 0.9);
  };

  const field = (
    label: string,
    value: string,
    y: number,
    key: Note['active'],
    hint: string,
  ) => {
    ctx.font = '600 40px "JetBrains Mono", monospace';
    ctx.fillStyle = note.active === key ? '#2f4bff' : '#111111';
    ctx.fillText(label, 180, y - 70);
    ctx.font = hand(70);
    ctx.fillStyle = value ? '#111111' : 'rgba(17,17,17,0.8)';
    const text = value || (note.active === key ? '' : hint);
    ctx.fillText(text, 180, y);
    if (note.active === key) caret(180 + ctx.measureText(value).width, y, 56);
  };

  field('DE', note.name, 380, 'name', 'seu nome');
  field('E-MAIL', note.email, 548, 'email', 'voce@email.com');

  ctx.font = '600 40px "JetBrains Mono", monospace';
  ctx.fillStyle = note.active === 'msg' ? '#2f4bff' : '#111111';
  ctx.fillText('MENSAGEM', 180, 656);

  ctx.font = hand(62);
  const maxW = PW - 240;
  const words = (note.msg || '').split(/(\s+)/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if (w.includes('\n')) {
      lines.push(line);
      line = '';
      continue;
    }
    const test = line + w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line.trimEnd());
      line = w.trimStart();
    } else line = test;
  }
  lines.push(line);
  const shown = lines.slice(-8);
  if (!note.msg && note.active !== 'msg') {
    ctx.fillStyle = 'rgba(17,17,17,0.8)';
    ctx.fillText('o problema, o prazo, o que já existe…', 180, 730);
  } else {
    ctx.fillStyle = '#111111';
    shown.forEach((l, i) => ctx.fillText(l, 180, 730 + i * 64));
    if (note.active === 'msg') {
      const last = shown[shown.length - 1] ?? '';
      caret(180 + ctx.measureText(last).width, 730 + (shown.length - 1) * 64, 52);
    }
  }

  // assinatura no rodapé
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillStyle = '#333333';
  ctx.fillText('CLIQUE NUM CAMPO PARA ESCREVER, ARRASTE PARA VIRAR', 180, PH - 60);
}

/**
 * Prancheta em 3D. O papel é uma textura desenhada em canvas, então o que a
 * pessoa digita no formulário aparece escrito nele em tempo real.
 */
export const Clipboard3D = forwardRef<
  ClipboardHandle,
  { note: Note; onFieldClick: (f: Field) => void }
>(function Clipboard3D({ note, onFieldClick }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const noteRef = useRef(note);
  noteRef.current = note;
  const api = useRef<ClipboardHandle>({ send: async () => {}, reset: () => {} });
  useImperativeHandle(
    ref,
    () => ({ send: () => api.current.send(), reset: () => api.current.reset() }),
    [],
  );
  const clickRef = useRef(onFieldClick);
  clickRef.current = onFieldClick;

  useEffect(() => {
    const el = host.current!;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      el.classList.add('clip3d--off');
      return;
    }
    // a conferência de erros espera a placa de vídeo e trava a tela
    renderer.debug.checkShaderErrors = import.meta.env.DEV;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.add(new AmbientLight('#ffffff', 0.3));
    const key = new DirectionalLight('#ffffff', 1.6);
    key.position.set(-2, 4, 5);
    scene.add(key);

    const camera = new PerspectiveCamera(28, 1, 0.1, 50);
    camera.position.set(0, 0, 10.6);

    const rig = new Group();
    scene.add(rig);

    // prancheta modelada no Blender (public/models/clipboard.glb): `Board` e `Clip`
    const clip = new Group();
    clip.position.y = 2.05;
    rig.add(clip);
    let disposed = false;
    const model = loadModel('/models/clipboard.glb')
      .then((loaded) => {
        if (disposed) return;
        const m = loaded.clone(true);
        const b = m.getObjectByName('Board');
        const c = m.getObjectByName('Clip');
        if (b) rig.add(b);
        if (c) {
          c.position.set(0, 0, 0);
          clip.add(c);
        }
      })
      .catch(() => {}); // sem o modelo, o papel sozinho ainda funciona

    // verso: aparece quando a prancheta é virada
    const backCanvas = document.createElement('canvas');
    backCanvas.width = 660;
    backCanvas.height = 900;
    const bctx = backCanvas.getContext('2d')!;
    const drawBack = () => {
      bctx.fillStyle = '#151515';
      bctx.fillRect(0, 0, 660, 900);
      bctx.fillStyle = '#ededeb';
      bctx.font = '700 170px "Inter Tight Variable", sans-serif';
      bctx.textAlign = 'center';
      bctx.fillText('VITU', 330, 470);
      bctx.font = 'italic 54px "Instrument Serif", Georgia, serif';
      bctx.fillText('feito em São Paulo', 330, 545);
      bctx.font = '20px "JetBrains Mono", monospace';
      bctx.fillText('ARRASTE DE NOVO PARA VOLTAR', 330, 840);
      backTex.needsUpdate = true;
    };
    const backTex = new CanvasTexture(backCanvas);
    backTex.colorSpace = SRGBColorSpace;
    const back = new Mesh(
      new PlaneGeometry(3.1, 4.3),
      new MeshStandardMaterial({ map: backTex, roughness: 0.5 }),
    );
    back.rotation.y = Math.PI;
    back.position.z = -0.065;
    rig.add(back);
    drawBack();
    document.fonts.ready.then(drawBack);

    // papel
    const canvas = document.createElement('canvas');
    // o papel sobe para a placa de vídeo a cada letra; no celular, 1x já é nítido
    const sharp = window.innerWidth < 768 ? 1 : 2;
    canvas.width = PW * sharp;
    canvas.height = PH * sharp;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(sharp, sharp);
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 8;
    const paper = new Mesh(
      new PlaneGeometry(2.95, 3.82),
      new MeshStandardMaterial({ map: tex, color: '#f2f2f0', roughness: 0.95 }),
    );
    paper.position.set(0, -0.22, 0.065);
    rig.add(paper);

    // folha de baixo, para dar volume
    const under = new Mesh(
      new PlaneGeometry(2.95, 3.82),
      new MeshStandardMaterial({ color: '#e6e6e4', roughness: 1 }),
    );
    under.position.set(0.02, -0.25, 0.062);
    under.rotation.z = -0.012;
    rig.add(under);

    // sombra suave no chão
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d')!;
    const g = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 128, 128);
    const shadow = new Mesh(
      new PlaneGeometry(4.4, 1.1),
      new MeshBasicMaterial({
        map: new CanvasTexture(shadowCanvas),
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.position.set(0, -2.75, -0.6);
    scene.add(shadow);

    rig.rotation.set(-0.12, -0.28, 0.06);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w / h < 0.8 ? 11.6 : 10.6;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const target = { x: 0, y: 0 };
    // giro do arraste: `spin` é o ângulo extra, `vel` a inércia ao soltar
    let spin = 0;
    let vel = 0;
    let drag: { x: number; startX: number; startY: number; moved: boolean } | null = null;
    // o último toque foi um arraste: o clique que vem depois dele não conta
    let dragged = false;
    const ray = new Raycaster();
    const ndc = new Vector2();

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!drag || !(e.buttons & 1)) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8) {
        drag.moved = true;
        drag.x = e.clientX;
      }
      if (drag.moved) {
        const step = (e.clientX - drag.x) * 0.012;
        spin += step;
        vel = step;
        drag.x = e.clientX;
      }
    };
    const down = (e: PointerEvent) => {
      // não tira o foco do campo atual; quem decide o próximo é o clique
      e.preventDefault();
      drag = { x: e.clientX, startX: e.clientX, startY: e.clientY, moved: false };
      vel = 0;
      el.setPointerCapture(e.pointerId);
    };
    const up = () => {
      dragged = !!drag?.moved;
      drag = null;
    };
    // Alguns celulares ignoram o cancelamento do `pointerdown` e mandam um
    // `mousedown` depois do toque. Sem isto, ele tira o foco e fecha o teclado.
    const keepFocus = (e: MouseEvent) => e.preventDefault();
    // O foco vai no `click`, que é o último evento do toque.
    const click = (e: MouseEvent) => {
      if (dragged) return;
      // descobre em qual campo do papel caiu
      if (Math.cos(spin) < 0) return;
      const r = el.getBoundingClientRect();
      ndc.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      );
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObject(paper)[0];
      if (!hit?.uv) return;
      const y = (1 - hit.uv.y) * PH;
      clickRef.current(y < 460 ? 'name' : y < 620 ? 'email' : 'msg');
    };
    window.addEventListener('pointermove', move);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('mousedown', keepFocus);
    el.addEventListener('click', click);

    let onScreen = true;
    const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting));
    io.observe(el);
    const reduce = prefersReduced();
    let raf = 0;
    let lastDraw: Note | null = null;
    let lastCaret = false;
    const t0 = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || !onScreen) return;
      const t = (performance.now() - t0) / 1000;
      const n = noteRef.current;
      const caretOn = !!n.active && Math.floor(t * 2) % 2 === 0;
      if (n !== lastDraw || caretOn !== lastCaret) {
        drawPaper(ctx, n, caretOn);
        tex.needsUpdate = true;
        lastDraw = n;
        lastCaret = caretOn;
      }
      if (!drag) {
        // inércia e depois encaixa de frente ou de costas
        spin += vel;
        vel *= 0.85;
        if (Math.abs(vel) < 0.002) {
          vel = 0;
          const snap = Math.round(spin / Math.PI) * Math.PI;
          spin += (snap - spin) * 0.08;
        }
      }
      const tilt = reduce ? 0 : target.x * 0.35;
      rig.rotation.y += (-0.28 + tilt + spin - rig.rotation.y) * (drag ? 0.35 : 0.08);
      if (!reduce) {
        rig.rotation.x += (-0.12 + target.y * 0.22 - rig.rotation.x) * 0.06;
        rig.position.y = -0.12 + Math.sin(t * 1.2) * 0.06;
      }
      renderer.render(scene, camera);
    };
    // espera as fontes para o texto do papel sair certo
    document.fonts.ready.then(() => {
      lastDraw = null;
    });
    // Só desenha quando os shaders estão prontos: compilar no primeiro quadro
    // congelava a cortina de troca de página.
    el.style.opacity = '0';
    void Promise.race([model, new Promise((r) => setTimeout(r, MODEL_WAIT))])
      .then(async () => {
        if (!disposed) await renderer.compileAsync(scene, camera);
      })
      .then(() => {
        if (disposed) return;
        loop();
        gsap.to(el, { opacity: 1, duration: reduce ? 0 : 0.5, ease: 'power2.out' });
      });

    api.current.send = () =>
      new Promise<void>((resolve) => {
        gsap
          .timeline({ onComplete: resolve })
          .to(clip.rotation, { x: -0.6, duration: 0.3, ease: 'power2.out' })
          .to(paper.position, { y: 6, z: 1.2, duration: 1, ease: 'expo.in' }, '<0.1')
          .to(paper.rotation, { z: 0.5, x: -0.4, duration: 1, ease: 'expo.in' }, '<')
          .to(clip.rotation, { x: 0, duration: 0.4, ease: 'back.out(3)' });
      });
    api.current.reset = () => {
      gsap.set(paper.position, { y: -0.22, z: 0.065 });
      gsap.set(paper.rotation, { x: 0, z: 0 });
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', move);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('mousedown', keepFocus);
      el.removeEventListener('click', click);
      scene.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
      tex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className="clip3d" ref={host} data-cursor="Escrever" />;
});
