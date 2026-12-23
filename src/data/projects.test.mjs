import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { featured, findProject, nextProject, profile, projects } from './projects.ts';
import { notFound, pageMeta, pages } from './pages.ts';

const publicFile = (path) => new URL(`../../public${path}`, import.meta.url);

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('slugs are unique and url-safe', () => {
  const slugs = projects.map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9-]+$/);
});

test('every project has metrics, approach and flow', () => {
  for (const p of projects) {
    assert.ok(p.metrics.length >= 3, p.slug);
    // ou a página conta em texto, ou o vídeo conta e o texto dele vai junto
    if (p.filmText) assert.ok(p.filmText.length >= 1, p.slug);
    else assert.ok(p.challenge && p.flowTitle && p.approach.length >= 1, p.slug);
    if (!p.filmText) assert.ok(p.flow.length >= 3, p.slug);
  }
  assert.ok(featured.length >= 3);
});

test('project colors are unique and readable under black text', () => {
  assert.equal(new Set(projects.map((p) => p.color)).size, projects.length);
  for (const p of projects) {
    assert.match(p.color, /^#[0-9A-F]{6}$/i);
    assert.ok(contrast(p.color, '#0b0b0b') >= 7, `${p.slug} ${p.color}`);
  }
});

test('files referenced by the data exist in public/', () => {
  assert.ok(existsSync(publicFile(profile.cv)), profile.cv);
  for (const p of projects) {
    assert.ok(existsSync(publicFile(pageMeta(`/trabalhos/${p.slug}`).image)), p.slug);
    assert.ok(existsSync(publicFile(`/videos/${p.slug}.mp4`)), p.slug);
    for (const ext of ['mp4', 'webp'])
      assert.ok(existsSync(publicFile(`/loops/${p.slug}.${ext}`)), p.slug);
  }
});

test('titles and descriptions fit search results and do not repeat', () => {
  const all = [...Object.keys(pages), ...projects.map((p) => `/trabalhos/${p.slug}`)].map(
    pageMeta,
  );
  assert.equal(new Set(all.map((m) => m.title)).size, all.length);
  assert.equal(new Set(all.map((m) => m.description)).size, all.length);
  for (const m of all) {
    assert.ok(m.title.length <= 65, `${m.title} (${m.title.length})`);
    assert.ok(m.description.length <= 180, `${m.description} (${m.description.length})`);
  }
  assert.equal(pageMeta('/nope'), notFound);
});

test('nextProject wraps around and findProject misses cleanly', () => {
  assert.equal(nextProject(projects.at(-1).slug).slug, projects[0].slug);
  assert.equal(findProject('nope'), undefined);
});
