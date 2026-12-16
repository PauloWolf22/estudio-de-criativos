// Parecer dos conselheiros e ficha técnica: usados no editor, no Conselho e nos Cálculos.
import { html, useState, useEffect } from '../lib/preact-htm.js';
import { S, gravar, pedirParecer, temClaude } from '../nucleo/dados.js';
import { olhar } from '../nucleo/aplicar.js';
import { registrarConselho } from '../nucleo/memoria.js';
import { Aplicar } from './fluxo.js';
import { CONSELHEIROS, NIVEIS, textoParecer } from '../nucleo/conselho.js';
import { imagem } from '../nucleo/exportar.js';
import { Ic, fmt, pct, pl, tempo, bytes, tentar } from '../ui.js';

const cofre = new Map();
export async function analisarPagina(p, i, versao) {
  const k = p.id + '/' + i, v = versao ?? p.alterada, g = cofre.get(k); if (g && g.v === v && g.n === S.pecas.length) return g.r;
  const r = await olhar(p, i); cofre.set(k, { v, n: S.pecas.length, r }); return r;
}
export function useAnalise(p, i, versao) {
  const [a, setA] = useState(null);
  useEffect(() => { let vivo = true; const t = setTimeout(() => analisarPagina(p, i, versao === undefined ? undefined : 'e' + versao).then((r) => { if (vivo) setA(r); }, (e) => { if (vivo) setA({ erro: e.message }); }), a ? 450 : 30); return () => { vivo = false; clearTimeout(t); }; }, [p && p.id, i, versao ?? (p && p.alterada)]);
  return a;
}
const ign = (p) => S.conselho.ignorados[p.id] || [];
export const abertos = (p, achados) => achados.filter((a) => !ign(p).includes(a.pagina + '/' + a.id));
const ignora = (p, a, volta) => { const k = a.pagina + '/' + a.id, l = ign(p); S.conselho.ignorados = { ...S.conselho.ignorados, [p.id]: volta ? l.filter((x) => x !== k) : [...l, k] }; gravar('conselho'); registrarConselho(p, a, volta ? 'desfeito' : 'ignorado'); };

let claude = null;
export function Achados({ peca, i, analise, aplicar, mostrar, abrir, compacto, quem, versao, preparar, pronto }) {
  const [vendo, setVendo] = useState(false), [tem, setTem] = useState(claude), [pede, setPede] = useState(null);
  useEffect(() => { if (claude === null) temClaude().then((t) => { claude = t; setTem(t); }); }, []);
  if (!analise) return html`<p class="q">Medindo a peça.</p>`; if (analise.erro) return html`<p class="alerta">Não consegui medir: ${analise.erro}</p>`;
  const lista = abertos(peca, analise.achados), fora = analise.achados.filter((a) => !lista.includes(a));
  const parecer = async (c) => { setPede(c.id); await tentar(async () => { const r = await pedirParecer(textoParecer(c, peca, i, analise.m, analise.achados), await imagem(peca, i, 'jpg', { qualidade: 0.85 })); const k = peca.id + '/' + i; S.conselho.pareceres = { ...S.conselho.pareceres, [k]: { ...(S.conselho.pareceres[k] || {}), [c.id]: { ...r, em: Date.now() } } }; gravar('conselho'); }); setPede(null); };
  return html`<${Aplicar} peca=${peca} pagina=${peca.paginas.length > 1 && compacto ? i : null} versao=${versao} preparar=${preparar} pronto=${pronto} />${CONSELHEIROS.filter((c) => !quem || quem === c.id).map((c) => { const l = lista.filter((a) => a.quem === c.id), pr = (S.conselho.pareceres[peca.id + '/' + i] || {})[c.id];
    return html`<section class=${compacto ? 'gp' : ''} style=${compacto ? '' : 'margin-bottom:60px'}><h4 style="display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-weight:500;font-size:${compacto ? 15 : 22}px;font-stretch:110%"><span>${c.nome}<span class="q" style="font-size:13.5px;font-weight:450;margin-left:10px">${c.area}</span></span><span class="q3">${l.length ? pl(l.length, 'ponto', 'pontos') : 'nada a apontar'}</span></h4>
      ${pr && html`<div class="parecer"><p><b>${pr.veredito}</b></p>${pr.funciona && html`<p class="q">${pr.funciona}</p>`}${(pr.conselhos || []).map((x) => html`<p><b>${x.titulo}.</b> <span class="q">${x.porque}</span></p>`)}<p class="q3">Parecer do Claude em ${new Date(pr.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</p></div>`}
      ${l.map((a) => html`<div class="achado" key=${a.id}><span class=${'niv ' + a.nivel}>${NIVEIS[a.nivel]}</span><div>${a.camada && mostrar ? html`<button type="button" class="ponteiro" onClick=${() => mostrar(a)}><b>${a.titulo}</b></button>` : html`<b>${a.titulo}</b>`}<p>${a.porque}</p>${a.habito && html`<p class="q3">${a.habito.sim + a.habito.nao > 1 ? `Neste segmento a equipe aplicou ${a.habito.sim} e dispensou ${a.habito.nao}` : a.habito.sim ? 'Já foi aplicado uma vez neste segmento' : 'Já foi dispensado uma vez neste segmento'}${a.habito.aprovadasSim + a.habito.aprovadasNao ? `, com ${a.habito.aprovadasSim + a.habito.aprovadasNao} aprovadas depois` : ''}.${a.solta ? ' Por isso pesa menos aqui.' : ''}</p>`}</div><div class="at">${a.corrigir && aplicar && html`<button type="button" class="acao" style="color:var(--luz-clara)" onClick=${() => { aplicar(a); registrarConselho(peca, a, 'aplicado'); }}>${a.rotulo}</button>`}${a.abrir && abrir && html`<button type="button" class="acao" style="color:var(--luz-clara)" onClick=${() => abrir(a.abrir, a)}>${a.rotulo}</button>`}<button type="button" class="acao" onClick=${() => ignora(peca, a)}>Ignorar</button></div></div>`)}
      ${tem && html`<button type="button" class="acao" style="margin-top:8px" disabled=${!!pede} onClick=${() => parecer(c)}><${Ic} n="mensagem" t="16" />${pede === c.id ? 'Olhando a peça, leva até um minuto' : pr ? 'Pedir novo parecer' : 'Pedir parecer do Claude'}</button>`}</section>`; })}
    ${fora.length > 0 && html`<button type="button" class="acao" onClick=${() => setVendo(!vendo)}>${pl(fora.length, 'ignorado', 'ignorados')}</button>${vendo && fora.map((a) => html`<div class="ln"><span>${a.titulo}</span><button type="button" class="acao" onClick=${() => ignora(peca, a, true)}>Trazer de volta</button></div>`)}`}`;
}

export function Ficha({ peca: p, i, analise }) {
  if (!analise) return html`<p class="q">Medindo a peça.</p>`; if (analise.erro) return html`<p class="alerta">${analise.erro}</p>`;
  const m = analise.m, L = (r, v, n) => html`<div class="medida"><span class="q">${r}</span><b>${v}</b>${n && html`<small>${n}</small>`}</div>`, nq = ['↖', '↗', '↙', '↘'];
  const eixo = `${Math.round(m.centro[0] * 100)}% × ${Math.round(m.centro[1] * 100)}%`;
  return html`<div>
    ${L('Contraste mais baixo', m.contrasteMin == null ? 'sem texto' : fmt(m.contrasteMin, 1) + ' : 1', 'Letra contra o pior trecho do fundo. Mínimo 4,5, ou 3 em texto grande.')}
    ${L('Título sobre o segundo texto', m.hierarquia ? fmt(m.hierarquia, 2) + ' vezes' : 'só um texto', 'Abaixo de 1,6 o título deixa de mandar.')}
    ${L('Menor texto no celular', m.menorTexto == null ? 'sem texto' : fmt(m.menorTexto, 1) + ' pt', 'Tamanho da letra numa tela de 390 de largura.')}
    ${L('Palavras', m.palavras, `Cerca de ${fmt(m.leitura, 0)} segundos de leitura, a 3,3 palavras por segundo.`)}
    ${L('Área de texto', pct(m.areaTexto, 0))}${L('Área livre', pct(m.livre, 0), 'Pedaços sem nenhum detalhe. Respiro, ou vazio.')}
    ${L('Centro do peso visual', eixo, 'Da esquerda e do topo. 50% × 50% é o meio exato.')}
    <div class="medida"><span class="q">Ocupação por quadrante</span><b></b><small style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px">${m.quadrantes.map((q, k) => html`<span style=${`background:rgba(127,166,255,${0.06 + q * 0.4});color:var(--tinta);padding:9px 10px;border-radius:3px`}>${['Alto esquerdo', 'Alto direito', 'Baixo esquerdo', 'Baixo direito'][k]} ${Math.round(q * 100)}%</span>`)}</small></div>
    ${L('Azul na área', pct(m.azul, 1))}
    <div class="medida"><span class="q">Cores que aparecem</span><b></b><small><span class="paleta" style="margin-top:4px">${m.cores.map((c) => html`<i style=${`background:${c.hex};flex:${c.p}`} title=${`${c.hex}, ${pct(c.p, 0)}`} />`)}</span><span style="display:block;margin-top:6px">${m.cores.slice(0, 4).map((c) => `${c.hex} ${pct(c.p, 0)}`).join(' · ')}</span></small></div>
    ${L('Camadas', p.paginas[i].camadas.length)}${L('Tempo de edição', p.tempos.edicao ? tempo(p.tempos.edicao) : 'sem edição')}${L('Montagem automática', p.tempos.gerar ? fmt(p.tempos.gerar) + ' ms' : 'sem dado')}
    ${L('Peso do arquivo', p.peso ? `${bytes(p.peso.bytes)} em ${p.peso.tipo === 'jpg' ? 'JPEG' : p.peso.tipo.toUpperCase()}` : 'ainda não baixada')}${L('Vezes baixada', p.exportacoes || 0)}</div>`;
}
