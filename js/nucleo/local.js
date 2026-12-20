// Armazenamento do site (modo cliente), no IndexedDB deste navegador, separado por conta. Mesmas rotas e respostas do
// servidor/Servidor.cs. A página carrega este arquivo e chama EstudioLocal.api no lugar do fetch (ver dados.js).
(() => {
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
      // guarda os bytes, não um Blob: o Safari do iPhone e o navegador de dentro do WhatsApp recusam Blob no IndexedDB
      await por('arquivos', k + final, { t: TIPOS[ext], d: await req.arrayBuffer() });
      return txt(200, 'arquivos/' + conta + '/' + encodeURIComponent(final));
    }
    if (rota === 'claude') return txt(200, 'nao');
    if (rota === 'parecer') return txt(501, 'O parecer dos conselheiros só funciona no estúdio instalado no computador.');
    if (rota === 'saida' || rota === 'abrirsaida') return txt(501, 'No site, use Baixar para salvar os arquivos.');
    return txt(404, 'Rota');
  }
  const blobDe = (v) => (v instanceof Blob ? v : v && v.d ? new Blob([v.d], { type: v.t }) : null);
  const lerArquivo = async (chave) => blobDe(await ler('arquivos', chave));
  // todos os arquivos de uma conta, como [caminho usado nas peças, Blob]
  const arquivosDa = async (conta) => { const d = await db(), r = IDBKeyRange.bound(conta + '/', conta + '/￿'); return new Promise((ok, erro) => { const t = d.transaction('arquivos'), s = t.objectStore('arquivos'), ks = s.getAllKeys(r), vs = s.getAll(r); t.oncomplete = () => ok(ks.result.map((k, i) => ['arquivos/' + conta + '/' + encodeURIComponent(k.slice(conta.length + 1)), blobDe(vs.result[i])]).filter((x) => x[1])); t.onerror = () => erro(t.error); }); };
  // base da conta Tutory (pacote.js): entra uma vez por pacote publicado, sem apagar nem trocar o que já foi feito aqui
  const importar = async (conta, base) => {
    const k = conta + '/'; if ((await ler('docs', k + '__base')) === String(base.criado)) return false;
    for (const p of base.pecas || []) if (!(await ler('pecas', k + p.id)) && !(await ler('lixeira', k + p.id))) await por('pecas', k + p.id, p);
    for (const [v, t] of Object.entries(base.versoes || {})) if (!(await ler('versoes', k + v))) await por('versoes', k + v, t);
    for (const [n, val] of Object.entries(base.docs || {})) {
      if (val == null) continue;
      const t = await ler('docs', k + n); let a = null; try { a = t ? JSON.parse(t) : null; } catch { /* doc estragado: troca pela base */ }
      let novo = val;
      if (Array.isArray(a) && Array.isArray(val)) { const ids = new Set(a.map((x) => x && x.id)); novo = [...a, ...val.filter((x) => x && !ids.has(x.id))]; }
      else if (a && typeof a === 'object' && typeof val === 'object') { novo = { ...val, ...a }; if ('contador' in val) novo.contador = Math.max(+a.contador || 0, +val.contador || 0); }
      await por('docs', k + n, JSON.stringify(novo));
    }
    await por('docs', k + '__base', String(base.criado)); return true;
  };
  // chaves de uma conta numa loja (a nuvem usa para saber o que ainda não subiu)
  const chaves = async (l, conta) => { const d = await db(); return new Promise((ok, erro) => { const t = d.transaction(l), q = t.objectStore(l).getAllKeys(IDBKeyRange.bound(conta + '/', conta + '/\uffff')); t.oncomplete = () => ok(q.result); t.onerror = () => erro(t.error); }); };
  globalThis.EstudioLocal = { api, lerArquivo, arquivosDa, txt, importar, ler, por, tirar, chaves };
})();
