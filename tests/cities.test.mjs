import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCity, suggestCities } from '../lib/cities.js';

test('same city in any case or spacing becomes one name', () => {
  for (const input of ['thane', 'Thane', 'THANE', '  thane  ']) assert.equal(normalizeCity(input), 'Thane');
  assert.equal(normalizeCity('navi  mumbai'), 'Navi Mumbai');
  assert.equal(normalizeCity('pimpri chinchwad'), 'Pimpri-Chinchwad');
});

test('old names map to the current one', () => {
  assert.equal(normalizeCity('bombay'), 'Mumbai');
  assert.equal(normalizeCity('Bangalore'), 'Bengaluru');
  assert.equal(normalizeCity('gurgaon'), 'Gurugram');
});

test('unknown places are title-cased, empty stays empty', () => {
  assert.equal(normalizeCity('shahapur'), 'Shahapur');
  assert.equal(normalizeCity('mahad town'), 'Mahad Town');
  assert.equal(normalizeCity('   '), '');
});

test('suggestions put prefix matches first', () => {
  assert.deepEqual(suggestCities('th', 2), ['Thane', 'Thiruvananthapuram']);
  assert.equal(suggestCities('mum')[0], 'Mumbai');
  assert.equal(suggestCities('bang')[0], 'Bengaluru');
  assert.deepEqual(suggestCities(''), []);
});
