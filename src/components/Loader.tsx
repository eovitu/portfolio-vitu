import { loadModel } from '../lib/models';
import { useEffect, useRef, useState } from 'react';
import { gsap, lockScroll, prefersReduced } from '../lib/motion';
import { award } from '../lib/xp';

/** O que precisa estar pronto antes de abrir. Cada item conta na porcentagem. */
function preloadTasks(): Promise<unknown>[] {
  const img = (src: string) =>
    new Promise<void>((resolve) => {
      const i = new Image();
      i.onload = i.onerror = () => resolve();
      i.src = src;
    });
  return [
    document.fonts.ready,
    document.fonts.load('700 100px "Inter Tight Variable"'),
    document.fonts.load('italic 100px "Instrument Serif"'),
    import('./HeroCanvas'),
    import('./World3D'),
    loadModel('/models/token.glb').catch(() => {}),
    img('/victor-2010-720.webp'),
  ];
}

const MIN_MS = 1200;

function seenGate() {
  try {
    return localStorage.getItem('vitu:gate') === '1';
  } catch {
    return false;
  }
}

/** Número com dígitos que rolam, como um odômetro. */
function Odometer({ value }: { value: number }) {
  const digits = String(Math.min(99, value)).padStart(2, '0').split('');
  return (
    <span className="odo" aria-hidden="true">
      {digits.map((d, i) => (
        <span className="odo__col" key={i}>
          <span className="odo__strip" style={{ transform: `translateY(${-Number(d) * 10}%)` }}>
            {Array.from({ length: 10 }, (_, n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

export function Loader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState<'loading' | 'gate'>('loading');
  const finished = useRef(false);

  // 1. carregamento real
  useEffect(() => {
    if (prefersReduced()) {
      Promise.all(preloadTasks()).finally(onDone);
      return;
    }
    lockScroll(true);
    const shown = { v: 0 };
    let target = 0;
    const started = performance.now();
    let last = started;
    const tasks = preloadTasks();
    let done = 0;
    tasks.forEach((t) =>
      t.finally(() => {
        done += 1;
        target = (done / tasks.length) * 100;
      }),
    );
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      const cap = Math.min(target, ((now - started) / MIN_MS) * 100);
      shown.v += (cap - shown.v) * (1 - Math.exp(-dt * 8));
      if (cap - shown.v < 0.4) shown.v = cap;
      setCount(Math.round(shown.v));
      if (shown.v >= 100 && !finished.current) {
        finished.current = true;
        gsap.ticker.remove(tick);
        if (seenGate()) {
          // visita de volta: sem gate nem flash, só some
          gsap.to(root.current, {
            opacity: 0,
            duration: 0.5,
            ease: 'power2.out',
            onStart: () => {
              lockScroll(false);
              onDone();
            },
            onComplete: () => {
              if (root.current) root.current.style.display = 'none';
            },
          });
        } else setPhase('gate');
      }
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, [onDone]);

  // 2. desafio: desenhar um círculo (arrastando ou rolando) para entrar
  useEffect(() => {
    if (phase !== 'gate') return;
    const el = root.current!;
    const circle = ring.current!;
    let progress = 0;
    let lastAngle: number | null = null;
    let exiting = false;

    const paint = () => {
      circle.style.strokeDashoffset = String(1 - progress);
      el.style.setProperty('--gate', String(progress));
    };
    const enter = () => {
      if (exiting) return;
      exiting = true;
      award('gate', 50);
      try {
        localStorage.setItem('vitu:gate', '1');
      } catch {
        /* modo privado */
      }
      progress = 1;
      paint();
      gsap
        .timeline()
        .to(el.querySelector('.gate'), { scale: 1.15, opacity: 0, duration: 0.6, ease: 'expo.in' })
        .to(el.querySelector('.loader__flash'), { opacity: 1, duration: 0.25 }, '-=0.2')
        .to(el.querySelector('.loader__half--top'), { yPercent: -100, duration: 1, ease: 'expo.inOut' })
        .to(el.querySelector('.loader__half--bottom'), { yPercent: 100, duration: 1, ease: 'expo.inOut' }, '<')
        .to(el.querySelector('.loader__flash'), { opacity: 0, duration: 0.8 }, '<')
        .add(() => {
          lockScroll(false);
          onDone();
        }, '-=0.7')
        .set(el, { display: 'none' });
    };
    const add = (d: number) => {
      progress = Math.min(1, Math.max(0, progress + d));
      paint();
      if (progress >= 1) enter();
    };

    const center = () => {
      const r = circle.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    const move = (e: PointerEvent) => {
      if (!(e.buttons & 1) && e.pointerType === 'mouse') {
        lastAngle = null;
        return;
      }
      const c = center();
      const a = Math.atan2(e.clientY - c.y, e.clientX - c.x);
      if (lastAngle !== null) {
        let d = a - lastAngle;
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        add(Math.abs(d) / (Math.PI * 2));
      }
      lastAngle = a;
    };
    const up = () => (lastAngle = null);
    const wheel = (e: WheelEvent) => add(Math.abs(e.deltaY) / 2400);
    const key = (e: KeyboardEvent) => e.key === 'Enter' && enter();

    // se a pessoa largar no meio, o traço volta devagar
    const decay = () => {
      if (!exiting && lastAngle === null && progress > 0 && progress < 1) {
        progress = Math.max(0, progress - 0.004);
        paint();
      }
    };
    gsap.ticker.add(decay);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('wheel', wheel, { passive: true });
    window.addEventListener('keydown', key);
    gsap.fromTo(el.querySelector('.gate'), { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.9, ease: 'expo.out' });
    paint();
    (el.querySelector('.gate__skip') as HTMLButtonElement | null)?.addEventListener('click', enter);

    return () => {
      gsap.ticker.remove(decay);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
    };
  }, [phase, onDone]);

  return (
    <div className={`loader loader--${phase}`} ref={root} role="status" aria-label={phase === 'loading' ? `Carregando, ${count}%` : 'Desenhe um círculo para entrar'}>
      <div className="loader__half loader__half--top" />
      <div className="loader__half loader__half--bottom" />
      <div className="loader__glow" />

      {phase === 'loading' ? (
        <div className="loader__count">
          <Odometer value={count} />
        </div>
      ) : (
        <div className="gate">
          <svg className="gate__ring" viewBox="0 0 200 200" aria-hidden="true">
            <circle className="gate__guide" cx="100" cy="100" r="80" />
            <circle ref={ring} className="gate__draw" cx="100" cy="100" r="80" pathLength={1} transform="rotate(-90 100 100)" />
            <circle className="gate__dot" cx="100" cy="20" r="4" />
          </svg>
          <span className="gate__label">Desenhe um círculo</span>
          <span className="gate__hint">Arraste em volta ou role a página</span>
          <button className="gate__skip">Entrar direto</button>
        </div>
      )}
      <div className="loader__flash" />
    </div>
  );
}
