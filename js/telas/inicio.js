// Criar: do nome da campanha às peças prontas, numa descida só.
import { html, useState, useEffect, useRef, useMemo } from '../lib/preact-htm.js';
import { S, useEstado, gravar, foto, todasFotos, enviarFoto, todasRefs, excluirFotos, voltarFotos } from '../nucleo/dados.js';
import { FORMATOS, PRODUTOS, CTA, MODELOS_CASA, TIPOS_FOTO, formato } from '../nucleo/marca.js';
import { LAYOUTS, layoutDoc, destacarFinal } from '../nucleo/layouts.js';
import { briefingVazio, planejar, gerar, lerCopy, copyVazia, CAMPOS } from '../nucleo/briefing.js';
import { Ic, Pilula, Titulo, Secao, Alterna, Passo, Campo, Sel, Soltar, Gaveta, dizer, ir, pl, fmt, tempo, useVisto, tentar } from '../ui.js';
import { globo } from '../globo.js';
import { orientar, textoCopy, contextoBriefing } from '../nucleo/briefing.js';
import { SEGMENTOS, OBJETIVOS, NICHOS, nomeDe, nomeEstado, pecaDoModelo } from '../nucleo/memoria.js';
import { prepararPaginas, desenharPagina, carregarImagem } from '../nucleo/motor.js';
import { DaVersao } from './fluxo.js';
import { marcaPropria } from '../nucleo/conta.js';
import { identidade } from '../nucleo/identidade.js';

const EXEMPLO = 'Tag: TUTORY HUB\nHeadline: cole aqui a frase principal\nApoio: o texto de apoio, com **palavra forte** se quiser\nItens:\n- primeiro tópico\n- segundo tópico\nCTA: Clique no link da bio\n\n---\n\nSepare a próxima copy com três traços';
// o texto colado é a fonte única: a edição por campos só reescreve esse texto
const escrever = (cs) => cs.map((c) => [c.rotulo && 'Tag: ' + c.rotulo, 'Headline: ' + c.titulo, c.apoio && 'Apoio: ' + c.apoio, c.numero && 'Número: ' + c.numero, c.itens.length && 'Itens:\n' + c.itens.map((i) => '- ' + i).join('\n'), c.cta && 'CTA: ' + c.cta, c.etiqueta && 'Etiqueta: ' + c.etiqueta].filter(Boolean).join('\n')).join('\n\n---\n\n');
export const ComDestaque = ({ t }) => html`<span class="tit">${String(t).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((x) => /^\*\*.+\*\*$/.test(x) ? html`<b>${x.slice(2, -2)}</b>` : /^\*.+\*$/.test(x) ? html`<em>${x.slice(1, -1)}</em>` : x)}</span>`;

// medida livre em pixels: vazio volta para a medida padrão do formato
const limPx = (v) => Math.max(100, Math.min(8000, Math.round(+v) || 0));
export const Medida = ({ F, f, muda, ligado = true }) => html`<span class="medida num">${ligado ? html`<input type="number" inputmode="numeric" min="100" max="8000" aria-label=${'Largura em pixels de ' + F.nome} value=${f.w || F.w} onChange=${(e) => muda({ w: limPx(e.target.value), h: f.h || F.h })} /><span aria-hidden="true">×</span><input type="number" inputmode="numeric" min="100" max="8000" aria-label=${'Altura em pixels de ' + F.nome} value=${f.h || F.h} onChange=${(e) => muda({ w: f.w || F.w, h: limPx(e.target.value) })} /><span class="q3">px</span>${f.w && (f.w !== F.w || f.h !== F.h) ? html`<button type="button" class="acao" title=${'Voltar para ' + F.spec} onClick=${() => muda({ w: undefined, h: undefined })}>Padrão</button>` : ''}` : html`<span class="q">${F.spec}</span>`}</span>`;

export function usarNorte(r) {
  const b = { ...briefingVazio(), ...(S.rascunho || {}) }; b.refId = r.id; if (r.layout && r.layout !== 'fecho') b.layouts = [r.layout];
  if (r.tema === 'blackbook') b.produto = 'blackbook'; else { b.formatos = Object.fromEntries(Object.entries(b.formatos).map(([k, f]) => [k, { ...f, tema: r.tema }])); if (b.produto === 'blackbook') b.produto = 'hub'; }
  if (r.formato && !(b.formatos[r.formato] || {}).n) b.formatos = { ...b.formatos, [r.formato]: { n: 1, tema: r.tema === 'blackbook' ? 'claro' : r.tema } };
  S.rascunho = b; gravar('rascunho'); ir('/'); setTimeout(() => { const e = document.getElementById('briefing'); e && e.scrollIntoView(); }, 350); dizer(`Norte definido: ${layoutDoc(r.layout).nome}, ${r.tema === 'blackbook' ? 'Black Book' : 'fundo ' + r.tema}.`);
}

// quem entra na rede: aprovados primeiro, depois as peças mais recentes, e os modelos da casa completam
function nosDaRede() {
  const tela = async (p) => { await prepararPaginas([p.paginas[0]]); const e = 360 / Math.max(p.w, p.h) * Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas'); c.width = Math.round(p.w * e); c.height = Math.round(p.h * e); desenharPagina(c.getContext('2d'), p.paginas[0], e); return c; };
  const vistos = new Set(), l = S.memoria.aprovados.slice(0, 12).map((m) => { vistos.add(m.pecaId); return { pecaId: m.pecaId, tipo: 'aprovado', nome: `${m.codigo}, aprovada`, sub: `${m.campanha}, ${formato(m.formatoId).nome}`, prop: m.w / m.h, rel: ['c:' + m.campanha, 'l:' + m.dna.layouts[0], 's:' + m.segmento], img: async () => tela(await pecaDoModelo(m)), abrir: () => ir('/memoria/aprovados/' + m.pecaId) }; });
  for (const p of S.pecas) { if (l.length >= 15) break; if (vistos.has(p.id) || ['arquivado', 'reprovado'].includes(p.status)) continue; l.push({ pecaId: p.id, tipo: 'peca', nome: p.codigo, sub: `${p.campanha}, ${nomeEstado(p.status).toLowerCase()}`, prop: p.w / p.h, rel: ['c:' + p.campanha, 'l:' + p.paginas[0].layout, 's:' + p.segmento], origem: ((p.orientacao || {}).aprovados || []).map((x) => x.pecaId), img: () => tela(p), abrir: () => ir('/peca/' + p.id) }); }
  const casa = MODELOS_CASA.filter((m) => !['popup', 'linkedin'].includes(m.formato)), passo = Math.max(1, Math.floor(casa.length / 12)), esc = casa.filter((_, i) => i % passo === 0);
  const c2 = esc.map((m) => { const F = formato(m.formato); return { tipo: 'casa', nome: m.nome, sub: `Modelo da casa, ${m.campanha}`, prop: F ? F.w / F.h : 0.8, rel: ['c:' + m.campanha, 'l:' + m.layout, 't:' + m.tema], img: () => carregarImagem(m.src), abrir: () => usarNorte(m) }; });
  const out = []; while (l.length || c2.length) { if (l.length) out.push(l.shift()); if (c2.length) out.push(c2.shift()); } return out;
}
// o que a memória tem a dizer sobre este briefing, antes de gerar
function Contexto({ b, poe, copies }) {
  const texto = copies.map(textoCopy).join(' '), sug = contextoBriefing({ ...b, segmento: '', objetivo: '', nicho: '' }, texto, '', ''), [fid, f] = Object.entries(b.formatos).find(([, x]) => x.n) || ['feed', { tema: 'claro' }], O = useMemo(() => orientar(b, texto, fid, f.tema === 'dois' ? 'claro' : f.tema), [b, texto, fid, S.memoria.aprovados, S.refs]);
  const ops = (l, s) => [['', `Pela copy: ${nomeDe(l, s)}`], ...l], usa = b.memoria !== false;
  return html`<div class="grade-c"><label class="campo"><span class="rot">Segmento</span><select value=${b.segmento} onChange=${(e) => poe({ segmento: e.target.value })}>${ops(SEGMENTOS, sug.segmento).map(([k, n]) => html`<option value=${k} selected=${k === b.segmento}>${n}</option>`)}</select></label><label class="campo"><span class="rot">Objetivo</span><select value=${b.objetivo} onChange=${(e) => poe({ objetivo: e.target.value })}>${ops(OBJETIVOS, sug.objetivo).map(([k, n]) => html`<option value=${k} selected=${k === b.objetivo}>${n}</option>`)}</select></label><${Campo} rot="Nicho" v=${b.nicho} muda=${(v) => poe({ nicho: v })} placeholder=${sug.nicho || 'Se fizer diferença'} list="nichos" /><${Campo} rot="Público" v=${b.publico} muda=${(v) => poe({ publico: v })} placeholder="Com quem a peça fala" /></div><datalist id="nichos">${NICHOS.map((n) => html`<option value=${n} />`)}</datalist>
    <div class="lembra"><button type="button" class="opcao" aria-pressed=${usa} onClick=${() => poe({ memoria: !usa })}><i class="ponto" /><b>Aprender com os aprovados</b><small>${usa ? 'A copy e o que você escolher continuam valendo' : 'Só marca, copy e as suas escolhas'}</small></button>
      ${!usa ? null : O.rec.aprovados.length ? html`<div><p class="q" style="margin-bottom:16px">${pl(O.rec.aprovados.length, 'aprovado parecido', 'aprovados parecidos')} com este pedido.</p><div class="fila" style="gap:18px">${O.rec.aprovados.slice(0, 4).map(({ m, por }) => html`<a href=${'#/memoria/aprovados/' + m.pecaId} style="width:132px"><${DaVersao} p=${m} n=${m.versao} larg=${132} /><b class="num" style="display:block;margin-top:8px;font-weight:500">${m.codigo}</b><span class="q3">${por.slice(0, 2).join(', ')}</span></a>`)}</div>${O.licoes.length > 0 && html`<ul class="pontos" style="margin-top:20px">${O.licoes.slice(0, 6).map((l) => html`<li>${l.texto} <span class="q3">${l.n} de ${l.total}${l.padrao ? '' : ', só indício'}</span></li>`)}</ul>`}</div>` : html`<p class="q">${S.memoria.aprovados.length ? 'Nenhum aprovado parecido com este pedido. Valem a marca e a copy.' : 'A memória começa na primeira aprovação. Até lá valem a marca e a copy.'}</p>`}</div>`;
}

function Abertura() {
  const cv = useRef(), r = useVisto();
  useEffect(() => globo(cv.current, nosDaRede(), (n) => n.abrir()) || undefined, [S.pronto, S.pecas.length, S.memoria.aprovados.length]);
  const descer = () => document.getElementById('briefing').scrollIntoView({ behavior: 'smooth' });
  return html`<section class="hero" ref=${r}><div class="palavra" aria-hidden="true">Criativo</div><canvas ref=${cv} aria-label="Globo terrestre girando, com a rede de criativos por cima: cada ponto é uma peça, cada arco uma relação real entre elas." role="img" />
    <div class="esq"><${Titulo} tag="h1" l=${[marcaPropria() ? 'Suas peças,' : 'Peças da Tutory,', 'da copy ao arquivo.']} /></div>
    <div class="dir entra"><p>Cada ponto é uma peça; cada arco, uma relação real entre elas. Arraste para girar e toque num ponto para abrir.</p><${Pilula} onClick=${descer}>Começar<//></div>
    <div class="desce"><button type="button" class="redondo" aria-label="Ir para o briefing" onClick=${descer}><${Ic} n="desce" t="22" /><${Ic} n="desce" t="22" /></button></div></section>`;
}

function Copy({ b, poe, copies }) {
  const [modo, setModo] = useState('colar'); const cs = copies.length ? copies : [copyVazia()];
  const [loc, setLoc] = useState(null); const lista = loc || cs; useEffect(() => { if (modo === 'colar') setLoc(null); }, [modo]);
  const mud = (i, k, v) => { const n = lista.map((c, j) => j === i ? { ...c, [k]: v } : c); setLoc(n); poe({ colado: escrever(n.map((c) => ({ ...c, itens: c.itens.filter((x) => x.trim()) }))) }); };
  const canais = [...new Set(Object.entries(b.formatos).filter(([, f]) => f.n).map(([k]) => formato(k).canal))];
  const nomeCanal = { feed: 'Feed e carrossel', stories: 'Stories', anuncio: 'Anúncio', comunidade: 'Comunidade', popup: 'Pop-up', linkedin: 'LinkedIn', tiktok: 'TikTok' };
  return html`<div style="margin-bottom:30px"><${Alterna} nome="Como preencher a copy" v=${modo} muda=${setModo} ops=${[['colar', 'Colar inteira'], ['campos', 'Campo por campo']]} /></div>
    <div class="duas">
      ${modo === 'colar' ? html`<textarea class="papel" aria-label="Copy das peças" data-lenis-prevent placeholder=${EXEMPLO} value=${b.colado} onInput=${(e) => poe({ colado: e.target.value })} spellcheck="true" lang="pt-BR" />`
      : html`<div class="blocos">${lista.map((c, i) => html`<fieldset key=${i}><legend><span>Copy ${i + 1}</span>${lista.length > 1 && html`<button type="button" class="acao" onClick=${() => { const n = lista.filter((_, j) => j !== i); setLoc(n); poe({ colado: escrever(n) }); }}><${Ic} n="lixo" t="16" />Tirar</button>`}</legend>
        ${CAMPOS.map(([k, n]) => k === 'itens' ? html`<${Campo} rot="Itens, um por linha" area linhas="3" v=${c.itens.join('\n')} muda=${(v) => mud(i, k, v.split('\n'))} />` : html`<${Campo} rot=${n} area=${k === 'titulo' || k === 'apoio'} v=${c[k]} muda=${(v) => mud(i, k, v)} placeholder=${{ rotulo: 'Se vazio, usa o nome do produto', cta: 'Se vazio, usa o padrão do canal', etiqueta: marcaPropria() ? 'Nome · Cargo' : 'Nome · Time Tutory', numero: 'Só número confirmado' }[k] || ''} />`)}</fieldset>`)}
        <button type="button" class="acao" onClick=${() => setLoc([...lista, copyVazia()])}><${Ic} n="mais" t="16" />Outra copy</button></div>`}
      <div><p class="q" style="margin-bottom:18px">${copies.length ? `${pl(copies.length, 'copy lida', 'copies lidas')}. Em carrossel, cada uma vira uma página.` : 'O que for lido aparece aqui. O texto entra como veio, nada é reescrito.'}</p>
        ${copies.map((c) => html`<div class="lida"><dl>${CAMPOS.map(([k, n]) => { const v = c[k]; if (!v || (Array.isArray(v) && !v.length)) return null; return html`<dt>${n}</dt><dd>${k === 'titulo' ? html`<${ComDestaque} t=${b.destacar && !c.numero ? destacarFinal(v) : v} />` : Array.isArray(v) ? v.map((x) => html`<div><${ComDestaque} t=${x} /></div>`) : html`<${ComDestaque} t=${v} />`}</dd>`; })}</dl></div>`)}
        ${copies.length > 0 && html`<button type="button" class="opcao" style="margin-top:8px" aria-pressed=${b.destacar} onClick=${() => poe({ destacar: !b.destacar })}><i class="ponto" /><b>Destacar o final do título sozinho</b><small>Ou marque você com *asteriscos*</small></button>`}</div>
    </div>
    <div class="ctas">${canais.map((k) => html`<${Campo} rot=${`CTA de ${nomeCanal[k]}`} v=${b.ctas[k] ?? CTA[k]} muda=${(v) => poe({ ctas: { ...b.ctas, [k]: v } })} />`)}</div>`;
}

export function Fotos({ sel, toca, tipos, inicial }) {
  useEstado(); const ks = Object.keys(TIPOS_FOTO).filter((k) => (!tipos || tipos.includes(k)) && todasFotos().some((f) => f.tipo === k)), [t, setT] = useState(inicial && ks.includes(inicial) ? inicial : ks.includes('pessoa') ? 'pessoa' : ks[0]), [q, setQ] = useState(''), [tm, setTm] = useState(''), [grande, setGrande] = useState(false), [apaga, setApaga] = useState(false), [mk, setMk] = useState([]);
  const doTipo = todasFotos().filter((f) => f.tipo === t), times = [...new Set(doTipo.map((f) => f.time).filter(Boolean))].sort(), acha = (x) => (!tm || x.time === tm) && (!q || `${x.nome} ${x.time || ''}`.toLowerCase().includes(q.toLowerCase())), lista = doTipo.filter(acha);
  const sobe = async (fs) => { for (const f of fs) { const r = await tentar(() => enviarFoto(f)); if (r) { toca(r); setT('enviada'); } } };
  const marca = (f) => setMk(mk.includes(f.id) ? mk.filter((x) => x !== f.id) : [...mk, f.id]);
  const sai = () => { setApaga(false); setMk([]); };
  const exclui = () => { const ids = mk, nomes = ids.length === 1 ? (foto(ids[0]) || {}).nome : ''; excluirFotos(ids); sai(); dizer(nomes ? `${nomes} saiu das imagens.` : `${pl(ids.length, 'foto excluída', 'fotos excluídas')}.`, ['Desfazer', () => voltarFotos(ids)]); };
  const barra = html`<div class="abas" role="tablist">${ks.map((k) => html`<button type="button" role="tab" aria-selected=${t === k} class=${t === k ? 'aceso' : ''} onClick=${() => { setT(k); setTm(''); }}><i class="ponto" />${TIPOS_FOTO[k]}</button>`)}<input class="busca-f" type="search" value=${q} placeholder="Buscar nome ou time" aria-label="Buscar imagem por nome ou time" onInput=${(e) => setQ(e.target.value)} /></div>
    <div class="ft-acoes">${times.length > 1 && html`<${Sel} nome="Time" v=${tm} muda=${setTm} ops=${[['', 'Todos os times'], ...times.map((x) => [x, x])]} />`}<span class="q3">${pl(lista.length, 'imagem', 'imagens')}</span>
      <span class="fim">${apaga ? html`<span class="q3">${mk.length ? pl(mk.length, 'marcada', 'marcadas') : 'Toque nas fotos que quer excluir'}</span>${mk.length > 0 && html`<button type="button" class="acao perigo" onClick=${exclui}><${Ic} n="lixo" t="15" />Excluir ${mk.length}</button>`}<button type="button" class="acao" onClick=${sai}>Cancelar</button>` : html`<button type="button" class="acao" onClick=${() => setApaga(true)}><${Ic} n="lixo" t="15" />Excluir fotos</button>`}${!grande && html`<button type="button" class="acao" onClick=${() => setGrande(true)}><${Ic} n="mais" t="15" />Abrir tudo</button>`}</span></div>`;
  const grade = html`<div class=${'fotos' + (grande ? ' grande' : '') + (apaga ? ' apagando' : '')} data-lenis-prevent-horizontal>${!apaga && html`<${Soltar} class="solta" recebe=${sobe}><${Ic} n="subir" t="22" /><span>Enviar foto, print ou recorte</span><//>`}
      ${lista.map((f) => { const on = apaga ? mk.includes(f.id) : sel.includes(f.id); return html`<button type="button" key=${f.id} class=${'fotoe' + (['tela', 'recorte'].includes(f.tipo) ? ' contem' : '') + (apaga && on ? ' sai' : '')} aria-pressed=${on} onClick=${() => apaga ? marca(f) : toca(f)}><img src=${f.mini} loading="lazy" alt="" /><span><i class=${'ponto' + (on ? ' aceso' : '')} />${f.nome}${f.time ? html`<small class="q3"> ${f.time}</small>` : ''}</span></button>`; })}</div>`;
  return html`${barra}${grade}${grande && html`<${Gaveta} larga nome="Escolha quem aparece" fechar=${() => { setGrande(false); sai(); }}><h2 style="font-size:30px;margin:0 50px 6px 0">Escolha quem aparece</h2><p class="q" style="margin-bottom:22px">${sel.length ? pl(sel.length, 'imagem escolhida', 'imagens escolhidas') : 'Nenhuma escolhida ainda.'} Busque por nome, filtre por time e toque para escolher.</p>${barra}${grade}<//>`}`;
}

export function Inicio() {
  useEstado(); const [anda, setAnda] = useState(null), b = { ...briefingVazio(), ...(S.rascunho || {}) };
  const poe = (m) => { S.rascunho = { ...briefingVazio(), ...(S.rascunho || {}), ...m }; gravar('rascunho'); };
  const plano = useMemo(() => planejar(b), [b.colado, b.formatos, b.produto]); const bb = b.produto === 'blackbook', norte = b.refId && todasRefs().find((r) => r.id === b.refId);
  const tmed = (() => { const l = S.pecas.map((p) => p.tempos && p.tempos.gerar).filter(Boolean); return l.length ? l.reduce((s, v) => s + v, 0) / l.length : null; })();
  const fmtMuda = (id, m) => { const fs = (S.rascunho || b).formatos || {}, a = fs[id] || { n: 0, tema: 'claro' }; poe({ formatos: { ...fs, [id]: { ...a, ...m } } }); };
  const falta = !plano.pecas ? 'Escolha ao menos um formato.' : !plano.copies.length && !b.nome.trim() ? 'Dê um nome ou cole a copy.' : '';
  const vai = async () => {
    setAnda([0, plano.pecas]); const n = await tentar(() => gerar(b, (k, t) => setAnda([k, t]))); setAnda(null);
    if (n) { dizer(`${pl(n.length, 'peça pronta', 'peças prontas')}.`); ir('/pecas/' + n[0].lote); }
  };
  const fotosSel = b.fotos.filter((id) => foto(id));
  return html`<main><${Abertura} />
    <${Secao} id="briefing" titulo=${['Dê um nome', 'à campanha.']} lead="É ele que agrupa as peças e entra no nome dos arquivos.">
      <div class="gigante"><label class="sr" for="nome">Nome da campanha</label><input id="nome" value=${b.nome} placeholder="volta às aulas" autocomplete="off" maxlength="60" onInput=${(e) => poe({ nome: e.target.value })} /><i class="fio" /></div>
      <div class="opcoes" role="radiogroup" aria-label="Produto">${PRODUTOS.map((p) => html`<button type="button" role="radio" aria-checked=${b.produto === p.id} class="opcao" onClick=${() => poe({ produto: p.id })}><i class="ponto" /><b>${p.nome}</b><small>${p.linha}</small></button>`)}</div><//>
    <${Secao} titulo=${['Escolha', 'os formatos.']} lead=${bb ? 'No Black Book o fundo é sempre preto e Gold.' : 'Nos formatos soltos, a quantidade é de opções por copy. No carrossel, é de páginas. A medida em pixels é livre: troque largura e altura do jeito que quiser.'}>
      <div class="linhas">${FORMATOS.map((F) => { const f = b.formatos[F.id] || { n: 0, tema: 'claro' }; return html`<div class=${'lin fmt' + (f.n ? ' aceso' : '')}><button type="button" class="nome" aria-pressed=${!!f.n} onClick=${() => fmtMuda(F.id, { n: f.n ? 0 : 1 })}><i class=${'ponto' + (f.n ? ' aceso' : '')} />${F.nome}</button><${Medida} F=${F} f=${f} ligado=${!!f.n} muda=${(m) => fmtMuda(F.id, m)} />${bb ? html`<span class="q">Preto e Gold</span>` : html`<${Alterna} nome=${'Fundo de ' + F.nome} desligado=${!f.n} v=${f.tema} muda=${(v) => fmtMuda(F.id, { tema: v })} ops=${[['claro', 'Claro'], ['escuro', 'Escuro'], ['dois', 'Os dois']]} />`}<${Passo} nome=${F.nome} v=${f.n} muda=${(n) => fmtMuda(F.id, { n })} /></div>`; })}</div><//>
    <${Secao} titulo=${['Cole a copy', 'como ela veio.']} lead="Com ou sem rótulos. Três traços, ou marcas como Capa, Slide 2, Slide 3, separam uma página da outra."><${Copy} b=${b} poe=${poe} copies=${plano.copies} /><//>
    <${Secao} titulo=${['O que a casa', 'já sabe disso.']} lead="O contexto sai da copy. Corrija se precisar: é ele que busca os aprovados certos."><${Contexto} b=${b} poe=${poe} copies=${plano.copies} /><//>
    <${Secao} titulo=${['Escolha', 'quem aparece.']} lead=${fotosSel.length ? `${pl(fotosSel.length, 'imagem escolhida', 'imagens escolhidas')}. O sistema alterna entre elas.` : 'Se não escolher, a biblioteca da casa entra sem repetir rosto.'}>
      <${Fotos} sel=${b.fotos} toca=${(f) => poe({ fotos: b.fotos.includes(f.id) ? b.fotos.filter((x) => x !== f.id) : [...(S.rascunho ? S.rascunho.fotos || [] : b.fotos), f.id] })} />${fotosSel.length > 0 && html`<button type="button" class="acao" onClick=${() => poe({ fotos: [] })}><${Ic} n="fechar" t="15" />Soltar todas</button>`}<//>
    <${Secao} titulo=${['Defina', 'o norte.']} lead="Uma referência ou os modelos que podem entrar. Sem escolha, o modelo segue a copy.">
      ${norte ? html`<div class="norte" style="margin-bottom:34px"><img src=${norte.src} alt="" /><div><b>${norte.nome}</b><p class="q">${norte.campanha || 'Referência enviada'}${norte.nota ? `. ${norte.nota}` : ''}</p><button type="button" class="acao" onClick=${() => poe({ refId: null, layouts: [] })}>Soltar referência</button></div></div>` : html`<p style="margin-bottom:26px"><a class="elo" href="#/referencias">Escolher nas referências</a></p>`}
      <div class="mods">${LAYOUTS.filter((l) => l.id !== 'fecho').map((l) => html`<button type="button" class="opcao" aria-pressed=${b.layouts.includes(l.id)} onClick=${() => poe({ layouts: b.layouts.includes(l.id) ? b.layouts.filter((x) => x !== l.id) : [...b.layouts, l.id] })}><i class="ponto" /><b>${l.nome}</b><small>${l.uso}</small></button>`)}</div><//>
    <${Secao} titulo=${['Confira', 'a conta.']}>
      <div class="total"><div class="enorme" aria-label=${pl(plano.pecas, 'peça', 'peças')}>${anda ? anda[0] : plano.pecas}</div><div class="lado"><ul class="conta">${plano.linhas.map((l) => html`<li><span>${l.F.nome}</span><span>${l.conta}${l.aviso ? html`<br /><b class="alerta" style="font-weight:500">${l.aviso}</b>` : ''}</span></li>`)}<li><span>${pl(plano.paginas, 'arquivo', 'arquivos')}</span><span>${tmed ? `cerca de ${tempo(Math.max(1000, tmed * plano.pecas))} para montar` : 'tempo medido a partir da primeira leva'}</span></li></ul>
        ${falta ? html`<p class="q" style="margin-bottom:16px">${falta}</p>` : !plano.copies.length ? html`<p class="q" style="margin-bottom:16px">Sem copy colada: o título será o nome da campanha, para você escrever no editor.</p>` : null}
        <div style="display:flex;align-items:center;gap:24px"><${Pilula} disabled=${!!falta || !!anda} onClick=${vai}>${anda ? 'Montando' : `Gerar ${pl(plano.pecas, 'peça', 'peças')}`}<//>${' '}<button type="button" class="acao" onClick=${() => { const a = S.rascunho; S.rascunho = null; gravar('rascunho'); dizer('Briefing limpo.', ['Desfazer', () => { S.rascunho = a; gravar('rascunho'); }]); }}>Limpar</button></div>
        <p class="sr" aria-live="polite">${anda ? `${anda[0]} de ${anda[1]}` : ''}</p>${anda && html`<div class="anda"><i style=${`width:${anda[0] / anda[1] * 100}%`} /></div>`}</div></div><//>
    <footer class="rodape" aria-hidden="true"><b>${marcaPropria() ? identidade().nome || 'Criativos' : 'Tutory'}</b></footer></main>`;
}
