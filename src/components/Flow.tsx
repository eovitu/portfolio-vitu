import type { FlowStep } from '../data/projects';

/** Diagrama do caminho do dado: caixas ligadas por uma linha com um pulso correndo. */
export function Flow({ steps }: { steps: FlowStep[] }) {
  return (
    <ol className="flow" style={{ ['--steps' as string]: steps.length }}>
      {steps.map((s, i) => (
        <li key={s.name} className="flow__step" data-reveal="up" data-delay={i * 0.08}>
          <span className="flow__node mono">{i + 1}</span>
          <strong className="flow__name">{s.name}</strong>
          <span className="flow__detail">{s.detail}</span>
        </li>
      ))}
    </ol>
  );
}
