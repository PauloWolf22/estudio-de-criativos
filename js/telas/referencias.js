// Modelos da casa e referências enviadas: o norte dos próximos criativos.
import { html, useState, useEffect } from '../lib/preact-htm.js';
import { S, useEstado, gravar, enviarImagem, todasRefs } from '../nucleo/dados.js';
import { carregarImagem } from '../nucleo/motor.js';
import { lerReferencia } from '../nucleo/medidas.js';
import { LAYOUTS, layoutDoc } from '../nucleo/layouts.js';
import { FORMATOS, TEMAS, temaDoc, formato } from '../nucleo/marca.js';
import { analisarTrafego } from '../nucleo/trafego.js';
import { Ic, Pilula, Titulo, Sel, Soltar, Campo, Gaveta, dizer, pl, pct, fmt, tentar, useVisto } from '../ui.js';
import { usarNorte } from './inicio.js';
import { Esfera } from '../palco.js';

const formatoDe = (w, h) => FORMATOS.filter((f) => !['anuncio', 'anuncioStories', 'comunidade', 'linkedin'].includes(f.id)).sort((a, b) => Math.abs(Math.log(a.w / a.h) - Math.log(w / h)) - Math.abs(Math.log(b.w / b.h) - Math.log(w / h)))[0].id;

export function Referencias() {
  useEstado(); const r = useVisto(), [origem, setOrigem] = useState(S.refs.length ? '' : 'casa'), [lay, setLay] = useState(''), [tema, setTema] = useState(''), [ab, setAb] = useState(null);
  const sobe = async (fs) => {
    let n = 0; for (const a of fs) await tentar(async () => { const e = await enviarImagem(a, 1600), im = await carregarImagem(e.src), l = lerReferencia(im); S.refs = [{ id: 'ref_' + Date.now().toString(36) + n, src: e.src, nome: e.nome, campanha: '', origem: 'sua', layout: l.layout, tema: l.tema, formato: formatoDe(e.w, e.h), nota: '', link: '', tags: '', estado: 'referencia', criada: Date.now() }, ...S.refs]; n++; });
    if (n) { gravar('referencias'); setOrigem(''); dizer(`${pl(n, 'referência guardada', 'referências guardadas')}. Abra para dizer o que levar dela.`); }
  };
  const l = todasRefs().filter((x) => (!origem || x.origem === origem) && (!lay || x.layout === lay) && (!tema || x.tema === tema)), at = ab && todasRefs().find((x) => x.id === ab);
  return html`<main class="pagina"><section class="secao" ref=${r}><header class="cab"><${Titulo} tag="h1" l=${['O norte', 'dos criativos.']} /><p class="lead entra">Peças da casa e referências suas. Abra uma e use como ponto de partida.</p></header>
    <${Esfera} itens=${l} abrir=${(x) => setAb(x.id)}><p>O que você quer seguir?</p><${Soltar} class="esf-enviar" recebe=${sobe}><span class="esf-ic"><${Ic} n="subir" t="20" /></span><span><b>Enviar referência</b><small>Clique ou solte prints e anúncios</small></span><//><//>
    <div class="filtros" style="margin-bottom:30px"><${Sel} nome="Origem" v=${origem} muda=${setOrigem} ops=${[['', 'Todas'], ['casa', 'Modelos da casa'], ['sua', 'Enviadas']]} /><${Sel} nome="Modelo" v=${lay} muda=${setLay} ops=${[['', 'Qualquer modelo'], ...LAYOUTS.map((x) => [x.id, x.nome])]} /><${Sel} nome="Fundo" v=${tema} muda=${setTema} ops=${[['', 'Qualquer fundo'], ...Object.values(TEMAS).map((t) => [t.id, t.nome])]} /><span class="q3 fim">${pl(l.length, 'referência', 'referências')}</span></div>
    ${!l.length && html`<p class="q" style="padding:30px 0 60px">Nada com esses filtros.</p>`}
    <div class="mural">${l.map((x) => html`<button type="button" class="ref" key=${x.id} onClick=${() => setAb(x.id)}><img src=${x.src} loading="lazy" alt=${x.nome} /><span><b style="font-weight:500">${x.nome}</b><i class="q3" style="font-style:normal">${x.estado === 'evitar' ? 'Evitar' : x.aprovado ? 'Aprovada' : layoutDoc(x.layout).nome}</i></span></button>`)}</div></section>
    ${at && html`<${Detalhe} r=${at} fechar=${() => setAb(null)} />`}</main>`;
}

function Detalhe({ r, fechar }) {
  const sua = r.origem === 'sua', [a, setA] = useState(null); useEffect(() => { let v = true; carregarImagem(r.src).then((im) => { if (v && im) setA(lerReferencia(im)); }); return () => { v = false; }; }, [r.src]);
  const poe = (k) => (v) => { r[k] = v; S.refs = [...S.refs]; gravar('referencias'); }, usos = S.pecas.filter((p) => p.refId === r.id), tr = S.trafego.linhas.length ? analisarTrafego(S.trafego.linhas, S.pecas, S.trafego.vinculos).anuncios.filter((x) => x.peca && x.peca.refId === r.id) : [];
  const soma = tr.reduce((s, x) => [s[0] + x.cliques, s[1] + x.impressoes], [0, 0]);
  const apaga = () => { const l = S.refs; S.refs = S.refs.filter((x) => x.id !== r.id); gravar('referencias'); dizer('Referência apagada.', ['Desfazer', () => { S.refs = l; gravar('referencias'); }]); fechar(); };
  const [lado, txt] = a ? [a.centro[0] < 0.44 ? 'à esquerda' : a.centro[0] > 0.56 ? 'à direita' : 'no meio', a.centro[1] < 0.44 ? 'no alto' : a.centro[1] > 0.56 ? 'na base' : 'no centro da altura'] : [];
  return html`<${Gaveta} nome=${r.nome} fechar=${fechar}><h2 style="font-size:30px;margin:0 50px 6px 0">${r.nome}</h2><p class="q" style="margin-bottom:24px">${r.campanha || 'Referência enviada'} · ${formato(r.formato).nome}</p><img src=${r.src} alt="" style="max-height:56vh;border-radius:6px" />
    <div style="display:flex;gap:22px;margin:24px 0 34px;flex-wrap:wrap;align-items:center"><${Pilula} onClick=${() => usarNorte(r)}>Usar como norte<//>${sua && html`<button type="button" class="acao" onClick=${apaga}><${Ic} n="lixo" t="16" />Apagar</button>`}</div>
    ${a && html`<div style="margin-bottom:34px"><div class="paleta">${a.cores.map((c) => html`<i style=${`background:${c.hex};flex:${c.p}`} title=${`${c.hex}, ${pct(c.p, 0)}`} />`)}</div><p class="q" style="margin-top:14px">Lido da imagem: fundo ${a.brilho > 0.5 ? 'claro' : 'escuro'}, ${Math.round(a.brilho * 100)}% de brilho, com o peso ${lado} e ${txt}.</p></div>`}
    ${sua ? html`<div class="grade-c"><${Campo} rot="Nome" v=${r.nome} muda=${poe('nome')} /><${Campo} rot="De onde veio" v=${r.link} muda=${poe('link')} placeholder="Link ou marca" /><${Campo} rot="Assuntos" v=${r.tags} muda=${poe('tags')} /></div><div style="margin:26px 0"><${Campo} rot="O que levar dela" area linhas="3" v=${r.nota} muda=${poe('nota')} placeholder="O corte da foto, o tamanho do número, o jeito do título" /></div>
      <div class="filtros"><${Sel} nome="Modelo parecido" v=${r.layout} muda=${poe('layout')} ops=${LAYOUTS.map((x) => [x.id, x.nome])} /><${Sel} nome="Fundo" v=${r.tema} muda=${poe('tema')} ops=${Object.values(TEMAS).map((t) => [t.id, t.nome])} /><${Sel} nome="Formato" v=${r.formato} muda=${poe('formato')} ops=${FORMATOS.map((f) => [f.id, f.nome])} /><${Sel} nome="Uso" v=${r.estado} muda=${poe('estado')} ops=${[['referencia', 'Seguir'], ['evitar', 'Evitar']]} /></div>` : html`<p class="q">Modelo ${layoutDoc(r.layout).nome}, ${r.tema === 'blackbook' ? 'campanha Black Book' : `fundo ${temaDoc(r.tema).nome.toLowerCase()}`}${r.aprovado ? ', aprovado por você' : ''}. ${layoutDoc(r.layout).uso}.</p>`}
    <p class="q" style="margin-top:28px">${usos.length ? `Norte de ${pl(usos.length, 'peça', 'peças')}.` : 'Ainda não virou norte de nenhuma peça.'} ${soma[1] ? `As que foram ao ar somam ${pct(soma[0] / soma[1], 2)} de clique em ${fmt(soma[1])} impressões.` : ''}</p><//>`;
}
