import { useSyncExternalStore } from 'react';

/**
 * XP por explorar o site, que vira moeda na lojinha. Cada motivo pontua uma vez
 * (ex.: "cena:/:Processo", "projeto:/trabalhos/atlas"). Fica salvo só no
 * navegador de quem visita.
 */
export type Slot = 'cabeca' | 'rosto' | 'corpo' | 'cursor' | 'cartaz' | 'poder';

export interface Item {
  id: string;
  slot: Slot;
  name: string;
  price: number;
}

export const items: Item[] = [
  { id: 'bone', slot: 'cabeca', name: 'Boné', price: 20 },
  { id: 'festa', slot: 'cabeca', name: 'Chapéu de festa', price: 30 },
  { id: 'fones', slot: 'cabeca', name: 'Fones', price: 45 },
  { id: 'coroa', slot: 'cabeca', name: 'Coroa', price: 150 },
  { id: 'redondo', slot: 'rosto', name: 'Óculos redondos', price: 25 },
  { id: 'pixel', slot: 'rosto', name: 'Óculos pixel', price: 60 },
  { id: 'camisa', slot: 'corpo', name: 'Camisa do pebolim', price: 40 },
  { id: 'avental', slot: 'corpo', name: 'Avental da doceria', price: 40 },
  { id: 'capa', slot: 'corpo', name: 'Capa', price: 80 },
  { id: 'morango', slot: 'cursor', name: 'Cursor morango', price: 35 },
  { id: 'bomba', slot: 'cursor', name: 'Cursor bomba', price: 50 },
  { id: 'neon', slot: 'cartaz', name: 'Cards neon', price: 60 },
  { id: 'holo', slot: 'cartaz', name: 'Cards holográficos', price: 100 },
  { id: 'gravidade', slot: 'poder', name: 'Gravidade', price: 70 },
];

export interface Save {
  seen: string[];
  total: number;
  owned: string[];
  worn: Partial<Record<Slot, string>>;
}

const KEY = 'vitu:xp';
const empty: Save = { seen: [], total: 0, owned: [], worn: {} };

/** Aceita só o que faz sentido: um save quebrado ou mexido volta ao começo. */
export function parseSave(raw: string | null): Save {
  try {
    const s = JSON.parse(raw ?? '') as Save;
    if (!Array.isArray(s.seen) || !Array.isArray(s.owned) || !Number.isFinite(s.total))
      return empty;
    const owned = items.filter((i) => s.owned.includes(i.id)).map((i) => i.id);
    const worn = Object.fromEntries(
      Object.entries(s.worn ?? {}).filter(([slot, id]) =>
        items.some((i) => i.id === id && i.slot === slot && owned.includes(i.id)),
      ),
    );
    return { seen: s.seen.map(String), total: s.total, owned, worn };
  } catch {
    return empty;
  }
}

const read = () => {
  try {
    return parseSave(localStorage.getItem(KEY));
  } catch {
    return empty;
  }
};

let save: Save = read();
const listeners = new Set<() => void>();

function update(next: Save) {
  save = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // navegação privada: vale só para esta visita
  }
  listeners.forEach((l) => l());
}

export const getSave = () => save;

export const balance = (s: Save) =>
  s.total - items.reduce((n, i) => n + (s.owned.includes(i.id) ? i.price : 0), 0);

export function award(reason: string, points: number) {
  if (save.seen.includes(reason)) return;
  update({ ...save, seen: [...save.seen, reason], total: save.total + points });
}

/** Compra e já veste. Devolve false se faltar XP. */
export function buy(id: string) {
  const item = items.find((i) => i.id === id);
  if (!item || save.owned.includes(id) || balance(save) < item.price) return false;
  update({
    ...save,
    owned: [...save.owned, id],
    worn: { ...save.worn, [item.slot]: id },
  });
  return true;
}

/** Veste, ou tira se já estiver vestido. */
export function wear(id: string) {
  const item = items.find((i) => i.id === id);
  if (!item || !save.owned.includes(id)) return;
  const worn = { ...save.worn };
  if (worn[item.slot] === id) delete worn[item.slot];
  else worn[item.slot] = id;
  update({ ...save, worn });
}

export const useSave = () =>
  useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, getSave);
