// A fila de aprovação: cada peça com a versão avaliada, a conferência dos doze critérios e quem decidiu o quê.
import { html, useState, useEffect } from '../lib/preact-htm.js';
import { S, useEstado, peca as achar } from '../nucleo/dados.js';
import { formato } from '../nucleo/marca.js';
import { ESTADOS, SEGMENTOS, nomeDe, contextoDe, historico } from '../nucleo/memoria.js';
import { Ic, Rola, Pilula, Titulo, Sel, Gaveta, Mini, ir, pl, useVisto } from '../ui.js';
import { Decisao, Historico, Qualidade, Versoes, quando } from './fluxo.js';

const DIZ = { criacao: 'Ainda sendo montadas', analise: 'Esperam uma segunda opinião', ajustes: 'Voltaram para mudar algo', aprovacao: 'Esperam a sua decisão', aprovado: 'Viraram modelo da casa', reprovado: 'Não seguem adiante', arquivado: 'Guardadas, fora do caminho' };
const VAZIO = { aprovacao: ['Nada esperando decisão.', 'Abra uma peça e envie para aprovação quando ela estiver pronta.'], analise: ['Ninguém em análise.', 'Mande uma peça para análise quando quiser uma segunda opinião antes da aprovação.'], ajustes: ['Nenhum ajuste pedido.', 'Peça devolvida com alterações aparece aqui.'] };
export function Aprovacao({ p: [id0] }) {
  useEstado(); const r = useVisto(), conta = Object.fromEntries(ESTADOS.map(([k]) => [k, S.pecas.filter((x) => x.status === k).length])), [st, setSt] = useState((id0 && (achar(id0) || {}).status) || (conta.aprovacao ? 'aprovacao' : (ESTADOS.find(([k]) => conta[k] && k !== 'arquivado') || ['aprovacao'])[0])), [camp, setCamp] = useState(''), [id, setId] = useState(id0 || '');
  useEffect(() => { const x = id0 && achar(id0); if (x) { setId(id0); setSt(x.status); } }, [id0]);
  const l = S.pecas.filter((x) => x.status === st && (!camp || x.campanha === camp)), at = id && achar(id), [n, sub] = VAZIO[st] || ['Nada nesta situação.', ''];
  return html`<main class="pagina"><section class="secao" ref=${r}><header class="cab"><${Titulo} tag="h1" l=${['Quem decide', 'e por quê.']} /><p class="lead entra">Só o que é aprovado aqui vira modelo e ensina a próxima criação. Aprovação não quer dizer desempenho.</p></header>
    <div class="estados" role="tablist" aria-label="Situação">${ESTADOS.map(([k, t]) => html`<button type="button" role="tab" class="cristal" aria-selected=${st === k} onClick=${() => setSt(k)}><span class="es-t"><i class=${'ponto' + (st === k ? ' aceso' : '')} />${t}</span><b class="num"><${Rola} v=${conta[k]} /></b><small>${DIZ[k]}</small></button>`)}</div>
    <div class="filtros"><${Sel} nome="Campanha" v=${camp} muda=${setCamp} ops=${[['', 'Todas as campanhas'], ...[...new Set(S.pecas.map((x) => x.campanha))].map((c) => [c, c])]} /><span class="q3 fim">${pl(l.length, 'peça', 'peças')}</span></div>
    ${!l.length ? html`<div class="vazio"><h2>${n}</h2><p class="lead">${sub}</p><${Pilula} onClick=${() => ir('/pecas')}>Ver as peças<//></div>` : html`<div class="fila" style="padding-top:34px">${l.map((x) => { const lg = x.w > x.h ? 380 : x.h / x.w > 1.5 ? 170 : 220, h = historico(x).pop(); return html`<article class="pc" key=${x.id} style=${`width:min(100%,${lg}px)`}><button type="button" class="ver" style="width:100%" aria-label=${'Avaliar ' + x.codigo} onClick=${() => setId(x.id)}><${Mini} p=${x} larg=${lg} /></button><div class="leg"><span class="num">${x.codigo}</span><span class="t q">${formato(x.formatoId).nome}</span></div><p class="q3">${h ? `${h.quem}, ${quando(h.em)}` : x.campanha}</p></article>`; })}</div>`}</section>
    ${at && html`<${Avaliar} key=${at.id} p=${at} fechar=${() => setId('')} />`}</main>`;
}
export function Avaliar({ p, fechar }) {
  const [i, setI] = useState(0), [aba, setAba] = useState('q'), c = contextoDe(p);
  return html`<${Gaveta} nome=${'Avaliar ' + p.codigo} larga fechar=${fechar}><h2 style="font-size:30px;margin:0 50px 4px 0">${p.codigo}</h2><p class="q" style="margin-bottom:22px">${p.campanha}, ${p.nome}. ${nomeDe(SEGMENTOS, c.segmento)}${c.nicho ? `, ${c.nicho}` : ''}.</p>
    <div class="avalia"><div><${Mini} key=${i} p=${p} i=${i} larg=${420} />${p.paginas.length > 1 && html`<div class="abas" style="gap:2px;margin-top:8px">${p.paginas.map((_, k) => html`<button type="button" class="num" style="min-width:36px;justify-content:center" aria-selected=${k === i} onClick=${() => setI(k)}>${k + 1}</button>`)}</div>`}<a class="acao" href=${'#/peca/' + p.id + '/fluxo'}>Abrir no editor<${Ic} n="seta" t="15" /></a></div>
      <div><${Decisao} peca=${p} /></div></div>
    <div class="abas" role="tablist" style="margin:34px 0 18px">${[['q', 'Qualidade'], ['h', 'Histórico'], ['v', 'Versões']].map(([k, t]) => html`<button type="button" role="tab" aria-selected=${aba === k} class=${aba === k ? 'aceso' : ''} onClick=${() => setAba(k)}><i class="ponto" />${t}</button>`)}</div>
    ${aba === 'q' ? html`<${Qualidade} peca=${p} />` : aba === 'h' ? html`<${Historico} p=${p} />` : html`<${Versoes} p=${p} />`}<//>`;
}
