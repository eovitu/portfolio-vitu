import { useEffect, useRef, useState } from 'react';
import type { Project } from '../data/projects';
import { prefersReduced, scrollToY, ScrollTrigger } from '../lib/motion';
import { Link } from '../lib/router';
import { Cover } from './Cover';
import { drawHalftone } from './Halftone';

/** Quanto de cada etapa é transição, em fração da etapa. */
const BLEND = 0.44;

/**
 * Projetos numa tela presa: a página rola, a tela fica. Entre um projeto e o
 * outro, uma retícula na cor do próximo atravessa a tela e o texto desfoca.
 * Com movimento reduzido, os projetos aparecem um embaixo do outro.
 */
export function ProjectStage({ projects }: { projects: Project[] }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (prefersReduced()) return;
    const el = root.current!;
    const cv = canvas.current!;
    const panels = [...el.querySelectorAll<HTMLElement>('.stage__panel')];
    const texts = [...el.querySelectorAll<HTMLElement>('.stage__text')];
    const fills = [...el.querySelectorAll<HTMLElement>('.stage__fill')];
    let drawn = '';

    const render = (progress: number) => {
      const at = progress * projects.length;
      // a emenda mais próxima: 1 fica entre o primeiro e o segundo projeto
      const seam = Math.min(projects.length - 1, Math.max(1, Math.round(at)));
      const t = projects.length > 1 ? (at - seam) / BLEND + 0.5 : 0;
      const current = projects.length > 1 ? (t < 0.5 ? seam - 1 : seam) : 0;
      setActive(current);
      // troca já, junto com a retícula: o React pode levar uns quadros no celular,
      // e o projeto antigo reaparecia quando ela abria
      panels.forEach((p, i) => p.classList.toggle('is-on', i === current));

      // o texto some antes da retícula cobrir e volta depois que ela abre
      const inBlend = t > 0 && t < 1;
      const clarity = inBlend ? Math.min(1, Math.max(0, Math.abs(t - 0.5) * 3.4 - 0.7)) : 1;
      const text = texts[current];
      text.style.opacity = String(clarity);
      text.style.filter = clarity < 1 ? `blur(${((1 - clarity) * 12).toFixed(1)}px)` : '';
      fills.forEach((f, i) => {
        const p = Math.min(1, Math.max(0, at - i));
        f.style.transform = `scaleX(${i === current ? p : 0})`;
      });

      const key = inBlend ? `${seam}:${t.toFixed(3)}:${cv.width}` : 'clear';
      if (key === drawn) return;
      drawn = key;
      drawHalftone(cv, inBlend ? t : 0, projects[seam % projects.length].color);
    };

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (s) => render(s.progress),
      onRefresh: (s) => {
        cv.width = cv.clientWidth;
        cv.height = cv.clientHeight;
        drawn = '';
        render(s.progress);
      },
    });
    return () => trigger.kill();
  }, [projects]);

  const goTo = (i: number) => {
    const el = root.current!;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const distance = el.offsetHeight - window.innerHeight;
    scrollToY(top + distance * ((i + 0.5) / projects.length), true);
  };

  return (
    <div className="stage" ref={root} style={{ ['--n' as string]: projects.length }}>
      {/* marcas invisíveis: dizem ao topo do site qual projeto está na tela */}
      {projects.map((p, i) => (
        <span
          key={p.slug}
          className="stage__mark"
          data-scene={p.name}
          style={{ ['--i' as string]: i }}
          aria-hidden="true"
        />
      ))}
      <div className="stage__pin">
        {projects.map((p, i) => (
          <Link
            key={p.slug}
            to={`/trabalhos/${p.slug}`}
            label={p.name}
            color={p.color}
            className={`stage__panel${i === active ? ' is-on' : ''}`}
            data-cursor="Abrir"
            style={{ ['--c' as string]: p.color }}
          >
            <Cover project={p} active={i === active} next={Math.abs(i - active) <= 1} />
            <div className="stage__text">
              <h2 className="stage__name">{p.name}</h2>
              <p className="stage__tag">{p.tagline}</p>
              <span className="stage__meta">{p.stack.slice(0, 3).join(', ')}</span>
            </div>
          </Link>
        ))}
        <canvas className="stage__dots" ref={canvas} aria-hidden="true" />
        {projects.length > 1 && (
          <ol className="stage__steps" aria-label="Ir para o projeto">
            {projects.map((p, i) => (
              <li key={p.slug}>
                <button
                  type="button"
                  className={`stage__step mono${i === active ? ' is-on' : ''}`}
                  style={{ ['--c' as string]: p.color }}
                  onClick={() => goTo(i)}
                  aria-label={p.name}
                  aria-current={i === active ? 'true' : undefined}
                >
                  <span className="stage__fill" aria-hidden="true" />
                  <span>{String(i + 1).padStart(2, '0')}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
