// Gera public/og/*.jpg, as imagens que aparecem quando alguém compartilha um link.
// Usa a arte do loop de cada projeto (public/loops) e o boneco do site.
//
// O Playwright não é dependência do projeto. Antes de rodar:
//   npm i --no-save playwright-core && npx playwright-core install chromium
// Rodar: npm run og
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { projects } from '../src/data/projects.ts';

const file = (path) => new URL(`../${path}`, import.meta.url);
const data = (path, type) =>
  `data:${type};base64,${readFileSync(file(path)).toString('base64')}`;
const font = data(
  'node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2',
  'font/woff2',
);

const limb = (d) =>
  `<path d="${d}" stroke="#0b0b0b" stroke-width="13"/><path d="${d}" stroke="#ededeb" stroke-width="6"/>`;
const mascot = `<svg class="boneco" viewBox="0 -8 120 158" fill="none" stroke-linecap="round" stroke-linejoin="round">
  ${['M46 122v20h-8', 'M74 122v20h8', 'M23 92 10 104', 'M97 92l16-16'].map(limb).join('')}
  <rect x="22" y="32" width="76" height="94" rx="32" fill="#ededeb" stroke="#0b0b0b" stroke-width="4"/>
  <ellipse cx="42" cy="70" rx="6" ry="9" fill="#0b0b0b"/><ellipse cx="72" cy="70" rx="6" ry="9" fill="#0b0b0b"/>
  <path d="M51 85q6 5 12 0" stroke="#0b0b0b" stroke-width="3"/></svg>`;

const page = (body) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url(${font}); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; position: relative; background: #0b0b0b; color: #ededeb; font-family: Inter; }
.arte { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sombra { position: absolute; inset: 0; background: linear-gradient(0deg, #0b0b0b 12%, #0b0b0bcc 48%, #0b0b0b00 88%); }
.texto { position: absolute; left: 60px; right: 300px; bottom: 54px; }
h1 { font-size: 118px; font-weight: 700; letter-spacing: -0.06em; line-height: 0.92; }
p { margin-top: 22px; font-size: 34px; font-weight: 500; letter-spacing: -0.02em; line-height: 1.2; text-wrap: balance; }
.site { position: absolute; left: 60px; top: 48px; padding: 10px 20px 12px; border-radius: 99px; background: #0b0b0b; font-size: 26px; font-weight: 600; letter-spacing: -0.02em; }
.boneco { position: absolute; right: 64px; bottom: 44px; width: 190px; }
.card { position: absolute; width: 150px; height: 196px; padding: 14px; border-radius: 12px; color: #0b0b0b; display: flex; align-items: flex-start; font-size: 21px; font-weight: 700; letter-spacing: -0.05em; line-height: 0.95; }
.quadrada { width: 1200px; height: 1200px; position: relative; background: #0b0b0b; }
.quadrada h1 { position: absolute; left: 60px; bottom: 96px; font-size: 520px; line-height: 0.8; }
.quadrada .boneco { right: 330px; bottom: 560px; width: 540px; }
.vitu h1 { font-size: 300px; line-height: 0.8; margin-left: -16px; }
</style>${body}`;

const project = (p) =>
  page(`<img class="arte" src="${data(`public/loops/${p.slug}.webp`, 'image/webp')}"><div class="sombra"></div>
<span class="site">eovitu.com.br</span>
<div class="texto"><h1 style="color:${p.color}">${p.name.replace('-', '\u2011')}</h1><p>${p.tagline}</p></div>${mascot}`);

/** Posição e giro dos cards da home, um por projeto. */
const spots = [
  [410, 44, -7],
  [558, 28, 6],
  [706, 50, -5],
  [854, 26, 7],
  [690, 262, -12],
  [856, 254, 5],
  [1022, 250, -8],
  [1004, 40, -4],
  [262, 46, 5],
];
const home = page(`<div class="vitu">
${projects.map((p, i) => `<div class="card" style="left:${spots[i][0]}px;top:${spots[i][1]}px;rotate:${spots[i][2]}deg;background:${p.color}">${p.name.replace('-', '\u2011')}</div>`).join('')}
<span class="site">eovitu.com.br</span>
<div class="texto"><h1>VITU</h1><p>Desenvolvedor back-end Java em São Paulo</p></div></div>${mascot}`);

/** Miniatura quadrada, para a busca do Google não cortar o nome ao meio. */
const square = page(
  `<style>body { height: 1200px; }</style><div class="quadrada">${mascot}<h1>VITU</h1></div>`,
);

mkdirSync(file('public/og'), { recursive: true });
const browser = await chromium.launch({ channel: 'chromium' });
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const shots = [
  ['home', home],
  ['home-quadrada', square],
  ...projects.map((p) => [p.slug, project(p)]),
];
for (const [name, html] of shots) {
  await tab.setViewportSize({ width: 1200, height: name === 'home-quadrada' ? 1200 : 630 });
  await tab.setContent(html);
  await tab.evaluate(() => document.fonts.ready);
  const { pathname } = file(`public/og/${name}.jpg`);
  await tab.screenshot({
    path: decodeURIComponent(pathname).replace(/^\/([A-Z]:)/i, '$1'),
    type: 'jpeg',
    quality: 86,
  });
}
await browser.close();
console.log(`og: ${shots.length} imagens`);
