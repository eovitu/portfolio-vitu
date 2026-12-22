import { createContext, useContext } from 'react';

/** Retângulo na tela de onde a cor do projeto cresce até virar a capa. */
export interface Origin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface RouterValue {
  path: string;
  navigate: (to: string, label?: string, color?: string, from?: Origin) => void;
}

export const RouterContext = createContext<RouterValue>({
  path: '/',
  navigate: () => {},
});

export const useRouter = () => useContext(RouterContext);
