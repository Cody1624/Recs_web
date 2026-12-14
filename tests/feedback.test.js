import test from 'node:test';
import assert from 'node:assert/strict';
import { sentiment, tone } from '../src/mobile/feedback.js';
test('recommend uses all three choices and rounds once', () => {
  assert.deepEqual(sentiment({ 1: 116, 2: 22, 3: 4 }), {
    total: 142,
    counts: [116, 22, 4],
    percent: 82,
  });
  assert.equal(sentiment({ 1: 7, 2: 1, 3: 2 }).percent, 70);
});
test('zero votes and zero recommendations have different meanings', () => {
  assert.equal(sentiment({}).percent, null);
  assert.equal(sentiment({ 3: 5 }).percent, 0);
});

test('recommendation and rating color boundaries', () => {
  assert.deepEqual([null, 0, 49, 50, 74, 75, 100].map(tone), [
    'neutral', 'negative', 'negative', 'mixed', 'mixed', 'positive', 'positive',
  ]);
});
