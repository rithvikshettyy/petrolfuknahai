import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPFH } from '../lib/pfh.js';

function boot(fetchImpl, saved = null, hash = '') {
  const data = new Map();
  if (saved) data.set('pfh.auth.v1', JSON.stringify(saved));
  const calls = [];
  Object.assign(globalThis, {
    localStorage: { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) },
    location: { origin: 'https://pfh.test', hash, pathname: '/profile/', search: '' },
    history: { replaceState(...args) { calls.push(['history', ...args]); } },
    fetch: async (...args) => { calls.push(args); return fetchImpl(...args); },
  });
  return { api: createPFH(), calls, data };
}
const json = (data, status = 200) => ({ ok: status < 400, status, text: async () => JSON.stringify(data) });

test('login sends credentials to Auth and retains a real session', async () => {
  const { api, calls } = boot(async () => json({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600, user: { id: 'rider' } }));
  await api.login('rider@example.test', 'example-password');
  assert.match(calls[0][0], /\/auth\/v1\/token\?grant_type=password$/);
  assert.deepEqual(JSON.parse(calls[0][1].body), { email: 'rider@example.test', password: 'example-password' });
  assert.equal(calls[0][1].method, 'POST'); assert.ok(calls[0][1].headers.apikey);
  assert.equal(api.session().access_token, 'access'); assert.ok(api.session().expires_at > Date.now() / 1000);
});

test('invalid credentials never create a session', async () => {
  const { api } = boot(async () => json({ msg: 'Invalid login credentials' }, 400));
  await assert.rejects(api.login('rider@example.test', 'wrong'), /Invalid login credentials/);
  assert.equal(api.session(), null);
});

test('network errors are readable rather than an endless loading state', async () => {
  const { api } = boot(async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(api.login('rider@example.test', 'password'), /Could not connect to PFH/);
});

test('expired sessions refresh once for concurrent requests', async () => {
  const { api, calls } = boot(
    async () => json({ access_token: 'new', refresh_token: 'next', expires_in: 3600, user: { id: 'rider' } }),
    { access_token: 'old', refresh_token: 'refresh', expires_at: 1 },
  );
  assert.deepEqual(await Promise.all([api.accessToken(), api.accessToken()]), ['new', 'new']);
  assert.equal(calls.length, 1);
  assert.match(calls[0][0], /grant_type=refresh_token/);
});

test('failed refresh clears an invalid session', async () => {
  const { api } = boot(async () => json({ msg: 'Refresh token expired' }, 400), { access_token: 'old', refresh_token: 'bad', expires_at: 1 });
  await assert.rejects(api.accessToken(), /expired/);
  assert.equal(api.session(), null);
});

test('logout clears local credentials even when remote logout is offline', async () => {
  const { api } = boot(async () => { throw new TypeError('offline'); }, { access_token: 'access', refresh_token: 'refresh', expires_at: Date.now() / 1000 + 3600 });
  await assert.rejects(api.logout(), /Could not connect/);
  assert.equal(api.session(), null);
});

test('callback credentials are verified before keeping them', async () => {
  const { api, calls } = boot(async () => json({ id: 'verified-rider' }), null, '#access_token=callback&refresh_token=refresh&type=recovery');
  assert.equal(await api.consumeCallback(), 'recovery');
  assert.equal(api.session().user.id, 'verified-rider');
  assert.equal(calls[1][1].headers.Authorization, 'Bearer callback');
});

test('invalid callback credentials do not create a session', async () => {
  const { api } = boot(async () => json({ msg: 'Invalid JWT' }, 401), null, '#access_token=invalid&type=signup');
  await assert.rejects(api.consumeCallback(), /Invalid JWT/);
  assert.equal(api.session(), null);
});

test('signup retains all rider metadata and callback location', async () => {
  const { api, calls } = boot(async () => json({ id: 'new-user' }));
  const metadata = { full_name: 'Test Rider', bike_name: 'Test Bike', bike_cc: 155, city: 'Mumbai', username: 'rider', date_of_birth: '2000-01-01' };
  await api.signup('rider@example.test', 'password', metadata);
  assert.deepEqual(JSON.parse(calls[0][1].body).data, metadata);
  assert.match(calls[0][0], /redirect_to=https%3A%2F%2Fpfh.test%2Fprofile%2F/);
  assert.equal(api.session(), null);
});

test('password recovery redirects back to the reset page', async () => {
  const { api, calls } = boot(async () => json({}));
  await api.recover('rider@example.test');
  assert.match(calls[0][0], /\/auth\/v1\/recover\?redirect_to=https%3A%2F%2Fpfh.test%2Freset%2F$/);
});
