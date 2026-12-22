import { useCallback, useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { RouterProvider } from './lib/router';
import { useRouter } from './lib/useRouter';
import { placeScroll, ScrollTrigger, startSmoothScroll } from './lib/motion';
import { findProject } from './data/projects';
import { pageMeta, SITE } from './data/pages';
import { Loader } from './components/Loader';
import { Cursor } from './components/Cursor';
import { Nav } from './components/Nav';
import { Footer } from './components/Footer';
import { ScrollPill } from './components/ScrollPill';
import { Home } from './pages/Home';
import { Work } from './pages/Work';
import { Project } from './pages/Project';
import { About } from './pages/About';
import { Contact } from './pages/Contact';
import { NotFound } from './pages/NotFound';

function Routes({ ready }: { ready: boolean }) {
  const { path } = useRouter();

  useEffect(() => {
    placeScroll(0);
    const meta = pageMeta(path);
    document.title = meta.title;
    // mantém descrição e canonical certos também na navegação dentro do site
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', meta.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', SITE + path);
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 100);
    return () => window.clearTimeout(id);
  }, [path]);

  useEffect(() => {
    const place = (e: Event) => placeScroll((e as CustomEvent<number>).detail);
    window.addEventListener('route:place', place);
    return () => window.removeEventListener('route:place', place);
  }, []);

  let page;
  if (path === '/') page = <Home ready={ready} />;
  else if (path === '/trabalhos') page = <Work />;
  else if (path.startsWith('/trabalhos/')) {
    const p = findProject(path.split('/')[2]);
    page = p ? <Project key={p.slug} project={p} /> : <NotFound />;
  } else if (path === '/sobre') page = <About />;
  else if (path === '/contato') page = <Contact />;
  else page = <NotFound />;

  return (
    <main id="conteudo" key={path} tabIndex={-1}>
      {page}
    </main>
  );
}

export function App() {
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const done = useCallback(() => setReady(true), []);
  const gone = useCallback(() => setLoading(false), []);

  useEffect(() => {
    startSmoothScroll();
  }, []);

  return (
    <RouterProvider>
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      {loading && <Loader onDone={done} onGone={gone} />}
      <Cursor />
      <Nav />
      <Routes ready={ready} />
      <Footer />
      <ScrollPill />
      <div className="grain" aria-hidden="true" />
      <Analytics />
    </RouterProvider>
  );
}
