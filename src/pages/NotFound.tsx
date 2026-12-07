import { Link } from '../lib/router';
import { Scramble, SplitTitle } from '../components/ui';

export function NotFound() {
  return (
    <section className="scene notfound" data-scene="404">
      <h1 className="notfound__code">
        <SplitTitle text="404" />
      </h1>
      <p>Essa página não existe. Nem no cache.</p>
      <Link to="/" label="Início" className="text-link">
        <Scramble>Voltar para o início</Scramble> →
      </Link>
    </section>
  );
}
