// Junta cada filme com a base e gera a trilha. Uso: node montar.mjs [filme...]
import { readFileSync, writeFileSync, readdirSync, mkdirSync, cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const pedidos = process.argv.slice(2); const todos = readdirSync('filmes').map((f) => f.replace('.html', ''));
for (const nome of pedidos.length ? pedidos : todos) {
  const src = readFileSync(`filmes/${nome}.html`, 'utf8'); const dur = src.match(/finish\(([\d.]+)\)/)[1];
  const [, L, A] = src.match(/<!-- (\d+)x(\d+) -->/) ?? [0, 1920, 1080], midia = src.match(/<!--midia-->([\s\S]*?)<!--\/midia-->/)?.[1] ?? '';
  const estilo = src.match(/<style>[\s\S]*?<\/style>/)[0], roteiro = src.match(/<script[^>]*>[\s\S]*<\/script>/)[0], corpo = src.replace(estilo, '').replace(roteiro, '').replace(midia, '');
  const dir = `build/${nome}`; mkdirSync(dir, { recursive: true }); cpSync('assets', `${dir}/assets`, { recursive: true }); cpSync('lib', `${dir}/lib`, { recursive: true });
  cpSync('../node_modules/gsap/dist/gsap.min.js', `${dir}/lib/gsap.min.js`); writeFileSync(`${dir}/lib/falas.js`, readFileSync('lib/falas.mjs', 'utf8').replace('export ', ''));
  execFileSync('node', ['lib/som.mjs', nome, `${dir}/assets/trilha.wav`], { stdio: 'inherit' });
  writeFileSync(`${dir}/index.html`, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${nome}</title><link rel="stylesheet" href="lib/film.css">${estilo}</head><body><div id="root" data-composition-id="main" data-start="0" data-duration="${dur}" data-width="${L}" data-height="${A}">${midia}<div class="clip" id="filme" data-start="0" data-duration="${dur}" data-track-index="0" style="position:absolute;inset:0">${corpo}<canvas id="dots"></canvas></div><audio id="trilha" src="assets/trilha.wav" data-start="0" data-duration="${dur}" data-track-index="1" data-volume="1"></audio></div><script src="lib/gsap.min.js"></script><script src="lib/film.js"></script>${roteiro}</body></html>`);
}
