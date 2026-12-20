// Todas as peças, por campanha, com seleção e exportação em lote.
import { html, useState, useMemo, useEffect } from '../lib/preact-htm.js';
import { S, useEstado, apagarPecas, restaurarPecas, gravarPeca, abrirSaida, lerLixeira } from '../nucleo/dados.js';
import { CLIENTE } from '../config.js';
import { formato, temaDoc } from '../nucleo/marca.js';
import { duplicar } from '../nucleo/briefing.js';
import { exportar } from '../nucleo/exportar.js';
import { ESTADOS, nomeEstado, SEGMENTOS, contextoDe, nomeDe } from '../nucleo/memoria.js';
import { Ic, Pilula, Titulo, Alterna, Sel, Mini, Gaveta, dizer, ir, pl, bytes, tentar, useVisto } from '../ui.js';
import { Esteira } from '../palco.js';

const MARCA = [['baixada', 'Já baixadas'], ['noar', 'No ar'], ['nunca', 'Nunca baixadas']];

export function Exportador({ pecas, pagina = null, depois }) {
  const [tipo, setTipo] = useState('png'), [esc, setEsc] = useState('1'), [onde, setOnde] = useState('baixar'), [q, setQ] = useState('92'), [an, setAn] = useState(null);
  const vai = async () => {
    setAn([0, 1]); const r = await tentar(() => exportar(pecas, { tipo, escala: +esc, qualidade: +q / 100, pagina, destino: onde }, (k, t) => setAn([k, t]))); setAn(null);
    if (r) { dizer(`${pl(r.n, 'arquivo', 'arquivos')}, ${bytes(r.bytes)}${r.onde ? `, em ${r.onde}` : ''}.`, r.onde ? ['Abrir pasta', () => tentar(abrirSaida)] : null); depois && depois(); }
  };
  return html`<${Alterna} nome="Tipo de arquivo" v=${tipo} muda=${setTipo} ops=${[['png', 'PNG'], ['jpg', 'JPEG'], ['pdf', 'PDF']]} />
    <${Sel} nome="Tamanho" v=${esc} muda=${setEsc} ops=${[['1', 'Tamanho real'], ['2', 'Dobro, 2x']]} />
    ${tipo !== 'png' && html`<${Sel} nome="Qualidade" v=${q} muda=${setQ} ops=${[['98', 'Qualidade máxima'], ['92', 'Qualidade alta'], ['80', 'Arquivo leve']]} />`}
    ${!CLIENTE && html`<${Sel} nome="Destino" v=${onde} muda=${setOnde} ops=${[['baixar', 'Baixar'], ['pasta', 'Gravar na pasta saida']]} />`}
    <${Pilula} class="peq" disabled=${!!an || !pecas.length} onClick=${vai}>${an ? `${an[0]} de ${an[1]}` : onde === 'pasta' ? 'Gravar' : 'Baixar'}<//>`;
}

export function Pecas({ p: [lote] }) {
  useEstado(); const r = useVisto(), [sel, setSel] = useState([]), [camp, setCamp] = useState(''), [fm, setFm] = useState(''), [st, setSt] = useState(''), [sg, setSg] = useState(''), [lix, setLix] = useState(null), [soLote, setSoLote] = useState(lote || '');
  const l = S.pecas.filter((p) => (!camp || p.campanha === camp) && (!fm || p.formatoId === fm) && (!st || p.status === st || st === 'baixada' && p.exportacoes > 0 || st === 'noar' && p.noAr || st === 'nunca' && !p.exportacoes) && (!sg || contextoDe(p).segmento === sg) && (!soLote || p.lote === soLote));
  const chaveE = l.map((p) => p.id).join(), passando = useMemo(() => [...l].sort((a, b) => b.criada - a.criada).slice(0, 24), [chaveE, S.pecas]), campanhas = [...new Set(S.pecas.map((p) => p.campanha))], grupos = useMemo(() => { const g = new Map(); for (const p of l) { if (!g.has(p.campanha)) g.set(p.campanha, []); g.get(p.campanha).push(p); } for (const v of g.values()) v.sort((a, b) => a.criada - b.criada); return [...g]; }, [l.length, camp, fm, st, sg, soLote, S.pecas]);
  const marca = (p) => setSel(sel.includes(p.id) ? sel.filter((x) => x !== p.id) : [...sel, p.id]), esc = S.pecas.filter((p) => sel.includes(p.id));
  const apaga = async (ps) => { if (await tentar(async () => { await apagarPecas(ps); return 1; })) { setSel([]); dizer(`${pl(ps.length, 'peça apagada', 'peças apagadas')}.`, ['Desfazer', () => tentar(() => restaurarPecas(ps))]); } };
  const abreLix = () => tentar(async () => setLix(await lerLixeira()));
  if (!S.pecas.length) return html`<main class="pagina"><section class="secao" ref=${r}><div class="vazio"><${Titulo} tag="h1" l=${['Nenhuma peça', 'por enquanto.']} /><p class="lead entra">Cole a copy, escolha os formatos e o estúdio monta a primeira leva.</p><${Pilula} onClick=${() => ir('/')}>Criar peças<//><p style="margin-top:22px"><button type="button" class="acao" onClick=${abreLix}>Ver a lixeira</button></p></div>${lix && html`<${Lixeira} l=${lix} fechar=${() => setLix(null)} />`}</section></main>`;
  return html`<main class="pagina" style="padding-bottom:140px"><section class="secao" ref=${r}><header class="cab"><${Titulo} tag="h1" l=${soLote && l.length ? [l.length === 1 ? 'Pronta' : 'Prontas', 'para editar.'] : ['Peças', 'em movimento.']} /><p class="lead entra">${soLote && l.length ? `${pl(l.length, 'peça criada', 'peças criadas')} agora. ${matchMedia("(hover: none)").matches || innerWidth < 768 ? "Toque" : "Clique"} numa para editar.` : `${pl(S.pecas.length, 'peça', 'peças')} em ${pl(campanhas.length, 'campanha', 'campanhas')}. ${matchMedia("(hover: none)").matches || innerWidth < 768 ? "Toque numa para editar." : "Passe o mouse para parar e clique para editar."}`}</p></header>${passando.length > 0 && html`<${Esteira} pecas=${passando} titulo="Criações recentes" />`}
    <div class="filtros"><${Sel} nome="Campanha" v=${camp} muda=${setCamp} ops=${[['', 'Todas as campanhas'], ...campanhas.map((c) => [c, c])]} /><${Sel} nome="Formato" v=${fm} muda=${setFm} ops=${[['', 'Todos os formatos'], ...[...new Set(S.pecas.map((p) => p.formatoId))].map((f) => [f, formato(f).nome])]} /><${Sel} nome="Situação" v=${st} muda=${setSt} ops=${[['', 'Qualquer situação'], ...ESTADOS, ...MARCA]} /><${Sel} nome="Segmento" v=${sg} muda=${setSg} ops=${[['', 'Todos os segmentos'], ...SEGMENTOS]} />${soLote && html`<button type="button" class="acao" aria-pressed="true" onClick=${() => setSoLote('')}><i class="ponto" />Só a última leva<${Ic} n="fechar" t="14" /></button>`}
      <div class="fim"><button type="button" class="acao" onClick=${abreLix}><${Ic} n="lixo" t="16" />Lixeira</button><button type="button" class="acao" onClick=${() => setSel(sel.length === l.length ? [] : l.map((p) => p.id))}>${sel.length && sel.length === l.length ? 'Soltar todas' : 'Selecionar todas'}</button></div></div>
    ${!l.length && html`<p class="q" style="padding:60px 0">Nenhuma peça com esses filtros.</p>`}
    ${grupos.map(([c, ps]) => html`<section class="camp" key=${c}><header><h3>${c}</h3><span class="q3">${pl(ps.length, 'peça', 'peças')}</span></header><div class="fila">${ps.map((p) => { const lg = p.w > p.h ? 400 : p.h / p.w > 1.5 ? 178 : 226; return html`<article class="pc" key=${p.id} style=${`width:min(100%,${lg}px)`}><a class="ver" href=${'#/peca/' + p.id}><${Mini} p=${p} larg=${lg} /></a>
      <div class="leg"><button type="button" aria-pressed=${sel.includes(p.id)} aria-label=${'Selecionar ' + p.codigo} onClick=${() => marca(p)}><i class="ponto" /><span class="num">${p.codigo}</span></button><span class="t q" title=${p.nome}>${p.paginas.length > 1 ? pl(p.paginas.length, 'página', 'páginas') : temaDoc(p.tema).nome}</span>${lg > 200 && html`<span class="q3">${p.noAr ? 'No ar' : nomeEstado(p.status)}</span>`}</div></article>`; })}</div></section>`)}</section>
    ${esc.length > 0 && html`<div class="barra" role="region" aria-label="Ações da seleção"><span class="num">${pl(esc.length, 'escolhida', 'escolhidas')}</span><button type="button" class="acao" onClick=${() => { const v = !esc.every((p) => p.noAr); esc.forEach((p) => { p.noAr = v; gravarPeca(p); }); dizer(v ? 'Marcadas como no ar.' : 'Fora do ar.'); }}>${esc.every((p) => p.noAr) ? 'Tirar do ar' : 'Marcar no ar'}</button><button type="button" class="acao" aria-label="Duplicar" title="Duplicar" onClick=${async () => { for (const p of esc) await gravarPeca(duplicar(p)); dizer('Cópia feita.'); setSel([]); }}><${Ic} n="copia" /></button><button type="button" class="acao" aria-label="Apagar" title="Apagar" onClick=${() => apaga(esc)}><${Ic} n="lixo" /></button><${Exportador} pecas=${esc} /><button type="button" class="acao" aria-label="Soltar seleção" onClick=${() => setSel([])}><${Ic} n="fechar" /></button></div>`}${lix && html`<${Lixeira} l=${lix} fechar=${() => setLix(null)} />`}</main>`;
}
function Lixeira({ l, fechar }) {
  const [v, setV] = useState([...l].sort((a, b) => a.apagada < b.apagada ? 1 : -1)), volta = (x) => tentar(async () => { await restaurarPecas([x.peca]); setV(v.filter((y) => y !== x)); dizer(`${x.peca.codigo} de volta.`); });
  return html`<${Gaveta} nome="Lixeira" fechar=${fechar}><h2 style="font-size:30px;margin:0 50px 6px 0">Lixeira</h2><p class="q" style="margin-bottom:26px">Peça apagada fica aqui. As versões dela e o modelo aprovado não são apagados.</p>${!v.length && html`<p class="q">Vazia.</p>`}<div class="fila">${v.map((x) => html`<article class="pc" style="width:130px" key=${x.peca.id}><div class="ver"><${Mini} p=${x.peca} larg=${130} /></div><p style="margin-top:8px;font-size:13px"><span class="num">${x.peca.codigo}</span> <span class="q3">${new Date(x.apagada).toLocaleDateString('pt-BR')}</span></p><button type="button" class="acao" onClick=${() => volta(x)}>Restaurar</button></article>`)}</div><//>`;
}
