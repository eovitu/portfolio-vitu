import { useRef, useState } from 'react';
import { categories, projects } from '../data/projects';
import { ProjectStack } from '../components/Scenes';
import { SplitTitle } from '../components/ui';
import { useReveals } from '../lib/useReveals';

export function Work() {
  const root = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<string>('Todos');
  useReveals(root);
  const list = filter === 'Todos' ? projects : projects.filter((p) => p.category === filter);

  return (
    <div ref={root}>
      <section className="scene page-hero" data-scene="Trabalhos">
        <h1 className="page-hero__title">
          <SplitTitle text="Trabalhos" />
        </h1>
        <p className="page-hero__lead" data-reveal="up">
          {projects.length} projetos entre bancos, logística, saúde e ferramentas que eu mesmo uso. Role para ver um por vez.
        </p>
        <div className="chips" role="group" aria-label="Filtrar por categoria" data-reveal="up">
          {categories.map((c) => (
            <button key={c} className={`chip ${filter === c ? 'is-on' : ''}`} onClick={() => setFilter(c)} aria-pressed={filter === c}>
              {c}
            </button>
          ))}
        </div>
      </section>
      <ProjectStack key={filter} projects={list} />
    </div>
  );
}
