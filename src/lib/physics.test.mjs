import { test } from 'node:test';
import assert from 'node:assert/strict';
import { box, collide, corners, spread, step } from './physics.ts';

const world = (extra = {}) => ({
  bodies: [],
  walls: [],
  left: -5,
  right: 5,
  bottom: -3,
  top: 3,
  ...extra,
});
const overlap = (w) => {
  let worst = 0;
  w.bodies.forEach((a, i) =>
    [...w.bodies.slice(i + 1), ...w.walls].forEach((b) => {
      worst = Math.max(worst, collide(a, b)?.depth ?? 0);
    }),
  );
  return worst;
};

test('two boxes flying at each other bounce apart', () => {
  const a = box(-1, 0, 0.5, 0.7);
  const b = box(1, 0.1, 0.5, 0.7);
  a.vx = 3;
  b.vx = -3;
  const w = world({ bodies: [a, b] });
  let knock = 0;
  for (let i = 0; i < 60; i++) knock = Math.max(knock, step(w, 1 / 120));
  assert.ok(knock > 2);
  assert.ok(a.vx < 0 && b.vx > 0, `${a.vx} ${b.vx}`);
});

test('seven thrown cards never stay on top of each other nor leave the screen', () => {
  const w = world({ walls: [box(0, -2.4, 3, 0.6, true)] });
  const { spots } = spread(w, 7);
  w.bodies = spots.map(([x, y], i) => {
    const b = box(x, y, 0.45, 0.6);
    b.vx = Math.sin(i * 7) * 8;
    b.vy = Math.cos(i * 5) * 8;
    b.va = i - 3;
    return b;
  });
  for (let i = 0; i < 1200; i++) {
    step(w, 1 / 120);
    if (i > 60) assert.ok(overlap(w) < 0.08, `step ${i}: ${overlap(w)}`);
  }
  for (const b of w.bodies)
    for (const [x, y] of corners(b)) assert.ok(Math.abs(x) < 5.05 && Math.abs(y) < 3.05);
});

test('with gravity the pile comes to rest', () => {
  const w = world({ walls: [box(0, -2.4, 3, 0.6, true)] });
  w.bodies = spread(w, 7).spots.map(([x, y]) => box(x, y, 0.45, 0.6));
  for (let i = 0; i < 1800; i++) {
    for (const b of w.bodies) {
      b.vy -= 9 / 120;
      b.vx *= 0.996;
      b.va *= 0.99;
    }
    step(w, 1 / 120, 0.3);
  }
  assert.ok(overlap(w) < 0.08);
  for (const b of w.bodies) assert.ok(Math.hypot(b.vx, b.vy) < 0.4, `${b.vx} ${b.vy}`);
});
