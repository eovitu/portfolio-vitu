import { Component, Suspense, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** enquanto o arquivo baixa */
  loading: ReactNode;
  /** se o arquivo não vier (rede caiu ou o site foi atualizado) */
  failed?: ReactNode;
}

/** Cena carregada à parte. Se ela falhar, o resto da página continua de pé. */
export class Lazy extends Component<Props, { broken: boolean }> {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  render() {
    const { children, loading, failed = loading } = this.props;
    if (this.state.broken) return failed;
    return <Suspense fallback={loading}>{children}</Suspense>;
  }
}
