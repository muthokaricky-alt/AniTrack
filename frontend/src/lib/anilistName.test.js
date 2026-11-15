// Tests for lib/anilistName.js: usernames, @names and pasted profile links.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanAniListName } from './anilistName.js';

test('plain names and @names', () => {
  assert.equal(cleanAniListName('kyalo'), 'kyalo');
  assert.equal(cleanAniListName('  @kyalo  '), 'kyalo');
});

test('profile links, with or without extras', () => {
  for (const link of ['https://anilist.co/user/kyalo', 'https://anilist.co/user/kyalo/', 'http://www.anilist.co/user/kyalo/animelist', 'anilist.co/user/Kyalo?x=1']) {
    assert.equal(cleanAniListName(link).toLowerCase(), 'kyalo', link);
  }
});

test('nothing breaks on odd input', () => {
  assert.equal(cleanAniListName(''), '');
  assert.equal(cleanAniListName(null), '');
  assert.equal(cleanAniListName(undefined), '');
  assert.equal(cleanAniListName('has space'), 'has space'); // left for the server to reject
});
