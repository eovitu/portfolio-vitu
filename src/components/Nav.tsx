import { useEffect, useRef, useState } from 'react';
import { Link, useRouter } from '../lib/router';
import { gsap, lockScroll } from '../lib/motion';
import { award, useXp } from '../lib/xp';
import { chime, setAmbient } from '../lib/ambient';
import { projects } from '../data/projects';
import { Roll, Scramble } from './ui';

const links = [
  { to: '/', label: 'Início' },
  { to: '/trabalhos', label: 'Trabalhos' },
  { to: '/sobre', label: 'Sobre' },
  { to: '/contato', label: 'Contato' },
];

const TICKS = 41;

/** Painel fixo inspirado em HUD de jogo: régua, som, XP, barra inferior e menu. */
export function Nav() {
  const { path } = useRouter();
  const [open, setOpen] = useState(false);
  const [sound, setSound] = useState(false);
  const [scene, setScene] = useState({ i: 1, total: 1, name: '' });
  // o dock sai do caminho enquanto a pessoa desce e volta quando ela sobe ou para
  const [hideDock, setHideDock] = useState(false);
  // o topo some ao descer (para não cobrir o texto) e volta ao subir
  const [hideHud, setHideHud] = useState(false);
  useEffect(() => {
    let last = scrollY;
    let idle = 0;
    const onScroll = () => {
      const y = scrollY;
      if (Math.abs(y - last) > 6) {
        setHideDock(y > last && y > 200);
        setHideHud(y > last && y > 120);
      }
      if (y < 120) setHideHud(false);
      last = y;
      clearTimeout(idle);
      idle = window.setTimeout(() => setHideDock(false), 900);
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      removeEventListener('scroll', onScroll);
      clearTimeout(idle);
    };
  }, []);
  const marker = useRef<HTMLSpanElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const xp = useXp();
  const xpEl = useRef<HTMLSpanElement>(null);

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    lockScroll(open);
    // com o menu aberto, só o painel e o dock recebem foco (o resto fica inerte)
    const menu = document.getElementById('menu');
    const dock = menuBtn.current?.closest('.dock');
    const others = open && menu?.parentElement
      ? [...menu.parentElement.children].filter((n) => n !== menu && n !== dock && !n.hasAttribute('inert'))
      : [];
    others.forEach((n) => n.setAttribute('inert', ''));
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !open) return;
      setOpen(false);
      // devolve o foco ao botão que abriu, sem rolar a página
      menuBtn.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('keydown', esc);
      others.forEach((n) => n.removeAttribute('inert'));
    };
  }, [open]);

  // régua: o marcador anda com a rolagem da página
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const p = Math.min(1, window.scrollY / max);
      if (marker.current) marker.current.style.left = `${p * 100}%`;
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  // cena atual + XP por cena vista
  useEffect(() => {
    let io: IntersectionObserver | undefined;
    const id = window.setTimeout(() => {
      const scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
      io = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            const el = e.target as HTMLElement;
            const name = el.dataset.scene ?? '';
            setScene({ i: scenes.indexOf(el) + 1, total: scenes.length, name });
            award(`cena:${path}:${name}`, 10);
          }),
        { rootMargin: '-50% 0px -50% 0px' },
      );
      scenes.forEach((s) => io!.observe(s));
    }, 900);
    return () => {
      window.clearTimeout(id);
      io?.disconnect();
    };
  }, [path]);

  useEffect(() => {
    if (path.startsWith('/trabalhos/')) award(`projeto:${path}`, 25);
  }, [path]);

  // XP pula quando ganha ponto
  useEffect(() => {
    if (!xp.tick || !xpEl.current) return;
    gsap.fromTo(xpEl.current, { scale: 1.25 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    chime();
  }, [xp.tick]);

  const toggleSound = () => {
    setSound((s) => {
      setAmbient(!s);
      return !s;
    });
  };

  const onContact = path === '/contato';

  return (
    <>
      <header className={`hud${hideHud && !open ? ' is-hidden' : ''}`}>
        <div className="hud__left">
          <Link to="/" className="hud__logo" label="Início" aria-label="Vitu, página inicial">
            VITU<sup>®</sup>
          </Link>
          <button className={`glass hud__sound ${sound ? 'is-on' : ''}`} onClick={toggleSound} aria-pressed={sound} aria-label="Som ambiente">
            <svg viewBox="0 0 22 12" aria-hidden="true">
              <path d="M1 6 Q 3.5 1 6 6 T 11 6 T 16 6 T 21 6" />
            </svg>
          </button>
        </div>

        <div className="ruler" aria-hidden="true">
          <div className="ruler__ticks">
            {Array.from({ length: TICKS }, (_, i) => (
              <i key={i} className={i % 10 === 0 ? 'is-major' : ''} />
            ))}
            <span className="ruler__marker" ref={marker} />
          </div>
          <span className="ruler__label">
            −{String(scene.total - scene.i).padStart(2, '0')} {scene.name}
          </span>
        </div>

        <span className="glass hud__xp" aria-live="polite">
          <span className="hud__star">✦</span>
          <span ref={xpEl} className="hud__xp-n">
            {xp.total}
          </span>
          XP
        </span>
      </header>

      <div className={`dock ${hideDock && !open ? 'is-hidden' : ''} ${open ? 'dock--menu' : ''}`}>
        <div className="dock__bar">
          <Link to="/trabalhos" label="Trabalhos" className="glass dock__round" aria-label="Trabalhos" data-magnetic>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="2" />
              <rect x="14" y="3" width="7" height="7" rx="2" />
              <rect x="3" y="14" width="7" height="7" rx="2" />
              <rect x="14" y="14" width="7" height="7" rx="2" />
            </svg>
          </Link>
          <Link
            to={onContact ? '/trabalhos' : '/contato'}
            label={onContact ? 'Trabalhos' : 'Contato'}
            className="dock__cta"
            data-magnetic
            data-cursor="Oi!"
          >
            <Scramble>{onContact ? 'Ver os trabalhos' : 'Vamos conversar'}</Scramble>
          </Link>
          <button ref={menuBtn} data-magnetic className={`glass dock__round ${open ? 'is-open' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="menu" aria-label={open ? 'Fechar menu' : 'Abrir menu'}>
            <span className="dock__burger" />
          </button>
        </div>
      </div>

      <div id="menu" className={`menu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        <div className="menu__bg" />
        <nav className="menu__list" aria-label="Menu">
          {links.map((l, i) => (
            <Link key={l.to} to={l.to} label={l.label} className="menu__item" style={{ transitionDelay: `${open ? 0.15 + i * 0.06 : 0}s` }} tabIndex={open ? 0 : -1} aria-current={path === l.to ? 'page' : undefined}>
              <Roll>{l.label}</Roll>
            </Link>
          ))}
        </nav>
        <div className="menu__foot">
          <span>Projetos recentes</span>
          {projects.slice(0, 3).map((p) => (
            <Link key={p.slug} to={`/trabalhos/${p.slug}`} label={p.name} color={p.color} tabIndex={open ? 0 : -1}>
              {p.name}
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
