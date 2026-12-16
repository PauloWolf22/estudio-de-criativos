// Estúdio no site (modo cliente): faz o papel do servidor local. Atende api/ e arquivos/ com o armazenamento de
// js/nucleo/local.js, que grava tudo no IndexedDB deste navegador, separado por conta.
importScripts('js/nucleo/local.js');
const { api, lerArquivo, txt } = self.EstudioLocal;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), base = new URL(self.registration.scope).pathname;
  if (u.origin !== location.origin || !u.pathname.startsWith(base)) return;
  const rel = u.pathname.slice(base.length).split('/').map(decodeURIComponent);
  if (rel[0] === 'api') e.respondWith(api(e.request, rel.slice(1)).catch((er) => txt(500, 'Não gravou no navegador: ' + (er && er.message || er))));
  else if (rel[0] === 'arquivos' && rel.length === 3) e.respondWith(lerArquivo(rel[1] + '/' + rel[2]).then((b) => b ? new Response(b, { headers: { 'Content-Type': b.type, 'Cache-Control': 'no-store' } }) : txt(404, 'Arquivo não encontrado'), () => txt(500, 'Arquivo indisponível')));
});
