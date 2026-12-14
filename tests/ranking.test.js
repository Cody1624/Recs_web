import test from 'node:test';
import assert from 'node:assert/strict';
import { rankPlaces, mapPool, MAKATI } from '../src/mobile/ranking.js';

const place = {
  id: 1,
  name: 'Cafe',
  coords: [14.55, 121.02],
  score: 8.5,
  reviews: 60,
};
test('nearby scopes before slicing, without widening the radius', () => {
  const pool = [place, { ...place, id: 2, coords: [14.65, 121.05] }];
  const close = rankPlaces(pool, [14.55, 121.02]);
  assert.equal(close.nearby, true);
  assert.equal(close.results.length, 1);
  assert.equal(close.results[0].km, 0);
  assert.deepEqual(rankPlaces(pool, [14.8, 121.04]).results, []);
  const edge = [1999, 2001].map((id) => ({
    ...place,
    id,
    coords: [14.55 + id / 111195, 121.02],
  }));
  assert.deepEqual(
    rankPlaces(edge, place.coords, 5000).results.map((r) => r.id),
    [1999],
  );
});
test('protect first screen from sparse ratings and repeated brands', () => {
  const pool = [
    place,
    { ...place, name: 'Other', id: 2, score: 10, reviews: 3 },
    { ...place, id: 3, score: 8.4 },
    { ...place, id: 4, reviews: 1 },
    { ...place, id: 5, name: ' ' },
  ];
  assert.deepEqual(
    rankPlaces(pool, null).results.map((r) => r.id),
    [1, 2, 3],
  );
});
test('legacy metadata matches both ID and name', () => {
  const [result] = mapPool([place], { 1: { name: 'Renamed', slug: 'wrong' } });
  assert.equal(result.slug, undefined);
});

import { rotatePlaces, recordHighlights } from '../src/mobile/ranking.js';
test('a twelve-place pool gives three distinct sets before repeating', () => {
  const rows = Array.from({ length: 12 }, (_, id) => ({ id }));
  let recent = [];
  for (let batch = 0; batch < 3; batch++) {
    const rotated = rotatePlaces(rows, recent);
    assert.equal(rotated[0].id, batch * 4);
    assert.deepEqual(
      rotated.slice(0, 4).filter((r) => recent.includes(r.id)),
      [],
    );
    recent = recordHighlights(rotated, recent);
  }
  assert.equal(rotatePlaces(rows, recent)[0].id, 0);
  assert.equal(rows[0].id, 0);
});
test('small malls keep every choice and change the lead', () => {
  for (const size of [1, 2, 3, 4, 5, 7, 9]) {
    const rows = Array.from({ length: size }, (_, id) => ({ id }));
    const next = rotatePlaces(rows, recordHighlights(rows));
    assert.equal(new Set(next).size, size);
    if (size > 1) assert.notEqual(next[0].id, 0);
  }
});

test('Makati default stops at five kilometres', () => {
  const rows = [4999, 5001].map((id) => ({
    ...place,
    id,
    coords: [MAKATI[0] + id / 111195, MAKATI[1]],
  }));
  assert.deepEqual(
    rankPlaces(rows, MAKATI, 5000).results.map((r) => r.id),
    [4999],
  );
});

test('twelve map results allow twelve distinct sets of four favorites', () => {
  const rows = Array.from({ length: 100 }, (_, id) => ({
    ...place, id, name: 'Place ' + id, brand: 'Brand ' + Math.floor(id / 2),
    cuisines: ['Cuisine ' + Math.floor(id / 6)],
  }));
  const { results, featured } = rankPlaces(rows, place.coords);
  assert.equal(results.length, 12);
  assert.equal(new Set(featured.map(r => r.brand)).size, 48);
  let recent = [];
  for (let i = 0; i < 12; i++) {
    const batch = rotatePlaces(featured, recent).slice(0, 4);
    if (!i) assert.equal(new Set(batch.map(r => r.cuisines[0])).size, 4);
    recent = recordHighlights(batch, recent);
  }
  assert.equal(new Set(recent).size, 48);
});
