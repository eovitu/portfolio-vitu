import { useEffect, useRef, useState } from 'react';
import { process } from '../data/projects';
import { gsap, scrollToY, ScrollTrigger } from '../lib/motion';
import { Keyed } from './ui';

/**
 * "Como eu trabalho". No computador as etapas correm para o lado; em telas
 * menores viram um baralho que a rolagem (ou o toque) vai passando.
 */
export function ProcessRail() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const ctx = gsap.matchMedia();
    ctx.add(
      '(min-width: 901px) and (min-height: 681px) and (prefers-reduced-motion: no-preference)',
      () => {
        const distance = () =>
          // ao trocar de página o observador ainda pode rodar sem os elementos
          track.current && root.current
            ? Math.max(0, track.current.scrollWidth - root.current.clientWidth)
            : 0;
        // Em monitores largos todas as etapas podem caber sem rolagem.
        let tween: gsap.core.Tween | undefined;
        const sync = () => {
          if (!distance()) {
            tween?.scrollTrigger?.kill();
            tween?.revert();
            tween = undefined;
            setStep(0);
            return;
          }
          if (tween) return;
          tween = gsap.to(track.current, {
            x: () => -distance(),
            ease: 'none',
            scrollTrigger: {
              trigger: root.current,
              start: 'top top',
              end: () => `+=${distance()}`,
              pin: true,
              scrub: 0.6,
              invalidateOnRefresh: true,
              onUpdate: (s) =>
                setStep(
                  Math.min(process.length - 1, Math.floor(s.progress * process.length)),
                ),
            },
          });
        };
        const observer = new ResizeObserver(sync);
        observer.observe(root.current!);
        sync();
        return () => {
          observer.disconnect();
          tween?.scrollTrigger?.kill();
          tween?.revert();
        };
      },
      root,
    );
    // Telas menores: um baralho. Cada trecho de rolagem joga a carta de cima para o lado.
    ctx.add(
      '(min-height: 511px) and (prefers-reduced-motion: no-preference) and (max-width: 900px), (min-height: 511px) and (prefers-reduced-motion: no-preference) and (max-height: 680px)',
      () => {
        const el = root.current!;
        const cards = [...track.current!.children] as HTMLElement[];
        const last = cards.length - 1;
        el.classList.add('rail--deck');
        const deal = (progress: number) => {
          const pos = progress * last;
          const whole = Math.min(last - 1, Math.floor(pos));
          // a carta descansa um pouco antes de voar, para dar tempo de ler
          const raw = Math.max(0, (pos - whole - 0.3) / 0.7);
          const at = whole + raw * raw * (3 - 2 * raw);
          cards.forEach((card, i) => {
            const side = i % 2 ? 1 : -1;
            const depth = i - at;
            const gone = Math.max(0, -depth);
            const under = Math.min(3, Math.max(0, depth));
            gsap.set(card, {
              zIndex: cards.length - i,
              x: side * gone * innerWidth * 1.15 + side * under * 5,
              y: under * 16 - Math.sin(Math.min(1, gone) * Math.PI) * 40,
              rotation: side * (gone * 32 + under * 2.6),
              scale: 1 - under * 0.045,
              autoAlpha: depth > 3.5 || gone >= 1 ? 0 : 1,
            });
          });
          setStep(Math.round(at));
        };
        deal(0);
        const st = ScrollTrigger.create({
          trigger: el,
          start: 'top top',
          end: () => `+=${innerHeight * 0.45 * last}`,
          pin: true,
          scrub: true,
          onUpdate: (s) => deal(s.progress),
        });
        // tocar no baralho também passa a carta
        const next = () => {
          const i = Math.min(last, Math.round(st.progress * last) + 1);
          scrollToY(st.start + ((st.end - st.start) * i) / last, true);
        };
        const deck = track.current!;
        deck.addEventListener('click', next);
        return () => {
          deck.removeEventListener('click', next);
          el.classList.remove('rail--deck');
          st.kill();
          gsap.set(cards, { clearProps: 'all' });
        };
      },
      root,
    );
    return () => ctx.revert();
  }, []);

  return (
    <section className="scene rail" ref={root} data-scene="Processo">
      <div className="rail__head">
        <h2>Como eu trabalho</h2>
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
