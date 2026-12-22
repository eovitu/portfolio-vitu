import { useEffect, useRef, type ReactNode } from 'react';
import type { Save } from '../lib/xp';

const K = '#0b0b0b';
const line = { stroke: K, strokeWidth: 4, strokeLinejoin: 'round' as const };

/** Cada peça desenhada no mesmo quadro do boneco (120 x 150). */
const art: Record<string, ReactNode> = {
  bone: (
    <g {...line}>
      <path d="M24 52a36 32 0 0 1 72 0z" fill="#2f4bff" />
      <rect x="56" y="45" width="60" height="11" rx="5.5" fill="#2f4bff" />
      <circle cx="60" cy="20" r="4" fill="#ededeb" />
    </g>
  ),
  festa: (
    <g {...line}>
      <path d="M38 42 60 -2 82 42z" fill="#FF7EB3" />
      <path d="M49 22l19-6M43 34l31-9" stroke="#FFD23F" strokeWidth="5" />
      <circle cx="60" cy="0" r="7" fill="#FFD23F" />
    </g>
  ),
  fones: (
    <g {...line} fill="none">
      <path d="M20 68V60a40 40 0 0 1 80 0v8" strokeWidth="11" />
      <path d="M20 68V60a40 40 0 0 1 80 0v8" stroke="#B8F04A" strokeWidth="4" />
      <rect x="10" y="60" width="18" height="30" rx="9" fill="#B8F04A" />
      <rect x="92" y="60" width="18" height="30" rx="9" fill="#B8F04A" />
    </g>
  ),
  coroa: (
    <g {...line}>
      <path d="M28 42V10l16 14L60 2l16 22 16-14v32z" fill="#FFD23F" />
      <circle cx="60" cy="30" r="4.5" fill="#FF7EB3" strokeWidth="2.5" />
    </g>
  ),
  redondo: (
    <g {...line} fill="#8c9cff88">
      <circle cx="44" cy="70" r="14" />
      <circle cx="76" cy="70" r="14" />
      <path d="M58 70h4" />
    </g>
  ),
  pixel: (
    <path
      d="M24 60h74v7h-6v7h-7v7H72v-7h-6v-7h-8v7h-7v7H38v-7h-7v-7h-7z"
      fill={K}
      stroke="#ededeb"
      strokeWidth="2"
    />
  ),
  camisa: (
    <g {...line}>
      <path
        d="M22 92c12 7 64 7 76 0v6a30 28 0 0 1-30 28H52a30 28 0 0 1-30-28z"
        fill="#35D08F"
      />
      <path d="M40 97v27M80 97v27" stroke="#ededeb" strokeWidth="6" />
      <text
        x="60"
        y="118"
        fontSize="19"
        fontWeight="800"
        textAnchor="middle"
        fill={K}
        stroke="none"
      >
        10
      </text>
    </g>
  ),
  avental: (
    <g {...line}>
      <path d="M34 92h52v22a18 14 0 0 1-18 13H52a18 14 0 0 1-18-13z" fill="#FF7EB3" />
      <path d="M22 94l12 2M98 94l-12 2" fill="none" />
      <path
        d="M48 106h24v7a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8z"
        fill="#ededeb"
        strokeWidth="3"
      />
    </g>
  ),
  capa: <path d="M34 84h52l28 54c-18 8-90 8-108 0z" fill="#FF8A4C" {...line} />,
  morango: (
    <g {...line} strokeWidth={3}>
      <path
        d="M60 118C36 100 24 78 34 62c8-12 44-12 52 0 10 16-2 38-26 56z"
        fill="#ff3d6e"
      />
      <path d="M36 58c8-14 14-6 24-20 10 14 16 6 24 20-12 6-36 6-48 0z" fill="#4fbf6b" />
      <path d="M50 78v5M70 78v5M60 92v5" stroke="#ffd5a8" strokeLinecap="round" />
    </g>
  ),
  bomba: (
    <g {...line}>
      <circle cx="54" cy="84" r="32" fill="#2b2b2b" stroke="#ededeb" />
      <path d="M76 58c6-12 14-12 20-4" fill="none" stroke="#ededeb" />
      <path d="M98 38l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#FFD23F" stroke="none" />
      <circle cx="44" cy="74" r="6" fill="#ededeb" stroke="none" />
    </g>
  ),
  neon: (
    <g fill={K} stroke="#B8F04A" strokeWidth="5">
      <rect x="28" y="30" width="64" height="86" rx="10" />
      <path d="M40 92h36M40 104h22" strokeLinecap="round" />
    </g>
  ),
  holo: (
    <g>
      <defs>
        <linearGradient id="holo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd1f0" />
          <stop offset=".35" stopColor="#c9c2ff" />
          <stop offset=".6" stopColor="#b5f3ff" />
          <stop offset="1" stopColor="#fff3b0" />
        </linearGradient>
      </defs>
      <rect x="28" y="30" width="64" height="86" rx="10" fill="url(#holo)" />
      <path d="M40 92h36M40 104h22" stroke={K} strokeWidth="5" strokeLinecap="round" />
    </g>
  ),
  gravidade: (
    <g
      fill="none"
      stroke="#ededeb"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="22" y="84" width="34" height="30" rx="5" fill="#FFD23F" stroke={K} />
      <rect x="60" y="84" width="34" height="30" rx="5" fill="#35D08F" stroke={K} />
      <rect x="40" y="50" width="34" height="30" rx="5" fill="#FF7EB3" stroke={K} />
      <path d="M57 18v22M47 31l10 10 10-10" />
      <path d="M14 119h92" />
    </g>
  ),
};

type Pose = 'pe' | 'indio';

/** Pernas de cada pose. Traço escuro grosso por baixo e claro por cima, para ler em qualquer fundo. */
const legs: Record<Pose, string[]> = {
  pe: ['M46 122v20h-8', 'M74 122v20h8'],
  indio: ['M36 118C8 122 8 140 34 140H72', 'M84 118c28 4 28 22 2 22H48'],
};
const arms: Record<Pose, string[]> = {
  pe: ['M23 92 10 104', 'M97 92l13 12'],
  indio: ['M23 94C8 100 8 114 20 122', 'M97 94c15 6 15 20 3 28'],
};

function Limb({ d, className }: { d: string; className?: string }) {
  return (
    <g className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={K} strokeWidth="13" />
      <path d={d} stroke="#ededeb" strokeWidth="6" />
    </g>
  );
}

/** O boneco do site. Os olhos seguem o mouse; as roupas vêm do que foi comprado. */
export function Mascot({
  worn,
  jump = 0,
  pose = 'pe',
  live = false,
}: {
  worn: Save['worn'];
  jump?: number;
  pose?: Pose;
  /** dança, acena e pula enquanto espera */
  live?: boolean;
}) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const look = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 120) * 4;
      el.style.setProperty('--ex', `${((dx / d) * k).toFixed(1)}px`);
      el.style.setProperty('--ey', `${((dy / d) * k).toFixed(1)}px`);
    };
    addEventListener('pointermove', look, { passive: true });
    return () => removeEventListener('pointermove', look);
  }, []);
  return (
    <svg ref={svg} className="mascot" viewBox="0 -8 120 158" aria-hidden="true">
      <g key={jump} className={jump ? 'mascot__jump' : undefined}>
        <g className={live ? 'mascot__live' : undefined}>
          {worn.corpo === 'capa' && art.capa}
          {pose === 'pe' && legs.pe.map((d) => <Limb key={d} d={d} />)}
          {arms[pose].map((d, i) => (
            <Limb key={d} d={d} className={`mascot__arm-${i}`} />
          ))}
          <rect x="22" y="32" width="76" height="94" rx="32" fill="#ededeb" {...line} />
          <g className="mascot__eyes" fill={K}>
            <ellipse cx="45" cy="70" rx="6" ry="9" />
            <ellipse cx="75" cy="70" rx="6" ry="9" />
          </g>
          <path
            d="M54 85q6 5 12 0"
            fill="none"
            {...line}
            strokeWidth={3}
            strokeLinecap="round"
          />
          {worn.corpo && worn.corpo !== 'capa' && art[worn.corpo]}
          {/* de pernas cruzadas, elas ficam na frente do corpo */}
          {pose !== 'pe' && legs[pose].map((d) => <Limb key={d} d={d} />)}
          {worn.rosto && art[worn.rosto]}
          {worn.cabeca && art[worn.cabeca]}
        </g>
      </g>
    </svg>
  );
}

/** Recorte de cada peça, para ela encher o quadro na vitrine e no cursor. */
const crop: Record<string, string> = {
  bone: '18 10 104 54',
  festa: '26 -12 68 60',
  fones: '4 10 112 88',
  coroa: '22 -4 76 52',
  redondo: '24 48 72 44',
  pixel: '18 50 86 40',
  camisa: '14 84 92 52',
  avental: '14 82 92 54',
  capa: '4 76 112 76',
  morango: '22 34 76 90',
  bomba: '16 32 102 90',
  neon: '22 24 76 98',
  holo: '22 24 76 98',
  gravidade: '8 12 104 112',
};

export function ItemArt({ id }: { id: string }) {
  return (
    <svg viewBox={crop[id]} aria-hidden="true">
      {art[id]}
    </svg>
  );
}
