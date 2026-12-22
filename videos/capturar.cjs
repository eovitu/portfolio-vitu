// Grava o site em 1080x1920, quadro a quadro, com o relógio da página parado entre um e outro.
// Uso: node videos/capturar.cjs <cena> <pasta-de-saida>   (precisa do site em :4317 e do playwright-core)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { spawn } = require('node:child_process');
const [, , cena, saida] = process.argv;
const FPS = 30;
const url = 'http://localhost:4317/';
(async () => {
  const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  const tudo = ['bone', 'pixel', 'camisa', 'coroa', 'capa', 'gravidade'];
  const save = { seen: [], total: 900, owned: cena === 'gravidade' ? tudo : [], worn: {} };
  await p.addInitScript((s) => localStorage.setItem('vitu:xp', JSON.stringify(s)), save);
  await p.clock.install();
  await p.goto(url);
  const css = cena === 'loja' ? '.shop{width:100vw!important}.hud__hint{display:none}' : '.dock,.buddy,.hud,.pill,.cursor{display:none!important}';
  await p.addStyleTag({ content: css });
  // animações de CSS também andam no passo do relógio falso
  const passo = async (ms) => {
    await p.clock.runFor(ms);
    await p.evaluate((d) => {
      for (const a of document.getAnimations()) {
        if (a.playState === 'finished') continue;
        a.pause();
        const fim = a.effect.getComputedTiming().endTime;
        const t = Number(a.currentTime ?? 0) + d;
        if (t >= fim) a.finish(); else a.currentTime = t;
      }
    }, ms);
  };
  for (let i = 0; i < 60; i++) { await passo(150); if (i < 20) await new Promise((r) => setTimeout(r, 60)); }
  let quadros, faz = async () => {};
  if (cena === 'hero') {
    quadros = 4 * FPS;
    // pega um cartão, gira e arremessa; depois outro
    const acha = async (x0, y0) => { for (let y = y0; y < 640; y += 26) for (let x = x0; x < 520; x += 26) { await p.mouse.move(x, y); await p.clock.runFor(17); if (await p.evaluate(() => document.querySelector('.hero').classList.contains('is-card'))) return [x + 14, y + 14]; } };
    let g;
    faz = async (i) => {
      const k = i % 38;
      if (k === 0) { g = await acha(i % 76 ? 260 : 20, i % 76 ? 200 : 130); if (g) { await p.mouse.move(...g); await p.mouse.down(); } }
      else if (g && k < 14) await p.mouse.move(g[0] + (270 - g[0]) * 0.4 * (k / 14), g[1] + 10 * k);
      else if (g && k < 20) await p.mouse.move(g[0] < 270 ? g[0] + (k - 13) * 70 : g[0] - (k - 13) * 70, g[1] + 140 - (k - 13) * 40);
      else if (k === 20) { await p.mouse.up(); await p.mouse.move(530, 950); }
    };
  } else if (cena === 'gravidade') {
    quadros = Math.round(3.4 * FPS);
    faz = async (i) => {
      if (i !== 8) return;
      await p.evaluate(() => { document.querySelector('.hud__xp').click(); [...document.querySelectorAll('.shop__item')].find((n) => n.textContent.includes('Gravidade')).click(); document.querySelector('.shop__close').click(); });
    };
  } else if (cena === 'loja') {
    quadros = 5 * FPS;
    await p.evaluate(() => document.querySelector('.hud__xp').click());
    for (let i = 0; i < 12; i++) await passo(100);
    const ordem = ['Boné', 'Óculos pixel', 'Camisa do pebolim', 'Coroa', 'Capa'];
    faz = async (i) => {
      const n = ordem[(i - 10) / 24];
      if (!n) return;
      const alvo = p.locator('.shop__item', { hasText: n }).first();
      const r = await alvo.boundingBox();
      await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
      await alvo.evaluate((el) => el.click());
    };
  } else {
    quadros = Math.round(4.4 * FPS);
    const topo = await p.evaluate(() => { const r = document.querySelector('.rail'); return r.getBoundingClientRect().top + scrollY; });
    const curso = 960 * 0.45 * 4;
    const vai = (y) => p.evaluate((v) => scrollTo(0, v), y);
    await vai(topo + 1);
    for (let i = 0; i < 12; i++) await passo(100);
    faz = (i) => vai(topo + 1 + curso * Math.min(1, i / (quadros - 14)));
  }
  const ff = spawn(process.env.HYPERFRAMES_FFMPEG_PATH || 'ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-g', '1', `${saida}/${cena}.mp4`]);
  ff.stderr.pipe(process.stderr);
  for (let i = 0; i < quadros; i++) {
    await faz(i);
    await passo(1000 / FPS);
    const img = await p.screenshot({ type: 'jpeg', quality: 95, animations: 'allow' });
    if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  if (cena === 'loja') {
    const { writeFileSync } = require('node:fs');
    const pecas = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.shop__item')].map((n) => [n.querySelector('span').textContent, n.querySelector('svg').innerHTML])));
    writeFileSync(`${saida}/pecas.json`, JSON.stringify(pecas));
  }
  console.log(cena, quadros, 'quadros');
  await b.close();
})().catch((e) => { console.error(cena, String(e).slice(0, 500)); process.exit(1); });
