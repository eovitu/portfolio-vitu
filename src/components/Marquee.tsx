import { useEffect, useRef } from 'react';
import { gsap, prefersReduced } from '../lib/motion';

const STACK = ['Java', 'Spring Boot', 'Python', 'PostgreSQL', 'MySQL', 'Azure', 'AWS', 'React', 'React Native'];

/**
 * Duas faixas com a stack correndo em sentidos opostos. A rolagem acelera
 * a faixa e inverte o sentido quando a pessoa sobe a página.
 */
export function Marquee() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReduced()) return;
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
  }, []);

  const items = (k: string) =>
    [...STACK, ...STACK].map((s, i) => (
      <span className="marquee__item" key={`${k}${i}`}>
        {s}
        <i aria-hidden="true">✦</i>
      </span>
    ));

  return (
    <section className="marquee" ref={root} aria-label={`Stack: ${STACK.join(', ')}`}>
      <div className="marquee__row" aria-hidden="true">
        {items('a')}
      </div>
      <div className="marquee__row marquee__row--outline" aria-hidden="true">
        {items('b')}
      </div>
    </section>
  );
}
