// Peças do fluxo: aplicar conselhos, controle de qualidade, versões, decisão e a origem de cada criação.
import { html, useState, useEffect } from '../lib/preact-htm.js';
import { S, gravarPeca, lerVersao, criarVersao, garantirOriginal, mudouDesdeVersao } from '../nucleo/dados.js';
import { CONSELHEIROS, NIVEIS } from '../nucleo/conselho.js';
import { planejarConselhos, aplicarConselhos, traduzirParecer, temParecerSolto } from '../nucleo/aplicar.js';
import { conferir, ESTADO_Q } from '../nucleo/qualidade.js';
import { comparar, nomeEstado, PASSOS, MOTIVOS, mudarEstado, historico, tocou } from '../nucleo/memoria.js';
import { Ic, Pilula, Campo, Gaveta, Mini, Sel, dizer, pl, tentar } from '../ui.js';

export const quando = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const VERSAO = { original: 'Original', registro: 'Estado inicial registrado', edicao: 'Edição', antes: 'Antes dos conselhos', conselhos: 'Conselhos aplicados', analise: 'Enviada para análise', ajustes: 'Com ajustes pedidos', enviada: 'Enviada para aprovação', aprovada: 'Aprovada', reprovada: 'Reprovada', restaurada: 'Restaurada', manual: 'Guardada à mão' };
const marcas = (v) => v.marcas.map((m) => VERSAO[m.tipo] || m.tipo).join(' · ');

// ---------- lado a lado
export function LadoALado({ p, de, para, fechar }) {
  const [v, setV] = useState(null), [i, setI] = useState(0); useEffect(() => { let vivo = true; tentar(async () => { const [a, b] = await Promise.all([lerVersao(p.id, de), para == null ? p : lerVersao(p.id, para)]); if (vivo) setV([a.paginas, b.paginas]); }); return () => { vivo = false; }; }, [p.id, de, para]);
  const n = v ? Math.max(v[0].length, v[1].length) : 0, d = v && comparar(v[0], v[1]);
  return html`<${Gaveta} nome="Comparar versões" larga fechar=${fechar}><h2 style="font-size:30px;margin:0 50px 22px 0">Versão ${de} e ${para == null ? 'a atual' : para}</h2>
    ${!v ? html`<p class="q">Abrindo as versões.</p>` : html`<div class="lados">${v.map((pgs, k) => html`<figure><figcaption class="q3">${k ? 'Depois' : 'Antes'}</figcaption>${pgs[i] ? html`<${Mini} key=${k + '/' + i} p=${{ ...p, paginas: pgs }} i=${i} larg=${460} versao=${(k ? para : de) ?? 'a'} />` : html`<p class="q">Esta página não existia.</p>`}</figure>`)}</div>
      ${n > 1 && html`<div class="abas" style="margin-top:16px;gap:2px">${Array.from({ length: n }, (_, k) => html`<button type="button" class="num" style="min-width:36px;justify-content:center" aria-selected=${k === i} onClick=${() => setI(k)}>${k + 1}</button>`)}</div>`}
      <h3 style="margin:30px 0 10px">${d.resumo.length ? 'O que mudou' : 'São iguais'}</h3><ul class="pontos">${d.resumo.slice(0, 24).map((t) => html`<li>${t}</li>`)}</ul>${d.resumo.length > 24 && html`<p class="q3">E mais ${d.resumo.length - 24} mudanças menores.</p>`}`}<//>`;
}

// ---------- aplicar conselhos
export function Aplicar({ peca, pagina, versao, preparar, pronto }) {
  const [pl0, setPl] = useState(null), [fora, setFora] = useState({}), [faz, setFaz] = useState(''), [res, setRes] = useState(null), [cmp, setCmp] = useState(null);
  const abre = async () => { setRes(null); setFaz('Lendo a peça'); const r = await tentar(() => planejarConselhos(peca, pagina)); setFaz(''); if (r) { setPl(r); setFora(Object.fromEntries(r.podem.filter((a) => a.nivel === 'baixo' && !a.parecer).map((a) => [a.pagina + '/' + a.id, true]))); } };
  useEffect(() => { setPl(null); setRes(null); }, [pagina, peca.id]); useEffect(() => { if (!faz) setPl(null); }, [versao]);
  const k = (a) => a.pagina + '/' + a.id, vao = pl0 ? pl0.podem.filter((a) => !fora[k(a)]) : [], solto = Array.from({ length: peca.paginas.length }, (_, i) => i).filter((i) => (pagina == null || pagina === i) && temParecerSolto(peca, i));
  const traduz = async () => { setFaz('O Claude está transformando o parecer em ajustes. Leva até um minuto'); const r = await tentar(async () => { for (const i of solto) await traduzirParecer(peca, i); return 1; }); setFaz(''); if (r) abre(); };
  const vai = async () => { setFaz('Aplicando e medindo de novo'); preparar && preparar(); const r = await tentar(() => aplicarConselhos(peca, vao, S.ajustes.responsavel || '')); setFaz(''); setPl(null); if (r) { setRes(r); pronto && pronto(r); dizer(r.aplicados.length ? `${pl(r.aplicados.length, 'conselho aplicado', 'conselhos aplicados')}.` : 'Nada pôde ser aplicado.'); } };
  const pg = (a) => peca.paginas.length > 1 && pagina == null ? `Página ${a.pagina + 1}. ` : '';
  return html`<div class="aplica">
    ${!pl0 && !res && html`<${Pilula} class="peq" disabled=${!!faz} onClick=${abre}>Aplicar conselhos<//>`}
    ${faz && html`<p class="q" role="status" style="margin-top:10px">${faz}.</p>`}
    ${pl0 && html`<div><b>${pl0.podem.length ? 'Antes de mexer, confira o que muda' : 'Nada para aplicar sozinho'}</b>
      ${pl0.podem.map((a) => html`<button type="button" class="marca-c" role="checkbox" aria-checked=${!fora[k(a)]} onClick=${() => setFora({ ...fora, [k(a)]: !fora[k(a)] })}><i class="ponto" /><span><b>${a.parecer ? a.titulo : a.rotulo}</b><small>${pg(a)}${a.parecer ? a.porque : a.titulo}</small></span></button>`)}
      ${pl0.mao.length > 0 && html`<details><summary class="acao" style="cursor:pointer">${pl(pl0.mao.length, 'pede a sua mão', 'pedem a sua mão')}</summary><ul class="pontos">${pl0.mao.map((a) => html`<li><b>${pg(a)}${a.titulo}.</b> ${a.porque}</li>`)}</ul></details>`}
      ${solto.length > 0 && html`<button type="button" class="acao" disabled=${!!faz} onClick=${traduz}><${Ic} n="mensagem" t="16" />Incluir o parecer do Claude</button>`}
      <div style="display:flex;gap:18px;align-items:center;margin-top:12px;flex-wrap:wrap">${pl0.podem.length > 0 && html`<${Pilula} class="peq" disabled=${!vao.length || !!faz} onClick=${vai}>${`Aplicar ${vao.length}`}<//>`}<button type="button" class="acao" onClick=${() => setPl(null)}>${pl0.podem.length ? 'Cancelar' : 'Fechar'}</button></div></div>`}
    ${res && html`<div><b>${res.aplicados.length ? `Versão ${res.depois} criada. A ${res.antes} continua guardada.` : 'A peça ficou como estava.'}</b>
      <ul class="pontos">${res.aplicados.map(({ a, junto }) => html`<li>${pg(a)}${a.titulo}: ${junto ? 'resolvido junto com outro' : 'aplicado'}.</li>`)}${res.recusados.map(({ a, motivo }) => html`<li class="q">${pg(a)}${a.titulo}: não aplicado. ${motivo}</li>`)}</ul>
      <div style="display:flex;gap:18px;flex-wrap:wrap">${res.depois !== res.antes && html`<button type="button" class="acao" onClick=${() => setCmp([res.antes, res.depois])}>Comparar</button>`}<button type="button" class="acao" onClick=${abre}>Analisar de novo</button></div></div>`}
    ${cmp && html`<${LadoALado} p=${peca} de=${cmp[0]} para=${cmp[1]} fechar=${() => setCmp(null)} />`}</div>`;
}

// ---------- controle de qualidade
const cacheQ = new Map();
export async function qualidadeDe(p, versao) { const k = p.id, v = `${versao ?? p.alterada}/${(S.conselho.ignorados[p.id] || []).length}/${S.memoria.aprovados.length}/${S.memoria.conselhos.length}`, g = cacheQ.get(k); if (g && g.v === v) return g.q; const q = await conferir(p); cacheQ.set(k, { v, q }); return q; }
export function Qualidade({ peca, versao, q: pronta }) {
  const [q, setQ] = useState(pronta || null), [erro, setErro] = useState('');
  useEffect(() => { if (pronta) { setQ(pronta); return; } let vivo = true; const t = setTimeout(() => qualidadeDe(peca, versao).then((x) => vivo && setQ(x), (e) => vivo && setErro(e.message)), q ? 500 : 40); return () => { vivo = false; clearTimeout(t); }; }, [peca.id, versao ?? peca.alterada, S.conselho.ignorados, S.memoria.conselhos, pronta]);
  if (erro) return html`<p class="alerta">Não consegui conferir: ${erro}</p>`; if (!q) return html`<p class="q">Conferindo os doze critérios.</p>`;
  return html`<div><p style="margin-bottom:8px"><b>${q.atendidos} de 12 critérios atendidos.</b> <span class="q">${q.problemas.length ? `${pl(q.problemas.length, 'ajuste recomendado', 'ajustes recomendados')}.` : 'Nenhum ajuste obrigatório.'}${q.pendentes.length ? ` ${q.pendentes.length} para confirmar.` : ''}</span></p>
    ${q.fortes.length > 0 && html`<p class="q" style="margin-bottom:14px">Pontos fortes: ${q.fortes.map((t, i) => i ? t[0].toLowerCase() + t.slice(1) : t).join('; ')}.</p>`}
    ${q.criterios.map((c) => html`<div class="crit" key=${c.id}><span class=${'niv ' + c.estado}>${ESTADO_Q[c.estado]}</span><div><b>${c.nome}</b><p>${c.evidencia}${c.como && c.estado !== 'atende' ? html` <span class="como">${c.como}</span>` : ''}</p></div></div>`)}
    <p class="q3" style="margin-top:12px">É conferência de briefing, marca e leitura. Não prevê resultado de anúncio.</p></div>`;
}

// ---------- versões
export function Versoes({ p, atual, versao, restaurar }) {
  const [ab, setAb] = useState(null), [cmp, setCmp] = useState(null), [, re] = useState(0); useEffect(() => { garantirOriginal(p).then(() => { gravarPeca(p); re((n) => n + 1); }, () => {}); }, [p.id]);
  const vs = [...(p.versoes || [])].reverse(), mudou = mudouDesdeVersao(p);
  return html`<div class="gp"><h4><span>${pl(vs.length, 'versão', 'versões')}</span><button type="button" class="acao" disabled=${!mudou} onClick=${() => tentar(async () => { await criarVersao(p, { tipo: 'manual', quem: S.ajustes.responsavel || '' }); await gravarPeca(p); dizer('Versão guardada.'); re((n) => n + 1); })}>Guardar versão</button></h4><p class="q3">${mudou ? 'Há mudanças depois da última versão. Elas viram versão quando você sair do editor.' : 'Nenhuma versão é apagada nem sobrescrita.'}</p></div>
    ${vs.map((v) => html`<div class="vr" key=${v.n}><button type="button" class="vr-m" aria-label=${'Ver a versão ' + v.n} onClick=${() => setAb(ab === v.n ? null : v.n)}><${DaVersao} p=${p} n=${v.n} larg=${64} /></button><div><b>Versão ${v.n}</b><p class="q">${marcas(v)}</p><p class="q3">${quando(v.em)}${v.quem ? `, ${v.quem}` : ''}</p>${v.nota && html`<p class="q3">${v.nota}</p>`}
      <div style="display:flex;gap:16px;flex-wrap:wrap"><button type="button" class="acao" onClick=${() => setCmp(v.n)}>Comparar com a atual</button>${restaurar && html`<button type="button" class="acao" onClick=${() => restaurar(v.n)}>Restaurar</button>`}</div>${ab === v.n && html`<div style="margin-top:8px"><${DaVersao} p=${p} n=${v.n} larg=${240} /></div>`}</div></div>`)}
    ${cmp != null && html`<${LadoALado} p=${atual || p} de=${cmp} fechar=${() => setCmp(null)} />`}`;
}
export function DaVersao({ p, n, larg, i = 0 }) {
  const [v, setV] = useState(null); useEffect(() => { let vivo = true; lerVersao(p.pecaId || p.id, n).then((x) => vivo && setV(x), () => {}); return () => { vivo = false; }; }, [p.pecaId || p.id, n]);
  return v ? html`<${Mini} p=${{ ...p, nome: p.nome + ', versão ' + n, paginas: v.paginas }} i=${i} larg=${larg} versao=${'v' + n} />` : html`<div style=${`aspect-ratio:${p.w}/${p.h}`} />`;
}
export async function restaurarVersao(p, n) { const v = await lerVersao(p.id, n); if (mudouDesdeVersao(p)) await criarVersao(p, { tipo: 'edicao' }); p.paginas = v.paginas; p.layout = p.paginas[0].layout; p.tema = p.paginas[0].tema; await criarVersao(p, { tipo: 'restaurada', nota: 'Veio da versão ' + n }); tocou(p); await gravarPeca(p); }

// ---------- decisão
const VERBO = { criacao: 'Reabrir', analise: 'Enviar para análise', ajustes: 'Pedir ajustes', aprovacao: 'Enviar para aprovação', aprovado: 'Aprovar', reprovado: 'Reprovar', arquivado: 'Arquivar' };
export function Decisao({ peca, depois, compacto }) {
  const [quem, setQuem] = useState(S.ajustes.responsavel || ''), [com, setCom] = useState(''), [alt, setAlt] = useState(''), [mot, setMot] = useState([]), [faz, setFaz] = useState(''), [mesmo, setMesmo] = useState(false), ps = PASSOS[peca.status] || [];
  const decide = ['aprovacao', 'aprovado'].includes(peca.status);
  const vai = async (para) => {
    setFaz(para); const r = await tentar(async () => {
      const q = ['aprovacao', 'aprovado'].includes(para) ? await qualidadeDe(peca) : null; if (para === 'aprovado' && q.problemas.length && !mesmo) { setMesmo(true); throw new Error(`Há ${pl(q.problemas.length, 'critério a ajustar', 'critérios a ajustar')}. Toque em Aprovar de novo para aprovar assim mesmo.`); }
      await mudarEstado(peca, para, { quem, comentario: com, motivos: mot, alteracoes: alt, qualidade: q && { atendidos: q.atendidos, ajustar: q.problemas.map((x) => x.nome), confirmar: q.pendentes.map((x) => x.nome) } }); return 1;
    }); setFaz(''); if (r) { setCom(''); setAlt(''); setMot([]); setMesmo(false); dizer(para === 'aprovado' ? `${peca.codigo} aprovada. Já está na biblioteca de aprovados.` : `${peca.codigo}: ${nomeEstado(para).toLowerCase()}.`); depois && depois(para); }
  };
  return html`<div class=${'decide' + (compacto ? ' compacto' : '')}><div class="ln"><span>Situação</span><b>${nomeEstado(peca.status)}</b></div><${Campo} rot="Quem está decidindo" v=${quem} muda=${setQuem} placeholder="Seu nome" />
    ${decide && html`<div class="chips" role="group" aria-label="A decisão é sobre">${MOTIVOS.map(([k, n]) => html`<button type="button" class="acao" aria-pressed=${mot.includes(k)} onClick=${() => setMot(mot.includes(k) ? mot.filter((x) => x !== k) : [...mot, k])}><i class="ponto" />${n}</button>`)}</div>`}
    <${Campo} rot=${decide ? 'Motivo da decisão' : 'Comentário'} area v=${com} muda=${setCom} placeholder=${decide ? 'O que fez aprovar, ou o que impede' : ''} />${decide && html`<${Campo} rot="Alterações pedidas" area v=${alt} muda=${setAlt} placeholder="Se for pedir ajustes ou reprovar" />`}
    <div class="passos">${ps.map((s, i) => html`<${Pilula} class=${'peq' + (i ? ' vazada' : '')} disabled=${!!faz} onClick=${() => vai(s)}>${faz === s ? 'Registrando' : s === 'aprovado' && mesmo ? 'Aprovar assim mesmo' : VERBO[s]}<//>`)}</div></div>`;
}
export function Historico({ p }) {
  const l = [...historico(p)].reverse(); if (!l.length) return html`<p class="q">Nenhuma decisão registrada ainda.</p>`; const M = Object.fromEntries(MOTIVOS);
  return html`${l.map((e) => html`<div class="hist" key=${e.id}><span class="q3">${quando(e.em)}</span><div><b>${nomeEstado(e.para)}</b> <span class="q">por ${e.quem}, versão ${e.versao}</span>${(e.motivos || []).length > 0 && html`<p class="q3">${e.motivos.map((m) => M[m]).join(', ')}</p>`}${e.comentario && html`<p>${e.comentario}</p>`}${e.alteracoes && html`<p><span class="q3">Pedido:</span> ${e.alteracoes}</p>`}${e.qualidade && html`<p class="q3">${e.qualidade.atendidos} de 12 critérios atendidos${e.qualidade.ajustar.length ? `, com ajuste em ${e.qualidade.ajustar.join(', ').toLowerCase()}` : ''}</p>`}</div></div>`)}`;
}

// ---------- de onde veio a criação
export function Origem({ p }) {
  const o = p.orientacao, cs = S.memoria.conselhos.filter((x) => x.pecaId === p.id);
  return html`${!o ? html`<p class="q">Esta peça nasceu antes da memória. As próximas mostram aqui o que orientou a criação.</p>` : html`<p style="margin-bottom:10px">${o.porque}.</p>
      ${o.aprovados.length ? html`<h4>Aprovados que orientaram</h4><ul class="pontos">${o.aprovados.map((x) => html`<li><a href=${'#/memoria/aprovados/' + x.pecaId}><b>${x.codigo}</b></a> <span class="q">${x.por.join(', ')}</span></li>`)}</ul>` : html`<p class="q">Sem aprovado parecido na hora: valeram a marca e a copy.</p>`}
      ${o.licoes.length > 0 && html`<h4>Lições</h4><ul class="pontos">${o.licoes.map((x) => html`<li>${x.texto} <span class="q3">${x.n} de ${x.total}${x.aplicada ? ', aplicada' : x.n < 2 ? ', só indício' : ''}</span></li>`)}</ul>`}
      ${o.refs.length > 0 && html`<h4>Referências de campanha</h4><p class="q">${o.refs.map((x) => x.nome).join(', ')}.</p>`}`}
    ${cs.length > 0 && html`<h4>Conselhos</h4><ul class="pontos">${cs.map((x) => html`<li>${x.titulo} <span class="q3">${CONSELHEIROS.find((c) => c.id === x.quem)?.nome || ''}, ${x.estado}</span></li>`)}</ul>`}`;
}
export { NIVEIS };
