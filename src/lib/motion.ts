import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

// Durante a cortina de troca de página o conteúdo novo já está montado, mas
// coberto. As animações de entrada esperam a cortina começar a abrir, para
// o texto subir junto com ela e não depois que ela some.
let revealGate: Promise<void> = Promise.resolve();
let openGate: (() => void) | null = null;
export function closeRevealGate() {
  revealGate = new Promise((r) => (openGate = r));
}
export function openRevealGate() {
  openGate?.();
  openGate = null;
}
export const whenRevealed = () => revealGate;

export { gsap, ScrollTrigger };

let lenis: Lenis | null = null;

export function startSmoothScroll() {
  if (lenis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function scrollToTop() {
  window.scrollTo(0, 0);
  lenis?.scrollTo(0, { immediate: true, force: true });
  ScrollTrigger.refresh();
}

export function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true });
  else window.scrollTo(0, y);
}

export function lockScroll(locked: boolean) {
  if (locked) lenis?.stop();
  else lenis?.start();
  document.documentElement.classList.toggle('is-locked', locked);
}

export const prefersReduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Quebra um texto em spans por letra, para animar com máscara. */
export function splitChars(text: string) {
  return text.split('').map((c, i) => ({ c: c === ' ' ? ' ' : c, i }));
}
