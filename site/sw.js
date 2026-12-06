// Service worker padrão dos sites da família (Boatos, Regeneração, Painel Brasil, Radar da Banca).
// Fonte única: ~/Documents/familia/sw.js (copiado por sync.sh). A Prontidão usa o próprio pwa/sw.js.
// Páginas e JSON: rede primeiro (o conteúdo muda ao longo do dia); sem internet, a última cópia guardada.
// Demais arquivos do próprio site (css, js, imagens, fontes): cache primeiro, atualizando em segundo plano.
// Troque VERSAO para descartar todo o cache antigo de uma vez.
const VERSAO = "1";
const CACHE = "site-" + VERSAO;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", ev => {
  ev.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("site-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", ev => {
  const req = ev.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                       // terceiros: o navegador cuida
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/audio/")) return;
  if (req.headers.has("range")) return;

  const fresco = req.mode === "navigate" || url.pathname.endsWith(".json");
  if (fresco) {
    ev.respondWith(fetch(req).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(hit => hit || (req.mode === "navigate" ? caches.match("/", { ignoreSearch: true }) : undefined))
      .then(hit => hit || Response.error())));
    return;
  }
  ev.respondWith(caches.match(req).then(hit => {
    const rede = fetch(req).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return r;
    }).catch(() => hit || Response.error());
    return hit || rede;
  }));
});
