import { useEffect, useRef } from 'react';
import { raiseCursor } from '../lib/cursor';
import { gsap } from '../lib/motion';
import { useSave } from '../lib/xp';
import { ItemArt } from './Mascot';

/**
 * Cursor customizado. Elementos com data-cursor="texto" fazem ele crescer
 * e mostrar o texto.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const skin = useSave().worn.cursor;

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
    document.addEventListener('fullscreenchange', raiseCursor);
    return () => {
      document.documentElement.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.removeEventListener('fullscreenchange', raiseCursor);
    };
  }, []);

  return (
    // a skin vai em data-, porque as classes mudam direto no elemento
    <div className="cursor" data-skin={skin} ref={dot} aria-hidden="true">
      {skin && <ItemArt id={skin} />}
      <span ref={label} />
    </div>
  );
}
