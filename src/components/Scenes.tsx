import { useEffect, useRef, useState } from 'react';
import type { Project } from '../data/projects';
import { gsap, prefersReduced } from '../lib/motion';
import { Link, useRouter } from '../lib/router';
import { Cover } from './Cover';

/**
 * Marcador fixo no canto: diz em qual tela da página você está.
 * Lê o atributo data-scene de cada <section>.
 */
export function SceneIndex() {
  const { path } = useRouter();
  const [state, setState] = useState({ i: 0, total: 0, name: '' });

  useEffect(() => {
    let io: IntersectionObserver | undefined;
    const id = window.setTimeout(() => {
      const scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            const el = e.target as HTMLElement;
            setState({ i: scenes.indexOf(el) + 1, total: scenes.length, name: el.dataset.scene ?? '' });
          });
        },
        { rootMargin: '-50% 0px -50% 0px' },
      );
      scenes.forEach((s) => io!.observe(s));
    }, 900);
    return () => {
      window.clearTimeout(id);
      io?.disconnect();
    };
  }, [path]);

  if (!state.total) return null;
  return (
    <div className="scene-index mono" aria-hidden="true">
      <span className="scene-index__num">
        {String(state.i).padStart(2, '0')}
        <span className="muted">/{String(state.total).padStart(2, '0')}</span>
      </span>
      <span key={state.name} className="scene-index__name">
        {state.name}
      </span>
    </div>
  );
}

/** Projetos em telas cheias que se empilham uma sobre a outra no scroll. */
export function ProjectStack({ projects }: { projects: Project[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReduced()) return;
    const off: (() => void)[] = [];
    const ctx = gsap.context(() => {
      const panels = gsap.utils.toArray<HTMLElement>('.stack__panel');
      panels.forEach((panel, i) => {
        if (i === panels.length - 1) return;
        gsap.to(panel.querySelector('.stack__inner'), {
          scale: 0.88,
          opacity: 0.35,
          borderRadius: 28,
          ease: 'none',
          scrollTrigger: { trigger: panels[i + 1], start: 'top bottom', end: 'top top', scrub: true },
        });
      });
      panels.forEach((panel) => {
        gsap.fromTo(
          panel.querySelector('.cover'),
          { scale: 1.15 },
          { scale: 1, ease: 'none', scrollTrigger: { trigger: panel, start: 'top bottom', end: 'top top', scrub: true } },
        );
      });
      // profundidade com o mouse: a arte vai para um lado, o texto para o outro
      if (matchMedia('(pointer: fine)').matches) {
        panels.forEach((panel) => {
          const inner = panel.querySelector<HTMLElement>('.stack__inner')!;
          const art = panel.querySelector('.cover__art');
          const text = panel.querySelector('.stack__text');
          const ax = gsap.quickTo(art, 'x', { duration: 1.2, ease: 'power3.out' });
          const ay = gsap.quickTo(art, 'y', { duration: 1.2, ease: 'power3.out' });
          const tx = gsap.quickTo(text, 'x', { duration: 1, ease: 'power3.out' });
          const ty = gsap.quickTo(text, 'y', { duration: 1, ease: 'power3.out' });
          const onMove = (e: PointerEvent) => {
            const r = inner.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            ax(-nx * 60);
            ay(-ny * 40);
            tx(nx * 18);
            ty(ny * 10);
          };
          const onLeave = () => {
            ax(0);
            ay(0);
            tx(0);
            ty(0);
          };
          inner.addEventListener('pointermove', onMove);
          inner.addEventListener('pointerleave', onLeave);
          off.push(() => {
            inner.removeEventListener('pointermove', onMove);
            inner.removeEventListener('pointerleave', onLeave);
          });
        });
      }
    }, root);
    return () => {
      off.forEach((f) => f());
      ctx.revert();
    };
  }, [projects]);

  return (
    <div className="stack" ref={root}>
      {projects.map((p, i) => (
        <section key={p.slug} className="stack__panel" data-scene={p.name}>
          <Link
            to={`/trabalhos/${p.slug}`}
            label={p.name}
            color={p.color}
            className="stack__inner"
            data-cursor="Abrir"
            style={{ ['--c' as string]: p.color }}
          >
            <Cover project={p} />
            <div className="stack__text">
              <span className="stack__n">{String(i + 1).padStart(2, '0')}</span>
              <h2 className="stack__name">
                {p.name}
              </h2>
              <p className="stack__tag">{p.tagline}</p>
              <span className="stack__meta">
                {p.client}, {p.year}
              </span>
            </div>
          </Link>
        </section>
      ))}
    </div>
  );
}
