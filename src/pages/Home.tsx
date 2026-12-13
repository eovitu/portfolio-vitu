import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { process, projects, services } from '../data/projects';
import { ProjectStack } from '../components/Scenes';
import { Marquee } from '../components/Marquee';
import { Clock, Keyed, Scramble, SplitTitle, Words } from '../components/ui';
import { Link } from '../lib/router';
import { gsap, prefersReduced, whenRevealed } from '../lib/motion';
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

      <Marquee />

      <ProjectStack projects={projects} />

      <ProcessRail />

      <section className="scene scene--signal services" data-scene="Serviços">
        <h2 className="services__title" data-reveal="line"><span className="line"><span>No que eu ajudo</span></span></h2>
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
  const root = useRef<HTMLElement>(null);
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
      // no computador a hero fica presa enquanto os cartazes viram um anel
      const pin = window.innerWidth >= 900;
      // a saída usa yPercent e a variável --out (filtro de opacidade), para não
      // brigar com a entrada, que anima y e opacity nos mesmos elementos
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: pin ? '+=100%' : 'bottom top',
          scrub: true,
          pin,
        },
      });
      tl.to('.hero__title, .hero__fade', { yPercent: pin ? -40 : 30, ease: 'none' }, 0);
      if (pin) tl.fromTo(root.current, { '--out': 0 }, { '--out': 1, ease: 'none' }, 0);
    }, root);
    return () => ctx.revert();
  }, [ready]);

  return (
    <section className="scene hero" ref={root} data-scene="Início">
      <Suspense fallback={<div className="hero__canvas hero__canvas--fallback" />}>
        <HeroCloud ready={ready} />
      </Suspense>
      <p className="hero__lead hero__fade">
        Victor Hugo Araujo.
        <br />
        Back-end em São Paulo · <Clock bare />
      </p>
      <h1 className="hero__title">
        <SplitTitle text="VITU" play={ready} delay={0.05} />
      </h1>
      <p className="hero__aside hero__fade">Aberto a vagas e projetos freelance.</p>
    </section>
  );
}

function ProcessRail() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (prefersReduced() || window.innerWidth < 900) return;
    const ctx = gsap.context(() => {
      const distance = () => track.current!.scrollWidth - window.innerWidth;
      gsap.to(track.current, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (s) => setStep(Math.min(process.length - 1, Math.floor(s.progress * process.length))),
        },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="scene rail" ref={root} data-scene="Processo">
      <div className="rail__head">
        <h2 data-reveal="line"><span className="line"><span>Como eu trabalho</span></span></h2>
        <div className="rail__stages mono" aria-hidden="true">
          {process.map((p, i) => (
            <span key={p.n} className={i <= step ? 'is-on' : ''}>
              {p.n}
            </span>
          ))}
        </div>
      </div>
      <div className="rail__track" ref={track}>
        {process.map((p) => (
          <article className="rail__card" key={p.n}>
            <span className="rail__n">{p.n}</span>
            <div>
              <h3>{p.title}</h3>
              <p>
                <Keyed text={p.text} />
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
