import { gsap, prefersReduced } from './motion';

/** Botões com [data-magnetic] seguem o cursor de leve e voltam com mola. */
export function initMagnetic() {
  if (prefersReduced() || !matchMedia('(pointer: fine)').matches) return;
  let current: HTMLElement | null = null;
  const reset = (el: HTMLElement) => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' });
  addEventListener('pointermove', (e) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-magnetic]') ?? null;
    if (current && current !== el) reset(current);
    current = el;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    gsap.to(el, { x: dx * 0.3, y: dy * 0.4, duration: 0.5, ease: 'power3.out' });
  }, { passive: true });
}
