import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { RouterProvider, useRouter } from './lib/router';
import { ScrollTrigger, scrollToTop, startSmoothScroll } from './lib/motion';
import { findProject } from './data/projects';
import { Loader } from './components/Loader';
import { Cursor } from './components/Cursor';
import { Nav } from './components/Nav';
import { Footer } from './components/Footer';
const World3D = lazy(() => import('./components/World3D'));

const ScrollBall = lazy(() => import('./components/ScrollBall'));
import { Home } from './pages/Home';
import { Work } from './pages/Work';
import { Project } from './pages/Project';
import { About } from './pages/About';
import { Contact } from './pages/Contact';
import { NotFound } from './pages/NotFound';

const titles: Record<string, string> = {
  '/': 'Vitu — Desenvolvedor back-end',
  '/trabalhos': 'Trabalhos — Vitu',
  '/sobre': 'Sobre — Vitu',
  '/contato': 'Contato — Vitu',
};

const descriptions: Record<string, string> = {
  '/': 'Portfólio de Victor Hugo Araujo (Vitu), desenvolvedor back-end em São Paulo. Java, Spring Boot, PostgreSQL, React Native e Azure.',
  '/trabalhos': 'Projetos reais: o app da Emprega.co, sites para clientes, um sistema de torneios e ferramentas próprias.',
  '/sobre': 'Quem é o Vitu, como trabalha e com quais ferramentas.',
  '/contato': 'Mande um recado direto na prancheta ou por e-mail.',
};

function Routes({ ready }: { ready: boolean }) {
  const { path } = useRouter();

  useEffect(() => {
    scrollToTop();
    const project = path.startsWith('/trabalhos/') ? findProject(path.split('/')[2]) : undefined;
    document.title = project ? `${project.name} — Vitu` : (titles[path] ?? 'Não encontrado — Vitu');
    // mantém descrição e canonical certos também na navegação dentro do site
    const desc = project?.tagline ?? descriptions[path];
    if (desc) document.querySelector('meta[name="description"]')?.setAttribute('content', desc);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', `https://www.eovitu.com.br${path}`);
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 100);
    return () => window.clearTimeout(id);
  }, [path]);

  useEffect(() => {
    const top = () => scrollToTop();
    window.addEventListener('route:top', top);
    return () => window.removeEventListener('route:top', top);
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
    <main id="conteudo" key={path}>
      {page}
    </main>
  );
}

function HomeWorld() {
  const { path } = useRouter();
  // no celular as fichas giratórias ficam por cima do título e pesam no scroll
  const [wide] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  return path === '/' && wide ? <World3D /> : null;
}

export function App() {
  const [ready, setReady] = useState(false);
  const done = useCallback(() => setReady(true), []);

  useEffect(() => {
    startSmoothScroll();
  }, []);

  return (
    <RouterProvider>
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      {!ready && <Loader onDone={done} />}
      <Cursor />
      <Nav />
      <Routes ready={ready} />
      <Footer />
      {/* montados já no carregamento: o trabalho pesado acontece atrás do loader */}
      <Suspense fallback={null}>
        <HomeWorld />
      </Suspense>
      <Suspense fallback={null}>
        <ScrollBall />
      </Suspense>
      <div className="grain" aria-hidden="true" />
      <Analytics />
    </RouterProvider>
  );
}
