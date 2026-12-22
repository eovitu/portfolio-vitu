import type { Project } from '../data/projects';
import { Scramble } from './ui';

/** Destaca as rotas da API (`POST /orders`) no meio do texto. */
const withRoutes = (text: string) =>
  text
    .split(/((?:GET|POST) \/[\w/]+)/)
    .map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));

/** Convite para testar a API no ar: botão, conta de teste e passo a passo. */
export function Demo({ demo }: { demo: NonNullable<Project['demo']> }) {
  return (
    <section className="scene scene--short demo" data-scene="Teste">
      <h2>Teste você mesmo</h2>
      <div className="demo__grid">
        <div className="demo__access" data-reveal="up">
          <a className="button" href={demo.url} target="_blank" rel="noreferrer">
            <Scramble>Testar a API</Scramble> ↗
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
          <p className="demo__notice">{demo.notice}</p>
          <dl>
            <div>
              <dt>Usuário de teste</dt>
              <dd>{demo.user}</dd>
            </div>
            <div>
              <dt>Senha</dt>
              <dd>{demo.password}</dd>
            </div>
          </dl>
        </div>
        <div className="demo__guide">
          <ol>
            {demo.steps.map((step, i) => (
              <li key={step} data-reveal="up">
                <span aria-hidden="true">{i + 1}</span>
                <p>{withRoutes(step)}</p>
              </li>
            ))}
          </ol>
          <div className="demo__after" data-reveal="up">
            <h3>{demo.after.title}</h3>
            <p>{demo.after.text}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
