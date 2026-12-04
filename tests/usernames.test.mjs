import { test } from 'node:test';
import assert from 'node:assert/strict';
import { USERNAME_RE, looksLikeTaken } from '../lib/usernames.js';

test('username format', () => {
  for (const ok of ['abc', 'saif_rides', 'A1_b2']) assert.ok(USERNAME_RE.test(ok), ok);
  for (const bad of ['ab', 'has space', 'dash-name', 'x'.repeat(31)]) assert.ok(!USERNAME_RE.test(bad), bad);
});

test('duplicate-username errors are recognised', () => {
  assert.ok(looksLikeTaken({ code: '23505', message: '' }));
  assert.ok(looksLikeTaken({ message: 'Database error saving new user' }));
  assert.ok(looksLikeTaken({ message: 'Database error updating user' }));
  assert.ok(!looksLikeTaken({ message: 'Invalid login credentials' }));
});
