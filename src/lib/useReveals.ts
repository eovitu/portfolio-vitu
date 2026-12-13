import { useEffect, type RefObject } from 'react';
import { gsap, prefersReduced, ScrollTrigger, whenRevealed } from './motion';

/**
 * Anima tudo que tem [data-reveal] dentro do container quando entra na tela.
 * Valores: "up" (padrão), "line" (máscara de linha), "fade", "words" (palavras
 * acendem conforme o scroll).
 */
export function useReveals(root: RefObject<HTMLElement>, ready = true) {
  useEffect(() => {
    const el = root.current;
    if (!el || !ready) return;
    if (prefersReduced()) {
      el.querySelectorAll<HTMLElement>('[data-reveal]').forEach((n) => (n.style.opacity = '1'));
      return;
    }
    let ctx: gsap.Context | undefined;
    let t = 0;
    let alive = true;
    // elementos ficam escondidos enquanto a cortina cobre a página
    el.querySelectorAll<HTMLElement>('[data-reveal="up"], [data-reveal="fade"], [data-reveal=""]').forEach((n) => (n.style.opacity = '0'));
    whenRevealed().then(() => {
      if (!alive) return;
      ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>('[data-reveal]').forEach((n) => {
        const kind = n.dataset.reveal || 'up';
        if (kind === 'words') {
          const words = n.querySelectorAll('.w');
          gsap.fromTo(
            words,
            { opacity: 0.12 },
            {
              opacity: 1,
              stagger: 0.05,
              ease: 'none',
              scrollTrigger: { trigger: n, start: 'top 80%', end: 'bottom 45%', scrub: true },
            },
          );
          return;
        }
        if (kind === 'line') {
          gsap.fromTo(
            n.querySelectorAll('.line > span'),
            { yPercent: 130, y: 0 },
            {
              yPercent: 0,
              duration: 1.1,
              ease: 'expo.out',
              stagger: 0.08,
              scrollTrigger: { trigger: n, start: 'top 88%' },
            },
          );
          return;
        }
        if (kind === 'clip') {
          gsap.fromTo(
            n,
            { clipPath: 'inset(18% 12% 18% 12% round 24px)', scale: 1.08 },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: n, start: 'top 90%', end: 'top 25%', scrub: true },
            },
          );
          return;
        }
        gsap.fromTo(
          n,
          { opacity: 0, y: kind === 'fade' ? 0 : 60 },
          {
            opacity: 1,
            y: 0,
            duration: 1.1,
            ease: 'expo.out',
            delay: Number(n.dataset.delay || 0),
            scrollTrigger: { trigger: n, start: 'top 90%' },
          },
        );
      });
      }, el);
      t = window.setTimeout(() => ScrollTrigger.refresh(), 50);
    });
    return () => {
      alive = false;
      window.clearTimeout(t);
      ctx?.revert();
    };
  }, [root, ready]);
}

