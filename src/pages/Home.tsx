import { lazy, useEffect, useRef } from 'react';
import { featured, profile, services } from '../data/projects';
import { Lazy } from '../components/Lazy';
import { ProcessRail } from '../components/ProcessRail';
import { ProjectStage } from '../components/Scenes';
import { Clock, Keyed, Scramble, SplitTitle, Words } from '../components/ui';
import { Link } from '../lib/router';
import { gsap, isTouch, prefersReduced, whenRevealed } from '../lib/motion';
import { useReveals } from '../lib/useReveals';

const HeroCloud = lazy(() => import('../components/HeroCloud'));

export function Home({ ready }: { ready: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useReveals(root, ready);

  return (
    <div ref={root}>
      <Hero ready={ready} />

      <section className="scene scene--bone intro" data-scene="Quem">
        <Words
          className="intro__text"
          text="Eu escrevo a parte do software que *ninguém vê:* *APIs,* *filas* e *bancos de dados.* Quando ela funciona, o app parece rápido e ninguém lembra que eu existo. É assim que eu gosto."
        />
        <span className="intro__sign">Vitu</span>
      </section>

      <ProjectStage projects={featured} />

      <ProcessRail />

      <section className="scene scene--signal scene--short services" data-scene="Serviços">
        <h2 className="services__title">No que eu ajudo</h2>
        <ol className="services__list">
          {services.map((s) => (
            <li key={s.title} data-reveal="up">
              <h3>{s.title}</h3>
              <p>
                <Keyed text={s.text} />
              </p>
            </li>
          ))}
        </ol>
        <Link to="/trabalhos" label="Trabalhos" className="text-link">
          <Scramble>Ver todos os projetos</Scramble> →
        </Link>
      </section>
    </div>
  );
}

function Hero({ ready }: { ready: boolean }) {
  const hold = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const orbit = useRef({ v: 0 });
  useEffect(() => {
    if (!ready || prefersReduced()) return;
    const ctx = gsap.context(() => {
      whenRevealed().then(() =>
        gsap.fromTo(
          '.hero__fade',
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.7 },
        ),
      );
      // O título sai primeiro. O anel continua em cena por mais uma tela.
      const travel = 1.2;
      // a saída usa yPercent e a variável --out (filtro de opacidade), para não
      // brigar com a entrada, que anima y e opacity nos mesmos elementos
      const tl = gsap.timeline({
        scrollTrigger: {
          // quem prende a tela é o CSS (.hold); aqui só se lê a rolagem
          trigger: hold.current,
          start: 'top top',
          end: () => `+=${hold.current!.offsetHeight - root.current!.offsetHeight}`,
          scrub: isTouch() ? 0.35 : true,
          // Mede a abertura fixa antes das outras cenas, mesmo quando ready chega depois.
          refreshPriority: 1,
        },
      });
      tl.to('.hero__title, .hero__fade', { duration: 0.6, yPercent: -40, ease: 'none' }, 0);
      tl.fromTo(
        root.current,
        { '--out': 0 },
        { '--out': 1, duration: 0.6, ease: 'none' },
        0,
      );
      tl.fromTo(orbit.current, { v: 0 }, { v: 1, duration: travel, ease: 'none' }, 0);
    }, root);
    return () => ctx.revert();
  }, [ready]);

  return (
    <div className="hold hold--hero" ref={hold}>
      <section className="scene hero" ref={root} data-scene="Início">
        <Lazy loading={<div className="hero__canvas hero__canvas--fallback" />}>
          <HeroCloud progress={orbit.current} ready={ready} />
        </Lazy>
        <p className="hero__lead hero__fade">
          Victor Hugo Araujo.
          <br />
          Back-end Java em São Paulo, <Clock city={false} />.
        </p>
        <h1 className="hero__title">
          <SplitTitle text="VITU" play={ready} delay={0.05} />
        </h1>
        <p className="hero__aside hero__fade">
          Aberto a vagas e projetos freelance.
          <br />
          <a className="hero__cv" href={profile.cv} target="_blank" rel="noreferrer">
            <Scramble>Currículo em PDF</Scramble> ↗
          </a>
        </p>
      </section>
    </div>
  );
}
