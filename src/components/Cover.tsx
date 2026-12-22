import { useEffect, useRef, useState } from 'react';
import type { Project } from '../data/projects';
import { prefersReduced } from '../lib/motion';

/**
 * Capa do projeto: um loop curto, sem som, feito em código (videos/loops).
 * A imagem baixa quando a capa chega perto; o vídeo, só o do projeto na tela e
 * os vizinhos. Toca apenas enquanto aparece.
 * Com movimento reduzido fica a imagem parada.
 */
export function Cover({
  project,
  active = true,
  next = active,
}: {
  project: Project;
  active?: boolean;
  /** é o próximo da fila: já pode baixar */
  next?: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const src = `/loops/${project.slug}`;

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const close = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), {
      rootMargin: '100% 0px',
    });
    const on = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    close.observe(el);
    on.observe(el);
    return () => {
      close.disconnect();
      on.disconnect();
    };
  }, []);

  useEffect(() => {
    if (near && next) setLoaded(true);
  }, [near, next]);

  useEffect(() => {
    const el = video.current;
    if (!el || !loaded || prefersReduced()) return;
    // se o navegador recusar (economia de bateria), fica o pôster
    if (seen && active) el.play().catch(() => {});
    else el.pause();
  }, [loaded, seen, active]);

  return (
    <video
      ref={video}
      className="cover"
      src={loaded && !prefersReduced() ? `${src}.mp4` : undefined}
      poster={near ? `${src}.webp` : undefined}
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      tabIndex={-1}
      aria-hidden="true"
    />
  );
}
