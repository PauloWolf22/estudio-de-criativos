// Memória criativa. Guarda o que foi aprovado e o caminho até lá, acha o que é parecido e transforma em orientação.
// Não treina modelo nenhum: é registro, busca e regra de evidência. Aprovação e desempenho nunca se misturam.
import { S, gravar, gravarPeca, peca as acharPeca, foto, lerVersao, criarVersao, garantirOriginal } from './dados.js';
import { formato, MODELOS_CASA, temaDoc } from './marca.js';
import { layoutDoc } from './layouts.js';
import { medir } from './medidas.js';
import { semMarca, uid } from './motor.js';
import { analisarTrafego } from './trafego.js';

export const SEGMENTOS = [['educacao', 'Educação'], ['infoprodutos', 'Infoprodutos'], ['tecnologia', 'Tecnologia'], ['eventos', 'Eventos'], ['vagas', 'Vagas e time']];
export const OBJETIVOS = [['cadastro', 'Captação'], ['alcance', 'Alcance'], ['remarketing', 'Remarketing'], ['venda', 'Vender'], ['ativacao', 'Ativar quem já é cliente'], ['reconhecimento', 'Ser lembrado'], ['engajamento', 'Gerar conversa'], ['recrutamento', 'Contratar']];
export const NICHOS = ['Concursos públicos', 'Carreiras policiais', 'Tribunais', 'Carreiras bancárias', 'OAB', 'ENEM e vestibular', 'Mentoria', 'Cursos online', 'Residência médica'];
export const nomeDe = (l, k) => (l.find((x) => x[0] === k) || [])[1] || '';

export const ESTADOS = [['criacao', 'Em criação'], ['analise', 'Em análise'], ['ajustes', 'Em ajustes'], ['aprovacao', 'Em aprovação'], ['aprovado', 'Aprovado'], ['reprovado', 'Reprovado'], ['arquivado', 'Arquivado']];
export const nomeEstado = (s) => nomeDe(ESTADOS, s) || 'Em criação';
export const PASSOS = { criacao: ['analise', 'aprovacao', 'arquivado'], analise: ['aprovacao', 'ajustes', 'arquivado'], ajustes: ['analise', 'aprovacao', 'arquivado'], aprovacao: ['aprovado', 'ajustes', 'reprovado'], aprovado: ['ajustes', 'arquivado'], reprovado: ['ajustes', 'arquivado'], arquivado: ['criacao'] };
export const MOTIVOS = [['composicao', 'Composição'], ['foto', 'Foto'], ['copy', 'Copy'], ['cor', 'Cor'], ['tipografia', 'Tipografia'], ['cta', 'CTA'], ['marca', 'Marca'], ['mensagem', 'Mensagem']];

// ---------- contexto: o que dá para deduzir do produto e da copy, sempre editável
const norm = (t) => semMarca(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const PISTAS = {
  segmento: [['vagas', /\b(vaga|contrat|sdr|closer|trabalhe|curriculo|comiss)/], ['eventos', /\b(evento|congresso|encontro|ao vivo|palestr|ingresso)/], ['tecnologia', /\b(integra|api|automa|inteligencia artificial|\bia\b|maia|software|sistema)/], ['infoprodutos', /\b(checkout|venda|vender|infoproduto|curso|boleto|parcel|carrinho|pix)/], ['educacao', /\b(aluno|aula|questo|simulado|redac|mentor|professor|prova|concurso)/]],
  objetivo: [['recrutamento', /\b(vaga|contrat|curriculo|trabalhe)/], ['remarketing', /\b(voltou|ainda nao|esqueceu|deixou)/], ['ativacao', /\b(ativar|ative|migra)/], ['venda', /\b(compre|garanta|desconto|oferta|condicao|taxa)/], ['cadastro', /\b(cadastr|gratuit|inscrev|teste)/]],
  nicho: [['Carreiras policiais', /\bpolici/], ['Tribunais', /\btribuna/], ['Carreiras bancárias', /\bbancari/], ['OAB', /\boab\b/], ['ENEM e vestibular', /\b(enem|vestibular)/], ['Residência médica', /residencia/], ['Concursos públicos', /\bconcurs/], ['Mentoria', /\bmentor/], ['Cursos online', /\bcurso/]],
};
const PADRAO = { hub: ['infoprodutos', 'cadastro'], mentoria: ['educacao', 'cadastro'], blackbook: ['infoprodutos', 'venda'], marca: ['educacao', 'reconhecimento'] };
export function sugerir(produto, texto, campanha = '') {
  const t = norm(texto + ' ' + campanha), acha = (k) => (PISTAS[k].find(([, r]) => r.test(t)) || [])[0], d = PADRAO[produto] || PADRAO.hub;
  return { segmento: acha('segmento') || d[0], objetivo: acha('objetivo') || d[1], nicho: acha('nicho') || (produto === 'mentoria' ? 'Mentoria' : 'Cursos online') };
}
// lê o que está na arte agora, e não o briefing: a edição à mão conta
const LEMBRA = ['rotulo', 'titulo', 'apoio', 'numero', 'item'];
export const textoDe = (p) => p.paginas.map((g) => g.camadas.filter((c) => c.texto && c.vis !== false && (LEMBRA.includes(c.papel) || !c.papel && c.tipo === 'texto')).map((c) => semMarca(c.texto)).join(' ')).join(' ');
export const contextoDe = (p) => { const s = sugerir(p.produto, textoDe(p), p.campanha); return { segmento: p.segmento || s.segmento, objetivo: p.objetivo || s.objetivo, nicho: p.nicho || s.nicho, publico: p.publico || '', produto: p.produto, campanha: p.campanha, formatoId: p.formatoId, tema: p.tema, texto: textoDe(p) }; };

// ---------- busca por sentido, local: radical das palavras mais os assuntos da casa
const VAZIAS = new Set('a o e de da do em na no com por para que um uma os as dos das nos nas se sua seu suas seus voce ele ela mais mas ja nao sim ou ao aos quando como esta este isso tem ser foi sem so muito tudo sobre ate entre depois antes pra e'.split(' '));
const ASSUNTOS = { pagamento: 'checkout pix boleto cart parcel pagament cobranc tax recus limit saqu tmb credit', venda: 'vend compr oferta carrinh fatur receit escal lucr', questoes: 'questa questo simulad pratic exercici prov acert banc revis flashcard', aula: 'aul curs conteud modul video liv grav assist', aluno: 'alun mentorad estud turm', mentoria: 'mentor acompanh cronogram met orient', inteligencia: 'ia mai inteligenc automac', redacao: 'redac correc corrig', evento: 'event encontr congress palestr', vaga: 'vag sdr closer contrat comissa', migracao: 'migr mud troc plataform' };
const doAssunto = {}; for (const [k, v] of Object.entries(ASSUNTOS)) for (const r of v.split(' ')) doAssunto[r] = k;
const radical = (w) => { w = w.replace(/s$/, ''); for (const f of ['amento', 'mente', 'acao', 'ando', 'endo', 'indo', 'ada', 'ado', 'ida', 'ido', 'cao', 'ar', 'er', 'ir', 'em', 'am', 'ou']) if (w.length > f.length + 3 && w.endsWith(f)) { w = w.slice(0, -f.length); break; } return w.replace(/[aeo]$/, ''); };
export function vetor(t) {
  const v = {}; for (const w of norm(t).split(/[^a-z0-9]+/)) { if (w.length < 2 || VAZIAS.has(w)) continue; const r = radical(w); v[r] = (v[r] || 0) + 1; const a = doAssunto[r] || doAssunto[r.slice(0, 5)] || doAssunto[r.slice(0, 4)]; if (a) v['#' + a] = (v['#' + a] || 0) + 1.4; }
  for (const k in v) v[k] = 1 + Math.log(v[k]); return v;
}
export function parecido(a, b) { let s = 0, x = 0, y = 0; for (const k in a) { x += a[k] ** 2; if (b[k]) s += a[k] * b[k]; } for (const k in b) y += b[k] ** 2; return x && y ? s / Math.sqrt(x * y) : 0; }

// ---------- DNA: a estrutura da peça, medida
const PAPEL = { titulo: 'T', numero: 'T', apoio: 'A', item: 'A', rotulo: 'A', cta: 'B', foto: 'F', tela: 'F', cartao: 'C' };
export function grade(p, pg) { // mapa de 6 x 8: o que ocupa cada pedaço da página
  const g = Array(48).fill('.'); for (const c of pg.camadas) { const l = PAPEL[c.papel]; if (!l || c.vis === false) continue; for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { const cx = (x + 0.5) * p.w / 6, cy = (y + 0.5) * p.h / 8; if (cx > c.x && cx < c.x + c.w && cy > c.y && cy < c.y + c.h) g[y * 6 + x] = l; } } return g.join('');
}
export function gradeIgual(a, b) { let i = 0, u = 0; for (let k = 0; k < 48; k++) { if (a[k] === '.' && b[k] === '.') continue; u++; if (a[k] === b[k]) i++; } return u ? i / u : 0; }
const ABRE = { pergunta: 'com pergunta', numero: 'com número', imperativo: 'chamando para agir', negacao: 'com negação', afirmacao: 'afirmando' };
export const nomeAbre = (k) => ABRE[k] || '';
export function tipoDeTitulo(t) { const s = norm(t).trim(); return /\?/.test(s) ? 'pergunta' : /^\W*(r\$|\d|mais de \d)/.test(s) ? 'numero' : /^(nao|nunca|chega|pare)\b/.test(s) ? 'negacao' : /^(clique|venda|crie|ative|garanta|conheca|veja|faca|tenha|migre|use|pare|dobre|seja|comece)\b/.test(s) ? 'imperativo' : 'afirmacao'; }
export const titulosDe = (pg) => pg.camadas.find((c) => c.papel === 'titulo' && c.vis !== false);
const tipoFoto = (pg) => { const c = pg.camadas.find((x) => ['foto', 'tela'].includes(x.papel) && x.vis !== false); if (!c) return 'nenhuma'; const f = foto(c.foto); return f ? f.tipo : c.papel === 'tela' ? 'tela' : 'enviada'; };
const NOME_FOTO = { pessoa: 'Pessoa do time', recorte: 'Pessoa recortada', grupo: 'Equipe', tela: 'Tela da plataforma', cena: 'Cena', livro: 'Black Book', enviada: 'Imagem enviada', nenhuma: 'Sem imagem' };
export const nomeFoto = (k) => NOME_FOTO[k] || k;
export async function dna(p) {
  const pg = p.paginas[0], m = await medir(p, 0), t = titulosDe(pg), c = pg.camadas.find((x) => ['foto', 'tela'].includes(x.papel) && x.vis !== false), textos = pg.camadas.filter((x) => ['texto', 'botao'].includes(x.tipo) && x.vis !== false), cta = p.paginas.map((g) => g.camadas.find((x) => x.papel === 'cta' && x.vis !== false)).filter(Boolean).pop(), ap = textos.find((x) => x.papel === 'apoio');
  return {
    layouts: p.paginas.map((g) => g.layout), temas: p.paginas.map((g) => g.tema), grades: p.paginas.map((g) => grade(p, g)), fontes: [...new Set(textos.map((x) => x.fonte || 'Manrope'))], cores: m.cores.slice(0, 5).map((x) => ({ hex: x.hex, p: +x.p.toFixed(3) })),
    foto: tipoFoto(pg), fotoId: c ? c.foto : null, areaFoto: c ? +Math.min(1, c.w * c.h / (p.w * p.h)).toFixed(2) : 0, corte: !c ? '' : tipoFoto(pg) === 'recorte' ? 'recortada' : c.raio ? 'em card' : c.w * c.h > p.w * p.h * 0.6 ? 'sangrada' : 'em parte da peça', filtros: c && c.filtros ? c.filtros : null,
    titulo: t ? { palavras: semMarca(t.texto).trim().split(/\s+/).length, tam: t.tam, abre: tipoDeTitulo(t.texto), destaque: /\*[^*]+\*/.test(t.texto), al: t.al || 'esq' } : null, apoio: ap ? semMarca(ap.texto).split(/\s+/).length : 0,
    copy: ['rotulo', 'titulo', 'numero', 'apoio', 'item', 'cta'].filter((k) => p.paginas.some((g) => g.camadas.some((x) => x.papel === k && x.vis !== false))), cta: cta ? semMarca(cta.texto) : '', hierarquia: m.hierarquia && +m.hierarquia.toFixed(2), areaTexto: +m.areaTexto.toFixed(2), livre: +m.livre.toFixed(2), centro: m.centro.map((v) => +v.toFixed(2)), grao: pg.grao ? pg.grao.f : 0,
  };
}

// ---------- o caminho: o que mudou entre a primeira versão e a aprovada
const ROT = { titulo: 'título', apoio: 'apoio', rotulo: 'rótulo', cta: 'CTA', foto: 'foto', tela: 'tela', numero: 'número', item: 'item', cartao: 'cartão', etiqueta: 'etiqueta', logo: 'logo', assinatura: 'assinatura', veu: 'escurecido', seta: 'seta', fundo: 'fundo', icone: 'ícone', ordem: 'ordem' };
export function comparar(de, para) {
  const r = { resumo: [], titulo: 1, removidos: [], filtros: null, grao: 0, modelo: null, fotoTrocada: false }, diz = (t) => { if (!r.resumo.includes(t)) r.resumo.push(t); };
  if (de.length !== para.length) diz(`De ${de.length} para ${para.length} páginas`);
  para.forEach((b, i) => {
    const a = de.find((x) => x.id === b.id) || de[i], pg = para.length > 1 ? `, página ${i + 1}` : ''; if (!a) return;
    if (a.layout !== b.layout) { diz(`Modelo de ${layoutDoc(a.layout).nome} para ${layoutDoc(b.layout).nome}${pg}`); if (!i) r.modelo = [a.layout, b.layout]; }
    if (a.tema !== b.tema) diz(`Fundo de ${temaDoc(a.tema).nome} para ${temaDoc(b.tema).nome}${pg}`);
    if ((a.grao || {}).f !== (b.grao || {}).f) { diz(`Granulado em ${(b.grao || {}).f || 0}%${pg}`); if (!i) r.grao = (b.grao || {}).f || 0; }
    const usadas = new Set(), par = b.camadas.map((c) => { const o = a.camadas.find((x) => x.id === c.id) || (c.papel && a.layout !== b.layout || !a.camadas.some((x) => b.camadas.some((y) => y.id === x.id)) ? a.camadas.find((x) => x.papel === c.papel && x.tipo === c.tipo && !usadas.has(x.id)) : null); if (o) usadas.add(o.id); return [o, c]; });
    for (const [o, c] of par) {
      const n = ROT[c.papel] || (c.nome || 'camada').toLowerCase(); if (!o) { if (a.layout === b.layout) diz(`Entrou ${n}${pg}`); continue; }
      if (c.texto != null && o.texto !== c.texto) diz(`Texto de ${n} alterado${pg}`);
      if (c.tam && o.tam && Math.abs(c.tam / o.tam - 1) > 0.02) { const k = c.tam / o.tam; if (c.papel === 'titulo' && !i) r.titulo = +k.toFixed(3); if (a.layout === b.layout) diz(`${n[0].toUpperCase() + n.slice(1)} ${k > 1 ? 'maior' : 'menor'}, ${Math.round(Math.abs(k - 1) * 100)}%${pg}`); }
      if (c.tipo === 'img' && o.src !== c.src && c.papel !== 'fundo') { diz(`Troca de ${n}${pg}`); r.fotoTrocada = true; }
      if (JSON.stringify(o.filtros || null) !== JSON.stringify(c.filtros || null)) { diz(`Ajuste na imagem${pg}`); if (c.papel === 'foto' && !i) r.filtros = c.filtros || null; }
      if (JSON.stringify(o.cor) !== JSON.stringify(c.cor) || JSON.stringify(o.fundo) !== JSON.stringify(c.fundo)) { if (a.tema === b.tema) diz(`Cor de ${n}${pg}`); }
      if ((o.fonte || '') !== (c.fonte || '')) diz(`Fonte de ${n}: ${c.fonte}${pg}`);
      if (a.layout === b.layout && c.papel !== 'fundo' && (Math.abs(o.x - c.x) > 6 || Math.abs(o.y - c.y) > 6) && !c.tam) diz(`Posição de ${n}${pg}`);
      if (o.vis !== false && c.vis === false) { diz(`Saiu ${n}${pg}`); if (!i && c.papel) r.removidos.push(c.papel); }
    }
    if (a.layout === b.layout) for (const o of a.camadas) if (!usadas.has(o.id) && !b.camadas.some((x) => x.id === o.id)) { diz(`Saiu ${ROT[o.papel] || (o.nome || 'camada').toLowerCase()}${pg}`); if (!i && o.papel) r.removidos.push(o.papel); }
  });
  return r;
}

// ---------- recuperar: o que já foi aprovado e se parece com o que vai ser criado
const prop = (id) => { const f = formato(id), k = f.w / f.h; return k > 1.3 ? 'd' : k > 0.95 ? 'q' : k > 0.7 ? 'r' : 'v'; };
let cacheT = null;
export function desempenhoDe(pecaId) { // só existe quando há anúncio importado e ligado à peça
  if (!S.trafego.linhas.length) return null; if (!cacheT || cacheT.l !== S.trafego.linhas || cacheT.v !== S.trafego.vinculos || cacheT.p !== S.pecas) cacheT = { l: S.trafego.linhas, v: S.trafego.vinculos, p: S.pecas, a: analisarTrafego(S.trafego.linhas, S.pecas, S.trafego.vinculos).anuncios };
  const a = cacheT.a.filter((x) => x.peca && x.peca.id === pecaId); return a.length ? { vereditos: a.map((x) => x.veredito), impressoes: a.reduce((s, x) => s + x.impressoes, 0), cliques: a.reduce((s, x) => s + x.cliques, 0) } : null;
}
export const ativos = () => S.memoria.aprovados.filter((m) => m.ativo !== false);
function comparaCtx(m, c, vt) {
  let s = 0, t = 0; const por = [], soma = (peso, v, txt) => { t += peso; s += peso * v; if (v >= 0.5 && txt) por.push(txt); };
  if (c.formatoId) soma(18, m.formatoId === c.formatoId ? 1 : prop(m.formatoId) === prop(c.formatoId) ? 0.6 : 0, m.formatoId === c.formatoId ? 'mesmo formato' : 'proporção parecida');
  if (c.segmento) soma(18, +(m.segmento === c.segmento), 'mesmo segmento'); if (c.objetivo) soma(14, +(m.objetivo === c.objetivo), 'mesmo objetivo');
  if (c.nicho) soma(9, norm(m.nicho || '') === norm(c.nicho) ? 1 : parecido(vetor(m.nicho || ''), vetor(c.nicho)), 'mesmo nicho'); if (c.produto) soma(10, +(m.produto === c.produto), 'mesmo produto');
  if (c.publico && m.publico) soma(5, parecido(vetor(m.publico), vetor(c.publico)), 'público parecido'); if (c.tema) soma(5, +(m.tema === c.tema)); if (c.campanha) soma(4, +(norm(m.campanha || '') === norm(c.campanha)), 'mesma campanha');
  if (c.texto) { const k = parecido(vetor(m.texto || ''), vt); soma(16, Math.min(1, k * 1.6), k > 0.31 ? 'assunto parecido' : ''); }
  return { nota: t ? s / t : 0, por };
}
export function recuperar(c, max = 6) {
  const vt = vetor(c.texto || ''), livro = c.produto === 'blackbook', serve = (x) => (x.produto === 'blackbook') === livro;
  const aprovados = ativos().filter((m) => serve(m) && m.pecaId !== c.foraId).map((m) => { const r = comparaCtx(m, c, vt), d = desempenhoDe(m.pecaId); if (d && d.vereditos.includes('entrega')) { r.nota = Math.min(1, r.nota + 0.05); r.por.push('entregou no tráfego'); } return { m, ...r }; }).filter((x) => x.nota >= 0.42).sort((a, b) => b.nota - a.nota).slice(0, max);
  const refs = [...S.refs.filter((r) => r.estado !== 'evitar'), ...MODELOS_CASA].map((r) => { const pr = r.tema === 'blackbook' ? 'blackbook' : 'hub', x = comparaCtx({ formatoId: r.formato, tema: r.tema, campanha: r.campanha, texto: `${r.nome} ${r.campanha} ${r.nota || ''} ${r.tags || ''}`, produto: pr }, { formatoId: c.formatoId, tema: c.tema, campanha: c.campanha, texto: c.texto }, vt); return { r, pr, ...x }; }).filter((x) => (x.pr === 'blackbook') === livro && x.nota > 0.45).sort((a, b) => b.nota - a.nota).slice(0, 4);
  return { aprovados, refs };
}

// ---------- lições: só vira padrão com duas aprovações ou mais no mesmo contexto. Uma só é indício e não mexe na peça.
const mediana = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
export function licoes(rec) {
  const ms = rec.aprovados.map((x) => x.m), n = ms.length, out = []; if (!n) return out;
  const poe = (chave, q, texto, o = {}) => { if (q) out.push({ chave, texto, n: q, total: n, padrao: q >= 2 && q / n >= 0.6, ...o }); };
  const conta = (f) => { const g = {}; for (const m of ms) { const k = f(m); if (k) g[k] = (g[k] || 0) + 1; } return Object.entries(g).sort((a, b) => b[1] - a[1])[0]; };
  const l = conta((m) => m.dna.layouts[0]); if (l) poe('layout', l[1], `Composição ${layoutDoc(l[0]).nome.toLowerCase()} na abertura`, { valor: l[0] });
  const f = conta((m) => m.dna.foto); if (f) poe('foto', f[1], `${nomeFoto(f[0])} como imagem principal`, { valor: f[0] });
  const a = conta((m) => m.dna.titulo && m.dna.titulo.abre); if (a) poe('abre', a[1], `Título que abre ${nomeAbre(a[0])}`, { valor: a[0] });
  const tw = ms.filter((m) => m.dna.titulo).map((m) => m.dna.titulo.palavras); if (tw.length) poe('palavras', tw.length, `Títulos de ${Math.min(...tw)}${Math.min(...tw) === Math.max(...tw) ? '' : ` a ${Math.max(...tw)}`} palavras`);
  const k = ms.map((m) => m.caminho && m.caminho.titulo).filter((v) => v && Math.abs(v - 1) > 0.04), mk = mediana(k); if (k.length && k.every((v) => (v > 1) === (mk > 1))) poe('titulo', k.length, `Título ${mk > 1 ? 'aumentado' : 'reduzido'} em cerca de ${Math.round(Math.abs(mk - 1) * 100)}% antes de aprovar`, { valor: Math.max(0.82, Math.min(1.22, mk)), aplica: true });
  for (const r of ['rotulo', 'etiqueta', 'seta']) { const q = ms.filter((m) => m.caminho && m.caminho.removidos.includes(r)).length; poe('sem-' + r, q, `${ROT[r][0].toUpperCase() + ROT[r].slice(1)} retirado antes de aprovar`, { valor: r, aplica: true }); }
  const g = ms.map((m) => m.dna.grao).filter(Boolean); poe('grao', g.length, `Granulado em torno de ${mediana(g)}%`, { valor: mediana(g), aplica: true });
  const fl = ms.map((m) => m.caminho && m.caminho.filtros).filter(Boolean); if (fl.length) { const v = {}; for (const z of ['brilho', 'contraste', 'saturacao', 'temp']) v[z] = mediana(fl.map((x) => x[z] ?? (z === 'temp' ? 0 : 100))); poe('filtros', fl.length, `Foto com brilho ${v.brilho}, contraste ${v.contraste} e saturação ${v.saturacao}`, { valor: v, aplica: true }); }
  return out.sort((x, y) => y.padrao - x.padrao || y.n - x.n);
}
// reprovação pesa só onde aconteceu: mesmo segmento, mesmo formato e pelo motivo composição
const reprovas = (c, motivo) => S.memoria.eventos.filter((e) => e.para === 'reprovado' && (e.motivos || []).includes(motivo) && e.ctx && e.ctx.segmento === c.segmento && e.ctx.formatoId === c.formatoId);
export const fotosReprovadas = (c) => reprovas(c, 'foto').map((e) => e.fotoId).filter(Boolean);
export function ordenarLayouts(lista, rec, c, pagina = 'capa') {
  const apoio = {}; for (const { m, nota } of rec.aprovados) { const ls = pagina === 'capa' ? [m.dna.layouts[0]] : m.dna.layouts.slice(1, -1); for (const l of new Set(ls)) { apoio[l] = apoio[l] || { s: 0, q: 0, cod: [] }; apoio[l].s += nota; apoio[l].q++; apoio[l].cod.push(m.codigo); } }
  const rep = {}; for (const e of reprovas(c, 'composicao')) rep[e.layout] = (rep[e.layout] || 0) + 1;
  return lista.map((l, i) => { const a = apoio[l]; return { l, v: 1 - i * 0.16 + (a ? 0.95 * a.s / (a.s + 0.8) : 0) - Math.min(0.5, (rep[l] || 0) * 0.25), a, r: rep[l] || 0 }; }).sort((x, y) => y.v - x.v);
}
export const porqueLayout = (o) => o.a ? `Aprovado em ${o.a.cod.slice(0, 3).join(', ')}, em contexto parecido` : o.r ? 'Foi o que sobrou depois de uma reprovação neste contexto' : 'Combina com o que a copy traz';

// ---------- conselhos: o que foi aplicado, dispensado ou desfeito, com o contexto
export function registrarConselho(p, a, estado, extra = {}) {
  const id = p.id + '/' + (a.pagina ?? 0) + '/' + a.id, l = S.memoria.conselhos, x = l.find((y) => y.id === id), c = contextoDe(p), n = { id, pecaId: p.id, codigo: p.codigo, chave: a.chave || 'parecer', quem: a.quem, titulo: a.titulo, estado, em: Date.now(), versao: ultima(p), ctx: { segmento: c.segmento, formatoId: p.formatoId }, ...extra };
  S.memoria.conselhos = x ? l.map((y) => y === x ? n : y) : [...l, n]; gravar('memoria');
}
export const conselhosDe = (p) => S.memoria.conselhos.filter((c) => c.pecaId === p.id);
export function habito(chave, c) { // como a equipe costuma responder a este conselho, neste segmento
  const l = S.memoria.conselhos.filter((x) => x.chave === chave && x.ctx.segmento === c.segmento && x.estado !== 'desfeito'), ap = new Set(S.memoria.aprovados.map((m) => m.pecaId));
  const sim = l.filter((x) => x.estado === 'aplicado'), nao = l.filter((x) => x.estado === 'ignorado'); return { sim: sim.length, nao: nao.length, aprovadasSim: sim.filter((x) => ap.has(x.pecaId)).length, aprovadasNao: nao.filter((x) => ap.has(x.pecaId)).length };
}
// dispensado de propósito em quatro peças ou mais, três delas aprovadas: o conselho continua, com menos peso. Regra de marca não afrouxa.
export function ajustarPeso(a, c) { const h = habito(a.chave, c); if (h.sim + h.nao === 0) return a; const solta = a.quem !== 'brand' && a.nivel !== 'alto' && h.nao >= 4 && h.aprovadasNao >= 3 && h.nao > h.sim * 2; return { ...a, nivel: solta ? 'baixo' : a.nivel, habito: h, solta }; }

// ---------- aprovação
const ultima = (p) => { const l = p.versoes || []; return l.length ? l[l.length - 1].n : 1; }; // o número é o do arquivo, nunca a contagem
const copiaCtx = (c) => ({ segmento: c.segmento, objetivo: c.objetivo, nicho: c.nicho, produto: c.produto, formatoId: c.formatoId, campanha: c.campanha });
const evento = (p, para, o) => { const c = contextoDe(p), f = p.paginas[0].camadas.find((x) => x.papel === 'foto'); S.memoria.eventos = [...S.memoria.eventos, { id: uid(), pecaId: p.id, codigo: p.codigo, de: p.status, para, em: Date.now(), versao: (p.versoes || []).length || 1, ctx: copiaCtx(c), layout: p.paginas[0].layout, fotoId: f ? f.foto : null, ...o }]; gravar('memoria'); };
export const historico = (p) => S.memoria.eventos.filter((e) => e.pecaId === p.id);

// editar depois de enviada ou aprovada reabre a peça. O modelo aprovado continua intacto na biblioteca.
export function tocou(p) { if (!['aprovacao', 'aprovado', 'reprovado'].includes(p.status)) return false; const era = p.status; evento(p, 'ajustes', { quem: 'Estúdio', comentario: era === 'aprovado' ? 'Editada depois de aprovada. A versão aprovada segue na biblioteca.' : 'Editada durante a avaliação.', auto: true }); p.status = 'ajustes'; return era; }

export async function mudarEstado(p, para, { quem = '', comentario = '', motivos = [], alteracoes = '', qualidade = null } = {}) {
  quem = quem.trim(); comentario = comentario.trim(); if (!(PASSOS[p.status] || []).includes(para)) throw new Error(`De ${nomeEstado(p.status).toLowerCase()} não dá para ir direto a ${nomeEstado(para).toLowerCase()}.`);
  if (!quem) throw new Error('Diga quem está decidindo.'); if (['aprovado', 'reprovado', 'ajustes'].includes(para) && !comentario && !alteracoes.trim()) throw new Error('Escreva o motivo. É com ele que a memória aprende.');
  await garantirOriginal(p); if (['analise', 'aprovacao', 'ajustes', 'reprovado', 'aprovado'].includes(para)) await criarVersao(p, { tipo: { aprovacao: 'enviada', aprovado: 'aprovada', reprovado: 'reprovada', analise: 'analise', ajustes: 'ajustes' }[para], quem });
  let reg = null; if (para === 'aprovado') reg = await modeloAprovado(p, quem, comentario, motivos);
  evento(p, para, { quem, comentario, motivos, alteracoes: alteracoes.trim(), qualidade });
  if (reg) { const i = S.memoria.aprovados.findIndex((m) => m.pecaId === p.id); S.memoria.aprovados = i < 0 ? [...S.memoria.aprovados, reg] : S.memoria.aprovados.map((m, k) => k === i ? reg : m); gravar('memoria', 0); }
  p.status = para; S.ajustes.responsavel = quem; gravar('ajustes'); await gravarPeca(p); return reg;
}
async function modeloAprovado(p, quem, motivo, motivos) {
  const c = contextoDe(p), ant = S.memoria.aprovados.find((m) => m.pecaId === p.id), v = ultima(p), n0 = p.versoes[0].n, ori = await lerVersao(p.id, n0), cs = conselhosDe(p);
  const caminho = { ...comparar(ori.paginas, p.paginas), deVersao: n0 }; if (p.versoes[0].tipo !== 'original') { caminho.parcial = true; }
  return { id: ant ? ant.id : uid(), pecaId: p.id, codigo: p.codigo, nome: p.nome, versao: v, em: Date.now(), por: quem, motivo, motivos, ativo: true, ...copiaCtx(c), publico: c.publico, tema: p.tema, texto: c.texto, w: p.w, h: p.h, paginas: p.paginas.length, dna: await dna(p), caminho, refs: ((p.orientacao || {}).aprovados || []).map((x) => x.codigo), refId: p.refId || null,
    conselhos: { aplicados: cs.filter((x) => x.estado === 'aplicado').map((x) => x.titulo), ignorados: cs.filter((x) => x.estado === 'ignorado').map((x) => x.titulo) }, anteriores: ant ? [...(ant.anteriores || []), { versao: ant.versao, em: ant.em, por: ant.por, motivo: ant.motivo }] : [] };
}
export function ligarModelo(m, ativo) { S.memoria.aprovados = S.memoria.aprovados.map((x) => x === m ? { ...m, ativo } : x); gravar('memoria'); }
export async function pecaDoModelo(m, versao = m.versao) { const v = await lerVersao(m.pecaId, versao); return { id: m.pecaId + '-v' + versao, codigo: m.codigo, nome: m.nome, campanha: m.campanha, produto: m.produto, formatoId: m.formatoId, w: m.w, h: m.h, tema: m.tema, paginas: v.paginas, alterada: versao, tempos: {} }; }
export const vivoDe = (m) => acharPeca(m.pecaId);

// ---------- visão geral do que a casa já validou
export function aprendizados() {
  const l = ativos(), g = {}; for (const m of l) { const k = m.segmento; (g[k] = g[k] || []).push(m); }
  return Object.entries(g).map(([k, ms]) => ({ segmento: k, n: ms.length, licoes: licoes({ aprovados: ms.map((m) => ({ m, nota: 1 })) }), formatos: [...new Set(ms.map((m) => formato(m.formatoId).nome))] })).sort((a, b) => b.n - a.n);
}
