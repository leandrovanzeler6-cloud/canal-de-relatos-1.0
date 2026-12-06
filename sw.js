// Service worker simples: rede primeiro (sempre pega a versão nova), cache só como reserva.
const VERSAO = "canal-v4";
const ARQUIVOS = ["./", "index.html", "css/style.css", "js/app.js", "js/admin.js", "js/util.js", "js/locais.js", "js/firebase.js", "js/firebase-config.js", "manifest.webmanifest", "icons/icon-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return; // Firebase e CDN não passam por aqui
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(VERSAO).then(c => c.put(r, copia)); }
      return res;
    }).catch(() => caches.match(r))
  );
});
