import { gsap, prefersReduced } from './motion';

type Mag = { x: gsap.QuickToFunc; y: gsap.QuickToFunc };

/** Botões com [data-magnetic] seguem o cursor de leve e voltam com mola. */
export function initMagnetic() {
  if (prefersReduced() || !matchMedia('(pointer: fine)').matches) return;
  // um quickTo por botão, reaproveitado a cada pointermove (sem criar tween novo)
  const cache = new WeakMap<HTMLElement, Mag>();
  const get = (el: HTMLElement) => {
    let m = cache.get(el);
    if (!m) {
      m = {
        x: gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' }),
        y: gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' }),
      };
      cache.set(el, m);
    }
    return m;
  };
  let current: HTMLElement | null = null;
  const release = () => {
    if (!current) return;
    const el = current;
    current = null;
    gsap.killTweensOf(el, 'x,y');
    cache.delete(el); // o quickTo morto é recriado na próxima entrada
    gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)', overwrite: true });
  };

  addEventListener(
    'pointermove',
    (e) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-magnetic]') ?? null;
      if (current && current !== el) release();
      if (!el) return;
      if (current !== el) gsap.killTweensOf(el, 'x,y');
      current = el;
      // centro medido sem o deslocamento atual, para o alvo não depender de onde o botão já está
      const r = el.getBoundingClientRect();
      const ox = Number(gsap.getProperty(el, 'x')) || 0;
      const oy = Number(gsap.getProperty(el, 'y')) || 0;
      const m = get(el);
      m.x((e.clientX - (r.left - ox + r.width / 2)) * 0.3);
      m.y((e.clientY - (r.top - oy + r.height / 2)) * 0.4);
    },
    { passive: true },
  );
  // saída rápida da janela ou troca de aba: nenhum pointermove chega, então solta aqui
  document.addEventListener('pointerout', (e) => !e.relatedTarget && release());
  addEventListener('blur', release);
}
