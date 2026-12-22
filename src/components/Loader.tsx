import { useEffect, useRef } from 'react';
import { loadModel } from '../lib/models';
import {
  closeRevealGate,
  gsap,
  lockScroll,
  openRevealGate,
  prefersReduced,
} from '../lib/motion';

/** Rede lenta não segura a abertura além disso. */
const MAX_WAIT = 3000;

/** Só o que a primeira tela usa. */
function preloadTasks(): Promise<unknown>[] {
  return [
    document.fonts.ready,
    document.fonts.load('700 100px "Inter Tight Variable"'),
    document.fonts.load('italic 100px "Instrument Serif"'),
    document.fonts.load('500 26px "JetBrains Mono"'),
    document.fonts.load('400 16px "Inter Tight Variable"'),
    document.fonts.load('600 40px "JetBrains Mono"'),
    ...(window.location.pathname === '/' ? [import('./HeroCloud')] : []),
  ];
}

/** O resto fica em cache depois da abertura, para a troca de página não esperar. */
function warmUp() {
  const go = () => {
    void import('./Clipboard3D').catch(() => {});
    void loadModel('/models/clipboard.glb').catch(() => {});
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(go, { timeout: 6000 });
  else setTimeout(go, 3000);
}

const LETTERS = ['V', 'I', 'T', 'U'];

/**
 * Abertura: as letras do nome entram girando como peças, enquanto o site
 * carrega por trás. Quando tudo está pronto, elas tombam e a cortina abre.
 *
 * onDone: tudo carregado; a página monta as animações por trás das peças.
 * onGone: a cortina terminou de abrir e o loader pode sair.
 */
export function Loader({ onDone, onGone }: { onDone: () => void; onGone: () => void }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tasks = preloadTasks();
    const loaded = Promise.race([
      Promise.allSettled(tasks),
      new Promise((r) => setTimeout(r, MAX_WAIT)),
    ]).finally(warmUp);
    if (prefersReduced()) {
      loaded.finally(() => {
        onDone();
        onGone();
      });
      return;
    }
    // as entradas da página esperam a cortina abrir
    closeRevealGate();
    const el = root.current!;
    lockScroll(true);
    // na mesma sessão a abertura é mais curta
    let seen = false;
    try {
      seen = sessionStorage.getItem('vitu:open') === '1';
      sessionStorage.setItem('vitu:open', '1');
    } catch {
      /* modo privado */
    }

    const tiles = el.querySelectorAll('.tile');
    const bar = el.querySelector('.loader__bar');
    let done = 0;
    tasks.forEach((t) =>
      // allSettled já cuida da falha; aqui só anda a barra
      t
        .catch(() => {})
        .finally(() => {
          done += 1;
          gsap.to(bar, { scaleX: done / tasks.length, duration: 0.4, ease: 'power2.out' });
        }),
    );

    // entrada das peças e um balanço leve enquanto espera
    const intro = gsap.timeline();
    intro
      .fromTo(
        tiles,
        { rotate: -90, scale: 0, opacity: 0 },
        {
          rotate: (i) => (i % 2 ? 8 : -8),
          scale: 1,
          opacity: 1,
          duration: seen ? 0.4 : 0.6,
          ease: 'back.out(1.8)',
          stagger: seen ? 0.04 : 0.07,
        },
      )
      .to(tiles, {
        rotate: (i) => (i % 2 ? -8 : 8),
        duration: 0.9,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      });

    const minWait = new Promise((r) => setTimeout(r, seen ? 250 : 750));
    let alive = true;
    Promise.all([loaded, minWait]).then(() => {
      if (!alive) return;
      // monta a página (ScrollTriggers, 3D, textos) enquanto as peças ainda estão
      // na tela; o trabalho pesado fica aqui e não no meio da cortina abrindo
      onDone();
      return new Promise((r) => setTimeout(r, 200)).then(() => {
        if (!alive) return;
        intro.kill();
        gsap
          .timeline()
          .to(tiles, { rotate: 0, duration: 0.15, ease: 'power2.out' })
          .to(tiles, {
            rotateX: 90,
            opacity: 0,
            duration: 0.32,
            ease: 'power3.in',
            stagger: 0.06,
          })
          .to(bar, { opacity: 0, duration: 0.3 }, '<')
          .add(openRevealGate)
          .to(
            el.querySelector('.loader__half--top'),
            { yPercent: -100, duration: 0.95, ease: 'expo.inOut' },
            '<',
          )
          .to(
            el.querySelector('.loader__half--bottom'),
            { yPercent: 100, duration: 0.95, ease: 'expo.inOut' },
            '<',
          )
          .add(() => lockScroll(false), '-=0.5')
          .add(onGone);
      });
    });
    return () => {
      alive = false;
      intro.kill();
    };
  }, [onDone, onGone]);

  return (
    <div className="loader" ref={root} role="status" aria-label="Carregando">
      <div className="loader__half loader__half--top" />
      <div className="loader__half loader__half--bottom" />
      <div className="loader__tiles" aria-hidden="true">
        {LETTERS.map((l, i) => (
          <span key={l} className={`tile${i % 2 ? ' tile--dark' : ''}`}>
            {l}
          </span>
        ))}
      </div>
      <span className="loader__bar" aria-hidden="true" />
    </div>
  );
}
