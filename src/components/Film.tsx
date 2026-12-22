import { useEffect, useRef, useState } from 'react';
import type { Project } from '../data/projects';
import { duck } from '../lib/ambient';
import { gsap, prefersReduced } from '../lib/motion';

type State = 'idle' | 'playing' | 'paused' | 'ended';

/**
 * O comercial do projeto. A tela para nele por um trecho curto da rolagem e ele
 * começa sozinho, sem som (o navegador não deixa tocar som sem um clique).
 */
export function Film({ project: p }: { project: Project }) {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>('idle');
  const [muted, setMuted] = useState(true);
  // quem pausou de propósito não quer que ele volte sozinho
  const stopped = useRef(false);

  useEffect(() => {
    const el = video.current!;
    if (prefersReduced()) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) el.pause();
        else if (!stopped.current && !el.ended) el.play().catch(() => {});
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        frame.current,
        { scale: 0.78 },
        {
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: root.current,
            start: 'top 80%',
            end: 'top top',
            scrub: true,
          },
        },
      );
    });
    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, []);

  // a música do site abaixa enquanto o vídeo toca com som
  useEffect(() => {
    if (state !== 'playing' || muted) return;
    duck(true);
    return () => duck(false);
  }, [state, muted]);

  const toggle = () => {
    const el = video.current!;
    stopped.current = !el.paused;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const full = () => {
    const el = video.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (frame.current?.requestFullscreen) void frame.current.requestFullscreen();
    // iPhone só abre a tela cheia do próprio vídeo
    else el.webkitEnterFullscreen?.();
  };

  const progress = () => {
    const el = video.current!;
    if (!bar.current || !el.duration) return;
    const v = el.currentTime / el.duration;
    bar.current.value = String(v);
    bar.current.style.setProperty('--p', `${v * 100}%`);
  };

  return (
    <section className="film" ref={root} data-scene="Vídeo">
      <div className="film__pin">
        <h2>O projeto em vídeo</h2>
        <div className={`film__frame is-${state}`} ref={frame}>
          <video
            ref={video}
            src={`/videos/${p.slug}.mp4`}
            poster={`/loops/${p.slug}.webp`}
            muted={muted}
            playsInline
            preload="none"
            disablePictureInPicture
            aria-label={`Vídeo de apresentação: ${p.name}`}
            onClick={toggle}
            onPlay={() => setState('playing')}
            onPause={() => setState((s) => (s === 'ended' ? s : 'paused'))}
            onEnded={() => setState('ended')}
            onTimeUpdate={progress}
          />
          {state === 'ended' && (
            <button className="film__again" onClick={toggle}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5" />
              </svg>
              Assistir novamente
            </button>
          )}
          <div className="film__bar">
            <button onClick={toggle} aria-label={state === 'playing' ? 'Pausar' : 'Tocar'}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={state === 'playing' ? 'M8 5v14M16 5v14' : 'M7 4l13 8-13 8z'} />
              </svg>
            </button>
            <input
              ref={bar}
              type="range"
              min="0"
              max="1"
              step="0.001"
              defaultValue="0"
              aria-label="Posição do vídeo"
              onChange={(e) => {
                const el = video.current!;
                if (el.duration) el.currentTime = Number(e.target.value) * el.duration;
              }}
            />
            <button
              className="film__sound"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Ativar som' : 'Tirar som'}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
                <path
                  d={
                    muted
                      ? 'M16 9.5l5 5M21 9.5l-5 5'
                      : 'M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11'
                  }
                />
              </svg>
            </button>
            <button onClick={full} aria-label="Tela cheia">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
