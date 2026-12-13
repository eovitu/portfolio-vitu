import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReduced, ScrollTrigger } from '../lib/motion';

const STACK = ['Java', 'Spring Boot', 'Python', 'PostgreSQL', 'MySQL', 'Azure', 'AWS', 'React', 'React Native'];

/**
 * Duas faixas com a stack correndo em sentidos opostos. A rolagem acelera
 * a faixa e inverte o sentido quando a pessoa sobe a página. Com movimento
 * reduzido (ou pelo botão) vira uma lista estática, com cada tecnologia uma vez.
 */
export function Marquee() {
  const root = useRef<HTMLElement>(null);
  const [reduced] = useState(prefersReduced);
  const [list, setList] = useState(reduced);

  // a altura da seção muda entre faixa e lista: recalcula os gatilhos de rolagem abaixo
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ScrollTrigger.refresh(true);
  }, [list]);

  useEffect(() => {
    const el = root.current;
    if (!el || list) return;
    const rows = [...el.querySelectorAll<HTMLElement>('.marquee__row')];
    const offset = rows.map(() => 0);
    let lastY = scrollY;
    let boost = 0;
    let dir = 1;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const tick = (_t: number, dt: number) => {
      const dy = scrollY - lastY;
      lastY = scrollY;
      if (!visible) return;
      if (dy) dir = dy > 0 ? 1 : -1;
      boost += (Math.min(40, Math.abs(dy)) - boost) * 0.1;
      const speed = (0.04 + boost * 0.012) * dt * dir;
      rows.forEach((row, i) => {
        // cada faixa tem duas cópias do texto; volta ao início ao andar metade
        const half = row.scrollWidth / 2;
        offset[i] = (offset[i] + speed * (i % 2 ? -1 : 1)) % half;
        if (offset[i] > 0) offset[i] -= half;
        row.style.transform = `translate3d(${offset[i]}px,0,0) skewX(${(-boost * 0.25 * dir).toFixed(2)}deg)`;
      });
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
    };
  }, [list]);

  const items = (k: string) =>
    [...STACK, ...STACK].map((s, i) => (
      <span className="marquee__item" key={`${k}${i}`}>
        {s}
        <i aria-hidden="true">✦</i>
      </span>
    ));

  return (
    <section className={`marquee${list ? ' marquee--list' : ''}`} ref={root} aria-label="Stack">
      {!reduced && (
        <button type="button" className="marquee__toggle mono" aria-pressed={list} onClick={() => setList((v) => !v)}>
          Lista
        </button>
      )}
      {list ? (
        <ul className="marquee__list">
          {STACK.map((s) => (
            <li key={s} className="marquee__item">
              {s}
              <i aria-hidden="true">✦</i>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p className="sr-only">{STACK.join(', ')}</p>
          <div className="marquee__row" aria-hidden="true">
            {items('a')}
          </div>
          <div className="marquee__row marquee__row--outline" aria-hidden="true">
            {items('b')}
          </div>
        </>
      )}
    </section>
  );
}
