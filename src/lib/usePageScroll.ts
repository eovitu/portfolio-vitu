import { useEffect, useState, type RefObject } from 'react';
import { award } from './xp';

/** Topo e barra saem do caminho quando a pessoa desce e voltam quando ela sobe. */
export function useHideOnScroll() {
  const [hideDock, setHideDock] = useState(false);
  const [hideHud, setHideHud] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      const y = scrollY;
      if (Math.abs(y - last) > 6) {
        setHideDock(y > last && y > 200);
        setHideHud(y > last && y > 120);
      }
      if (y < 120) setHideHud(false);
      last = y;
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);
  return { hideDock, setHideDock, hideHud };
}

/** Régua do topo: o marcador anda com a rolagem da página. */
export function useRuler(marker: RefObject<HTMLElement>) {
  useEffect(() => {
    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const p = Math.max(0, Math.min(1, scrollY / max));
      if (marker.current) marker.current.style.left = `${p * 100}%`;
    };
    const ro = new ResizeObserver(update);
    ro.observe(document.body);
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    return () => {
      ro.disconnect();
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
    };
  }, [marker]);
}

/** O filtro de /trabalhos troca as seções sem trocar de página. */
export function onScenesReplaced(scenes: () => HTMLElement[], again: () => void) {
  const mo = new MutationObserver(() => {
    if (scenes().some((s) => !s.isConnected)) again();
  });
  mo.observe(document.body, { childList: true, subtree: true });
  return () => mo.disconnect();
}

/** Qual seção está no meio da tela. Cada seção vista vale XP. */
export function useScene(path: string) {
  const [scene, setScene] = useState({ i: 1, total: 1, name: '' });
  useEffect(() => {
    let io: IntersectionObserver | undefined;
    let scenes: HTMLElement[] = [];
    const watch = () => {
      io?.disconnect();
      scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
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
    };
    let stop: (() => void) | undefined;
    const id = window.setTimeout(() => {
      watch();
      stop = onScenesReplaced(() => scenes, watch);
    }, 900);
    return () => {
      window.clearTimeout(id);
      stop?.();
      io?.disconnect();
    };
  }, [path]);
  return scene;
}
