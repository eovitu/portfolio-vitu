import { useEffect, useRef, useState } from 'react';
import { raiseCursor } from '../lib/cursor';
import { lockScroll } from '../lib/motion';
import { useRouter } from '../lib/useRouter';
import { balance, buy, items, useSave, wear, type Item, type Slot } from '../lib/xp';
import { ItemArt, Mascot } from './Mascot';

const groups: { title: string; slots: Slot[] }[] = [
  { title: 'Roupas', slots: ['cabeca', 'rosto', 'corpo'] },
  { title: 'Site', slots: ['cursor', 'cartaz', 'poder'] },
];

/** Lojinha: gasta o XP em roupa para o boneco e em skins para o site. */
export function Shop({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const save = useSave();
  const { path, navigate } = useRouter();
  const [jump, setJump] = useState(0);
  const [said, setSaid] = useState('');
  const xp = balance(save);
  const mouse = matchMedia('(pointer: fine)').matches;

  useEffect(() => {
    const el = dialog.current!;
    if (!open) return;
    el.showModal();
    // o foco vai para a janela, sem anel azul no botão de fechar
    el.focus({ preventScroll: true });
    raiseCursor();
    lockScroll(true);
    return () => {
      el.close();
      lockScroll(false);
    };
  }, [open]);

  const pick = (item: Item) => {
    if (save.owned.includes(item.id)) {
      const on = save.worn[item.slot] === item.id;
      wear(item.id);
      setSaid(on ? `${item.name}: guardado.` : `${item.name}: em uso.`);
    } else if (buy(item.id)) setSaid(`Comprado: ${item.name}.`);
    else {
      setSaid(`Faltam ${item.price - xp} XP para ${item.name}.`);
      return;
    }
    setJump((j) => j + 1);
  };

  const onHero = save.worn.cartaz || save.worn.poder;

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      className="shop"
      aria-labelledby="shop-title"
      data-lenis-prevent
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="shop__in">
        <header className="shop__head">
          <h2 id="shop-title">Lojinha</h2>
          <span className="shop__xp mono">{xp} XP</span>
          <button className="shop__close" onClick={onClose} aria-label="Fechar a loja">
            ✕
          </button>
        </header>
        <div className="shop__stage">
          {open && <Mascot worn={save.worn} jump={jump} />}
          <p role="status">
            {said || 'Cada seção que você vê vale 10 XP. Abrir um projeto vale 25.'}
          </p>
        </div>
        <div className="shop__list">
          {groups.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              <ul className="shop__grid">
                {items
                  .filter((i) => g.slots.includes(i.slot) && (mouse || i.slot !== 'cursor'))
                  .map((i) => {
                    const own = save.owned.includes(i.id);
                    const on = save.worn[i.slot] === i.id;
                    return (
                      <li key={i.id}>
                        <button
                          className={`shop__item${on ? ' is-on' : ''}${!own && xp < i.price ? ' is-far' : ''}`}
                          onClick={() => pick(i)}
                          aria-pressed={own ? on : undefined}
                        >
                          <ItemArt id={i.id} />
                          <span>{i.name}</span>
                          <b className="mono">
                            {on ? 'Em uso' : own ? 'Usar' : `${i.price} XP`}
                          </b>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </section>
          ))}
          {onHero && (
            <button
              className="shop__go"
              onClick={() => {
                onClose();
                if (path === '/') scrollTo({ top: 0, behavior: 'smooth' });
                else navigate('/', 'Início');
              }}
            >
              Ver nos cards da página inicial
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
