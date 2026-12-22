import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { closeRevealGate, gsap, openRevealGate, prefersReduced } from './motion';
import { RouterContext, useRouter, type Origin } from './useRouter';

const BONE = '#ededeb';

/** "/sobre/" e "/sobre" são a mesma página. */
const clean = (path: string) => path.replace(/\/+$/, '') || '/';

// Onde a pessoa estava em cada página do histórico, para o "voltar" devolver.
const positions = new Map<number, number>();
let entry: number = window.history.state?.entry ?? 0;

export function RouterProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(() => clean(window.location.pathname));
  const overlay = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const busy = useRef(false);
  const curtain = useRef<gsap.core.Timeline>();

  // guarda a rolagem da página atual; durante a cortina ela não vale nada
  useEffect(() => {
    window.history.replaceState({ ...window.history.state, entry }, '');
    const save = () => {
      if (!busy.current) positions.set(entry, window.scrollY);
    };
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, []);

  const run = useCallback(
    (to: string, text: string, color: string, push: boolean, from?: Origin) => {
      // no "voltar" o navegador já trocou a entrada do histórico
      const target = push ? 0 : (positions.get(window.history.state?.entry ?? 0) ?? 0);
      const place = () =>
        window.dispatchEvent(new CustomEvent('route:place', { detail: target }));
      const commit = () => {
        if (push) {
          entry = Math.max(entry, ...positions.keys()) + 1;
          window.history.pushState({ entry }, '', to);
        } else entry = window.history.state?.entry ?? 0;
        setPath(clean(to.split('#')[0]));
      };
      const el = overlay.current;
      if (!el || prefersReduced() || busy.current) {
        // outro clique com a cortina no meio: vale o último destino
        if (busy.current) {
          curtain.current?.kill();
          el?.style.setProperty('display', 'none');
          busy.current = false;
          openRevealGate();
        }
        commit();
        window.setTimeout(place, 60);
        return;
      }
      busy.current = true;
      closeRevealGate();
      if (label.current) label.current.textContent = text;
      el.style.setProperty('--wipe', color);
      const panels = el.querySelectorAll('.wipe__panel');
      const [dark, tinted] = panels;
      const tl = gsap.timeline({
        onComplete: () => {
          busy.current = false;
          openRevealGate();
        },
      });
      curtain.current = tl;
      tl.set(el, { display: 'block' })
        .set(el.querySelector('.wipe__label'), { opacity: 0 })
        // a segunda cortina começa um pouco depois: até lá, ela espera fora da tela
        .set(panels, { yPercent: from ? 0 : 100, clipPath: 'none' });
      if (from) {
        // o cartaz clicado cresce até tomar a tela
        tl.set(dark, { yPercent: 100 }).fromTo(
          tinted,
          {
            clipPath: `inset(${from.top}px ${innerWidth - from.right}px ${innerHeight - from.bottom}px ${from.left}px round 20px)`,
          },
          {
            clipPath: 'inset(0px 0px 0px 0px round 0px)',
            duration: 0.85,
            ease: 'expo.inOut',
          },
        );
      } else {
        tl.fromTo(
          panels,
          { yPercent: 100 },
          { yPercent: 0, duration: 0.75, ease: 'expo.inOut', stagger: 0.06 },
        );
      }
      tl.fromTo(
        el.querySelector('.wipe__label'),
        // o nome só entra depois que a cortina cobriu a tela toda
        { yPercent: 60, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.5, ease: 'expo.out' },
        '>-0.05',
      )
        .add(commit)
        // põe a rolagem no lugar depois que a página nova montou e mediu as cenas
        .add(place, '+=0.12')
        .to(
          el.querySelector('.wipe__label'),
          { yPercent: -110, opacity: 0, duration: 0.45, ease: 'expo.in' },
          '<',
        )
        .to(
          panels,
          { yPercent: -100, duration: 0.8, ease: 'expo.inOut', stagger: 0.06 },
          '<0.1',
        )
        // o texto da página nova só começa a subir quando a cortina já quase saiu
        .add(openRevealGate, '-=0.3')
        .set(el.querySelector('.wipe__label'), { opacity: 1 })
        .set(el, { display: 'none' });
    },
    [],
  );

  const navigate = useCallback(
    (to: string, text = 'Carregando', color = BONE, from?: Origin) => {
      if (to === clean(window.location.pathname)) {
        window.dispatchEvent(new CustomEvent('route:place', { detail: 0 }));
        return;
      }
      run(to, text, color, true, from);
    },
    [run],
  );

  useEffect(() => {
    const onPop = () => run(window.location.pathname, 'Voltando', BONE, false);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [run]);

  return (
    <RouterContext.Provider value={{ path, navigate }}>
      {children}
      <div className="wipe" ref={overlay} aria-hidden="true">
        <div className="wipe__panel" />
        <div className="wipe__panel wipe__panel--accent" />
        <div className="wipe__text">
          <span className="wipe__label" ref={label} />
        </div>
      </div>
    </RouterContext.Provider>
  );
}

/** O próprio link, ou o ponto do clique quando o link ocupa quase a tela toda. */
function originOf(e: MouseEvent<HTMLAnchorElement>): Origin {
  const r = e.currentTarget.getBoundingClientRect();
  if (r.height < innerHeight * 0.6) return r;
  // Enter no teclado não tem posição: cresce do meio
  const x = e.detail ? e.clientX : innerWidth / 2;
  const y = e.detail ? e.clientY : innerHeight / 2;
  return { top: y - 40, right: x + 32, bottom: y + 40, left: x - 32 };
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  to: string;
  label?: string;
  color?: string;
};

export function Link({ to, label, color, onClick, children, ...rest }: LinkProps) {
  const { navigate } = useRouter();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)
      return;
    e.preventDefault();
    navigate(to, label, color, color ? originOf(e) : undefined);
  };
  return (
    <a href={to} onClick={handle} {...rest}>
      {children}
    </a>
  );
}
