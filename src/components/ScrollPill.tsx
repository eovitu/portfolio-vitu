import { useEffect, useRef, useState } from 'react';
import { scrollToY } from '../lib/motion';
import { onScenesReplaced } from '../lib/usePageScroll';
import { useRouter } from '../lib/useRouter';

interface Stop {
  name: string;
  top: number;
  /** Para onde o clique leva. */
  to: number;
}

/**
 * Barra de rolagem em pílula: um ponto por seção. A seção atual vira um traço
 * que enche conforme a leitura. Clicar pula para a seção, arrastar percorre a
 * página. É um atalho para o mouse e o toque; o teclado rola normalmente.
 */
export function ScrollPill() {
  const { path } = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const stops = useRef<Stop[]>([]);
  const [names, setNames] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [tone, setTone] = useState('');

  useEffect(() => {
    const max = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const update = () => {
      const list = stops.current;
      if (!list.length) return;
      const y = Math.min(scrollY, max());
      // conta como "na seção" quando ela passa do meio da tela
      let i = list.length - 1;
      while (i > 0 && list[i].top - innerHeight / 2 > y) i -= 1;
      const from = i ? list[i].top - innerHeight / 2 : 0;
      const to = i < list.length - 1 ? list[i + 1].top - innerHeight / 2 : max();
      const p = to > from ? Math.min(1, Math.max(0, (y - from) / (to - from))) : 1;
      if (fill.current) fill.current.style.transform = `scaleY(${p})`;
      setActive(i);
      // em seção clara a pílula escurece
      const under = document
        .elementsFromPoint(innerWidth / 2, innerHeight / 2)
        .find((n) => n.matches('.scene, .stage'));
      setTone(
        under?.matches('.scene--bone, .scene--signal, .rail, .project__approach')
          ? 'on-light'
          : '',
      );
    };
    let scenes: HTMLElement[] = [];
    const measure = () => {
      scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
      stops.current = scenes.map((n) => {
        // seção presa na tela: quem guarda o lugar dela é a caixa em volta
        const box = n.closest<HTMLElement>('.hold, .pin-spacer') ?? n;
        const top = box.getBoundingClientRect().top + scrollY;
        const stage = n.closest<HTMLElement>('.stage');
        if (!stage || !n.offsetHeight) return { name: n.dataset.scene ?? '', top, to: top };
        // projeto da tela presa: para no meio da etapa, fora da transição
        const marks = [...stage.querySelectorAll('.stage__mark')];
        const share = (marks.indexOf(n) + 0.5) / marks.length;
        const start = stage.getBoundingClientRect().top + scrollY;
        return {
          name: n.dataset.scene ?? '',
          top,
          to: start + (stage.offsetHeight - innerHeight) * share,
        };
      });
      setNames((old) => {
        const next = stops.current.map((s) => s.name);
        return old.join() === next.join() ? old : next;
      });
      update();
    };
    const first = window.setTimeout(measure, 200);
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    const stop = onScenesReplaced(() => scenes, measure);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      window.clearTimeout(first);
      ro.disconnect();
      stop();
      window.removeEventListener('scroll', update);
    };
  }, [path]);

  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  const seek = (clientY: number) => {
    const r = root.current!.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (clientY - r.top - 12) / (r.height - 24)));
    scrollToY(p * (document.documentElement.scrollHeight - innerHeight));
  };

  if (names.length < 2) return null;
  return (
    <div
      className={`pill ${tone}`}
      ref={root}
      aria-hidden="true"
      onPointerDown={(e) => {
        drag.current = { y: e.clientY, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        if (Math.abs(e.clientY - d.y) > 5) d.moved = true;
        if (d.moved) seek(e.clientY);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d || d.moved) return;
        // clique: vai para a seção do ponto mais perto
        const bars = [...root.current!.querySelectorAll('.pill__stop')];
        const gap = (n: Element) => {
          const r = n.getBoundingClientRect();
          return Math.max(r.top - e.clientY, e.clientY - r.bottom, 0);
        };
        const i = bars.reduce((best, n, k) => (gap(n) < gap(bars[best]) ? k : best), 0);
        scrollToY(stops.current[i].to, true);
      }}
      onPointerCancel={() => (drag.current = null)}
    >
      <span className="pill__name mono">{names[active]}</span>
      {names.map((n, i) => (
        <span key={`${n}${i}`} className={`pill__stop${i === active ? ' is-on' : ''}`}>
          {i === active && <span className="pill__fill" ref={fill} />}
        </span>
      ))}
    </div>
  );
}
