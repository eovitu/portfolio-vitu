import { useRef } from 'react';
import { nextProject, type Project as P } from '../data/projects';
import { Cover } from '../components/Cover';
import { Counter, Scramble, SplitTitle, Words } from '../components/ui';
import { Link } from '../lib/router';
import { useReveals } from '../lib/useReveals';

export function Project({ project: p }: { project: P }) {
  const root = useRef<HTMLDivElement>(null);
  useReveals(root);
  const next = nextProject(p.slug);

  return (
    <div ref={root} className="project" style={{ ['--c' as string]: p.color, ['--ci' as string]: p.ink }}>
      <section className="scene project__hero" data-scene={p.name}>
        <div className="project__cover">
          <Cover project={p} />
        </div>
        <Link to="/trabalhos" label="Trabalhos" className="back">
          <Scramble>← Todos os trabalhos</Scramble>
        </Link>
        <h1 className="project__title">
          <SplitTitle text={p.name} />
        </h1>
        <p className="project__tagline">{p.tagline}</p>
      </section>

      <section className="scene project__brief" data-scene="Desafio">
        <Words className="project__lead" text={p.challenge} />
        <dl className="project__facts" data-reveal="up">
          <div>
            <dt>Cliente</dt>
            <dd>{p.client}</dd>
          </div>
          <div>
            <dt>Ano</dt>
            <dd>{p.year}</dd>
          </div>
          <div>
            <dt>Papel</dt>
            <dd>{p.role}</dd>
          </div>
          <div>
            <dt>Stack</dt>
            <dd>{p.stack.join(', ')}</dd>
          </div>
        </dl>
      </section>

      <section className="scene project__full" data-scene="Visão geral">
        <figure data-reveal="clip">
          <Cover project={p} alt={1} />
        </figure>
      </section>

      <section className="scene project__approach" data-scene="Abordagem">
        <h2>O que eu fiz</h2>
        <ol>
          {p.approach.map((a, i) => (
            <li key={i} data-reveal="up">
              <span>{i + 1}</span>
              <p>{a}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="scene project__results" data-scene="Resultado">
        <h2>Depois</h2>
        <div className="project__metrics">
          {p.metrics.map((m) => (
            <div key={m.label} data-reveal="up">
              <Counter value={m.value} suffix={m.suffix} />
              <span>{m.label}</span>
            </div>
          ))}
        </div>
        {(p.live || p.repo) && (
          <p className="project__links">
            {p.live && (
              <a href={p.live} target="_blank" rel="noreferrer">
                <Scramble>Ver no ar ↗</Scramble>
              </a>
            )}
            {p.repo && (
              <a href={p.repo} target="_blank" rel="noreferrer">
                <Scramble>Código no GitHub ↗</Scramble>
              </a>
            )}
          </p>
        )}
      </section>

      <section className="scene project__pair" data-scene="Detalhes">
        <figure data-reveal="up">
          <Cover project={p} alt={2} />
        </figure>
        <figure data-reveal="up" data-delay="0.1">
          <Cover project={p} alt={3} />
        </figure>
      </section>

      <Link
        to={`/trabalhos/${next.slug}`}
        label={next.name}
        color={next.color}
        className="scene next"
        data-cursor="Próximo"
        data-scene="Próximo"
        style={{ ['--n' as string]: next.color }}
      >
        <span>Próximo projeto</span>
        <span className="next__name">{next.name}</span>
      </Link>
    </div>
  );
}
