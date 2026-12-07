// Depois do `vite build`, gera um HTML por rota em dist/ com título, descrição,
// tags de preview e o texto principal da página. O React troca esse conteúdo
// quando carrega; buscadores e previews de link leem o HTML direto.
//
// Rodar: node --experimental-strip-types scripts/prerender.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { profile, projects, services } from '../src/data/projects.ts';

const SITE = 'https://www.eovitu.com.br';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const base = readFileSync(join(dist, 'index.html'), 'utf8');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const link = (to, text) => `<a href="${to}">${esc(text)}</a>`;
const nav = `<nav>${link('/', 'Início')} ${link('/trabalhos', 'Trabalhos')} ${link('/sobre', 'Sobre')} ${link('/contato', 'Contato')}</nav>`;
const list = projects.map((p) => `<li>${link(`/trabalhos/${p.slug}`, p.name)}: ${esc(p.tagline)}</li>`).join('');

const routes = [
  {
    path: '/',
    title: 'Vitu — Desenvolvedor back-end',
    description: 'Portfólio de Victor Hugo Araujo (Vitu), desenvolvedor back-end em São Paulo. Java, Spring Boot, PostgreSQL, React Native e Azure.',
    image: '/og/home.jpg',
    body: `<h1>Vitu</h1><p>Victor Hugo Araujo. Desenvolvedor back-end em São Paulo.</p><h2>Trabalhos</h2><ul>${list}</ul><h2>Serviços</h2><ul>${services.map((s) => `<li>${esc(s.title ?? s.name ?? s)}</li>`).join('')}</ul>`,
  },
  {
    path: '/trabalhos',
    title: 'Trabalhos — Vitu',
    description: 'Projetos reais: o app da Emprega.co, sites para clientes, um sistema de torneios e ferramentas próprias.',
    image: '/og/home.jpg',
    body: `<h1>Trabalhos</h1><ul>${list}</ul>`,
  },
  {
    path: '/sobre',
    title: 'Sobre — Vitu',
    description: 'Quem é o Vitu, como trabalha e com quais ferramentas.',
    image: '/og/home.jpg',
    body: '<h1>Sobre</h1><p>Victor Hugo Araujo, desenvolvedor back-end em São Paulo. Estuda Desenvolvimento de Sistemas no SENAI Suíço-Brasileira e lidera o time do app da Emprega.co.</p>',
  },
  {
    path: '/contato',
    title: 'Contato — Vitu',
    description: 'Mande um recado direto na prancheta ou por e-mail.',
    image: '/og/home.jpg',
    body: `<h1>Me escreve</h1><p>${link(`mailto:${profile.email}`, profile.email)}</p>`,
  },
  ...projects.map((p) => ({
    path: `/trabalhos/${p.slug}`,
    title: `${p.name} — Vitu`,
    description: p.tagline,
    image: `/og/${p.slug}.jpg`,
    body: `<h1>${esc(p.name)}</h1><p>${esc(p.tagline)}</p><p>${esc(p.client)}, ${p.year}. ${esc(p.role)}.</p><p>Stack: ${p.stack.map(esc).join(', ')}.</p>`,
  })),
];

for (const r of routes) {
  const url = SITE + (r.path === '/' ? '/' : r.path);
  const head = [
    `<title>${esc(r.title)}</title>`,
    `<meta name="description" content="${esc(r.description)}" />`,
    '<meta name="theme-color" content="#0b0b0b" />',
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Vitu" />`,
    `<meta property="og:title" content="${esc(r.title)}" />`,
    `<meta property="og:description" content="${esc(r.description)}" />`,
    `<meta property="og:image" content="${SITE}${r.image}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:url" content="${url}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<link rel="canonical" href="${url}" />`,
  ].join('\n    ');

  const html = base
    .replace(/<title>[\s\S]*?<link rel="canonical"[^>]*>/, head)
    .replace('<div id="root"></div>', `<div id="root"><main class="prerender">${nav}${r.body}</main></div>`);

  const out = r.path === '/' ? join(dist, 'index.html') : join(dist, r.path.slice(1), 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
}
// sitemap com todas as rotas
const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(dist, 'sitemap.xml'),
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...routes.map((r) => `  <url><loc>${SITE}${r.path === '/' ? '/' : r.path}</loc><lastmod>${today}</lastmod></url>`),
    '</urlset>',
    '',
  ].join(String.fromCharCode(10)),
);

// dados estruturados da pessoa na home
const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: profile.name,
  alternateName: ['Vitu', 'eovitu'],
  jobTitle: 'Desenvolvedor back-end',
  url: SITE + '/',
  email: `mailto:${profile.email}`,
  address: { '@type': 'PostalAddress', addressLocality: 'São Paulo', addressCountry: 'BR' },
  sameAs: profile.socials.map((s) => s.href),
  knowsAbout: ['Java', 'Spring Boot', 'PostgreSQL', 'MySQL', 'Python', 'React', 'React Native', 'Azure', 'AWS'],
};
const home = join(dist, 'index.html');
writeFileSync(home, readFileSync(home, 'utf8').replace('</head>', `<script type="application/ld+json">${JSON.stringify(person)}</script></head>`));
console.log(`prerender: ${routes.length} páginas e sitemap`);
