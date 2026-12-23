// Depois do `vite build`, gera um HTML por rota em dist/ com título, descrição,
// tags de preview, dados estruturados e o texto da página. O React troca esse
// conteúdo quando carrega; buscadores e previews de link leem o HTML direto.
// Também escreve 404.html, sitemap.xml e llms.txt.
//
// Rodar: node --experimental-strip-types scripts/prerender.mjs
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  about,
  process as steps,
  profile,
  projects,
  services,
  stack,
  timeline,
} from '../src/data/projects.ts';
import { notFound, pageMeta, SITE } from '../src/data/pages.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const base = readFileSync(join(dist, 'index.html'), 'utf8');

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
/** Tira os asteriscos que marcam palavra-chave. */
const plain = (s) => esc(s.replace(/\*/g, ''));
const link = (to, text) => `<a href="${to}">${esc(text)}</a>`;
const ul = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const abs = (path) => SITE + path;

const nav = `<nav>${link('/', 'Início')} ${link('/trabalhos', 'Trabalhos')} ${link('/sobre', 'Sobre')} ${link('/contato', 'Contato')}</nav>`;
const list = ul(
  projects.map((p) => `${link(`/trabalhos/${p.slug}`, p.name)}: ${esc(p.tagline)}`),
);
const contact = ul([
  link(`mailto:${profile.email}`, profile.email),
  ...profile.socials.map((s) => link(s.href, s.label)),
  link(profile.cv, 'Currículo em PDF'),
]);

const projectBody = (p) =>
  [
    `<h1>${esc(p.name)}</h1><p>${esc(p.tagline)}</p>`,
    `<p>${esc(p.client)}, ${p.year}. ${esc(p.role)}. Stack: ${esc(p.stack.join(', '))}.</p>`,
    p.filmText
      ? `<h2>O vídeo em texto</h2>${p.filmText.map((t) => `<p>${esc(t)}</p>`).join('')}`
      : '',
    p.challenge ? `<h2>Desafio</h2><p>${esc(p.challenge)}</p>` : '',
    p.flow
      ? `<h2>${esc(p.flowTitle)}</h2>${ul(p.flow.map((f) => `${esc(f.name)}: ${esc(f.detail)}`))}`
      : '',
    p.approach
      ? `<h2>${p.team ? 'O que o time fez' : 'O que eu fiz'}</h2>${ul(p.approach.map(esc))}`
      : '',
    `<h2>Em números</h2>${ul(p.metrics.map((m) => `${m.value}${esc(m.suffix)} ${esc(m.label)}`))}`,
    p.status ? `<p>${esc(p.status)}</p>` : '',
    p.live ? `<p>${link(p.live, p.liveLabel ?? 'Ver no ar')}</p>` : '',
    p.repo ? `<p>${link(p.repo, 'Código no GitHub')}</p>` : '',
  ].join('');

// ---- dados estruturados
/** Quando os vídeos dos projetos foram publicados. */
const VIDEOS_DATE = '2026-12-22T00:00:00-03:00';
/** Imagem que o Google deve usar na miniatura da busca. */
const SQUARE = abs('/og/home-quadrada.jpg');
const personId = abs('/#victor');
const person = {
  '@type': 'Person',
  '@id': personId,
  name: profile.name,
  alternateName: ['eovitu', 'Vitu'],
  description: pageMeta('/').description,
  jobTitle: profile.role,
  url: abs('/'),
  image: SQUARE,
  email: `mailto:${profile.email}`,
  address: { '@type': 'PostalAddress', addressLocality: 'São Paulo', addressCountry: 'BR' },
  alumniOf: { '@type': 'EducationalOrganization', name: 'SENAI Suíço-Brasileira' },
  sameAs: profile.socials.map((s) => s.href),
  knowsAbout: [...stack, 'APIs REST', 'Spring Security', 'Spring AI', 'microsserviços'],
};
const website = {
  '@type': 'WebSite',
  '@id': abs('/#site'),
  url: abs('/'),
  name: 'eovitu',
  alternateName: ['Vitu', 'Victor Hugo Araujo', 'eovitu.com.br'],
  inLanguage: 'pt-BR',
  publisher: { '@id': personId },
};
const crumbs = (...items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: abs(path),
  })),
});
const page = (type, path, extra = {}) => ({
  '@type': type,
  '@id': abs(path) + '#pagina',
  url: abs(path),
  name: pageMeta(path).title,
  inLanguage: 'pt-BR',
  isPartOf: { '@id': website['@id'] },
  ...extra,
});

const routes = [
  {
    path: '/',
    body: `<h1>${esc(profile.name)}, o eovitu</h1><p>${esc(profile.role)} júnior em São Paulo, também conhecido como Vitu. Aberto a vagas e projetos freelance.</p><h2>Trabalhos</h2>${list}<h2>Como eu trabalho</h2>${ul(steps.map((s) => `${esc(s.title)}: ${plain(s.text)}`))}<h2>No que eu ajudo</h2>${ul(services.map((s) => `${esc(s.title)}: ${plain(s.text)}`))}${contact}`,
    graph: [
      website,
      person,
      page('WebPage', '/', {
        about: { '@id': personId },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: SQUARE,
          width: 1200,
          height: 1200,
        },
      }),
    ],
  },
  {
    path: '/trabalhos',
    body: `<h1>Trabalhos</h1>${list}`,
    graph: [
      page('CollectionPage', '/trabalhos', {
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: projects.map((p, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: p.name,
            url: abs(`/trabalhos/${p.slug}`),
          })),
        },
      }),
      crumbs(['Início', '/'], ['Trabalhos', '/trabalhos']),
    ],
  },
  {
    path: '/sobre',
    body: `<h1>Oi, eu sou o Vitu</h1><p>${esc(about)}</p><h2>Por onde passei</h2>${ul(timeline.map((t) => `${t.year}: ${esc(t.title)}, ${esc(t.place)}`))}<h2>Com o que eu trabalho</h2><p>${esc(stack.join(', '))}</p>`,
    graph: [
      page('ProfilePage', '/sobre', { mainEntity: person }),
      crumbs(['Início', '/'], ['Sobre', '/sobre']),
    ],
  },
  {
    path: '/contato',
    body: `<h1>Me escreve</h1>${contact}`,
    graph: [
      page('ContactPage', '/contato', { mainEntity: { '@id': personId } }),
      crumbs(['Início', '/'], ['Contato', '/contato']),
    ],
  },
  ...projects.map((p) => {
    const path = `/trabalhos/${p.slug}`;
    return {
      path,
      body: projectBody(p),
      graph: [
        {
          '@type': p.repo ? 'SoftwareSourceCode' : 'CreativeWork',
          '@id': abs(path) + '#projeto',
          name: p.name,
          description: p.tagline,
          url: abs(path),
          image: abs(pageMeta(path).image),
          dateCreated: String(p.year),
          inLanguage: 'pt-BR',
          keywords: p.stack.join(', '),
          ...(p.team
            ? { creator: { '@type': 'Organization', name: p.client } }
            : { creator: { '@id': personId, '@type': 'Person', name: profile.name } }),
          ...(p.repo ? { codeRepository: p.repo } : {}),
        },
        {
          '@type': 'VideoObject',
          '@id': abs(path) + '#video',
          name: `${p.name}: o projeto em vídeo`,
          description: p.tagline,
          thumbnailUrl: abs(`/loops/${p.slug}.webp`),
          contentUrl: abs(`/videos/${p.slug}.mp4`),
          uploadDate: VIDEOS_DATE,
          inLanguage: 'pt-BR',
          creator: { '@id': personId },
        },
        crumbs(['Início', '/'], ['Trabalhos', '/trabalhos'], [p.name, path]),
      ],
    };
  }),
];

// a fonte do texto carrega antes do CSS pedir
const font = readdirSync(join(dist, 'assets')).find((f) =>
  /^inter-tight-latin-wght-normal-.*\.woff2$/.test(f),
);
if (!font)
  throw new Error('prerender: fonte Inter Tight latina não encontrada em dist/assets');

const BLOCK = /<!-- prerender:inicio[\s\S]*?prerender:fim -->/;
if (!BLOCK.test(base)) throw new Error('prerender: marcas não encontradas no index.html');

function render({ path, body, graph, meta = pageMeta(path), index = true }) {
  const url = path && abs(path);
  const image = abs(meta.image);
  const head = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta name="robots" content="${index ? 'index, follow, max-image-preview:large' : 'noindex, follow'}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="eovitu" />',
    '<meta property="og:locale" content="pt_BR" />',
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${esc(meta.title)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    ...(url
      ? [
          `<meta property="og:url" content="${url}" />`,
          `<link rel="canonical" href="${url}" />`,
        ]
      : []),
    `<link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin />`,
    ...(graph
      ? [
          `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`,
        ]
      : []),
  ].join('\n    ');
  return base
    .replace(BLOCK, () => head)
    .replace(
      '<div id="root"></div>',
      () => `<div id="root"><main class="prerender">${nav}${body}</main></div>`,
    );
}

for (const r of routes) {
  const out = join(dist, r.path.slice(1), 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, render(r));
}
// a Vercel serve este arquivo, com status 404, para qualquer endereço que não existe
writeFileSync(
  join(dist, '404.html'),
  render({
    body: '<h1>404</h1><p>Essa página não existe. Nem no cache.</p>',
    meta: notFound,
    index: false,
  }),
);

writeFileSync(
  join(dist, 'sitemap.xml'),
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...routes.map((r) => {
      const image = r.path === '/' ? SQUARE : abs(pageMeta(r.path).image);
      return `  <url><loc>${abs(r.path)}</loc><image:image><image:loc>${image}</image:loc></image:image></url>`;
    }),
    '</urlset>',
    '',
  ].join('\n'),
);

writeFileSync(
  join(dist, 'llms.txt'),
  [
    `# eovitu (${profile.name})`,
    '',
    `> ${pageMeta('/').description}`,
    '',
    about,
    '',
    '## Dados principais',
    '',
    `- Nome: ${profile.name}, também conhecido como eovitu ou Vitu`,
    `- Cargo: ${profile.role} júnior`,
    '- Local: São Paulo, SP, Brasil',
    '- Disponibilidade: aberto a vagas de back-end Java e projetos freelance',
    `- Tecnologias: ${stack.join(', ')}`,
    '',
    '## Experiência e formação',
    '',
    ...timeline.map((t) => `- ${t.year}: ${t.title}. ${t.place}.`),
    '- A Emprega.co é um negócio de impacto social de Paraisópolis, em São Paulo.',
    '',
    '## Projetos',
    '',
    ...projects.map((p) =>
      [
        `- [${p.name}](${abs(`/trabalhos/${p.slug}`)}): ${p.tagline}`,
        `Papel: ${p.role}.`,
        `Tecnologias: ${p.stack.join(', ')}.`,
        p.repo ? `Código: ${p.repo}` : '',
      ]
        .filter(Boolean)
        .join(' '),
    ),
    '',
    '## Páginas',
    '',
    ...['/', '/trabalhos', '/sobre', '/contato'].map(
      (p) => `- [${pageMeta(p).title}](${abs(p)}): ${pageMeta(p).description}`,
    ),
    '',
    '## Contato',
    '',
    `- E-mail: ${profile.email}`,
    ...profile.socials.map((s) => `- ${s.label}: ${s.href}`),
    `- Currículo: ${abs(profile.cv)}`,
    '',
  ].join('\n'),
);
console.log(`prerender: ${routes.length} páginas, 404, sitemap e llms.txt`);
