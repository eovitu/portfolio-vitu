import { Link } from '../lib/router';
import { Roll, SplitTitle } from '../components/ui';

export function NotFound() {
  return (
    <section className="scene notfound" data-scene="404">
      <h1 className="notfound__code">
        <SplitTitle text="404" />
      </h1>
      <p>Essa página não existe. Nem no cache.</p>
      <Link to="/" label="Início" className="text-link">
        <Roll>Voltar para o início</Roll> →
      </Link>
    </section>
  );
}
