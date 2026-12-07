import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { closeRevealGate, gsap, openRevealGate } from './motion';

interface RouterValue {
  path: string;
  navigate: (to: string, label?: string, color?: string) => void;
}

const RouterContext = createContext<RouterValue>({ path: '/', navigate: () => {} });

export const useRouter = () => useContext(RouterContext);

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function RouterProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(() => window.location.pathname);
  const overlay = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const busy = useRef(false);

  const run = useCallback((to: string, text: string, color: string, push: boolean) => {
    const commit = () => {
      if (push) window.history.pushState({}, '', to);
      setPath(to.split('#')[0]);
      window.dispatchEvent(new CustomEvent('route:change'));
    };
    const el = overlay.current;
    if (!el || reduce() || busy.current) {
      commit();
      return;
    }
    busy.current = true;
    closeRevealGate();
    if (label.current) label.current.textContent = text;
    el.style.setProperty('--wipe', color);
    const panels = el.querySelectorAll('.wipe__panel');
    const tl = gsap.timeline({
      onComplete: () => {
        busy.current = false;
        openRevealGate();
      },
    });
    tl.set(el, { display: 'block' })
      .set(el.querySelector('.wipe__label'), { opacity: 0 })
      .fromTo(
        panels,
        { yPercent: 100 },
        { yPercent: 0, duration: 0.75, ease: 'expo.inOut', stagger: 0.06 },
      )
      .fromTo(
        el.querySelector('.wipe__label'),
        // o nome só entra depois que a cortina cobriu a tela toda
        { yPercent: 60, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.5, ease: 'expo.out' },
        '>-0.05',
      )
      .add(commit)
      // a página antiga pode devolver a rolagem ao desmontar; zera de novo antes de abrir
      .add(() => window.dispatchEvent(new CustomEvent('route:top')), '+=0.12')
      .to(el.querySelector('.wipe__label'), { yPercent: -110, opacity: 0, duration: 0.45, ease: 'expo.in' }, '<')
      .to(panels, { yPercent: -100, duration: 0.8, ease: 'expo.inOut', stagger: 0.06 }, '<0.1')
      // o texto da página nova só começa a subir quando a cortina já quase saiu
      .add(openRevealGate, '-=0.3')
      .set(el.querySelector('.wipe__label'), { opacity: 1 })
      .set(el, { display: 'none' });
  }, []);

  const navigate = useCallback(
    (to: string, text = 'Carregando', color = '#ededeb') => {
      if (to === window.location.pathname) {
        window.dispatchEvent(new CustomEvent('route:top'));
        return;
      }
      run(to, text, color, true);
    },
    [run],
  );

  useEffect(() => {
    const onPop = () => run(window.location.pathname, 'Voltando', '#1c1c1c', false);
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

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  to: string;
  label?: string;
  color?: string;
};

export function Link({ to, label, color, onClick, children, ...rest }: LinkProps) {
  const { navigate } = useRouter();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(to, label, color);
  };
  return (
    <a href={to} onClick={handle} {...rest}>
      {children}
    </a>
  );
}
