// Tests for lib/genres.js: which genre chips are shown before "more" is pressed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleGenres } from './genres.js';

const ALL = Array.from({ length: 17 }, (_, i) => `G${i + 1}`);

test('a long list shows the first eight until expanded', () => {
  assert.deepEqual(visibleGenres(ALL, '', false), ALL.slice(0, 8));
  assert.deepEqual(visibleGenres(ALL, '', true), ALL);
});

test('the selected genre stays visible even when it is in the hidden part', () => {
  assert.deepEqual(visibleGenres(ALL, 'G15', false), [...ALL.slice(0, 8), 'G15']);
  assert.deepEqual(visibleGenres(ALL, 'G3', false), ALL.slice(0, 8)); // already shown: not repeated
  assert.deepEqual(visibleGenres(ALL, 'nope', false), ALL.slice(0, 8)); // unknown values are ignored
});

test('a list that barely exceeds the limit is shown whole, so "more" never hides just one item', () => {
  assert.deepEqual(visibleGenres(ALL.slice(0, 9), '', false), ALL.slice(0, 9));
  assert.deepEqual(visibleGenres(ALL.slice(0, 5), '', false), ALL.slice(0, 5));
});
