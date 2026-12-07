// Escreve blender/og.json, a lista de imagens de preview que o blender/og.py renderiza.
// Rodar: node --experimental-strip-types scripts/og-data.mjs
import { writeFileSync } from 'node:fs';
import { projects } from '../src/data/projects.ts';

const items = [
  { slug: 'home', name: 'Vitu', color: '#0B0B0B', ink: '#EDEDEB', face: '#EDEDEB', tagline: 'Desenvolvedor back-end em São Paulo. Java, Spring Boot, PostgreSQL e React Native.' },
  ...projects.map(({ slug, name, color, ink, tagline }) => ({ slug, name, color, ink, tagline })),
];
writeFileSync(new URL('../blender/og.json', import.meta.url), JSON.stringify(items, null, 2));
console.log(`og.json: ${items.length} imagens`);
