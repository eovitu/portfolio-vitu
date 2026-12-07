import { useEffect, useState } from 'react';

/**
 * XP por explorar o site, como um jogo. Cada motivo só pontua uma vez por
 * visita (ex.: "cena:Processo", "projeto:atlas", "gate").
 */
const seen = new Set<string>();
let total = 0;
const listeners = new Set<(n: number, gained: number) => void>();

export function award(reason: string, points: number) {
  if (seen.has(reason)) return;
  seen.add(reason);
  total += points;
  listeners.forEach((l) => l(total, points));
}

export function useXp() {
  const [state, setState] = useState({ total, gained: 0, tick: 0 });
  useEffect(() => {
    const l = (n: number, gained: number) => setState((s) => ({ total: n, gained, tick: s.tick + 1 }));
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return state;
}
