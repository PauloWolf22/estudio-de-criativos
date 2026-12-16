// Estado do aplicativo e gravação em disco (pasta dados/, pelo servidor local).
import { useState, useEffect } from '../lib/preact-htm.js';
import { carregarImagem } from './motor.js';
import { FOTOS, MODELOS_CASA } from './marca.js';
import { CLIENTE } from '../config.js';
import { contaAtual } from './conta.js';
import { definirIdentidade } from './identidade.js';

export const S = {
  pecas: [], refs: [], fotos: [], trafego: { linhas: [], vinculos: {} }, conselho: { ignorados: {}, backlog: [], pareceres: {} },
  ajustes: { valorHora: '', contador: 0, fontes: [] },
  memoria: { aprovados: [], eventos: [], conselhos: [] }, brand: { extras: [], materiais: [] }, rascunho: null, pronto: false, erro: '',
};
const ouvintes = new Set();
let versao = 0;
export const avisar = () => { versao++; ouvintes.forEach((f) => f()); };
export function useEstado() {
  const [, f] = useState(0), v = versao;
  useEffect(() => { const g = () => f((n) => n + 1); ouvintes.add(g); if (v !== versao) g(); return () => ouvintes.delete(g); }, []);
  return S;
}

// site sem service worker: a página fala direto com o armazenamento (js/nucleo/local.js) e os arquivos
// gravados viram endereços blob: na hora de mostrar (resolver)
let local = null; const mapa = new Map();
export const resolver = (s) => (local && typeof s === 'string' && mapa.get(s)) || s;
async function pedirLocal(url, o, headers) {
  const r = await local.api(new Request(new URL(url, location.href), { method: o.method || 'GET', headers, body: o.body }), url.slice(4).split('/').map(decodeURIComponent));
  if (r.ok && /^api\/arquivos\//.test(url) && o.method === 'PUT') { const src = await r.clone().text(), b = await local.lerArquivo((contaAtual() || {}).id + '/' + decodeURIComponent(src.split('/').pop())); if (b) mapa.set(src, URL.createObjectURL(b)); }
  return r;
}
async function pedir(url, o = {}) {
  let r; const headers = { 'X-Estudio': '1', ...(CLIENTE ? { 'X-Conta': (contaAtual() || {}).id || '' } : {}) };
  try { r = local && url.startsWith('api/') ? await pedirLocal(url, o, headers) : await fetch(url, { ...o, headers }); } catch { throw new Error(CLIENTE ? 'O navegador não conseguiu gravar. Recarregue a página.' : 'O servidor local não respondeu. Confira se a janela do Estúdio continua aberta.'); }
  if (!r.ok) throw new Error(await r.text() || 'Erro ' + r.status);
  return r;
}
async function ligarFonte(nome, src) { const ff = new FontFace(nome, `url("${resolver(src)}")`); document.fonts.add(await ff.load()); }

// situações da primeira versão do estúdio. "Aprovada" sem registro de quem aprovou volta para a fila de aprovação
const ANTIGO = { rascunho: 'criacao', exportada: 'criacao', noar: 'criacao', aprovada: 'aprovacao' };
// no site, quem responde a api/ é o sw.js, que grava tudo no próprio navegador (IndexedDB), separado por conta
async function prepararSW() {
  const sw = navigator.serviceWorker;
  try {
    if (!sw) throw 0;
    await sw.register('sw.js'); await sw.ready;
    if (!sw.controller) await Promise.race([new Promise((r) => sw.addEventListener('controllerchange', r, { once: true })), new Promise((r) => setTimeout(r, 2500))]);
    if (!sw.controller) { if (!sessionStorage.swTentou) { sessionStorage.swTentou = 1; location.reload(); await new Promise(() => {}); } throw 0; }
    delete sessionStorage.swTentou; return;
  } catch { /* sem service worker: segue com o armazenamento na própria página */ }
  if (!window.indexedDB) throw new Error('Este navegador não guarda dados. Abra o link no Chrome ou no Safari.');
  await import('./local.js'); local = globalThis.EstudioLocal;
  for (const [src, b] of await local.arquivosDa((contaAtual() || {}).id)) mapa.set(src, URL.createObjectURL(b));
  const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...d, set(v) { d.set.call(this, resolver(v)); } });
}
export async function iniciar() {
  try {
    if (CLIENTE) await prepararSW();
    const doc = async (n) => (await pedir('api/doc/' + n)).json();
    const [p, r, f, t, c, a, b, me, br] = await Promise.all([pedir('api/pecas').then((x) => x.json()), doc('referencias'), doc('fotos'), doc('trafego'), doc('conselho'), doc('ajustes'), doc('rascunho'), doc('memoria'), doc('brand')]);
    S.memoria = { ...S.memoria, ...me }; S.brand = { ...S.brand, ...br }; for (const x of p) { if (x.status === 'noar') x.noAr = true; x.status = ANTIGO[x.status] || x.status; }
    S.pecas = p.sort((x, y) => (y.criada || 0) - (x.criada || 0)); S.refs = r || []; S.fotos = f || []; S.trafego = { ...S.trafego, ...t }; S.conselho = { ...S.conselho, ...c }; S.ajustes = { ...S.ajustes, ...a }; S.rascunho = b;
    for (const x of S.ajustes.fontes) { try { await ligarFonte(x.nome, x.src); } catch { /* arquivo de fonte removido da pasta */ } }
    definirIdentidade(S.ajustes.marca);
    S.erro = '';
  } catch (e) { S.erro = e.message; }
  S.pronto = true; avisar();
}

const CHAVES = { referencias: 'refs', fotos: 'fotos', trafego: 'trafego', conselho: 'conselho', ajustes: 'ajustes', rascunho: 'rascunho', memoria: 'memoria', brand: 'brand' }, filas = {};
const falhou = (e) => { S.erro = 'Não gravou: ' + e.message; avisar(); };
const limparErro = () => { if (S.erro) { S.erro = ''; avisar(); } };
export function gravar(nome, espera = 350) {
  clearTimeout(filas[nome]);
  filas[nome] = setTimeout(() => pedir('api/doc/' + nome, { method: 'PUT', body: JSON.stringify(S[CHAVES[nome]]) }).then(limparErro, falhou), espera);
  avisar();
}
export async function gravarPeca(p) {
  p.alterada = Date.now(); const i = S.pecas.findIndex((x) => x.id === p.id); if (i < 0) S.pecas.unshift(p); else S.pecas[i] = p; avisar();
  try { await pedir('api/pecas/' + p.id, { method: 'PUT', body: JSON.stringify(p) }); limparErro(); } catch (e) { falhou(e); }
}
export async function apagarPecas(ps) {
  for (const p of ps) await pedir('api/pecas/' + p.id, { method: 'DELETE' });
  const ids = new Set(ps.map((p) => p.id)); S.pecas = S.pecas.filter((x) => !ids.has(x.id)); avisar();
}
export async function restaurarPecas(ps) {
  for (const p of ps) await pedir('api/restaurar/' + p.id, { method: 'POST' });
  for (const p of ps) p.status = ANTIGO[p.status] || p.status; S.pecas = [...ps, ...S.pecas].sort((x, y) => y.criada - x.criada); avisar();
}
export const lerLixeira = () => pedir('api/lixeira').then((r) => r.json());

// ---------- versões: o conteúdo fica num arquivo só de escrita única; a peça guarda o índice
const marcaDe = (t) => { let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const cacheV = new Map();
export async function lerVersao(id, n) { const k = id + '/' + n; if (!cacheV.has(k)) cacheV.set(k, pedir(`api/versoes/${id}/${n}`).then((r) => r.json()).catch((e) => { cacheV.delete(k); throw e; })); return JSON.parse(JSON.stringify(await cacheV.get(k))); }
// conteúdo igual ao da última versão não gera outra: só ganha a marca (enviada, aprovada)
// o conteúdo é fotografado na hora do pedido e as gravações da mesma peça entram em fila: editar rápido não embaralha
const filaV = new Map();
export function criarVersao(p, o) { const t = JSON.stringify(p.paginas), antes = filaV.get(p.id) || Promise.resolve(), v = antes.catch(() => {}).then(() => versionar(p, t, o)); filaV.set(p.id, v); v.finally(() => { if (filaV.get(p.id) === v) filaV.delete(p.id); }).catch(() => {}); return v; }
async function versionar(p, t, { tipo, quem = '', nota = '' }) {
  p.versoes = p.versoes || []; const h = marcaDe(t), u = p.versoes[p.versoes.length - 1], m = { tipo, quem, em: Date.now(), nota };
  if (u && u.h === h) { if (tipo !== 'edicao' && !u.marcas.some((x) => x.tipo === tipo)) u.marcas.push(m); return u.n; }
  let n = (u ? u.n : 0) + 1; for (;;) { try { await pedir(`api/versoes/${p.id}/${n}`, { method: 'PUT', body: `${JSON.stringify({ n, tipo, em: m.em, quem }).slice(0, -1)},"paginas":${t}}` }); break; } catch (e) { if (!/ja existe/.test(e.message)) throw e; n++; } }
  p.versoes.push({ n, h, tipo, em: m.em, quem, nota, marcas: [m] }); return n;
}
// peça feita antes das versões existirem ganha o primeiro registro do jeito que está
export const garantirOriginal = (p) => (p.versoes && p.versoes.length) || filaV.has(p.id) ? filaV.get(p.id) || Promise.resolve() : criarVersao(p, { tipo: p.tempos && p.tempos.edicao ? 'registro' : 'original' });
export const mudouDesdeVersao = (p) => { const u = (p.versoes || [])[p.versoes ? p.versoes.length - 1 : 0]; return !u || u.h !== marcaDe(JSON.stringify(p.paginas)); };

export function novoCodigo() {
  const maior = Math.max(S.ajustes.contador || 0, ...S.pecas.map((p) => +(p.codigo || '').slice(4) || 0)); S.ajustes.contador = maior + 1; gravar('ajustes');
  return (CLIENTE ? 'PEC-' : 'TTY-') + String(S.ajustes.contador).padStart(4, '0');
}
export const peca = (id) => S.pecas.find((p) => p.id === id);
// excluir uma foto tira ela de todas as escolhas, mas as peças que já usam continuam achando
const ocultas = () => new Set(S.ajustes.ocultas || []);
export const todasFotos = () => { const o = ocultas(); return [...S.fotos, ...FOTOS].filter((f) => !o.has(f.id)); };
export const foto = (id) => S.fotos.find((f) => f.id === id) || FOTOS.find((f) => f.id === id);
export const fotosExcluidas = () => [...S.fotos, ...FOTOS].filter((f) => ocultas().has(f.id));
export function excluirFotos(ids) {
  S.ajustes.ocultas = [...new Set([...(S.ajustes.ocultas || []), ...ids])];
  if (S.rascunho) { if (S.rascunho.fotos) S.rascunho.fotos = S.rascunho.fotos.filter((x) => !ids.includes(x)); gravar("rascunho"); }
  gravar("ajustes");
}
export function voltarFotos(ids) { S.ajustes.ocultas = (S.ajustes.ocultas || []).filter((x) => !ids.includes(x)); gravar("ajustes"); }
// põe outra foto da biblioteca numa camada, mantendo tamanho, lugar e ordem
export function vestirFoto(c, f) { c.src = f.src; c.foto = f.id; if (c.papel === 'foto') c.nome = 'Foto'; c.rosto = f.rosto || undefined; c.pessoa = f.rosto && f.tipo !== 'grupo' ? f.nome : undefined; c.zoom = 1; c.espelhar = undefined; c.fx = 0.5; c.fy = f.rosto ? Math.max(0, Math.min(1, f.rosto[0] * 0.55)) : 0.5; }
export const todasRefs = () => [...S.refs, ...MODELOS_CASA];

// imagem grande demais é reduzida antes de gravar; PNG com transparência continua PNG
export async function enviarImagem(arq, max = 2400) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(arq.type)) throw new Error(`"${arq.name}" não é PNG, JPG ou WebP.`);
  const url = URL.createObjectURL(arq), im = await carregarImagem(url); if (!im) throw new Error(`"${arq.name}" não abriu como imagem.`);
  let w = im.naturalWidth, h = im.naturalHeight, corpo = arq, nome = arq.name || 'imagem.png'; const k = Math.min(1, max / Math.max(w, h));
  if (k < 1 || arq.size > 2.5e6) {
    const c = document.createElement('canvas'); c.width = w = Math.round(w * k); c.height = h = Math.round(h * k);
    const x = c.getContext('2d'), png = arq.type !== 'image/jpeg'; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h);
    corpo = await new Promise((r) => c.toBlob(r, png ? 'image/png' : 'image/jpeg', 0.92)); nome = nome.replace(/\.\w+$/, png ? '.png' : '.jpg');
  }
  const src = await (await pedir('api/arquivos/' + encodeURIComponent(nome), { method: 'PUT', body: corpo })).text();
  URL.revokeObjectURL(url); return { src, w, h, nome: nome.replace(/\.\w+$/, '') };
}
export async function enviarFonte(arq) {
  const nome = arq.name.replace(/\.\w+$/, '').replace(/[^\p{L}\p{N} -]/gu, ' ').trim(), src = await (await pedir('api/arquivos/' + encodeURIComponent(arq.name), { method: 'PUT', body: arq })).text();
  await ligarFonte(nome, src); S.ajustes.fontes = [...S.ajustes.fontes.filter((f) => f.nome !== nome), { nome, src }]; gravar('ajustes'); return nome;
}
export async function enviarFoto(arq, tipo = 'enviada', extra = {}, gravarJa = true, max = 2400) {
  const r = await enviarImagem(arq, max); let mini = r.src;
  if (Math.max(r.w, r.h) > 720) { const m = await enviarImagem(new File([arq], 'mini_' + (arq.name || 'imagem.jpg'), { type: arq.type }), 560).catch(() => null); if (m) mini = m.src; }
  const f = { id: 'env_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), src: r.src, mini, nome: r.nome, w: r.w, h: r.h, rosto: null, tipo, ...extra };
  S.fotos = [f, ...S.fotos]; if (gravarJa) gravar('fotos'); return f;
}
export const salvarSaida = (pasta, nome, blob) => pedir(`api/saida/${encodeURIComponent(pasta)}/${encodeURIComponent(nome)}`, { method: 'PUT', body: blob });
export const abrirSaida = () => pedir('api/abrirsaida', { method: 'POST' });
export const temClaude = () => pedir('api/claude').then((r) => r.text()).then((t) => t === 'sim', () => false);
export async function pedirParecer(texto, jpeg) {
  const t = new TextEncoder().encode(texto), n = new Uint8Array(4); new DataView(n.buffer).setInt32(0, t.length, true);
  const r = await (await pedir('api/parecer', { method: 'POST', body: new Blob([n, t, jpeg]) })).text(), a = r.indexOf('{'), b = r.lastIndexOf('}');
  if (a < 0) throw new Error('O Claude respondeu sem o formato combinado. Tente de novo.');
  return JSON.parse(r.slice(a, b + 1));
}
