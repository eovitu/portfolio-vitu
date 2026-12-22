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

export const prefersReduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Celular e tablet: a rolagem é do sistema e chega ao site em saltos. */
export const isTouch = () => window.matchMedia('(hover: none)').matches;

let lenis: Lenis | null = null;
let locked = false;

export function startSmoothScroll() {
  if (lenis || prefersReduced()) return;
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // a abertura pode ter travado a página antes de o Lenis existir
  if (locked) lenis.stop();
}

/** Põe a página numa posição, sem animação, e mede as cenas de novo. */
export function placeScroll(y: number) {
  ScrollTrigger.refresh();
  lenis?.resize();
  window.scrollTo(0, y);
  lenis?.scrollTo(y, { immediate: true, force: true });
  ScrollTrigger.update();
}

export function scrollToY(y: number, smooth = false) {
  if (lenis) lenis.scrollTo(y, { immediate: !smooth, duration: 1.1 });
  else window.scrollTo(0, y);
}

export function lockScroll(on: boolean) {
  locked = on;
  if (on) lenis?.stop();
  else lenis?.start();
  document.documentElement.classList.toggle('is-locked', on);
}
