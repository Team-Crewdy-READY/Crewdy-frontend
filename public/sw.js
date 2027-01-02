// 인터넷이 끊겨도 앱의 틀이 열리게 한다 (Crewdy-docs#184, D-087).
// 화면 파일(index.html, /assets, 아이콘)만 저장한다. /api 응답은 읽지도 저장하지도 않는다.
// index.html은 늘 서버에 먼저 묻는다. 그래서 새 버전을 배포하면 다음에 열 때 바로 바뀐다.
const CACHE = 'screen-v1'
const INDEX = '/index.html'
const WAIT_MS = 4_000

/** 화면이 아닌 주소. 서버로 그대로 보낸다 */
const isServer = (path) => /^\/(api|swagger-ui|v3)(\/|\.|$)/.test(path)
const isFile = (path) => /^\/(assets|icons)\//.test(path) || path === '/manifest.json' || path === '/favicon.ico'

/** 새 index.html과 거기서 바로 쓰는 파일을 모두 받은 뒤에만 바꾼다. 도중에 끊기면 앞의 버전이 그대로 남는다 */
async function saveIndex(response) {
  if (!response.ok || !response.headers.get('Content-Type')?.includes('text/html')) return
  const cache = await caches.open(CACHE)
  const html = await response.clone().text()
  const before = await (await cache.match(INDEX))?.text()
  if (html === before) return
  const files = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(([, file]) => file))]
  await cache.addAll(files)
  await cache.put(INDEX, response)
  // 앞 버전의 파일을 지운다. 필요하면 서버에서 다시 받는다
  const kept = new Set(files)
  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url)
    if (pathname.startsWith('/assets/') && !kept.has(pathname)) await cache.delete(request)
  }
}

async function openScreen(event) {
  const fromServer = fetch(event.request)
  // 화면을 먼저 보내고 저장은 뒤에서 한다
  event.waitUntil(fromServer.then((response) => saveIndex(response.clone())).catch(() => {}))
  const saved = await caches.match(INDEX, { cacheName: CACHE })
  if (!saved) return fromServer
  const late = new Promise((done) => setTimeout(done, WAIT_MS, saved))
  return Promise.race([fromServer, late]).catch(() => saved)
}

async function openFile(event) {
  const { pathname } = new URL(event.request.url)
  const saved = await caches.match(event.request, { cacheName: CACHE })
  // 이름에 해시가 있는 파일은 내용이 바뀌지 않는다
  if (saved && pathname.startsWith('/assets/')) return saved
  try {
    const response = await fetch(event.request)
    // 없는 파일에 index.html을 주는 서버도 있다
    if (response.status === 200 && !response.headers.get('Content-Type')?.includes('text/html')) {
      const copy = response.clone()
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {}))
    }
    return response
  } catch (error) {
    if (saved) return saved
    throw error
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(fetch(INDEX, { cache: 'no-store' }).then(saveIndex))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { method, mode, url } = event.request
  const { origin, pathname } = new URL(url)
  if (method !== 'GET' || origin !== self.location.origin || isServer(pathname)) return
  if (mode === 'navigate') event.respondWith(openScreen(event))
  else if (isFile(pathname)) event.respondWith(openFile(event))
})
