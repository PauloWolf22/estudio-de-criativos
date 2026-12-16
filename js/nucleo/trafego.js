// Resultado de anúncio: lê o CSV exportado da plataforma, liga cada linha à peça pelo código TTY e compara com margem de erro.
import { semMarca } from './motor.js';
import { layoutDoc } from './layouts.js';
import { formato, temaDoc } from './marca.js';

const COL = {
  nome: ['nome do anuncio', 'ad name', 'anuncio', 'ad', 'nome do criativo', 'creative name', 'nome', 'peca', 'codigo'],
  campanha: ['nome da campanha', 'campaign name', 'campanha', 'campaign'],
  data: ['dia', 'day', 'data', 'date', 'inicio dos relatorios', 'reporting starts', 'start date (in utc)'],
  impressoes: ['impressoes', 'impressions', 'impr.', 'impr'],
  alcance: ['alcance', 'reach'],
  cliques: ['cliques no link', 'link clicks', 'clicks to landing page', 'cliques (destino)', 'clicks (destination)', 'cliques', 'clicks', 'cliques (todos)', 'clicks (all)'],
  gasto: ['valor usado (brl)', 'amount spent (brl)', 'valor usado', 'amount spent', 'custo', 'cost', 'total spent', 'gasto', 'investimento', 'spend'],
  leads: ['cadastros', 'leads', 'resultados', 'results', 'conversoes', 'conversions', 'compras', 'purchases'],
  receita: ['valor de conversao da compra', 'purchases conversion value', 'valor de conversao', 'conv. value', 'receita', 'faturamento', 'revenue'],
  frequencia: ['frequencia', 'frequency'],
};
export const MODELO_CSV = 'nome do anuncio;dia;impressoes;alcance;cliques no link;gasto;cadastros;receita;frequencia\r\n';
const chave = (t) => String(t || '').replace(/^﻿/, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export function numero(v) {
  let t = String(v ?? '').replace(/[^\d.,-]/g, ''); if (!t || t === '-') return 0;
  const v1 = t.lastIndexOf(','), p1 = t.lastIndexOf('.');
  if (v1 > -1 && p1 > -1) t = v1 > p1 ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (v1 > -1) t = /,\d{3}$/.test(t) && !/^0,/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  else if (p1 > -1 && /^\-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return parseFloat(t) || 0;
}
function data(v) {
  const t = String(v || '').trim(); let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) { let [, a, b, y] = m; if (+b > 12) [a, b] = [b, a]; return `${y}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`; }
  return '';
}
function linhasCsv(txt, sep) {
  const out = []; let l = [], c = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const x = txt[i];
    if (q) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true;
    else if (x === sep) { l.push(c); c = ''; } else if (x === '\n') { l.push(c.replace(/\r$/, '')); out.push(l); l = []; c = ''; } else c += x;
  }
  if (c || l.length) { l.push(c); out.push(l); } return out;
}
export async function lerArquivo(arq) {
  const b = new Uint8Array(await arq.arrayBuffer()); if (b[0] === 0x50 && b[1] === 0x4b) throw new Error('Este arquivo é Excel. Na plataforma, exporte em CSV.');
  const dec = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : 'utf-8'; let t = new TextDecoder(dec).decode(b); if (t.includes('�')) t = new TextDecoder('windows-1252').decode(b);
  return lerCsv(t, arq.name);
}
export function lerCsv(txt, origem = '') {
  const ini = txt.slice(0, 4000), sep = [['\t', 0], [';', 0], [',', 0]].map(([s]) => [s, ini.split(s).length]).sort((a, b) => b[1] - a[1])[0][0], ls = linhasCsv(txt, sep);
  // as plataformas põem linhas de aviso antes do cabeçalho: procura a primeira que tem colunas conhecidas
  let cab = -1, mapa = {};
  for (let i = 0; i < Math.min(ls.length, 25); i++) {
    const ks = ls[i].map(chave), m = {}; for (const [k, ops] of Object.entries(COL)) for (const o of ops) { const j = ks.indexOf(o); if (j >= 0) { m[k] = j; break; } }
    if (m.impressoes != null && (m.nome != null || m.campanha != null)) { cab = i; mapa = m; break; }
  }
  if (cab < 0) throw new Error('Não achei as colunas. O CSV precisa ter pelo menos nome do anúncio e impressões.');
  const faltam = ['cliques', 'gasto', 'leads'].filter((k) => mapa[k] == null), plat = /linkedin/i.test(origem) ? 'LinkedIn' : /tik ?tok/i.test(origem) ? 'TikTok' : /google|youtube/i.test(origem) ? 'Google' : 'Meta', out = [];
  for (const l of ls.slice(cab + 1)) {
    const v = (k) => mapa[k] == null ? '' : l[mapa[k]]; const nome = String(v('nome') || v('campanha') || '').trim(), imp = numero(v('impressoes'));
    if (!nome || !imp || /^(total|totais|results from|resultados de)\b/i.test(nome)) continue;
    out.push({ nome, campanha: String(v('campanha') || ''), dia: data(v('data')), impressoes: imp, alcance: numero(v('alcance')), cliques: numero(v('cliques')), gasto: numero(v('gasto')), leads: numero(v('leads')), receita: numero(v('receita')), frequencia: numero(v('frequencia')), plataforma: plat, origem });
  }
  if (!out.length) throw new Error('O arquivo tem as colunas certas, mas nenhuma linha com impressões.');
  return { linhas: out, faltam };
}

// intervalo de Wilson, 95%: a faixa em que a taxa verdadeira deve estar
export function faixa(x, n) {
  if (!n) return [0, 0, 1]; const z = 1.96, p = Math.min(1, x / n), d = 1 + z * z / n, c = p + z * z / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [p, (c - r) / d, (c + r) / d];
}
const somar = (a, l) => { for (const k of ['impressoes', 'cliques', 'gasto', 'leads', 'receita', 'alcance']) a[k] = (a[k] || 0) + l[k]; return a; };
const derivar = (a) => ({ ...a, ctr: a.impressoes ? a.cliques / a.impressoes : 0, cpc: a.cliques ? a.gasto / a.cliques : null, cpm: a.impressoes ? a.gasto / a.impressoes * 1000 : null, cpl: a.leads ? a.gasto / a.leads : null, roas: a.gasto && a.receita ? a.receita / a.gasto : null, conv: a.cliques ? a.leads / a.cliques : 0 });
export const METRICAS = { cliques: { nome: 'Clique', de: 'impressoes', x: 'cliques', minN: 1000, taxa: 'ctr' }, leads: { nome: 'Cadastro', de: 'cliques', x: 'leads', minN: 100, taxa: 'conv' } };

export function ligar(nome, pecas, vinculos) {
  const id = vinculos[nome]; if (id) return pecas.find((p) => p.id === id) || null; const m = nome.match(/TTY[-_ ]?(\d{3,6})/i); return m ? pecas.find((p) => +p.codigo.slice(4) === +m[1]) || null : null;
}
export function analisarTrafego(linhas, pecas, vinculos, metrica = 'cliques') {
  const M = METRICAS[metrica], g = new Map(), tot = derivar(linhas.reduce(somar, {}));
  for (const l of linhas) { const k = l.plataforma + '|' + l.nome; if (!g.has(k)) g.set(k, { k, nome: l.nome, plataforma: l.plataforma, dias: [], freq: 0 }); const a = g.get(k); somar(a, l); if (l.dia) a.dias.push(l); a.freq = Math.max(a.freq, l.frequencia); }
  const porPlat = {}; for (const a of g.values()) somar(porPlat[a.plataforma] = porPlat[a.plataforma] || {}, a);
  const anuncios = [...g.values()].map((a) => {
    const d = derivar(a), n = a[M.de], x = a[M.x], med = porPlat[a.plataforma], media = med[M.de] ? med[M.x] / med[M.de] : 0, [t, lo, hi] = faixa(x, n), sozinho = [...g.values()].filter((b) => b.plataforma === a.plataforma).length < 2;
    const ver = n < M.minN || x < 5 && hi > media ? 'volume' : sozinho ? 'unico' : lo > media ? 'entrega' : hi < media ? 'abaixo' : 'media';
    // cansaço: a segunda metade dos dias clica claramente menos que a primeira
    let cansa = null; const ds = a.dias.sort((p, q) => p.dia < q.dia ? -1 : 1), dd = [...new Set(ds.map((z) => z.dia))];
    if (dd.length >= 6) { const corte = dd[dd.length >> 1], p = ds.filter((z) => z.dia < corte).reduce(somar, {}), q = ds.filter((z) => z.dia >= corte).reduce(somar, {}), f1 = faixa(p.cliques, p.impressoes), f2 = faixa(q.cliques, q.impressoes); if (f2[2] < f1[1]) cansa = 1 - f2[0] / f1[0]; }
    return { ...d, taxa: t, lo, hi, media, veredito: ver, cansa, peca: ligar(a.nome, pecas, vinculos) };
  }).sort((a, b) => ['entrega', 'media', 'unico', 'abaixo', 'volume'].indexOf(a.veredito) - ['entrega', 'media', 'unico', 'abaixo', 'volume'].indexOf(b.veredito) || b.taxa - a.taxa);
  return { tot, anuncios, atributos: porAtributo(anuncios.filter((a) => a.peca), M), ligados: anuncios.filter((a) => a.peca).length, dias: [...new Set(linhas.map((l) => l.dia).filter(Boolean))].sort() };
}
export const VEREDITOS = { entrega: 'Entregando', media: 'Na média', unico: 'Sem comparação', abaixo: 'Abaixo', volume: 'Sem volume' };
const ATR = {
  Modelo: (p) => layoutDoc(p.layout).nome, Fundo: (p) => temaDoc(p.tema).nome, Formato: (p) => formato(p.formatoId).nome,
  Imagem: (p) => { const cs = p.paginas[0].camadas; return cs.some((c) => c.pessoa) ? 'Com pessoa' : cs.some((c) => c.papel === 'tela') ? 'Tela da plataforma' : 'Sem pessoa'; },
  Título: (p) => { const t = p.paginas[0].camadas.find((c) => c.papel === 'titulo'); const n = t ? semMarca(t.texto).trim().split(/\s+/).length : 0; return !n ? 'Sem título' : n <= 7 ? 'Até 7 palavras' : n <= 12 ? '8 a 12 palavras' : 'Mais de 12'; },
};
function porAtributo(as, M) {
  return Object.entries(ATR).map(([nome, f]) => {
    const g = {}; for (const a of as) { const k = f(a.peca); g[k] = g[k] || { k, n: 0, x: 0, q: 0 }; g[k].n += a[M.de]; g[k].x += a[M.x]; g[k].q++; }
    const ops = Object.values(g).map((o) => { const [t, lo, hi] = faixa(o.x, o.n); return { ...o, t, lo, hi }; }).sort((a, b) => b.t - a.t);
    return { nome, ops, claro: ops.length > 1 && ops[0].n >= M.minN && ops[0].lo > ops[1].hi };
  }).filter((a) => a.ops.length > 1);
}
// verba para um teste A/B honesto: duas proporções, 95% de confiança e 80% de poder
export function testeAB({ taxa, ganho, custo }) {
  const p1 = taxa / 100, p2 = p1 * (1 + ganho / 100); if (!(p1 > 0 && p2 < 1 && ganho)) return null; const pm = (p1 + p2) / 2, n = Math.ceil((1.96 * Math.sqrt(2 * pm * (1 - pm)) + 0.8416 * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2);
  return { n, total: n * 2, verba: custo ? n * 2 * custo / 1000 : null };
}
