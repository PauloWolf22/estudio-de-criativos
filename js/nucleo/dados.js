// Estado do aplicativo e gravação em disco (pasta dados/, pelo servidor local).
import { useState, useEffect } from '../lib/preact-htm.js';
import { carregarImagem } from './motor.js';
import { FOTOS, MODELOS_CASA } from './marca.js';
import { CLIENTE } from '../config.js';
import { contaAtual, marcaPropria, sair } from './conta.js';
import { definirIdentidade } from './identidade.js';
import * as nv from './nuvem.js';

export const S = {
  pecas: [], refs: [], fotos: [], trafego: { linhas: [], vinculos: {} }, conselho: { ignorados: {}, backlog: [], pareceres: {} },
  ajustes: { valorHora: '', contador: 0, fontes: [] },
  memoria: { aprovados: [], eventos: [], conselhos: [] }, brand: { extras: [], materiais: [] }, rascunho: null, logo: null, pronto: false, erro: '', nuvem: null,
};
const ouvintes = new Set();
let versao = 0;
export const avisar = () => { versao++; ouvintes.forEach((f) => f()); };
export function useEstado() {
  const [, f] = useState(0), v = versao;
  useEffect(() => { const g = () => f((n) => n + 1); ouvintes.add(g); if (v !== versao) g(); return () => ouvintes.delete(g); }, []);
  return S;
}

// no site, quem responde a api/ é o armazenamento da própria página (js/nucleo/local.js, IndexedDB por conta), e os
// arquivos gravados viram endereços blob: na hora de mostrar (resolver). Sem service worker: funciona em qualquer navegador.
let local = null; const mapa = new Map();
export const resolver = (s) => (local && typeof s === 'string' && mapa.get(s)) || s;
async function pedirLocal(url, o, headers) {
  const r = await local.api(new Request(new URL(url, location.href), { method: o.method || 'GET', headers, body: o.body }), url.slice(4).split('/').map(decodeURIComponent));
  if (r.ok && /^api\/arquivos\//.test(url) && o.method === 'PUT') { const src = await r.clone().text(), b = await local.lerArquivo((contaAtual() || {}).id + '/' + decodeURIComponent(src.split('/').pop())); if (b) mapa.set(src, URL.createObjectURL(b)); }
  return r;
}
// navegador de dentro de app (Instagram, Facebook, WhatsApp no Android, webview do iPhone): guarda pouco ou nada
export const navegadorDeApp = () => { const u = navigator.userAgent; return /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(u) || (/iPhone|iPad/.test(u) && !/Safari/.test(u)); };
function erroDoNavegador(e) {
  const n = (e && e.name) || '';
  if (n === 'QuotaExceededError') return 'Acabou o espaço deste navegador. Esvazie a lixeira ou apague imagens que não usa mais.';
  if (navegadorDeApp()) return 'Este navegador de dentro do app não grava arquivos. Abra o link no Safari ou no Chrome.';
  return `O navegador não conseguiu gravar${n ? ' (' + n + ')' : ''}. Recarregue a página e tente de novo.`;
}
async function pedir(url, o = {}) {
  let r; const headers = { 'X-Estudio': '1', ...(o.headers || {}), ...(CLIENTE ? { 'X-Conta': (contaAtual() || {}).id || '' } : {}) };
  // página saindo de cena (fechar, trocar de app no celular): keepalive deixa a gravação terminar mesmo assim
  const fica = document.visibilityState === 'hidden' && typeof o.body === 'string' && o.body.length < 60000 ? { keepalive: true } : {};
  // a gravação entra na fila da nuvem ANTES de gravar aqui: assim, uma mudança que chega da nuvem nesse instante
  // não passa por cima dela (o arquivo enviado só ganha nome depois, por isso entra no fim)
  const grava = CLIENTE && local && url.startsWith('api/') && o.method && o.method !== 'GET';
  if (grava && !/^api\/arquivos\//.test(url)) nv.marcar(url, o.method);
  try { r = local && url.startsWith('api/') ? await pedirLocal(url, o, headers) : await fetch(url, { ...o, ...fica, headers }); } catch (e) { throw new Error(CLIENTE ? erroDoNavegador(e) : 'O servidor local não respondeu. Confira se a janela do Estúdio continua aberta.'); }
  if (!r.ok) throw new Error(await r.text() || 'Erro ' + r.status);
  // gravou no aparelho: entra na fila da nuvem (sobe sozinho e aparece nos outros aparelhos)
  // e de novo depois de gravar: se a nuvem leu no meio da gravação, a marca mudou e ela sobe outra vez, já com o valor certo
  if (grava) nv.marcar(url, o.method, /^api\/arquivos\//.test(url) ? await r.clone().text() : '');
  return r;
}
// arquivo que não está neste aparelho: vem do pacote da conta Tutory ou da nuvem (e fica guardado aqui)
function remoto(v) {
  if (typeof v !== 'string') return null;
  if (pacote && pacote.temArquivo(v)) return () => pacote.urlDe(v);
  if (CLIENTE && nv.ligada() && nv.partesDe(v)) return () => nv.baixar(v).then((b) => { if (!mapa.has(v)) mapa.set(v, URL.createObjectURL(b)); return mapa.get(v); });
  return null;
}
// endereço que abre agora (baixa da nuvem ou do pacote se ainda não estiver aqui)
export async function endereco(src) { const u = resolver(src), g = u === src && remoto(src); return g ? g() : u; }
async function ligarFonte(nome, src, o) { let u = resolver(src); const g = u === src && remoto(src); if (g) u = await g(); const ff = new FontFace(nome, `url("${u}")`, o); document.fonts.add(await ff.load()); }

// situações da primeira versão do estúdio. "Aprovada" sem registro de quem aprovou volta para a fila de aprovação
const ANTIGO = { rascunho: 'criacao', exportada: 'criacao', noar: 'criacao', aprovada: 'aprovacao' };
// peça estragada (sem páginas, vinda de outro aparelho ou de versão antiga) fica guardada, mas não entra nas telas
const pecaBoa = (p) => { if (!p || typeof p !== 'object' || !p.id || !(p.w > 0 && p.h > 0) || !Array.isArray(p.paginas) || !p.paginas.length || !p.paginas.every((g) => g && typeof g === 'object')) return false; if (!p.tempos || typeof p.tempos !== 'object') p.tempos = {}; return true; };
async function prepararLocal() {
  // a primeira versão do site usava service worker: desliga o que tiver ficado registrado (os dados são os mesmos)
  if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
  if (!window.indexedDB) throw new Error('Este navegador não guarda dados. Abra o link no Chrome ou no Safari.');
  await import('./local.js'); local = globalThis.EstudioLocal;
  await (await import('./recomeco.js')).limpo;
  for (const [src, b] of await local.arquivosDa((contaAtual() || {}).id)) mapa.set(src, URL.createObjectURL(b));
  if ((contaAtual() || {}).tipo === 'tutory') await abrirBase();
  // nuvem: traz o que mudou em outros aparelhos antes de abrir (sem internet, abre com o que tem aqui)
  const c = contaAtual();
  if (nv.ligada() && c) await nv.ligar({ local, conta: c.id, aoMudar: daNuvem, aoEstado: (e) => { if (!S.nuvem || S.nuvem.estado !== e.estado || S.nuvem.pendentes !== e.pendentes) { S.nuvem = e; avisar(); } } });
  // a imagem pega o endereço blob: na hora; as do pacote descem e só então entram (o onload espera por elas)
  const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...d, set(v) {
    if (typeof v === 'string' && v.startsWith('/marca/')) v = v.slice(1); // peças do PC guardam /marca/...; o site mora numa subpasta
    this.__alvo = v; const r = resolver(v);
    const g = r === v && remoto(v);
    if (g) { requestAnimationFrame(() => pedirQuandoVisivel(this, v, d.set, g)); return; }
    d.set.call(this, r);
  } });
}
// imagem na página desce quando chega perto da tela (no celular, uma lista de 400 peças não baixa tudo de uma vez);
// imagem fora da página (desenho no canvas, exportação) desce na hora
let olho = null;
function pedirQuandoVisivel(img, v, set, g) {
  const vai = () => g().then((u) => { if (img.__alvo === v) set.call(img, u); }, () => { if (img.__alvo === v) set.call(img, v); });
  if (!img.isConnected || !window.IntersectionObserver) { vai(); return; }
  olho = olho || new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { olho.unobserve(e.target); e.target.__vai && e.target.__vai(); } }), { rootMargin: '800px' });
  img.__vai = vai; olho.observe(img);
}
// conta Tutory: abre a base do estúdio do PC (peças, versões, fotos, referências, acervo e Gilroy), criptografada em pacote/
let pacote = null, baseFechada = false;
async function abrirBase() {
  const pk = await import('./pacote.js'), K = await pk.lerChave();
  if (!K && nv.ligada()) { baseFechada = !!localStorage.baseFechada; return; } // com a nuvem, o estúdio abre sem a base
  if (!K) { await sair(); return new Promise(() => {}); } // entrou antes da base existir: pede a senha de novo
  const base = await pk.abrir(K);
  // senha da nuvem diferente da que trancou a base: o estúdio abre com o que está na nuvem, sem a base antiga
  if (base === false && nv.ligada()) { await pk.esquecerChave(); localStorage.baseFechada = '1'; baseFechada = true; return; }
  if (base === false) { await sair(); return new Promise(() => {}); }
  if (!base) return;
  pacote = pk; await local.importar('tutory', base);
  const [ac, br, mc] = await Promise.all([import('./acervo.js'), import('./brand.js'), import('./marca.js')]);
  const troca = (a, b) => { if (Array.isArray(a) && Array.isArray(b)) a.splice(0, a.length, ...b); };
  troca(ac.FOTOS, base.acervo.FOTOS); troca(ac.MODELOS_CASA, base.acervo.MODELOS_CASA); troca(br.ORIGENS, base.acervo.ORIGENS);
  if (!mc.FONTES_CASA.includes('Gilroy')) mc.FONTES_CASA.splice(1, 0, 'Gilroy');
  await Promise.all([['Gilroy-Light.otf', '100 500'], ['Gilroy-ExtraBold.otf', '600 900']].map(([a, w]) => ligarFonte('Gilroy', 'marca/fontes/' + a, { weight: w, display: 'block' }).catch(() => {})));
}
export async function iniciar() {
  try {
    if (CLIENTE) await prepararLocal();
    const doc = async (n) => (await pedir('api/doc/' + n)).json();
    const [p, r, f, t, c, a, b, me, br, lg] = await Promise.all([pedir('api/pecas').then((x) => x.json()), doc('referencias'), doc('fotos'), doc('trafego'), doc('conselho'), doc('ajustes'), doc('rascunho'), doc('memoria'), doc('brand'), doc('logomarca')]);
    S.logo = lg;
    S.memoria = { ...S.memoria, ...me }; S.brand = { ...S.brand, ...br }; for (const x of p) { if (x.status === 'noar') x.noAr = true; x.status = ANTIGO[x.status] || x.status; }
    S.pecas = p.filter(pecaBoa).sort((x, y) => (y.criada || 0) - (x.criada || 0)); S.refs = r || []; S.fotos = f || []; S.trafego = { ...S.trafego, ...t }; S.conselho = { ...S.conselho, ...c }; S.ajustes = { ...S.ajustes, ...a }; S.rascunho = b;
    for (const x of S.ajustes.fontes) { try { await ligarFonte(x.nome, x.src); } catch { /* arquivo de fonte removido da pasta */ } }
    definirIdentidade(S.ajustes.marca);
    S.erro = baseFechada ? 'A base antiga da Tutory (peças e fotos do PC) não abriu com esta senha. O que está na nuvem abriu normalmente.' : '';
  } catch (e) { S.erro = e.message; }
  S.pronto = true; avisar();
  if (CLIENTE && nv.ligada() && contaAtual()) nv.comecar();
}
// chegou mudança de outro aparelho: entra no estado sem recarregar a página
const PADRAO = { trafego: { linhas: [], vinculos: {} }, conselho: { ignorados: {}, backlog: [], pareceres: {} }, ajustes: { valorHora: '', contador: 0, fontes: [] }, memoria: { aprovados: [], eventos: [], conselhos: [] }, brand: { extras: [], materiais: [] } };
// peça que mudou em outro aparelho enquanto estava aberta no editor daqui: entra quando o editor fechar
const adiadas = new Map();
addEventListener('hashchange', () => { if (!adiadas.size) return; const r = rota(); const l = [...adiadas.values()].filter((x) => !(r[0] === 'peca' && r[1] === x.chave)); for (const x of l) adiadas.delete(x.chave); if (l.length) setTimeout(() => daNuvem(l.filter((x) => !nv.pendente('peca', x.chave))), 400); });
const rota = () => (location.hash.replace(/^#/, '') || '/').split('/').slice(1);
function daNuvem(lista) {
  const r = rota(); let pecas = null;
  for (const x of lista) {
    if (nv.pendente(x.tipo, x.chave)) continue; // mudou aqui enquanto chegava: a daqui sobe e vale
    if (x.tipo === 'peca') {
      if (r[0] === 'peca' && r[1] === x.chave) { adiadas.set(x.chave, x); continue; } // aberta no editor agora
      pecas = pecas || [...S.pecas]; const i = pecas.findIndex((p) => p.id === x.chave);
      if (x.valor == null || !pecaBoa(x.valor)) { if (i >= 0) pecas.splice(i, 1); continue; }
      const p = x.valor; if (p.status === 'noar') p.noAr = true; p.status = ANTIGO[p.status] || p.status;
      if (i >= 0) pecas[i] = p; else pecas.push(p);
    } else if (x.tipo === 'doc' && CHAVES[x.chave]) {
      if (x.chave === 'rascunho' && r[0] === '') continue; // rascunho em uso na tela Criar
      const v = x.valor, k = CHAVES[x.chave];
      S[k] = PADRAO[k] ? { ...PADRAO[k], ...(v || {}) } : v == null && k !== 'rascunho' && k !== 'logo' ? [] : v;
      if (k === 'ajustes') { for (const f of S.ajustes.fontes || []) ligarFonte(f.nome, f.src).catch(() => {}); definirIdentidade(S.ajustes.marca); }
    }
  }
  if (pecas) S.pecas = pecas.sort((a, b) => (b.criada || 0) - (a.criada || 0));
  avisar();
}
export const sincronizarAgora = () => nv.agora();

const CHAVES = { referencias: 'refs', fotos: 'fotos', trafego: 'trafego', conselho: 'conselho', ajustes: 'ajustes', rascunho: 'rascunho', memoria: 'memoria', brand: 'brand', logomarca: 'logo' }, filas = {};
const falhou = (e) => { S.erro = 'Não gravou: ' + e.message; avisar(); };
const limparErro = () => { if (S.erro) { S.erro = ''; avisar(); } };
const gravarDoc = (nome) => { delete filas[nome]; return pedir('api/doc/' + nome, { method: 'PUT', body: JSON.stringify(S[CHAVES[nome]]) }).then(limparErro, falhou); };
export function gravar(nome, espera = 350) {
  clearTimeout(filas[nome]);
  filas[nome] = setTimeout(() => gravarDoc(nome), espera);
  avisar();
}
// o que estava esperando para gravar vai na hora se a página some (no celular, trocar de app pode fechar a aba)
const gravarPendentes = () => { for (const n of Object.keys(filas)) { clearTimeout(filas[n]); gravarDoc(n); } };
addEventListener('pagehide', gravarPendentes);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') gravarPendentes(); });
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
  return (marcaPropria() ? 'PEC-' : 'TTY-') + String(S.ajustes.contador).padStart(4, '0');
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
// IAs: no PC, o servidor local chama o Claude e a Cloudflare, sem limite nosso; no site, a função "ia" da nuvem, com limite por
// conta e por dia (nuvem/7-limites-ia.sql). IA.estado = { logo, imagem (ligadas ou não), restam: { logo, mudanca, ideia, imagem } }
export const IA = { estado: null, fora: false }; // fora = a função ainda não foi instalada
let vendoIA = null;
export const verIA = () => (CLIENTE ? vendoIA = vendoIA || nv.funcao({ tipo: 'estado' }).then((r) => r.json()).then((j) => { IA.estado = j; IA.fora = false; }, (e) => { if (e.status === 404) { IA.estado = null; IA.fora = true; } }).finally(() => { vendoIA = null; avisar(); }) : Promise.resolve());
// quantas fichas restam hoje; Infinity no PC e enquanto a nuvem não respondeu (quem corta de verdade é o servidor)
export const restaIA = (t) => (CLIENTE && IA.estado ? IA.estado.restam[t] || 0 : Infinity);
const emB64 = (b) => new Promise((ok, erro) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = () => erro(new Error('Não consegui ler a imagem. Tente de novo.')); f.readAsDataURL(b); });
const naNuvem = async (corpo, imagens) => { try { return await nv.funcao({ ...corpo, imagens: await Promise.all(imagens.map(emB64)) }); } finally { Promise.resolve(vendoIA).then(verIA); } };
export async function pedirLogo(pedido, texto, imagens) {
  if (CLIENTE) return (await naNuvem({ tipo: 'logo', pedido }, imagens)).text();
  const partes = []; for (const b of [new TextEncoder().encode(texto), ...imagens]) { const n = new Uint8Array(4); new DataView(n.buffer).setInt32(0, b.size ?? b.length, true); partes.push(n, b); }
  return (await pedir("api/logomarca", { method: "POST", body: new Blob(partes) })).text();
}
// imagens com IA. No PC, a chave vai uma vez para o servidor local e não volta; no site, fica nos segredos da nuvem
const emPartes = (partes) => new Blob(partes.flatMap((b) => { const n = new Uint8Array(4); new DataView(n.buffer).setInt32(0, b.size ?? b.length, true); return [n, b]; }));
export const temIdeias = () => (CLIENTE ? (IA.estado ? Promise.resolve() : verIA()).then(() => !!(IA.estado && IA.estado.imagem)) : pedir('api/ideias').then((r) => r.text()).then((t) => t === 'sim', () => false));
export const ligarIdeias = (id, chave) => pedir('api/ideias', { method: 'PUT', body: `${id}\n${chave}` });
export const desligarIdeias = () => pedir('api/ideias', { method: 'DELETE' });
// tipo: 'ideia' (pedido) ou 'imagem' (medida [largura, altura])
export const pedirImagem = (tipo, { pedido, texto, imagens, medida }) => (CLIENTE ? naNuvem({ tipo, pedido, ...(medida ? { largura: medida[0], altura: medida[1] } : {}) }, imagens) : pedir('api/ideias', { method: 'POST', headers: medida ? { 'X-Medida': medida.join('x') } : {}, body: emPartes([new TextEncoder().encode(texto), ...imagens]) })).then((r) => r.blob());
export async function pedirParecer(texto, jpeg) {
  const t = new TextEncoder().encode(texto), n = new Uint8Array(4); new DataView(n.buffer).setInt32(0, t.length, true);
  const r = await (await pedir('api/parecer', { method: 'POST', body: new Blob([n, t, jpeg]) })).text(), a = r.indexOf('{'), b = r.lastIndexOf('}');
  if (a < 0) throw new Error('O Claude respondeu sem o formato combinado. Tente de novo.');
  return JSON.parse(r.slice(a, b + 1));
}
