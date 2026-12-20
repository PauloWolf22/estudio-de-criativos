// Nuvem (Supabase): login de verdade e cópia de cada estúdio, para abrir igual em qualquer aparelho e rede.
// Sem biblioteca: conversa direto com as rotas do Supabase (auth, rest e storage).
// Como funciona: o IndexedDB do navegador (local.js) continua sendo onde o estúdio trabalha, rápido e sem internet.
// Toda gravação entra numa fila que sobe para a nuvem; de tempos em tempos (e ao voltar para a aba) o aparelho
// busca o que mudou desde a última vez. Peça apagada vira registro vazio, para os outros aparelhos saberem.
import { NUVEM_URL, NUVEM_CHAVE } from '../nuvem-config.js';
import { BETA } from '../config.js';
import './recomeco.js'; // antes de ler a sessão

export const ligada = () => !!(NUVEM_URL && NUVEM_CHAVE);
export const DOMINIO = 'estudio-tutory.app';

// ---------- sessão
const SK = 'nuvemSessao';
const lerSessao = () => { try { return JSON.parse(localStorage[SK] || 'null'); } catch { return null; } };
let sessao = lerSessao();
const guardar = (s) => { sessao = s; try { if (s) localStorage[SK] = JSON.stringify(s); else delete localStorage[SK]; } catch { /* sem armazenamento */ } };
export const temSessao = () => !!(sessao && sessao.refresh && !sessao.morta);
// login vale para mostrar o estúdio: a sessão que venceu agora continua aberta nesta página (com o aviso "Entre de novo");
// ao abrir de novo, pede o login
let morreuAgora = false;
export const temLogin = () => !!(sessao && sessao.refresh && (!sessao.morta || morreuAgora));

async function auth(tipo, corpo) {
  const r = await fetch(`${NUVEM_URL}/auth/v1/token?grant_type=${tipo}`, { method: 'POST', headers: { apikey: NUVEM_CHAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error_description || j.msg || j.message || 'Erro ' + r.status); e.status = r.status; throw e; }
  return { access: j.access_token, refresh: j.refresh_token, expira: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user && j.user.id };
}
export async function entrarNuvem(email, senha) { const s = await auth('password', { email, password: senha }); guardar(s); return s; }
export function sairNuvem() {
  const s = sessao; guardar(null);
  if (s) fetch(`${NUVEM_URL}/auth/v1/logout${BETA ? '?scope=local' : ''}`, { method: 'POST', keepalive: true, headers: { apikey: NUVEM_CHAVE, Authorization: 'Bearer ' + s.access } }).catch(() => {});
}
let renovando = null;
async function token() {
  // outra aba pode ter renovado a sessão (o código de renovação só vale uma vez): usa a mais nova
  const s2 = lerSessao(); if (s2 && s2.refresh && (!sessao || (s2.access !== sessao.access && s2.expira > sessao.expira))) sessao = s2;
  if (!temSessao()) throw Object.assign(new Error('Entre de novo na sua conta.'), { sessao: true });
  if (Date.now() < sessao.expira - 120000) return sessao.access;
  renovando = renovando || auth('refresh_token', { refresh_token: sessao.refresh })
    .then((s) => { guardar(s); return s; }, (e) => { if (e.status >= 400 && e.status < 500) { morreuAgora = true; guardar({ ...sessao, morta: true }); e.sessao = true; } throw e; })
    .finally(() => { renovando = null; });
  return (await renovando).access;
}
async function rest(cam, o = {}, renovado) {
  const r = await fetch(NUVEM_URL + cam, { ...o, headers: { apikey: NUVEM_CHAVE, Authorization: 'Bearer ' + (await token()), ...(o.headers || {}) } });
  // 401 com sessão ainda válida no relógio daqui (relógio do aparelho adiantado/atrasado): renova e tenta uma vez
  if (r.status === 401 && !renovado && temSessao()) { sessao.expira = 0; return rest(cam, o, true); }
  if (!r.ok) {
    const t = await r.text().catch(() => ''); const e = new Error(t || 'Erro ' + r.status); e.status = r.status;
    if (r.status === 401) { e.sessao = true; }
    throw e;
  }
  return r;
}
// perfis que este login enxerga: o próprio (e todos, se for administrador)
export const perfis = async () => {
  try { return await (await rest('/rest/v1/perfis?select=id,conta,nome,admin,horas,expira&order=conta')).json(); }
  catch (e) { if (e.status !== 400) throw e; return (await rest('/rest/v1/perfis?select=id,conta,nome,admin&order=conta')).json(); } // banco ainda sem o acesso por tempo
};
// acesso por tempo: liga o relógio na primeira entrada e devolve a hora em que acaba, já no relógio deste aparelho
export async function prazo() {
  const j = await (await rest('/rest/v1/rpc/prazo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json();
  return j && j.expira ? Date.now() + (Date.parse(j.expira) - Date.parse(j.agora)) : 0;
}
export const uid = () => sessao && sessao.uid;

// ---------- arquivos (imagens e fontes enviadas). O nome vai em base64url: o Storage não aceita acento nem %
const b64 = (t) => { let s = ''; for (const b of new TextEncoder().encode(t)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const caminho = (conta, nome) => `${conta}/${b64(nome)}`;
// 'arquivos/<conta>/<nome codificado>' (o endereço usado nas peças) -> [conta, nome]
export const partesDe = (src) => { const m = /^arquivos\/([a-z0-9-]{1,40})\/([^/?#]+)$/.exec(src || ''); return m ? [m[1], decodeURIComponent(m[2])] : null; };
const baixando = new Map();
// desce um arquivo da nuvem, guarda no aparelho e devolve o Blob
export function baixar(src) {
  const p = partesDe(src); if (!p || !ligada()) return Promise.reject(new Error('fora da nuvem'));
  if (!baixando.has(src)) {
    const v = (async () => {
      for (let i = 0; ; i++) {
        try {
          const r = await rest('/storage/v1/object/authenticated/arquivos/' + caminho(p[0], p[1])), b = await r.blob();
          if (L) await L.por('arquivos', p[0] + '/' + p[1], { t: b.type || r.headers.get('Content-Type') || '', d: await b.arrayBuffer() }).catch(() => {});
          return b;
        } catch (e) { if (i >= 2 || e.status === 400 || e.status === 404 || e.sessao) throw e; await espera(800 * (i + 1)); }
      }
    })();
    baixando.set(src, v); v.catch(() => baixando.delete(src));
  }
  return baixando.get(src);
}
async function subirArquivo(conta, nome) {
  const b = await L.lerArquivo(conta + '/' + nome); if (!b) return;
  await rest('/storage/v1/object/arquivos/' + caminho(conta, nome), { method: 'POST', headers: { 'Content-Type': b.type || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' }, body: b });
}
async function arquivosNaNuvem(conta) {
  const nomes = new Set();
  for (let off = 0; ; off += 1000) {
    const l = await (await rest('/storage/v1/object/list/arquivos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix: conta + '/', limit: 1000, offset: off }) })).json();
    for (const x of l) if (x && x.name) nomes.add(x.name);
    if (l.length < 1000) break;
  }
  return nomes;
}

// ---------- sincronização
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const LOJA = { peca: 'pecas', lixeira: 'lixeira', versao: 'versoes', doc: 'docs' };
const TEXTO = { versao: 1, doc: 1 }; // estes ficam como texto JSON no IndexedDB
const DOC = /^[a-z]{3,30}$/;
// mesma ordem de chaves sempre (o banco reordena as chaves dos objetos ao guardar)
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, c) => ((o[c] = x[c]), o), {}) : x));
let L = null, conta = '', aoMudar = () => {}, aoEstado = () => {};
let enviando = false, recebendo = null, prox = 0, relogio = 0, ultimoErro = '';

const filaK = () => 'nuvemFila:' + conta;
const lerFila = () => { try { return JSON.parse(localStorage[filaK()] || '{}'); } catch { return {}; } };
const gravarFila = (f) => { try { localStorage[filaK()] = JSON.stringify(f); } catch { /* sem armazenamento: fica só na memória desta aba */ } };
const pendentes = () => Object.keys(lerFila()).length;
export const pendente = (tipo, chave) => !!lerFila()[tipo + '|' + chave];
function enfileirar(itens) {
  if (!itens.length || BETA) return; const f = lerFila(); for (const i of itens) f[i] = (f[i] || 0) + 1; gravarFila(f);
  estado(); clearTimeout(prox); prox = setTimeout(enviar, 1200);
}
// cada gravação feita pela página (rota da api local) vira um item da fila
export function marcar(url, metodo, resposta) {
  if (!conta || !ligada()) return;
  const [rota, id, n] = url.slice(4).split('/').map(decodeURIComponent), m = metodo.toUpperCase(), it = [];
  if (rota === 'pecas' && id && m === 'PUT') it.push('peca|' + id);
  else if (rota === 'pecas' && id && m === 'DELETE') it.push('peca|' + id, 'lixeira|' + id);
  else if (rota === 'restaurar' && id) it.push('peca|' + id, 'lixeira|' + id);
  else if (rota === 'versoes' && id && n && m === 'PUT') it.push('versao|' + id + '/' + n);
  else if (rota === 'doc' && DOC.test(id || '') && m === 'PUT') it.push('doc|' + id);
  else if (rota === 'arquivos' && m === 'PUT' && resposta) { const p = partesDe(resposta); if (p) it.push('arq|' + p[1]); }
  enfileirar(it);
}
async function lerLocal(tipo, chave) {
  const v = await L.ler(LOJA[tipo], conta + '/' + chave);
  if (v == null) return null; if (!TEXTO[tipo]) return v;
  try { return JSON.parse(v); } catch { return null; }
}
const gravarLocal = (tipo, chave, valor) => (valor == null ? L.tirar(LOJA[tipo], conta + '/' + chave) : L.por(LOJA[tipo], conta + '/' + chave, TEXTO[tipo] ? JSON.stringify(valor) : valor));
// separa em lotes de até ~1 MB
function lotes(regs) { const r = []; let a = [], t = 0; for (const x of regs) { const n = JSON.stringify(x).length; if (a.length && t + n > 1e6) { r.push(a); a = []; t = 0; } a.push(x); t += n; } if (a.length) r.push(a); return r; }
// recusa definitiva do servidor (dado inválido, grande demais): não adianta tentar de novo
const recusado = (e) => e && !e.sessao && [400, 404, 409, 413, 415, 422].includes(e.status);
const descartados = [];

async function enviar() {
  if (enviando || !conta || BETA) return; clearTimeout(prox);
  const f = lerFila(), itens = Object.keys(f).slice(0, 150); if (!itens.length) { estado(); return; }
  enviando = true; estado();
  try {
    const regs = [], vers = [];
    const fora = (it, e) => { descartados.push(it); console.warn('Nuvem: o servidor recusou', it, e.status, e.message); };
    for (const it of itens) {
      const i = it.indexOf('|'), t = it.slice(0, i), c = it.slice(i + 1);
      if (t === 'arq') { try { await subirArquivo(conta, c); } catch (e) { if (recusado(e)) fora(it, e); else throw e; } }
      else if (LOJA[t]) { const v = await lerLocal(t, c); if (t === 'versao') { if (v != null) vers.push({ conta, tipo: t, chave: c, valor: v }); } else regs.push({ conta, tipo: t, chave: c, valor: v }); }
    }
    const subir = (l, prefer) => rest('/rest/v1/registros?on_conflict=conta,tipo,chave', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: prefer + ',return=minimal' }, body: JSON.stringify(l) });
    // lote recusado: manda um por um, para um registro ruim não travar a fila inteira
    const subirLote = async (l, prefer) => { try { await subir(l, prefer); } catch (e) { if (!recusado(e)) throw e; if (l.length === 1) { fora(l[0].tipo + '|' + l[0].chave, e); return; } for (const x of l) await subirLote([x], prefer); } };
    for (const l of lotes(regs)) await subirLote(l, 'resolution=merge-duplicates');
    for (const l of lotes(vers)) await subirLote(l, 'resolution=ignore-duplicates'); // versão nunca muda: se já existe, fica a que está
    // tira da fila só o que não mudou de novo enquanto subia
    const g = lerFila(); for (const it of itens) if (g[it] === f[it]) delete g[it]; gravarFila(g);
    ultimoErro = '';
  } catch (e) {
    ultimoErro = e.sessao ? 'sessao' : navigator.onLine === false || e instanceof TypeError ? 'offline' : 'erro';
    if (ultimoErro === 'erro') console.warn('Nuvem: não subiu', e.message);
    enviando = false; estado(); if (ultimoErro !== 'sessao') prox = setTimeout(enviar, 15000); return;
  }
  enviando = false; estado();
  if (pendentes()) prox = setTimeout(enviar, 30);
}

// traz o que mudou na nuvem desde a última vez (a primeira vez traz tudo e sobe o que só existe aqui)
function receber() { if (!recebendo) recebendo = buscar().finally(() => { recebendo = null; }); return recebendo; }
async function buscar() {
  if (!conta) return; const ck = 'nuvemCursor:' + conta, cur = localStorage[ck] || '', primeira = !cur;
  // volta 10 s para não perder gravação que terminou fora de ordem (o Safari não lê mais de 3 casas nos segundos)
  const ms = cur ? Date.parse(cur.replace(/(\.\d{3})\d+/, '$1').replace(' ', 'T')) : NaN, desde = cur ? (isNaN(ms) ? cur : new Date(ms - 10000).toISOString()) : '';
  let max = cur; const vistos = new Set(), lixVivos = new Set(), mud = [];
  try {
    for (let off = 0; ; off += 500) {
      const l = await (await rest(`/rest/v1/registros?select=tipo,chave,valor,alterado&conta=eq.${conta}${desde ? '&alterado=gt.' + encodeURIComponent(desde) : ''}&order=alterado.asc,chave.asc&limit=500&offset=${off}`)).json();
      for (const x of l) { vistos.add(x.tipo + '|' + x.chave); if (x.tipo === 'lixeira' && x.valor != null) lixVivos.add(x.chave); if (!max || x.alterado > max) max = x.alterado; if (await aplicar(x, primeira)) mud.push(x); }
      if (l.length < 500) break;
    }
    if (primeira) mud.push(...(await subirOQueFalta(vistos, lixVivos)));
    localStorage[ck] = max || "1970-01-01T00:00:00+00:00"; // nuvem vazia: as próximas buscas já não são a primeira
    if (ultimoErro !== 'sessao') ultimoErro = '';
  } catch (e) {
    ultimoErro = e.sessao ? 'sessao' : navigator.onLine === false || e instanceof TypeError ? 'offline' : 'erro';
    if (ultimoErro === 'erro') console.warn('Nuvem: não desceu', e.message);
  }
  if (mud.length) aoMudar(mud);
  estado();
}
async function aplicar(x, primeira) {
  if (!LOJA[x.tipo]) return false;
  const it = x.tipo + '|' + x.chave;
  const aqui = await lerLocal(x.tipo, x.chave);
  if (canon(aqui) === canon(x.valor)) return false;
  if (lerFila()[it]) return false; // há mudança daqui esperando para subir: a daqui vale (conferido logo antes de gravar)
  let v = x.valor;
  // primeira vez neste aparelho: listas (fotos, referências...) juntam o daqui com o da nuvem em vez de trocar.
  // Não vale para a conta com base (pacote): lá a lista daqui veio da base, e juntar traria de volta o que foi apagado
  if (primeira && x.tipo === 'doc' && Array.isArray(aqui) && Array.isArray(v) && !(await L.ler('docs', conta + '/__base'))) {
    const ids = new Set(v.map((y) => y && y.id)), extra = aqui.filter((y) => y && y.id && !ids.has(y.id));
    if (extra.length) { v = [...v, ...extra]; enfileirar([it]); }
  }
  await gravarLocal(x.tipo, x.chave, v);
  x.valor = v; return true;
}
async function subirOQueFalta(vistos, lixVivos) {
  const it = [], tiradas = [];
  for (const [tipo, loja] of Object.entries(LOJA)) {
    for (const k of await L.chaves(loja, conta)) {
      const c = k.slice(conta.length + 1); if (tipo === 'doc' && !DOC.test(c)) continue; if (vistos.has(tipo + '|' + c)) continue;
      // peça que outro aparelho mandou para a lixeira e voltou aqui pela base: some daqui em vez de reaparecer lá
      if (tipo === 'peca' && lixVivos.has(c) && !vistos.has('peca|' + c)) { await L.tirar('pecas', k); tiradas.push({ tipo: 'peca', chave: c, valor: null }); continue; }
      it.push(tipo + '|' + c);
    }
  }
  try {
    const la = await arquivosNaNuvem(conta);
    for (const k of await L.chaves('arquivos', conta)) { const nome = k.slice(conta.length + 1); if (!la.has(b64(nome))) it.push('arq|' + nome); }
  } catch (e) { if (e.sessao || e instanceof TypeError) throw e; console.warn('Nuvem: não listou os arquivos', e.message); }
  enfileirar(it); return tiradas;
}

function estado() {
  const n = pendentes();
  aoEstado({ estado: ultimoErro === 'sessao' ? 'sessao' : ultimoErro === 'offline' ? 'offline' : ultimoErro === 'erro' ? 'erro' : enviando || n ? 'enviando' : 'ok', pendentes: n });
}
// liga a conta que está aberta. A primeira busca espera no máximo alguns segundos para a tela não travar sem internet
export async function ligar(o) {
  L = o.local; conta = o.conta; aoMudar = o.aoMudar || aoMudar; aoEstado = o.aoEstado || aoEstado;
  await Promise.race([receber(), espera(o.paciencia || 12000)]);
}
// depois que o estúdio abriu: sobe o que ficou na fila e fica de olho nas mudanças
export function comecar() {
  if (!conta || relogio) return;
  enviar();
  const ciclo = () => { if (document.visibilityState === 'visible' && navigator.onLine !== false && ultimoErro !== 'sessao') { receber(); if (pendentes() && !enviando) enviar(); } };
  relogio = setInterval(ciclo, 5000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ciclo(); else if (pendentes()) enviar(); });
  addEventListener('online', () => { ultimoErro = ''; ciclo(); });
  addEventListener('focus', ciclo);
}
export const agora = () => Promise.all([enviar(), receber()]);
// sobe tudo o que está na fila (antes de sair da conta ou trocar de estúdio), esperando no máximo alguns segundos
export async function esvaziar(ms = 5000) {
  if (!conta || !temSessao()) return; const fim = Date.now() + ms;
  while (pendentes() && Date.now() < fim && ultimoErro !== 'sessao' && ultimoErro !== 'offline') { if (!enviando) await enviar(); else await espera(150); if (ultimoErro === 'erro') break; }
}
export const recusados = () => [...descartados];
// só para o administrador: os acessos por tempo, com a hora do fim já no relógio deste aparelho
export async function acessos() {
  const j = await (await rest('/rest/v1/rpc/acessos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json(), dif = Date.now() - Date.parse(j.agora);
  return j.lista.map((a) => ({ ...a, fim: a.expira ? Date.parse(a.expira) + dif : 0 }));
}
// senha nova e tempo novo; o servidor recusa senha já usada naquele login
export async function reabrirAcesso(alvo, senha, tempo) {
  try { await rest('/rest/v1/rpc/reabrir_acesso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ alvo, senha, tempo }) }); }
  catch (e) { let m = ''; try { m = JSON.parse(e.message).message; } catch { /* não veio do banco */ } if (m) throw new Error(m); throw e; }
}
// função "ia" da nuvem (logos e imagens). O erro que ela explica chega em português; sem a função instalada, o servidor responde 404
export async function funcao(corpo) {
  try { return await rest('/functions/v1/ia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }); }
  catch (e) { const falha = (t) => Object.assign(new Error(t), { status: e.status, sessao: e.sessao }); if (e.status === 404) throw falha('As criações com IA ainda não foram ligadas neste site. Fale com a Tutory.'); if (e instanceof TypeError) throw falha(navigator.onLine === false ? 'Sem internet. Confira a conexão e tente de novo.' : 'A nuvem não respondeu. Tente de novo em instantes.'); let m = ''; try { m = JSON.parse(e.message).erro; } catch { /* não veio da função */ } throw falha(m || (e.sessao ? 'Entre de novo na sua conta.' : 'A nuvem não respondeu. Tente de novo em instantes.')); }
}
