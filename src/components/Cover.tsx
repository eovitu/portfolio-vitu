import { useEffect, useRef, type CSSProperties } from 'react';
import type { Project } from '../data/projects';

const d = (n: number) => ({ ['--d' as string]: `${n}s` }) as CSSProperties;

/** Capa gerada por código para cada projeto. Sem imagens, só SVG. */
export function Cover({ project, alt = 0 }: { project: Project; alt?: number }) {
  const { color: c, ink, variant } = project;
  const id = `${project.slug}-${alt}`;
  const shift = alt * 37;
  const ref = useRef<SVGSVGElement>(null);

  // só anima quando a capa está na tela
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle('is-live', e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const art = () => {
    switch (variant) {
      case 'rings':
        return Array.from({ length: 14 }, (_, i) => (
          <circle key={i} className="a-ripple" style={d(i * 0.18)} cx={400 + shift} cy={300} r={20 + i * 26} fill="none" stroke={c} strokeWidth={i % 3 === 0 ? 6 : 1.2} opacity={1 - i / 16} />
        ));
      case 'grid':
        return Array.from({ length: 12 * 8 }, (_, i) => {
          const x = (i % 12) * 70 + 15;
          const y = Math.floor(i / 12) * 75 + 10;
          const dist = Math.hypot(x - 420 - shift, y - 300);
          const s = Math.max(4, 50 - dist / 9);
          const d0 = () => dist / 400;
          return <rect key={i} className="a-pop" style={d(d0())} x={x + (50 - s) / 2} y={y + (50 - s) / 2} width={s} height={s} fill={c} rx={s / 5} />;
        });
      case 'bars':
        return Array.from({ length: 22 }, (_, i) => {
          const h = 120 + Math.abs(Math.sin(i * 0.7 + alt)) * 380;
          return <rect key={i} className="a-bar" style={d(-i * 0.13)} x={20 + i * 36} y={560 - h} width={22} height={h} fill={c} opacity={0.35 + (i % 4) * 0.2} />;
        });
      case 'orbit':
        return (
          <>
            {Array.from({ length: 7 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 26 + shift} 400 300)`}>
                <ellipse className="a-spin" style={{ ...d(-i * 2), ['--t' as string]: `${18 + i * 5}s` }} cx={400} cy={300} rx={340 - i * 30} ry={90 + i * 12} fill="none" stroke={c} strokeWidth={1.4} />
              </g>
            ))}
            <circle className="a-breathe" cx={400} cy={300} r={70} fill={c} />
          </>
        );
      case 'wave':
        return Array.from({ length: 18 }, (_, i) => {
          // desenha uma volta a mais para a onda correr sem emenda
          const period = Math.PI * 2 * 70;
          let path = `M${-period} ${120 + i * 22}`;
          for (let x = -period; x <= 800 + period; x += 20) path += ` L${x} ${120 + i * 22 + Math.sin(x / 70 + i * 0.4 + alt) * (30 + i * 2)}`;
          return <path key={i} className="a-wave" style={{ ...d(-i * 0.4), ['--p' as string]: `${period}px` }} d={path} fill="none" stroke={c} strokeWidth={i % 4 === 0 ? 3 : 1} />;
        });
      case 'stack':
        return Array.from({ length: 9 }, (_, i) => (
          <rect key={i} className="a-bob" style={d(-i * 0.25)} x={170 + i * 22 - shift / 3} y={70 + i * 34} width={460} height={220} rx={26} fill={i === 8 ? c : 'none'} stroke={c} strokeWidth={1.5} />
        ));
    }
  };

  return (
    <svg ref={ref} className="cover" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Arte do projeto ${project.name}`}>
      <defs>
        <radialGradient id={`g-${id}`} cx="70%" cy="20%" r="90%">
          <stop offset="0" stopColor={c} stopOpacity="0.35" />
          <stop offset="1" stopColor={ink} stopOpacity="1" />
        </radialGradient>
      </defs>
      <rect width="800" height="600" fill={ink} />
      <rect width="800" height="600" fill={`url(#g-${id})`} />
      <g className="cover__art">{art()}</g>
      <text x="28" y="572" fill={c} className="cover__tag">
        {project.name.toUpperCase()} / {project.year}
      </text>
    </svg>
  );
}
