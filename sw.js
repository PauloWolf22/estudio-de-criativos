// Estúdio no site (modo cliente): faz o papel do servidor local. Atende api/ e arquivos/ gravando tudo no
// IndexedDB deste navegador, separado por conta. Mesmas rotas e respostas do servidor/Servidor.cs.
const LOJAS = ['docs', 'pecas', 'lixeira', 'versoes', 'arquivos'];
let banco;
const db = () => banco || (banco = new Promise((ok, erro) => {
  const r = indexedDB.open('estudio', 1);
  r.onupgradeneeded = () => { for (const n of LOJAS) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); };
  r.onsuccess = () => ok(r.result); r.onerror = () => { banco = null; erro(r.error); };
}));
const op = async (loja, modo, f) => { const d = await db(); return new Promise((ok, erro) => { const t = d.transaction(loja, modo), q = f(t.objectStore(loja)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => erro(t.error); }); };
const ler = (l, k) => op(l, 'readonly', (s) => s.get(k));
const por = (l, k, v) => op(l, 'readwrite', (s) => s.put(v, k));
const tirar = (l, k) => op(l, 'readwrite', (s) => s.delete(k));
const listar = (l, pre) => op(l, 'readonly', (s) => s.getAll(IDBKeyRange.bound(pre, pre + '￿')));

const txt = (st, t) => new Response(t, { status: st, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
const json = (t) => new Response(typeof t === 'string' ? t : JSON.stringify(t), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const TIPOS = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2' };
const idOk = (id) => /^[\w-]{3,60}$/.test(id);

async function api(req, partes) {
  const conta = req.headers.get('X-Conta') || '';
  if (!/^[a-z0-9-]{1,40}$/.test(conta)) return txt(401, 'Entre de novo na sua conta.');
  const [rota, id = '', n] = partes, m = req.method, k = conta + '/';
  if (rota === 'pecas') {
    if (m === 'GET') return json(await listar('pecas', k));
    if (!idOk(id)) return txt(400, 'id');
    if (m === 'PUT') { await por('pecas', k + id, await req.json()); return txt(200, 'ok'); }
    if (m === 'DELETE') { const v = await ler('pecas', k + id); if (v) { await por('lixeira', k + id, { apagada: new Date().toISOString().slice(0, 19), peca: v }); await tirar('pecas', k + id); } return txt(200, 'ok'); }
  }
  if (rota === 'lixeira' && m === 'GET') return json(await listar('lixeira', k));
  if (rota === 'restaurar' && m === 'POST' && idOk(id)) { const v = await ler('lixeira', k + id); if (v && !(await ler('pecas', k + id))) { await por('pecas', k + id, v.peca); await tirar('lixeira', k + id); } return txt(200, 'ok'); }
  if (rota === 'versoes' && idOk(id) && /^\d{1,5}$/.test(n || '')) {
    const kv = k + id + '/' + n;
    if (m === 'GET') { const v = await ler('versoes', kv); return v ? json(v) : txt(404, 'Versao nao encontrada'); }
    if (m === 'PUT') { if (await ler('versoes', kv)) return txt(409, 'Esta versao ja existe e nao pode ser trocada'); await por('versoes', kv, await req.text()); return txt(200, 'ok'); }
  }
  if (rota === 'doc' && /^[a-z]{3,30}$/.test(id)) {
    if (m === 'GET') return json((await ler('docs', k + id)) ?? 'null');
    if (m === 'PUT') { await por('docs', k + id, await req.text()); return txt(200, 'ok'); }
  }
  if (rota === 'arquivos' && m === 'PUT' && id) {
    const nome = id.replace(/[^\p{L}\p{N}._ -]/gu, '_'), ext = (nome.match(/\.\w+$/) || [''])[0].toLowerCase();
    if (!TIPOS[ext]) return txt(415, 'Formato nao aceito');
    const final = nome.slice(0, -ext.length).slice(0, 60) + '_' + Date.now().toString(36) + ext;
    await por('arquivos', k + final, new Blob([await req.arrayBuffer()], { type: TIPOS[ext] }));
    return txt(200, 'arquivos/' + conta + '/' + encodeURIComponent(final));
  }
  if (rota === 'claude') return txt(200, 'nao');
  if (rota === 'parecer') return txt(501, 'O parecer dos conselheiros só funciona no estúdio instalado no computador.');
  if (rota === 'saida' || rota === 'abrirsaida') return txt(501, 'No site, use Baixar para salvar os arquivos.');
  return txt(404, 'Rota');
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), base = new URL(self.registration.scope).pathname;
  if (u.origin !== location.origin || !u.pathname.startsWith(base)) return;
  const rel = u.pathname.slice(base.length).split('/').map(decodeURIComponent);
  if (rel[0] === 'api') e.respondWith(api(e.request, rel.slice(1)).catch((er) => txt(500, 'Não gravou no navegador: ' + (er && er.message || er))));
  else if (rel[0] === 'arquivos' && rel.length === 3) e.respondWith(ler('arquivos', rel[1] + '/' + rel[2]).then((b) => b ? new Response(b, { headers: { 'Content-Type': b.type, 'Cache-Control': 'no-store' } }) : txt(404, 'Arquivo não encontrado'), () => txt(500, 'Arquivo indisponível')));
});
