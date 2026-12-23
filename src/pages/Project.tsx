import { useRef } from 'react';
import { nextProject, type Project as P } from '../data/projects';
import { Cover } from '../components/Cover';
import { Demo } from '../components/Demo';
import { Film } from '../components/Film';
import { Flow } from '../components/Flow';
import { Counter, Scramble, SplitTitle, Words } from '../components/ui';
import { Link } from '../lib/router';
import { useReveals } from '../lib/useReveals';

export function Project({ project: p }: { project: P }) {
  const root = useRef<HTMLDivElement>(null);
  useReveals(root);
  const next = nextProject(p.slug);

  return (
    <div ref={root} className="project" style={{ ['--c' as string]: p.color }}>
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

      {p.filmText && <Film project={p} />}

      <section
        className="scene project__brief"
        data-scene={p.challenge ? 'Desafio' : 'Ficha'}
      >
        {p.challenge && <Words className="project__lead" text={p.challenge} />}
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
        {p.filmText && (
          <details className="project__text">
            <summary>O vídeo em texto</summary>
            {p.filmText.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </details>
        )}
      </section>

      {!p.filmText && <Film project={p} />}

      {p.demo && <Demo demo={p.demo} />}

      {p.flow && (
        <section className="scene scene--short project__flow" data-scene="Caminho">
          <h2>{p.flowTitle}</h2>
          <Flow steps={p.flow} />
        </section>
      )}

      {p.approach && (
        <section className="scene scene--short project__approach" data-scene="Abordagem">
          <h2>{p.team ? 'O que o time fez' : 'O que eu fiz'}</h2>
          <ol>
            {p.approach.map((a, i) => (
              <li key={i} data-reveal="up">
                <span>{i + 1}</span>
                <p>{a}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="scene scene--short project__results" data-scene="Resultado">
        <h2>Em números</h2>
        <div className="project__metrics">
          {p.metrics.map((m) => (
            <div key={m.label} data-reveal="up">
              <Counter value={m.value} suffix={m.suffix} />
              <span>{m.label}</span>
            </div>
          ))}
        </div>
        {p.status && <p className="project__status">{p.status}</p>}
        {(p.live || p.repo) && (
          <p className="project__links">
            {p.live && (
              <a href={p.live} target="_blank" rel="noreferrer">
                <Scramble>{p.liveLabel ?? 'Ver no ar'}</Scramble> ↗
              </a>
            )}
            {p.repo && (
              <a href={p.repo} target="_blank" rel="noreferrer">
                <Scramble>Código no GitHub</Scramble> ↗
              </a>
            )}
          </p>
        )}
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
