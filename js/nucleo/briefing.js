// Do briefing às peças: lê a copy colada, cruza com formatos, temas, fotos e modelos, e monta tudo.
import { uid, carregarFonte, prepararPaginas, FILTROS0 } from './motor.js';
import { formato, CTA, CTA_FECHO, PRODUTOS } from './marca.js';
import { montar, layoutDoc, LAYOUTS } from './layouts.js';
import { foto, gravarPeca, novoCodigo, todasFotos, criarVersao, todasRefs } from './dados.js';
import { sugerir, recuperar, licoes, ordenarLayouts, porqueLayout, fotosReprovadas } from './memoria.js';

export const CAMPOS = [['rotulo', 'Rótulo'], ['titulo', 'Título'], ['apoio', 'Apoio'], ['numero', 'Número'], ['itens', 'Itens'], ['cta', 'CTA'], ['etiqueta', 'Etiqueta']];
export const briefingVazio = () => ({ nome: '', produto: 'hub', formatos: { feed: { n: 1, tema: 'claro' } }, colado: '', destacar: true, layouts: [], fotos: [], refId: null, ctas: {}, segmento: '', objetivo: '', nicho: '', publico: '', memoria: true });
export const copyVazia = () => ({ rotulo: '', titulo: '', apoio: '', numero: '', itens: [], cta: '', etiqueta: '' });

const ROTULOS = [
  [/^(tag|r[oó]tulo|overline|chap[eé]u|eyebrow)$/i, 'rotulo'], [/^(headline|t[ií]tulo|manchete|chamada|frase|gancho)$/i, 'titulo'],
  [/^(apoio|texto de apoio|subt[ií]tulo|sub|texto|corpo|body|descri[cç][aã]o)$/i, 'apoio'], [/^(n[uú]mero|dado|destaque|valor)$/i, 'numero'],
  [/^(itens|item|lista|t[oó]picos|bullets?|benef[ií]cios)$/i, 'itens'], [/^(cta|bot[aã]o|chamada para a[cç][aã]o)$/i, 'cta'], [/^(etiqueta|cr[eé]dito|pessoa|assinatura|rodap[eé])$/i, 'etiqueta'],
];
const SLIDE = /^[\s*_#>]*(?:(?:slide|p[aá]gina|p[aá]g|card|tela|l[aâ]mina|copy|op[cç][aã]o|vers[aã]o)\s*\d+|capa|contracapa|fecho|encerramento|[uú]ltim[ao] (?:slide|p[aá]gina))[\s*_]*(?:[:.\-–—)]\s*(.*?))?[\s*_]*$/i;
const VERBO_CTA = /^(clique|cadastre|saiba|acesse|garanta|fale|participe|inscreva|ative|toque|arraste)(-se)?\s/i;

// Aceita texto com rótulos ("Headline: ...") ou solto (primeira linha é título, o resto é apoio).
// Blocos separados por --- ou por "Slide 2". A copy entra como veio: nada é reescrito.
export function lerCopy(txt) {
  const blocos = [[]];
  for (const l of String(txt || '').replace(/\r/g, '').split('\n')) {
    if (/^\s*[-_=*]{3,}\s*$/.test(l)) { blocos.push([]); continue; }
    const s = l.trim().match(SLIDE); if (s) { if (blocos[blocos.length - 1].some((x) => x.trim())) blocos.push([]); if (s[1]) blocos[blocos.length - 1].push(s[1]); continue; }
    blocos[blocos.length - 1].push(l);
  }
  return blocos.map(lerBloco).filter((c) => c.titulo || c.apoio || c.itens.length || c.numero || c.cta);
}
function lerBloco(linhas) {
  const c = copyVazia(), solto = []; let em = null;
  const poe = (k, v) => {
    v = v.trim(); if (!v) return;
    if (k === 'itens') c.itens.push(v.replace(/^([-–—•·✓✔>]|\d+[.)])\s*/, '')); else c[k] = c[k] ? c[k] + (k === 'titulo' ? '\n' : ' ') + v : v;
  };
  for (const l of linhas) {
    const t = l.trim(); if (!t) { if (em !== 'itens') em = null; continue; }
    const m = t.match(/^\**([^:*]{2,26}?)\**\s*:\s*\**\s*(.*)$/), r = m && ROTULOS.find(([e]) => e.test(m[1].trim()));
    if (r) { em = r[1]; if (em === 'itens' && /;/.test(m[2])) m[2].split(';').forEach((x) => poe(em, x)); else poe(em, m[2]); continue; }
    if (/^([-–—•·✓✔]|\d+[.)])\s+/.test(t)) { poe('itens', t); continue; }
    if (em) poe(em, t); else solto.push(t);
  }
  for (const t of solto) {
    if (!c.titulo) c.titulo = t; else if (!c.cta && VERBO_CTA.test(t) && t.length < 70) c.cta = t; else c.apoio = c.apoio ? c.apoio + ' ' + t : t;
  }
  return c;
}

const TEMAS_DE = { claro: ['claro'], escuro: ['escuro'], dois: ['claro', 'escuro'] };
export const temasDo = (b, f) => b.produto === 'blackbook' ? ['blackbook'] : TEMAS_DE[f.tema] || ['claro'];
const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;

// quantas peças saem deste briefing, e como a conta se formou
export function planejar(b) {
  const copies = lerCopy(b.colado), nc = Math.max(1, copies.length), linhas = [];
  for (const [id, f] of Object.entries(b.formatos)) {
    if (!f || !f.n) continue; const F = formato(id), t = temasDo(b, f).length;
    if (F.paginas) { const np = copies.length > 1 ? nc : f.n; linhas.push({ id, F, pecas: t, paginas: t * np, conta: `${pl(t, 'carrossel', 'carrosséis')} de ${pl(np, 'página', 'páginas')}${copies.length > 1 ? ', uma por slide da copy' : ''}`, aviso: copies.length > 1 && f.n > 1 && f.n !== nc ? `Você marcou ${f.n} páginas e a copy tem ${nc} slides. Vale a copy.` : copies.length < 2 && f.n > 1 ? `A copy tem um bloco só. Marque cada slide com "Slide 2", "Slide 3" ou três traços para virar ${f.n} páginas.` : '' }); }
    else linhas.push({ id, F, pecas: f.n * t * nc, paginas: f.n * t * nc, conta: `${f.n} × ${pl(t, 'versão', 'versões')} × ${pl(nc, 'copy', 'copies')}` });
  }
  return { copies, linhas, pecas: linhas.reduce((s, l) => s + l.pecas, 0), paginas: linhas.reduce((s, l) => s + l.paginas, 0) };
}

// ---------- foto que combina com o modelo, alternando para não repetir rosto na campanha
const chaveFoto = (f) => f.rosto && f.tipo !== 'grupo' ? f.nome : f.id;
const SERVE = { pessoa: ['pessoa', 'enviada', 'grupo', 'cena', 'livro'], grupo: ['grupo', 'cena'], tela: ['tela', 'cena', 'enviada', 'livro'], recorte: ['recorte'] };
function embaralhar(l, s = 1) { return l.map((x, i) => [Math.abs(Math.sin(s * 9.7 + i * 37.13) * 1e4) % 1, x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); }
function escolherFoto(b, tipo, uso) {
  const menos = (l) => { if (!l.length) return null; const n = (f) => uso[chaveFoto(f)] || 0, m = Math.min(...l.map(n)), f = l.find((x) => n(x) === m); uso[chaveFoto(f)] = m + 1; return f; };
  const escolhidas = b.fotos.map(foto).filter(Boolean), barradas = b.semFotos || [], lib = todasFotos().filter((f) => !barradas.includes(f.id));
  if (escolhidas.length) { const l = escolhidas.filter((f) => SERVE[tipo].includes(f.tipo)); if (l.length) return menos(l); if (tipo !== 'grupo') return menos(escolhidas); }
  if (b.produto === 'blackbook' && tipo !== 'grupo') return menos(lib.filter((f) => f.tipo === 'livro' && f.id !== 'livro_spot'));
  if (tipo === 'grupo') return menos(lib.filter((f) => ['time_495.jpg', 'time_715.jpg', 'plateia_sorrindo.jpg'].includes(f.id)));
  return menos(embaralhar(lib.filter((f) => f.tipo === tipo), b.semente));
}

// modelos possíveis para uma copy, do mais para o menos indicado
export function layoutsPara(c, b) {
  if (b.layouts.length) return b.layouts;
  if (b.produto === 'blackbook') return c.numero ? ['numero', 'coluna', 'card'] : c.itens.length > 2 ? ['lista', 'coluna'] : ['coluna', 'card'];
  return c.numero ? ['numero', 'recorte', 'card', 'retrato'] : c.itens.length > 2 ? ['lista', 'recorte', 'card', 'coluna'] : c.itens.length ? ['coluna', 'recorte', 'card', 'tela'] : ['card', 'retrato', 'coluna', 'tela', 'recorte'];
}
const rotuloDe = (b) => (PRODUTOS.find((x) => x.id === b.produto) || {}).rotulo || '';
const camposDe = (c, b, F, extra) => ({ ...c, rotulo: c.rotulo || rotuloDe(b), cta: c.cta || b.ctas[F.canal] || CTA[F.canal], destacar: b.destacar, ...extra });

export function montarPagina({ layout, formatoId, w, h, tema, campos, fotoId, seta, kt }) {
  return { id: uid(), layout, tema, campos, fotoId: fotoId || null, seta: !!seta, ...(kt ? { kt } : {}), camadas: montar({ layout, formatoId, w, h, tema, campos, foto: fotoId ? foto(fotoId) : null, seta, kt }) };
}
function paginasCarrossel(b, copies, temaIni, v, uso, G) {
  const F = G.F || formato("carrossel"), n = copies.length, MEIO = b.produto === 'blackbook' ? ['coluna', 'card'] : ['tela', 'card', 'coluna', 'recorte'];
  let ant = ''; return copies.map((c, i) => {
    const fim = i === n - 1 && n > 1, tema = temaIni === 'blackbook' ? temaIni : i % 2 === 0 ? temaIni : temaIni === 'claro' ? 'escuro' : 'claro';
    let l = i === 0 ? (G.capa || ['card', 'retrato'])[v % (G.capa || [1, 1]).length] : fim ? 'fecho' : c.numero ? 'numero' : c.itens.length > 1 ? 'lista' : (G.meio || MEIO)[(i + v) % (G.meio || MEIO).length];
    if (b.layouts.length && !fim && !b.layouts.includes(l)) l = b.layouts[(i + v) % b.layouts.length];
    else if (l === ant && !['lista', 'numero', 'fecho'].includes(l)) l = (G.meio || MEIO).find((x) => x !== ant) || l; // página vizinha nunca repete o modelo
    // o que foi escolhido na própria página vale mais que o automático: referência dá modelo e fundo; imagem puxa um modelo que tenha foto
    const pg = (b.pags || [])[i] || {}, ref = pg.refId && todasRefs().find((r) => r.id === pg.refId), fx = pg.fotoId && foto(pg.fotoId);
    if (ref && ref.layout && (ref.layout !== 'fecho' || fim) && !(c.itens.length > 1 || c.numero) && !(fx && !layoutDoc(ref.layout).foto)) l = ref.layout;
    else if (fx) { const lt = layoutDoc(l).foto; if (fx.tipo === 'recorte') l = 'recorte'; else if (fx.tipo === 'tela') l = 'tela'; else if (!lt || lt === 'recorte' || lt === 'tela') l = i === 0 ? 'card' : fim ? 'fecho' : 'retrato'; }
    if (pg.layout && LAYOUTS.some((x) => x.id === pg.layout)) l = pg.layout; // a opção de criação escolhida na página vale acima de tudo
    const temaP = pg.tema && temaIni !== "blackbook" ? pg.tema : ref && ref.tema && ref.tema !== "blackbook" && temaIni !== "blackbook" ? ref.tema : tema;
    ant = l;
    const t = layoutDoc(l).foto, f = t ? fx || escolherFoto(b, t, uso) : null;
    return montarPagina({ layout: l, formatoId: "carrossel", w: F.w, h: F.h, tema: temaP, kt: fim ? 0 : G.kt, fotoId: f && f.id, seta: !fim && n > 1, campos: camposDe(c, b, F, { rotulo: c.rotulo || (i === 0 ? rotuloDe(b) : ''), cta: fim ? c.cta || CTA_FECHO : n > 1 ? c.cta : c.cta || CTA.feed }) });
  });
}
// o contexto que vai à memória: o que foi escolhido vale; o que ficou em branco é deduzido do produto e da copy
export function contextoBriefing(b, texto, formatoId, tema) { const s = sugerir(b.produto, texto, b.nome); return { segmento: b.segmento || s.segmento, objetivo: b.objetivo || s.objetivo, nicho: b.nicho || s.nicho, publico: b.publico || '', produto: b.produto, campanha: b.nome, formatoId, tema, texto }; }
export const textoCopy = (c) => [c.rotulo, c.titulo, c.apoio, c.numero, ...c.itens].filter(Boolean).join(' ');
// o que a memória orienta nesta peça, e por quê. Nunca mexe na copy nem no que foi escolhido à mão
export function orientar(b, texto, formatoId, tema) {
  const c = contextoBriefing(b, texto, formatoId, tema), rec = b.memoria === false ? { aprovados: [], refs: [] } : recuperar(c), ls = licoes(rec), usa = (k) => (ls.find((x) => x.chave === k && x.padrao && x.aplica) || {}).valor;
  return { c, rec, licoes: ls, kt: usa('titulo'), grao: usa('grao'), filtros: usa('filtros'), semRotulo: usa('sem-rotulo'), semSeta: usa('sem-seta'), semEtiqueta: usa('sem-etiqueta') };
}
// lição visual aprendida entra por cima da página montada
function finalizar(pg, O, rotuloDaCopy) {
  if (O.grao) pg.grao = { f: O.grao, t: 1.6 };
  if (O.filtros) for (const c of pg.camadas) if (c.papel === 'foto' && !c.filtros) c.filtros = { ...FILTROS0, ...O.filtros };
  if (O.semSeta) pg.camadas = pg.camadas.filter((c) => c.papel !== 'seta'); if (O.semRotulo && !rotuloDaCopy) pg.camadas = pg.camadas.filter((c) => c.papel !== 'rotulo'); if (O.semEtiqueta && !(pg.campos || {}).etiqueta) pg.camadas = pg.camadas.filter((c) => c.papel !== 'etiqueta'); return pg;
}
const registro = (b, O, porque) => ({ porque, aprovados: O.rec.aprovados.slice(0, 4).map((x) => ({ pecaId: x.m.pecaId, codigo: x.m.codigo, versao: x.m.versao, por: x.por })), refs: O.rec.refs.slice(0, 3).map((x) => ({ id: x.r.id, nome: x.r.nome })), licoes: O.licoes.map((l) => ({ texto: l.texto, n: l.n, total: l.total, aplicada: !!(l.padrao && l.aplica) })) });

export async function gerar(b, aoAndar = () => {}) {
  const t0 = performance.now(), { copies, linhas, pecas: total } = planejar(b), uso = {}, giro = {}, novas = [], lote = uid(); b = { ...b, semente: Math.floor(Math.random() * 900) + 1 };
  await Promise.all(['Manrope', 'Urbanist'].map(carregarFonte));
  const lista = b.pags ? b.pags.map((p) => lerCopy(p.texto)[0] || copyVazia()) : copies.length ? copies : [{ ...copyVazia(), titulo: b.nome }];
  const nova = (F, nome, tema, paginas, O, porque) => ({ id: uid(), codigo: novoCodigo(), nome, campanha: b.nome.trim() || 'Sem campanha', produto: b.produto, segmento: O.c.segmento, objetivo: O.c.objetivo, nicho: O.c.nicho, publico: O.c.publico, orientacao: registro(b, O, porque), formatoId: F.id, w: F.w, h: F.h, tema, layout: paginas[0].layout, paginas, status: 'criacao', criada: Date.now() + novas.length, lote, refId: b.refId || null, ...(b.direcao ? { direcao: b.direcao } : {}), tempos: { gerar: 0, edicao: 0 }, exportacoes: 0 });
  for (const [fi, { F: F0 }] of linhas.entries()) { const mf = b.formatos[F0.id] || {}, F = mf.w > 0 && mf.h > 0 ? { ...F0, w: Math.round(mf.w), h: Math.round(mf.h) } : F0; for (const tema of temasDo(b, b.formatos[F.id])) {
    const n = b.formatos[F.id].n;
    if (F.paginas) {
      const O = orientar(b, lista.map(textoCopy).join(' '), F.id, tema), bb = b.produto === 'blackbook', capa = ordenarLayouts(['card', 'retrato'], O.rec, O.c), meio = ordenarLayouts(bb ? ['coluna', 'card'] : ['tela', 'card', 'coluna', 'recorte'], O.rec, O.c, 'meio'); b.semFotos = fotosReprovadas(O.c);
      for (let v = 0; v < 1; v++) { const ps = paginasCarrossel(b, lista, tema, v, uso, { F, capa: capa.map((x) => x.l), meio: O.rec.aprovados.length ? meio.map((x) => x.l) : null, kt: O.kt }); ps.forEach((g, i) => finalizar(g, O, lista[i].rotulo)); novas.push(nova(F, `${F.nome}, ${pl(ps.length, 'página', 'páginas')}`, tema, ps, O, b.layouts.length ? 'Modelo escolhido por você' : porqueLayout(capa.find((x) => x.l === ps[0].layout) || {}))); } continue;
    }
    // cada copy começa pelo modelo mais indicado; formatos e temas andam um passo para não repetir o esqueleto
    for (const [ci, c] of lista.entries()) for (let v = 0; v < n; v++) {
      const O = orientar(b, textoCopy(c), F.id, tema), or = ordenarLayouts(layoutsPara(c, b), O.rec, O.c), ls = b.layouts.length ? b.layouts : or.map((x) => x.l), g = F.id + tema + ls[0], ini = or[0].a || or.some((x) => x.r) ? -1 : fi + (tema === 'escuro' ? 1 : 0) - 1, l = ls[(giro[g] = (giro[g] ?? ini) + 1) % ls.length]; b.semFotos = fotosReprovadas(O.c); const t = layoutDoc(l).foto, f = t ? escolherFoto(b, t, uso) : null;
      novas.push(nova(F, `${F.nome}${lista.length > 1 ? ', copy ' + (ci + 1) : ''}${n > 1 ? ', opção ' + (v + 1) : ''}`, tema, [finalizar(montarPagina({ layout: l, formatoId: F.id, w: F.w, h: F.h, tema, campos: camposDe(c, b, F), fotoId: f && f.id, kt: O.kt }), O, c.rotulo)], O, b.layouts.length ? 'Modelo escolhido por você' : porqueLayout(or.find((x) => x.l === l) || {})));
    }
  } }
  let k = 0; for (const p of novas) { await prepararPaginas(p.paginas); p.tempos.gerar = Math.round((performance.now() - t0) / (k + 1)); await criarVersao(p, { tipo: 'original' }); await gravarPeca(p); aoAndar(++k, total); }
  return novas;
}

// troca de modelo, tema ou foto numa página pronta, mantendo os textos
export function refazer(p, i, mud) {
  const a = p.paginas[i], o = { layout: a.layout, formatoId: p.formatoId, w: p.w, h: p.h, tema: a.tema, campos: a.campos, fotoId: a.fotoId, seta: a.seta, kt: a.kt, ...mud }, t = layoutDoc(o.layout).foto, f = o.fotoId && foto(o.fotoId);
  if (t && !mud.fotoId && (!f || !SERVE[t].includes(f.tipo))) { const nf = escolherFoto({ fotos: [], produto: p.produto, semente: (p.criada || 1) % 97 }, t, {}); if (nf) o.fotoId = nf.id; }
  return { ...montarPagina(o), id: a.id, ...(a.grao ? { grao: a.grao } : {}) };
}
export function adaptar(p, formatoId) {
  const F = formato(formatoId), padroes = Object.values(CTA);
  const paginas = (F.paginas ? p.paginas : p.paginas.slice(0, 1)).map((a) => ({ ...(a.grao ? { grao: a.grao } : {}), ...montarPagina({ layout: a.layout, kt: a.kt, formatoId, w: F.w, h: F.h, tema: a.tema, fotoId: a.fotoId, seta: F.paginas && a.seta, campos: { ...a.campos, cta: padroes.includes(a.campos.cta) ? CTA[F.canal] : a.campos.cta } }) }));
  return { ...p, id: uid(), codigo: novoCodigo(), nome: F.nome, formatoId, w: F.w, h: F.h, paginas, layout: paginas[0].layout, criada: Date.now(), status: 'criacao', versoes: [], noAr: false, vemDe: p.codigo, tempos: { gerar: 0, edicao: 0 }, exportacoes: 0, peso: null };
}
export function duplicar(p) {
  return { ...JSON.parse(JSON.stringify(p)), id: uid(), codigo: novoCodigo(), nome: p.nome + ', cópia', criada: Date.now(), status: 'criacao', versoes: [], noAr: false, vemDe: p.codigo, tempos: { gerar: 0, edicao: 0 }, exportacoes: 0, peso: null };
}
// parte de uma referência da casa ou enviada: só indica modelo e tema, nunca copia o conteúdo
export const norteDe = (r) => r ? { layouts: r.layout && r.layout !== 'fecho' ? [r.layout] : [], tema: r.tema } : null;
