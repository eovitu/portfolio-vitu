import { useEffect, useRef, useState } from 'react';
import { process } from '../data/projects';
import { gsap, scrollToY, ScrollTrigger } from '../lib/motion';
import { Keyed } from './ui';

/**
 * "Como eu trabalho". No computador as etapas correm para o lado; em telas
 * menores viram um baralho: a rolagem (ou o toque) escolhe a carta e ela voa
 * no próprio ritmo.
 */
export function ProcessRail() {
  const hold = useRef<HTMLDivElement>(null);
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
    // Telas menores: um baralho. Cada trecho de rolagem é de uma carta.
    ctx.add(
      '(min-height: 511px) and (prefers-reduced-motion: no-preference) and (max-width: 900px), (min-height: 511px) and (prefers-reduced-motion: no-preference) and (max-height: 680px)',
      () => {
        const el = root.current!;
        const cards = [...track.current!.children] as HTMLElement[];
        const last = cards.length - 1;
        const box = hold.current!;
        el.classList.add('rail--deck');
        // quem prende a tela é o CSS (.hold--deck): no iPhone, prender por script dá tranco
        box.classList.add('hold--deck');
        const deck = { at: 0 };
        const deal = () => {
          const { at } = deck;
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
        };
        deal();
        let current = 0;
        const pick = (progress: number) => {
          const i = Math.min(last, Math.floor(progress * cards.length));
          if (i === current) return;
          current = i;
          setStep(i);
          gsap.to(deck, {
            at: i,
            duration: 0.65,
            ease: 'power3.out',
            overwrite: true,
            onUpdate: deal,
          });
        };
        const st = ScrollTrigger.create({
          trigger: box,
          start: 'top top',
          end: () => `+=${box.offsetHeight - el.offsetHeight}`,
          onUpdate: (s) => pick(s.progress),
          onRefresh: (s) => pick(s.progress),
        });
        // tocar no baralho também passa a carta
        const next = () => {
          const i = Math.min(last, current + 1);
          scrollToY(st.start + ((st.end - st.start) * (i + 0.5)) / cards.length, true);
        };
        const pile = track.current!;
        pile.addEventListener('click', next);
        return () => {
          pile.removeEventListener('click', next);
          gsap.killTweensOf(deck);
          el.classList.remove('rail--deck');
          box.classList.remove('hold--deck');
          st.kill();
          gsap.set(cards, { clearProps: 'all' });
        };
      },
      root,
    );
    return () => ctx.revert();
  }, []);

  return (
    <div className="hold hold--rail" ref={hold}>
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
    </div>
  );
}
