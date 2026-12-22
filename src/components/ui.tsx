import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { gsap, prefersReduced, whenRevealed } from '../lib/motion';

/** Texto que rola para cima no hover, com uma cópia embaixo. */
export function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span className="roll__track">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
    </span>
  );
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=/<>0123456789';

/**
 * Texto que embaralha as letras e se reorganiza quando o mouse passa
 * no link ou botão em volta.
 */
export function Scramble({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const host = el?.closest('a, button');
    if (!el || !host || prefersReduced()) return;
    const text = children;
    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      // trava a largura para o botão não tremer enquanto as letras trocam
      el.style.width = `${el.offsetWidth}px`;
      const start = performance.now();
      const tick = () => {
        const k = (performance.now() - start) / 420;
        const fixed = Math.floor(k * text.length);
        el.textContent = [...text]
          .map((ch, i) =>
            i < fixed || ch === ' ' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0],
          )
          .join('');
        if (k < 1) raf = requestAnimationFrame(tick);
        else {
          el.textContent = text;
          el.style.width = '';
        }
      };
      tick();
    };
    host.addEventListener('pointerenter', run);
    host.addEventListener('focus', run);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener('pointerenter', run);
      host.removeEventListener('focus', run);
      el.textContent = text;
    };
  }, [children]);
  return (
    <span className="scramble">
      <span className="sr-only">{children}</span>
      <span aria-hidden="true" ref={ref}>
        {children}
      </span>
    </span>
  );
}

/** Elemento que segue o mouse de leve. */
export function Magnetic({
  children,
  strength = 0.3,
}: {
  children: ReactNode;
  strength?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced() || !window.matchMedia('(pointer: fine)').matches) return;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * strength);
      yTo((e.clientY - r.top - r.height / 2) * strength);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [strength]);
  return (
    <span className="magnetic" ref={ref}>
      {children}
    </span>
  );
}

/**
 * Título com letras subindo por trás de uma máscara. As letras ficam
 * agrupadas por palavra, então a quebra de linha nunca corta uma palavra.
 * Começam escondidas e só sobem uma vez, quando `play` fica verdadeiro.
 */
export function SplitTitle({
  text,
  delay = 0,
  play = true,
}: {
  text: string;
  delay?: number;
  play?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const played = useRef(false);

  useLayoutEffect(() => {
    const chars = ref.current?.querySelectorAll('.char');
    if (!chars) return;
    if (prefersReduced()) {
      gsap.set(chars, { yPercent: 0 });
      return;
    }
    // 155%: a máscara tem folga em cima e embaixo, com menos que isso a ponta da letra ficava aparecendo
    if (!played.current) gsap.set(chars, { yPercent: 155 });
  }, []);

  useEffect(() => {
    const chars = ref.current?.querySelectorAll('.char');
    if (!chars || !play || played.current || prefersReduced()) return;
    let alive = true;
    whenRevealed().then(() => {
      if (!alive || played.current) return;
      played.current = true;
      gsap.to(chars, {
        yPercent: 0,
        duration: 1.4,
        ease: 'power4.out',
        stagger: 0.07,
        delay: delay + 0.35,
      });
    });
    return () => {
      alive = false;
    };
  }, [play, delay]);

  return (
    <span className="split" ref={ref}>
      <span className="sr-only">{text}</span>
      {text.split(' ').map((word, w, all) => (
        <Fragment key={w}>
          <span className="word" aria-hidden="true">
            {word.split('').map((c, i) => (
              <span className="char-mask" key={i}>
                <span className="char">{c}</span>
              </span>
            ))}
          </span>
          {/* O espaço fica fora do bloco da palavra; dentro ele some. */}
          {w < all.length - 1 && ' '}
        </Fragment>
      ))}
    </span>
  );
}

/** Frase em que as palavras acendem conforme o scroll. */
export function Words({ text, className = '' }: { text: string; className?: string }) {
  // *palavra* marca palavra-chave, que sai na cor de destaque
  let on = false;
  return (
    <p className={className} data-reveal="words" data-leave="">
      {text.split(' ').map((w, i) => {
        const start = w.startsWith('*');
        if (start) on = true;
        const key = on;
        if (/\*[.,:;!?]?$/.test(w)) on = false;
        return (
          <span className={key ? 'w key' : 'w'} key={i}>
            {w.replace(/\*/g, '')}{' '}
          </span>
        );
      })}
    </p>
  );
}

/** Texto com *palavras-chave* marcadas entre asteriscos. */
export function Keyed({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/).map((part, i) =>
        part.startsWith('*') ? (
          <strong className="key" key={i}>
            {part.slice(1, -1)}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** Número que conta até o valor quando entra na tela. */
export function Counter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const decimals = value % 1 === 0 ? 0 : 1;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const state = { v: 0 };
    const fmt = (n: number) =>
      n.toLocaleString('pt-BR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    if (prefersReduced()) {
      el.textContent = fmt(value);
      return;
    }
    const tw = gsap.to(state, {
      v: value,
      duration: 2,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%' },
      onUpdate: () => {
        el.textContent = fmt(state.v);
      },
    });
    return () => {
      tw.scrollTrigger?.kill();
      tw.kill();
    };
  }, [value, decimals]);
  return (
    <span className="counter">
      <span ref={ref}>0</span>
      {suffix && <span className="counter__suffix">{suffix.replace(' ', '\u00a0')}</span>}
    </span>
  );
}

/** Relógio de São Paulo, ao vivo. */
export function Clock({ city = true }: { city?: boolean }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <time>
      {now.toLocaleTimeString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        minute: '2-digit',
      })}
      {city && ' em SP'}
    </time>
  );
}
