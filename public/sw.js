/*
 * Service worker do Bulha: deixa o app funcionando sem internet.
 *  - Páginas: rede primeiro; sem conexão, usa a última versão salva.
 *  - Arquivos do build (/assets, com hash no nome), imagens, fontes e os modelos da anatomia 3D
 *    (/anatomia/vN, versionados): cache primeiro.
 *  - APIs (Firebase, Google Drive) nunca passam pelo cache.
 */
const VERSION = 'estudo-pr-v1';
/** resumo salvo pelo app para o lembrete diário (não é apagado ao trocar de versão) */
const LEMBRETE = 'estudo-pr-lembrete';
const SHELL = ['/'];
/** versões antigas dos modelos da anatomia: saem do cache quando este service worker assume */
const OBSOLETOS = ['/anatomia/v1/'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== LEMBRETE).map(k => caches.delete(k))))
      .then(() => caches.open(VERSION))
      .then(c => c.keys().then(reqs => Promise.all(reqs.filter(r => OBSOLETOS.some(p => new URL(r.url).pathname.startsWith(p))).map(r => c.delete(r)))))
      .then(() => self.clients.claim()),
  );
});

const cacheable = url =>
  (url.origin === self.location.origin &&
    (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/img/') || url.pathname.startsWith('/anatomia/') || url.pathname.startsWith('/pessoas/'))) ||
  url.hostname === 'fonts.googleapis.com' ||
  url.hostname === 'fonts.gstatic.com';

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put('/', copy));
          return res;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }

  if (!cacheable(url)) return;
  event.respondWith(
    caches.match(req).then(
      hit =>
        hit ||
        fetch(req).then(res => {
          if (res.ok || res.type === 'opaque') {
            const copy = res.clone();
            caches.open(VERSION).then(c => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});

/* ---------- lembrete diário (Periodic Background Sync, app instalado no Android) ---------- */
const doisDig = n => String(n).padStart(2, '0');
const hojeLocal = d => `${d.getFullYear()}-${doisDig(d.getMonth() + 1)}-${doisDig(d.getDate())}`;

async function lembrar() {
  const c = await caches.open(LEMBRETE);
  const r = await c.match('/__lembrete.json');
  if (!r) return;
  const d = await r.json();
  const agora = new Date();
  const hoje = hojeLocal(agora);
  if (!d.ativo || agora.getHours() < d.hora || d.estudouEm === hoje || d.avisouEm === hoje) return;
  const corpo = d.revisoes > 0
    ? `${d.revisoes} ${d.revisoes === 1 ? 'revisão vencida' : 'revisões vencidas'} e o Caso do Dia esperando por você.`
    : 'O Caso do Dia de hoje está esperando por você.';
  await self.registration.showNotification('Hora de estudar', {
    body: corpo,
    icon: '/icones/icone-192.png',
    badge: '/icones/icone-192.png',
    tag: 'lembrete-estudo',
    data: { url: d.revisoes > 0 ? '/#/revisao' : '/#/caso-do-dia' },
  });
  await c.put('/__lembrete.json', new Response(JSON.stringify({ ...d, avisouEm: hoje }), { headers: { 'Content-Type': 'application/json' } }));
}

self.addEventListener('periodicsync', event => {
  if (event.tag === 'lembrete-estudo') event.waitUntil(lembrar());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(lista => {
      const aberto = lista.find(c => new URL(c.url).origin === self.location.origin);
      if (aberto) return aberto.focus().then(c => c && c.navigate(url));
      return self.clients.openWindow(url);
    }),
  );
});
