import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findProject, nextProject, projects } from './projects.ts';

test('slugs are unique and url-safe', () => {
  const slugs = projects.map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9-]+$/);
});

test('every project has metrics and approach', () => {
  for (const p of projects) {
    assert.ok(p.metrics.length >= 3, p.slug);
    assert.ok(p.approach.length >= 1, p.slug);
    assert.match(p.color, /^#[0-9A-F]{6}$/i);
  }
});

test('nextProject wraps around and findProject misses cleanly', () => {
  assert.equal(nextProject(projects.at(-1).slug).slug, projects[0].slug);
  assert.equal(findProject('nope'), undefined);
});
