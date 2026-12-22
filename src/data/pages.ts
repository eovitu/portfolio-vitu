import { findProject } from './projects.ts';

/** Título e descrição de cada rota. O site e o prerender leem daqui. */
export const SITE = 'https://www.eovitu.com.br';

export interface PageMeta {
  title: string;
  description: string;
  image: string;
}

export const pages: Record<string, PageMeta> = {
  '/': {
    title: 'Victor Hugo Araujo (Vitu) | Desenvolvedor back-end Java',
    description:
      'Portfólio de Victor Hugo Araujo, o Vitu, desenvolvedor back-end Java em São Paulo. APIs com Spring Boot, PostgreSQL e RabbitMQ. Aberto a vagas.',
    image: '/og/home.jpg',
  },
  '/trabalhos': {
    title: 'Projetos de back-end, apps e sites | Vitu',
    description:
      'Projetos de Victor Hugo Araujo: o app da Emprega.co, uma API de e-commerce em Java, sites para clientes e ferramentas próprias.',
    image: '/og/home.jpg',
  },
  '/sobre': {
    title: 'Sobre Victor Hugo Araujo, o Vitu',
    description:
      'Desenvolvedor back-end Java formado pelo SENAI Suíço-Brasileira. Líder técnico voluntário no app da Emprega.co, em São Paulo.',
    image: '/og/home.jpg',
  },
  '/contato': {
    title: 'Contato | Vitu, desenvolvedor back-end',
    description:
      'Fale com Victor Hugo Araujo sobre vagas de back-end Java e projetos freelance. E-mail, GitHub, LinkedIn e currículo em PDF.',
    image: '/og/home.jpg',
  },
};

export const notFound: PageMeta = {
  title: 'Página não encontrada | Vitu',
  description: 'Essa página não existe.',
  image: '/og/home.jpg',
};

export function pageMeta(path: string): PageMeta {
  const project = path.startsWith('/trabalhos/')
    ? findProject(path.split('/')[2])
    : undefined;
  if (project) {
    return {
      title: `${project.name}: ${project.stack.slice(0, 2).join(' e ')} | Vitu`,
      description: `${project.tagline} Projeto de Victor Hugo Araujo com ${project.stack.slice(0, 4).join(', ')}.`,
      image: `/og/${project.slug}.jpg`,
    };
  }
  return pages[path] ?? notFound;
}
