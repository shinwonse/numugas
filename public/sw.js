// v3: 팀 메뉴가 비밀번호로 막히면서, 저장해 둔 팀 페이지(라인업·장부 등)를 정리한다
const CACHE_NAME = 'numugas-v3';
const STATIC_ASSETS = ['/', '/players', '/stats', '/about'];
// 팀 비밀번호로 막힌 경로 (src/lib/team-session.ts의 TEAM_PATHS와 맞춘다).
// 장부 같은 내용이 기기에 남지 않도록, 그리고 잠금 화면으로의 이동을 그대로 따르도록 건드리지 않는다
const TEAM_PATHS = ['/team', '/lineup', '/fields', '/ledger', '/admin'];

function isTeamPath(pathname) {
  return TEAM_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
      ),
    ),
  );
  self.clients.claim();
});

/** 파일명에 해시가 붙어 내용이 바뀌지 않는 정적 파일 */
function isImmutableAsset(url) {
  return url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/fonts/');
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (isTeamPath(url.pathname)) return;
  // Next.js 화면 데이터(RSC) 요청은 브라우저/라우터 캐시에 맡긴다
  if (url.searchParams.has('_rsc') || request.headers.get('RSC')) return;

  // 정적 파일: 캐시 우선
  if (isImmutableAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response.ok) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return response;
          }),
      ),
    );
    return;
  }

  // 페이지 이동: 네트워크 우선, 오프라인이면 저장해 둔 페이지(없으면 홈)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached ?? caches.match('/'))
            .then((cached) => cached ?? new Response('Offline', { status: 503 })),
        ),
    );
  }
});
