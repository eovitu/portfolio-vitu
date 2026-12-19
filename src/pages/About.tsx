import { useRef } from 'react';
import { timeline } from '../data/projects';
import { SplitTitle, Words } from '../components/ui';
import { useReveals } from '../lib/useReveals';

const stack = ['Java', 'Spring Boot', 'Python', 'PostgreSQL', 'MySQL', 'Flyway', 'Docker', 'Azure', 'AWS', 'GitHub Actions', 'React', 'React Native', 'Next.js', 'TypeScript', 'Firebase', 'Supabase'];

export function About() {
  const root = useRef<HTMLDivElement>(null);
  useReveals(root);
  return (
    <div ref={root}>
      <section className="scene about__hero" data-scene="Sobre">
        <h1 className="page-hero__title">
          <SplitTitle text="Oi, eu sou o Vitu" />
        </h1>
        <figure className="about__photo" data-reveal="up">
          <picture>
            <source srcSet="/victor-2010-720.webp" type="image/webp" />
            <img src="/victor-2010.jpg" alt="Victor Hugo criança, em 2010" />
          </picture>
          <figcaption>Eu em 2010, já desmontando coisas.</figcaption>
        </figure>
      </section>

      <section className="scene scene--bone about__story" data-scene="História">
        <Words
          className="intro__text"
          text="Estudo Desenvolvimento de Sistemas no SENAI Suíço-Brasileira e construo APIs em Java e Spring Boot. Lidero o time do app da Emprega.co, faço sites para clientes de verdade e gosto de teste que pega o problema antes do usuário."
        />
        <p className="about__off" data-reveal="up">
          Fora do teclado: pebolim, tanto que virou projeto.
        </p>
      </section>

      <section className="scene about__path" data-scene="Trajetória">
        <h2>Por onde passei</h2>
        <ul className="timeline">
          {timeline.map((t) => (
            <li key={t.year + t.title} data-reveal="up">
              <span className="timeline__year">{t.year}</span>
              <span>
                <strong>{t.title}</strong>
                <br />
                <span className="muted">{t.place}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="scene scene--signal about__tools" data-scene="Ferramentas">
        <h2>Com o que eu trabalho</h2>
        <p className="tools" data-reveal="up">
          {stack.join(' · ')}
        </p>
      </section>
    </div>
  );
}
