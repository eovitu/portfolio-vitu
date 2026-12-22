import { test } from 'node:test';
import assert from 'node:assert/strict';
import { award, balance, buy, getSave, items, parseSave, wear } from './xp.ts';

test('a reason only pays once and buying spends the balance', () => {
  award('a', 25);
  award('a', 25);
  assert.equal(balance(getSave()), 25);
  assert.equal(buy('coroa'), false);
  assert.equal(buy('bone'), true);
  assert.equal(buy('bone'), false);
  assert.equal(balance(getSave()), 5);
  assert.equal(getSave().worn.cabeca, 'bone');
});

test('wearing swaps inside the same slot and toggles off', () => {
  award('b', 30);
  buy('festa');
  assert.equal(getSave().worn.cabeca, 'festa');
  wear('bone');
  assert.equal(getSave().worn.cabeca, 'bone');
  wear('bone');
  assert.equal(getSave().worn.cabeca, undefined);
  wear('coroa');
  assert.equal(getSave().worn.cabeca, undefined);
});

test('a broken or edited save is cleaned', () => {
  assert.equal(parseSave('nope').total, 0);
  assert.equal(parseSave(null).total, 0);
  const s = parseSave(
    JSON.stringify({
      seen: [],
      total: 50,
      owned: ['bone', 'x'],
      worn: { cabeca: 'coroa' },
    }),
  );
  assert.deepEqual(s.owned, ['bone']);
  assert.deepEqual(s.worn, {});
});

test('item ids are unique', () => {
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
});
