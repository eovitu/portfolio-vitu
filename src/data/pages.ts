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
    title: 'eovitu | Victor Hugo Araujo, desenvolvedor back-end Java',
    description:
      'Portfólio de Victor Hugo Araujo (eovitu), desenvolvedor back-end Java júnior em São Paulo. APIs REST com Spring Boot, PostgreSQL e RabbitMQ. Aberto a vagas.',
    image: '/og/home.jpg',
  },
  '/trabalhos': {
    title: 'Projetos em Java, Spring Boot e React | eovitu',
    description:
      'Projetos de Victor Hugo Araujo: o app da Emprega.co, uma API de e-commerce em Java e Spring Boot, um chat com Spring AI e sites para clientes.',
    image: '/og/home.jpg',
  },
  '/sobre': {
    title: 'Sobre Victor Hugo Araujo, o eovitu',
    description:
      'Quem é o eovitu: desenvolvedor back-end Java júnior em São Paulo, técnico pelo SENAI Suíço-Brasileira e líder técnico voluntário no app da Emprega.co.',
    image: '/og/home.jpg',
  },
  '/contato': {
    title: 'Contato e currículo | eovitu, desenvolvedor Java',
    description:
      'Fale com Victor Hugo Araujo sobre vagas de back-end Java e projetos freelance. E-mail, GitHub, LinkedIn e currículo em PDF.',
    image: '/og/home.jpg',
  },
};

export const notFound: PageMeta = {
  title: 'Página não encontrada | eovitu',
  description: 'Essa página não existe.',
  image: '/og/home.jpg',
};

export function pageMeta(path: string): PageMeta {
  const project = path.startsWith('/trabalhos/')
    ? findProject(path.split('/')[2])
    : undefined;
  if (project) {
    return {
      title: `${project.name}: ${project.stack.slice(0, 2).join(' e ')} | eovitu`,
      description: `${project.tagline} Projeto de Victor Hugo Araujo com ${project.stack.slice(0, 4).join(', ')}.`,
      image: `/og/${project.slug}.jpg`,
    };
  }
  return pages[path] ?? notFound;
}
