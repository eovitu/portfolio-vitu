import { useEffect, useRef } from 'react';
import { gsap } from '../lib/motion';

/**
 * Cursor customizado. Elementos com data-cursor="texto" fazem ele crescer
 * e mostrar o texto.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const el = dot.current!;
    document.documentElement.classList.add('has-cursor');
    const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
    const move = (e: PointerEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor], a, button');
      const text = t?.dataset.cursor ?? '';
      el.classList.toggle('cursor--text', !!text);
      el.classList.toggle('cursor--link', !!t && !text);
      if (label.current) label.current.textContent = text;
    };
    const down = () => el.classList.add('cursor--down');
    const up = () => el.classList.remove('cursor--down');
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    return () => {
      document.documentElement.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  return (
    <div className="cursor" ref={dot} aria-hidden="true">
      <span ref={label} />
    </div>
  );
}
