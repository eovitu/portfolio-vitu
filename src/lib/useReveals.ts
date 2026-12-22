import { useEffect, type RefObject } from 'react';
import { gsap, prefersReduced, ScrollTrigger, whenRevealed } from './motion';

/**
 * Anima tudo que tem [data-reveal] dentro do container quando entra na tela.
 * Valores: "up" (sobe) e "words" (as palavras acendem conforme a rolagem).
 */
export function useReveals(root: RefObject<HTMLElement>, ready = true) {
  useEffect(() => {
    const el = root.current;
    if (!el || !ready) return;
    if (prefersReduced()) {
      el.querySelectorAll<HTMLElement>('[data-reveal]').forEach(
        (n) => (n.style.opacity = '1'),
      );
      return;
    }
    let ctx: gsap.Context | undefined;
    let t = 0;
    let alive = true;
    // elementos ficam escondidos enquanto a cortina cobre a página
    el.querySelectorAll<HTMLElement>('[data-reveal="up"]').forEach(
      (n) => (n.style.opacity = '0'),
    );
    whenRevealed().then(() => {
      if (!alive) return;
      ctx = gsap.context(() => {
        el.querySelectorAll<HTMLElement>('[data-reveal]').forEach((n) => {
          if (n.dataset.reveal === 'words') {
            const words = n.querySelectorAll('.w');
            gsap.fromTo(
              words,
              { opacity: 0.12 },
              {
                opacity: 1,
                stagger: 0.05,
                ease: 'none',
                scrollTrigger: {
                  trigger: n,
                  start: 'top 80%',
                  end: 'bottom 45%',
                  scrub: true,
                },
              },
            );
            return;
          }
          // o que já está na tela entra direto; esperar a rolagem deixaria invisível
          const onScreen = n.getBoundingClientRect().top < innerHeight;
          gsap.fromTo(
            n,
            { opacity: 0, y: 60, filter: 'blur(8px)' },
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              clearProps: 'filter,transform',
              duration: 1.1,
              ease: 'expo.out',
              delay: Number(n.dataset.delay || 0),
              scrollTrigger: onScreen ? undefined : { trigger: n, start: 'top 90%' },
            },
          );
        });
        // o texto grande desfoca ao sair pelo topo
        el.querySelectorAll<HTMLElement>('[data-leave]').forEach((n) =>
          gsap.to(n, {
            opacity: 0,
            filter: 'blur(10px)',
            ease: 'none',
            scrollTrigger: {
              trigger: n,
              start: 'bottom 38%',
              end: 'bottom 4%',
              scrub: true,
            },
          }),
        );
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
