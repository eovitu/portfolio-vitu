import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '../lib/router';
import { useRouter } from '../lib/useRouter';
import { useHideOnScroll, useRuler, useScene } from '../lib/usePageScroll';
import { gsap, lockScroll } from '../lib/motion';
import { award, balance, items, useSave } from '../lib/xp';
import { chime, setAmbient } from '../lib/ambient';
import { projects } from '../data/projects';
import { Roll, Scramble } from './ui';
import { Mascot } from './Mascot';
import { Shop } from './Shop';

const links = [
  { to: '/', label: 'Início' },
  { to: '/trabalhos', label: 'Trabalhos' },
  { to: '/sobre', label: 'Sobre' },
  { to: '/contato', label: 'Contato' },
];

const TICKS = 41;
const CHEAPEST = Math.min(...items.map((i) => i.price));

/** Painel fixo inspirado em HUD de jogo: régua, som, XP, barra inferior e menu. */
export function Nav() {
  const { path } = useRouter();
  const [open, setOpen] = useState(false);
  const [sound, setSound] = useState(false);
  const scene = useScene(path);
  const { hideDock, setHideDock, hideHud } = useHideOnScroll();
  const marker = useRef<HTMLSpanElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const save = useSave();
  const xp = balance(save);
  const [shop, setShop] = useState(false);
  const closeShop = useCallback(() => setShop(false), []);
  // pontos que acabaram de entrar, para o "+10" subir
  const lastTotal = useRef(save.total);
  const [gain, setGain] = useState({ n: 0, tick: 0 });
  const xpEl = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    setOpen(false);
    setHideDock(false);
  }, [path, setHideDock]);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    // com o menu aberto, só o painel e o dock recebem foco (o resto fica inerte)
    const menu = document.getElementById('menu');
    const dock = menuBtn.current?.closest('.dock');
    const others = menu?.parentElement
      ? [...menu.parentElement.children].filter(
          (n) => n !== menu && n !== dock && !n.hasAttribute('inert'),
        )
      : [];
    others.forEach((n) => n.setAttribute('inert', ''));
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      // devolve o foco ao botão que abriu, sem rolar a página
      menuBtn.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', esc);
    return () => {
      lockScroll(false);
      window.removeEventListener('keydown', esc);
      others.forEach((n) => n.removeAttribute('inert'));
    };
  }, [open]);

  useRuler(marker);

  useEffect(() => {
    if (path.startsWith('/trabalhos/')) award(`projeto:${path}`, 25);
  }, [path]);

  // XP pula quando ganha ponto
  useEffect(() => {
    const n = save.total - lastTotal.current;
    lastTotal.current = save.total;
    if (n <= 0) return;
    setGain((g) => ({ n, tick: g.tick + 1 }));
    if (xpEl.current)
      gsap.fromTo(
        xpEl.current,
        { scale: 1.25 },
        { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' },
      );
    chime();
  }, [save.total]);

  // avisa uma vez que já dá para comprar a primeira peça
  const canBuy = !save.owned.length && xp >= CHEAPEST;
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (!canBuy) return setHint(false);
    setHint(true);
    const id = window.setTimeout(() => setHint(false), 9000);
    return () => window.clearTimeout(id);
  }, [canBuy]);

  const toggleSound = () => {
    setSound((s) => {
      setAmbient(!s);
      return !s;
    });
  };

  const away = hideDock && !open;
  const onContact = path === '/contato';

  return (
    <>
      <header className={`hud${hideHud && !open ? ' is-hidden' : ''}`}>
        <div className="hud__left">
          <Link
            to="/"
            className="hud__logo"
            label="Início"
            aria-label="Vitu, página inicial"
          >
            VITU<sup>®</sup>
          </Link>
          <button
            className={`glass hud__sound ${sound ? 'is-on' : ''}`}
            onClick={toggleSound}
            aria-pressed={sound}
            aria-label="Som ambiente"
          >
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

        <div className="hud__shop">
          <button
            className="glass hud__xp"
            onClick={() => setShop(true)}
            aria-label={`Abrir a lojinha. Você tem ${xp} XP`}
            data-cursor="Loja"
          >
            <Mascot worn={save.worn} />
            <span ref={xpEl} className="hud__xp-n">
              {xp} XP
            </span>
          </button>
          {gain.tick > 0 && (
            <span key={gain.tick} className="hud__gain" aria-hidden="true">
              +{gain.n}
            </span>
          )}
          {hint && !shop && <span className="hud__hint">Já dá para comprar uma roupa</span>}
        </div>
      </header>

      <div
        className={`dock ${away ? 'is-hidden' : ''} ${open ? 'dock--menu' : ''}`}
        // quem chega pelo teclado não pode cair numa barra escondida
        onFocus={() => setHideDock(false)}
      >
        <div className="dock__bar">
          <Link
            to="/trabalhos"
            label="Trabalhos"
            className="glass dock__round"
            aria-label="Trabalhos"
          >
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
            data-cursor="Oi!"
          >
            <Scramble>{onContact ? 'Ver os trabalhos' : 'Vamos conversar'}</Scramble>
          </Link>
          <button
            ref={menuBtn}
            className={`glass dock__round ${open ? 'is-open' : ''}`}
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          >
            <span className="dock__burger" />
          </button>
        </div>
      </div>

      {/* em pé na barra ele abre a loja; no chão, de pernas cruzadas, traz a barra de volta */}
      <button
        className={`buddy${away ? ' is-down' : ''}${open ? ' is-gone' : ''}`}
        onClick={() => (away ? setHideDock(false) : setShop(true))}
        aria-label={away ? 'Mostrar a barra de navegação' : 'Abrir a lojinha'}
        tabIndex={open ? -1 : 0}
      >
        <Mascot
          worn={save.worn}
          jump={gain.tick + save.owned.length}
          pose={away ? 'indio' : 'pe'}
          live={!away}
        />
      </button>

      <Shop open={shop} onClose={closeShop} />

      <div id="menu" className={`menu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        <div className="menu__bg" />
        <nav className="menu__list" aria-label="Menu">
          {links.map((l, i) => (
            <Link
              key={l.to}
              to={l.to}
              label={l.label}
              className="menu__item"
              style={{ transitionDelay: `${open ? 0.15 + i * 0.06 : 0}s` }}
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
              aria-current={path === l.to ? 'page' : undefined}
            >
              <Roll>{l.label}</Roll>
            </Link>
          ))}
        </nav>
        <div className="menu__foot">
          <span>Projetos recentes</span>
          {projects.slice(0, 3).map((p) => (
            <Link
              key={p.slug}
              to={`/trabalhos/${p.slug}`}
              label={p.name}
              color={p.color}
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
            >
              {p.name}
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
