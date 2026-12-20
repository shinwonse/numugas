import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const worker = readFileSync(
  new URL('../public/sw.js', import.meta.url),
  'utf8',
);
const origin = 'https://example.test';

function setup(fetch, stored = new Map()) {
  const listeners = new Map();
  runInNewContext(worker, {
    self: {
      location: { origin },
      addEventListener: (type, listener) => listeners.set(type, listener),
    },
    fetch,
    URL,
    Response,
    caches: {
      match: async (key) => stored.get(key.url ?? key),
      open: async () => ({
        put: async (request, response) => stored.set(request.url, response),
      }),
    },
  });

  return async (path, options = {}) => {
    let response;
    const pending = [];
    listeners.get('fetch')({
      request: {
        url: new URL(path, origin).href,
        method: 'GET',
        mode: 'navigate',
        headers: new Headers(),
        ...options,
      },
      respondWith(promise) {
        response = promise;
      },
      waitUntil(promise) {
        pending.push(promise);
      },
    });
    const result = await response;
    await Promise.all(pending);
    return result;
  };
}

test('팀 전용 화면, API, RSC와 외부 요청은 가로채지 않는다', async () => {
  const request = setup(assert.fail);
  for (const path of [
    '/team/unlock',
    '/lineup',
    '/ledger',
    '/admin',
    '/fields',
    '/api/players',
    '/players?_rsc=abc',
    'https://other.test/',
  ]) {
    assert.equal(await request(path), undefined, path);
  }
  assert.equal(
    await request('/', { headers: new Headers({ RSC: '1' }) }),
    undefined,
  );
  assert.equal(await request('/', { method: 'POST' }), undefined);
});

test('페이지는 최신 응답을 반환하고 복제본을 오프라인용으로 저장한다', async () => {
  const stored = new Map();
  const request = setup(async () => new Response('new'), stored);
  const response = await request('/stats');
  assert.equal(await response.text(), 'new');
  assert.equal(await stored.get(origin + '/stats').text(), 'new');
});

test('정적 파일은 캐시를 우선하고 오프라인에서는 저장된 페이지, 홈 순서로 찾는다', async () => {
  const stored = new Map([
    [origin + '/fonts/a.woff2', new Response('font')],
    [origin + '/stats', new Response('stats')],
    ['/', new Response('home')],
  ]);
  const request = setup(async () => {
    throw new Error('offline');
  }, stored);
  assert.equal(await (await request('/fonts/a.woff2')).text(), 'font');
  assert.equal(await (await request('/stats')).text(), 'stats');
  assert.equal(await (await request('/about')).text(), 'home');
  stored.clear();
  assert.equal((await request('/players')).status, 503);
});
