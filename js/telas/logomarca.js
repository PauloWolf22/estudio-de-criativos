// Logomarca: a pessoa conta a ideia, mostra referências e desenha; o Claude cria três caminhos em vetor; daqui saem os
// arquivos, o pacote e o mini manual. Na outra aba, a melhoria de imagem (melhoria.js).
import { html, useState, useEffect, useRef } from '../lib/preact-htm.js';
import { S, useEstado, avisar, enviarImagem, IA, verIA, restaIA } from '../nucleo/dados.js';
import { CLIENTE } from '../config.js';
import { marcaPropria } from '../nucleo/conta.js';
import { lado, mudaLogo, criar, riscar, VERSOES, TONS, FORMATOS, fundoDe, letrasDe, montar, arquivo, nomeDoArquivo, pacoteDaMarca, manual, manualPdf, baixar, limpo } from '../nucleo/logo.js';
import { svgDe, imagemDe, leva } from '../nucleo/vetor.js';
import { CAMINHOS } from '../nucleo/logo-pedido.js';
import { mudaMarca } from './personalizar.js';
import { Melhoria } from './melhoria.js';
import { BotaoIdeias, Ideias } from './ideias.js';
import { Ic, Campo, Pilula, Alterna, Soltar, dizer, tentar, bytes, ir } from '../ui.js';
import { rolarAte } from '../rolagem.js';
import { calmo } from '../movimento.js';
import { Aparelhos, Relevo } from '../aparelhos.js';

const MAX = 24, n2 = (n) => String(n).padStart(2, '0'), ORDEM = ['fiel', 'letra', 'essencia'], relogio = (ini) => { const s = Math.max(0, Math.floor((Date.now() - ini) / 1000)); return `${Math.floor(s / 60)}:${n2(s % 60)}`; };
const CONVITES = ['Uma padaria de bairro que assa pão a noite toda. Quero algo quente, com cara de feito à mão...', 'Um curso de inglês para quem viaja. Pensei num balão de fala que também é um avião...', 'Consultoria financeira para médicos. Séria, mas sem parecer banco. Gosto de verde-escuro...'];
const PISTAS = [['O que faz', 'O que a marca faz: '], ['Para quem', 'Para quem é: '], ['Sensação', 'O que a pessoa deve sentir: '], ['Cores', 'Cores de que gosto: '], ['Evitar', 'Não quero: ']];
const restam = (n, um, varios) => (n ? `Hoje você ainda tem ${n} ${n === 1 ? um : varios}.` : '');
let modo = 'logo';
export const abreModo = (k) => { modo = k; avisar(); };

// ---------- criações em andamento: continuam mesmo se a pessoa for para outra tela
const fila = new Map(), falhas = new Map();
async function pedir(chave, o) {
  if (fila.has(chave)) return false; fila.set(chave, { inicio: Date.now() }); falhas.delete(chave); avisar();
  try {
    const p = await criar(o), l = lado(), resto = [p, ...l.propostas]; if (o.anterior) p.ajustada = true;
    while (resto.length > MAX) { let i = resto.length - 1; while (i > 0 && resto[i].id === l.escolhida) i--; resto.splice(i, 1); }
    mudaLogo({ propostas: resto, ...(o.anterior && l.escolhida === o.anterior.id ? { escolhida: p.id } : {}) });
    if (o.anterior) dizer('Mudança pronta. A versão anterior continua guardada.'); else if (!location.hash.startsWith('#/logomarca')) dizer('Uma proposta de logo ficou pronta.', ['Ver', () => ir('/logomarca')]);
    return true;
  } catch (e) { falhas.set(chave, e.message); if (o.anterior) dizer(e.message); return false; } finally { fila.delete(chave); avisar(); }
}
function useSegundos(on) { const [, f] = useState(0); useEffect(() => { if (!on) return; const q = setInterval(() => f((n) => n + 1), 1000); return () => clearInterval(q); }, [on]); }

function useConvite(parado) {
  const [t, setT] = useState(CONVITES[0]);
  useEffect(() => { if (parado || calmo()) return; let i = 0, n = 0, v = 1, q; const f = () => { const s = CONVITES[i]; n += v; setT(s.slice(0, Math.max(0, n))); let d = v > 0 ? 38 : 12; if (v > 0 && n >= s.length) { v = -1; d = 2600; } else if (v < 0 && n <= 0) { v = 1; i = (i + 1) % CONVITES.length; d = 300; } q = setTimeout(f, d); }; f(); return () => clearTimeout(q); }, [parado]);
  return t;
}

// ---------- quadro de desenho
const TINTAS = [['#10151f', 'Preto'], ['#0040c8', 'Azul'], ['#e0483e', 'Vermelho'], ['#f2a51f', 'Amarelo'], ['#1f9d6b', 'Verde']], PONTAS = [[0.006, 'Fina'], [0.014, 'Média'], [0.034, 'Grossa']];
const Anexo = ({ d, tira }) => html`<span class="lg-anexo"><img src=${d.src} alt=${d.nome} /><button type="button" aria-label=${'Tirar ' + d.nome} onClick=${tira}><${Ic} n="fechar" t="13" /></button></span>`;
// envia imagens e guarda em "refs" ou "desenhos", até o máximo
const anexar = (campo, max, nome) => (fs) => tentar(async () => {
  const cabe = max - lado()[campo].length; if (cabe < 1) return dizer(`São até ${max} ${nome}. Tire um item para enviar outro.`);
  const n = []; for (const f of fs.slice(0, cabe)) { const i = await enviarImagem(f, 1600); n.push({ src: i.src, nome: i.nome }); }
  mudaLogo({ [campo]: [...lado()[campo], ...n] }); if (fs.length > cabe) dizer(`Guardei ${n.length}. São até ${max} ${nome}.`);
});
const tirar = (campo, d) => () => mudaLogo({ [campo]: lado()[campo].filter((x) => x.src !== d.src) });
function Quadro() {
  const r = useRef(), l = lado(), [cor, setCor] = useState(TINTAS[0][0]), [larg, setLarg] = useState(0.014), [apaga, setApaga] = useState(false), vivo = useRef(null);
  const pinta = () => { const c = r.current; if (!c) return; const e = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * e), h = Math.round(c.clientHeight * e); if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d'); x.clearRect(0, 0, w, h); riscar(x, vivo.current ? [...lado().tracos, vivo.current] : lado().tracos, w, h); };
  useEffect(() => { const o = new ResizeObserver(pinta); o.observe(r.current); return () => o.disconnect(); }, []); useEffect(pinta, [l.tracos]);
  const ponto = (e) => { const b = r.current.getBoundingClientRect(), f = (v) => Math.round(Math.max(0, Math.min(1, v)) * 10000) / 10000; return [f((e.clientX - b.left) / b.width), f((e.clientY - b.top) / b.height)]; };
  const desce = (e) => { if (e.button || vivo.current) return; e.preventDefault(); try { r.current.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } vivo.current = { id: e.pointerId, c: cor, l: apaga ? Math.max(0.03, larg * 2) : larg, ...(apaga ? { b: 1 } : {}), p: ponto(e) }; pinta(); };
  const move = (e) => { const v = vivo.current; if (!v || v.id !== e.pointerId) return; const juntos = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const k of juntos.length ? juntos : [e]) { const [a, b] = ponto(k), n = v.p.length; if (Math.hypot(a - v.p[n - 2], b - v.p[n - 1]) > 0.003) v.p.push(a, b); } pinta(); };
  const sobe = (e) => { const v = vivo.current; if (!v || v.id !== e.pointerId) return; vivo.current = null; delete v.id; mudaLogo({ tracos: [...lado().tracos, v] }); };
  const limpa = () => { const antes = lado().tracos; mudaLogo({ tracos: [] }); dizer('Quadro limpo.', ['Desfazer', () => mudaLogo({ tracos: antes })]); };
  return html`<div class="lg-folha"><canvas ref=${r} class=${apaga ? 'apaga' : ''} role="img" aria-label="Quadro para desenhar a sua ideia com o mouse, o dedo ou a caneta" onPointerDown=${desce} onPointerMove=${move} onPointerUp=${sobe} onPointerCancel=${sobe} />${!l.tracos.length && html`<p aria-hidden="true"><${Ic} n="pincel" t="22" />Desenhe aqui. Pode ser um rabisco.</p>`}</div>
    <div class="lg-ferr"><div role="group" aria-label="Cor do traço" class="lg-cores">${TINTAS.map(([c, n]) => html`<button type="button" style=${`--c:${c}`} aria-label=${n} title=${n} aria-pressed=${!apaga && cor === c} onClick=${() => { setCor(c); setApaga(false); }} />`)}</div>
      <div role="group" aria-label="Grossura do traço" class="lg-pontas">${PONTAS.map(([v, n], i) => html`<button type="button" aria-label=${'Ponta ' + n.toLowerCase()} title=${n} aria-pressed=${larg === v} onClick=${() => setLarg(v)}><i style=${`--t:${4 + i * 5}px`} /></button>`)}</div>
      <div class="lg-acoes"><button type="button" aria-label="Borracha" title="Borracha" aria-pressed=${apaga} onClick=${() => setApaga(!apaga)}><${Ic} n="borracha" /></button><button type="button" aria-label="Desfazer o último traço" title="Desfazer" disabled=${!l.tracos.length} onClick=${() => mudaLogo({ tracos: l.tracos.slice(0, -1) })}><${Ic} n="desfaz" /></button><button type="button" aria-label="Limpar o quadro" title="Limpar" disabled=${!l.tracos.length} onClick=${limpa}><${Ic} n="lixo" /></button></div></div>
    <div class="lg-anexos"><${Soltar} class="acao" recebe=${anexar('desenhos', 3, 'desenhos')}><${Ic} n="subir" t="16" />Enviar um desenho pronto<//>${l.desenhos.map((d) => html`<${Anexo} key=${d.src} d=${d} tira=${tirar('desenhos', d)} />`)}</div>`;
}

// ---------- desenho da logo na tela
const letras = new Map(), chaveL = (p) => p.nome.letra + '|' + (p.slogan.texto ? p.slogan.letra : '');
function useLetras(p) { const [, f] = useState(0), k = chaveL(p); useEffect(() => { if (letras.has(k)) return; let v = true; letrasDe(p).then((L) => { letras.set(k, L); v && f((n) => n + 1); }, (e) => dizer(e.message)); return () => { v = false; }; }, [k]); return letras.get(k); }
const cacheSvg = new Map();
function Logo({ p, v = 'deitada', t = 'cor' }) {
  const L = useLetras(p), k = `${p.id} ${v} ${t}`; if (!L) return html`<span class="lg-logo" />`;
  if (!cacheSvg.has(k)) { if (cacheSvg.size > 400) cacheSvg.clear(); cacheSvg.set(k, svgDe(montar(p, v, t, L), { classe: 'lg-svg', titulo: p.nome.texto })); }
  return html`<span class="lg-logo" dangerouslySetInnerHTML=${{ __html: cacheSvg.get(k) }} />`;
}

// espera: o símbolo se desenha sozinho, com o tempo contando
function Esboco({ t, desde }) {
  useSegundos(true); const s = (Date.now() - desde) / 1000, fase = s < 12 ? 'Lendo a sua ideia' : s < 32 ? 'Desenhando o símbolo' : s < 60 ? 'Escolhendo letra e cores' : 'Dando os últimos ajustes';
  return html`<article class="lg-prop cristal esperando" aria-busy="true"><div class="lg-placa"><svg class="lg-esb" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="62" pathLength="1" /><path d="M100 18V182M18 100H182M42 42L158 158M158 42L42 158" pathLength="1" /><path class="forte" d="M100 38C134 38 162 66 162 100S134 162 100 162 69 134 69 100 83 69 100 69 131 83 131 100 117 131 100 131" pathLength="1" /></svg></div><header><h3>${t}</h3></header><p role="status">${fase}</p><small>${relogio(desde)}</small></article>`;
}
function Proposta({ p, escolhida }) {
  return html`<article class=${'lg-prop cristal' + (escolhida ? ' ativa' : '')}><button type="button" class="lg-placa" aria-label=${'Escolher ' + p.titulo} onClick=${() => escolher(p.id)}><${Logo} p=${p} v="empilhada" /></button><div class="lg-tira"><span><${Logo} p=${p} t="preta" /></span><span style=${`background:${p.fundo_escuro}`}><${Logo} p=${p} t="cor-escuro" /></span></div>
    <header><small>${(CAMINHOS[p.caminho] || ['Ajuste'])[0]}</small><h3>${p.titulo}</h3></header><p>${p.conceito}</p><p class="q">${p.ligacao}</p><button type="button" class=${'pilula peq' + (escolhida ? '' : ' vazada')} aria-pressed=${escolhida} onClick=${() => escolher(p.id)}>${escolhida ? 'Escolhida' : 'Escolher esta'}</button></article>`;
}
function escolher(id) { mudaLogo({ escolhida: id }); setTimeout(() => { const e = document.querySelector('.lg-escolhida'); e && rolarAte(e, { folga: 70 }); }, 60); }
function excluir(p) { const a = lado().propostas, e = lado().escolhida; mudaLogo({ propostas: a.filter((x) => x.id !== p.id), escolhida: e === p.id ? null : e }); dizer('Proposta excluída.', ['Desfazer', () => mudaLogo({ propostas: a, escolhida: e })]); }

// ---------- da escolhida em diante
const CAMADAS = [['versoes', 'Versões'], ['ajuste', 'Ajustes'], ['baixar', 'Baixar'], ['manual', 'Manual']];
// símbolo no meio de um quadrado, para foto de perfil
function quadrado(p, L) { const d = montar(p, 'simbolo', 'cor-escuro', L), k = Math.max(d.w, d.h); return { w: k, h: k, formas: d.formas.map((f) => ({ ...f, segs: leva(f.segs, [1, 0, 0, 1, (k - d.w) / 2, (k - d.h) / 2]) })) }; }
function useMarca(p) { // as três logos da proposta, como imagem, para os aparelhos
  const L = useLetras(p), [m, setM] = useState(null);
  useEffect(() => {
    if (!L) return; const us = [], u = (s) => { const x = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })); us.push(x); return x; }, q = quadrado(p, L);
    setM({ nome: p.nome.texto, clara: u(svgDe(montar(p, 'deitada', 'cor-escuro', L))), escura: u(svgDe(montar(p, 'deitada', 'cor', L))), avatar: u(svgDe(q, { fundo: p.fundo_escuro, margem: q.w * 0.28 })), arroba: limpo(p.nome.texto).toLowerCase().replace(/[^a-z0-9]/g, ''), cor: p.cores_escuro.c1 });
    return () => { setTimeout(() => us.forEach((x) => URL.revokeObjectURL(x)), 4000); };
  }, [p.id, !!L]);
  return m;
}
function Escolhida({ p }) {
  const r = useRef(), [v, setV] = useState('deitada'), [t, setT] = useState('cor'), [pede, setPede] = useState(''), [ocupado, setOcupado] = useState(''), [com, setCom] = useState(true), [man, setMan] = useState(null), [foco, setFoco] = useState('versoes'), [ver, setVer] = useState(null), m = useMarca(p), claro = ver == null ? document.documentElement.dataset.tema === 'claro' : ver, aj = fila.get('ajuste');
  useSegundos(!!aj);
  useEffect(() => { let vivo = true; setMan(null); manual(p).then((x) => vivo && setMan(x.paginas.map((g) => [g.titulo, svgDe(g, { classe: 'lg-pg', titulo: g.titulo })])), (e) => dizer(e.message)); return () => { vivo = false; }; }, [p.id]);
  useEffect(() => { let q = 0; const ve = () => { q = 0; if (!r.current) return; const meio = innerHeight * (innerWidth < 1000 ? 0.68 : 0.46); let a = null, d = 1e9; for (const e of r.current.querySelectorAll('.pz-camada')) { const b = e.getBoundingClientRect(), k = meio < b.top ? b.top - meio : meio > b.bottom ? meio - b.bottom : 0; if (k < d) { d = k; a = e.dataset.k; } } a && setFoco(a); }, f = () => { q = q || requestAnimationFrame(ve); }; addEventListener('scroll', f, { passive: true }); ve(); return () => { cancelAnimationFrame(q); removeEventListener('scroll', f); }; }, []);
  const faz = (k, f) => { if (ocupado) return; setOcupado(k); tentar(f).finally(() => setOcupado('')); };
  const baixa = (f) => faz(f, async () => { baixar(await arquivo(p, v, t, f), nomeDoArquivo(p, v, t, f)); dizer(FORMATOS.find((x) => x[0] === f)[1] + ' baixado.'); });
  const zipar = () => faz('zip', async () => { const b = await pacoteDaMarca(p, com, (a, n) => setOcupado(`zip ${Math.round(a / n * 100)}`)); baixar(b, `Logomarca_${limpo(p.nome.texto)}.zip`); dizer(`Pacote pronto, com ${bytes(b.size)}.`); });
  const usar = () => faz('usar', async () => {
    const L = await letrasDe(p), q = quadrado(p, L), s = async (d, n, o) => (await enviarImagem(new File([await imagemDe(d, o)], n + '.png', { type: 'image/png' }), 1400)).src;
    const novo = { nome: p.nome.texto, clara: await s(montar(p, 'deitada', 'cor-escuro', L), 'logo-clara', { lado: 1400 }), escura: await s(montar(p, 'deitada', 'cor', L), 'logo-escura', { lado: 1400 }), avatar: await s(q, 'simbolo', { lado: 800, fundo: p.fundo_escuro, margem: q.w * 0.28 }), cor: p.cores_escuro.c1 };
    const m = S.ajustes.marca || {}, antes = Object.fromEntries(Object.keys(novo).map((k) => [k, m[k] || null])); mudaMarca(novo); dizer('Pronto: o estúdio já usa a sua logo.', ['Desfazer', () => mudaMarca(antes)]);
  });
  const ajustar = () => { const a = pede.trim(); pedir('ajuste', { anterior: p, ajuste: a }).then((ok) => ok && setPede('')); };
  const vai = (k) => rolarAte(r.current.querySelector('.lg-c-' + k), { folga: innerWidth < 1000 ? r.current.querySelector('.pz-palco').offsetHeight + 70 : 90 });
  const C = (k, i, a, b, txt, corpo) => html`<section class=${`pz-camada cristal lg-c-${k}` + (foco === k ? ' ativa' : '')} data-k=${k}><header><span class="num">${n2(i)}</span><h2>${a} <em>${b}</em></h2></header><p class="pz-para">${txt}</p><div class="pz-corpo">${corpo}</div></section>`;
  return html`<section class="pz-grade lg-escolhida" ref=${r}><div class="pz-esq">
      <header class="lg-sub"><small>${p.titulo}</small><h2>A sua marca,<em>pronta para usar.</em></h2></header>
      ${C('versoes', 4, 'Uma logo,', 'quatro versões.', 'Escolha a versão e a cor. É essa que sai nos botões de baixar.', html`<div class="lg-ver" style=${`background:${fundoDe(p, t)}`}><${Logo} p=${p} v=${v} t=${t} /></div><div class="lg-rola"><${Alterna} nome="Versão da logo" v=${v} muda=${setV} ops=${VERSOES} /></div><div class="lg-tons" role="group" aria-label="Cor da logo">${TONS.map(([k, n, d]) => html`<button type="button" aria-pressed=${t === k} onClick=${() => setT(k)}><span style=${`background:${fundoDe(p, k)}`}><${Logo} p=${p} v="simbolo" t=${k} /></span><b>${n}</b><small>${d}</small></button>`)}</div>`)}
      ${C('ajuste', 5, 'Quase lá?', 'Peça a mudança.', 'Escreva como se falasse com um designer. O resto da logo fica igual.', html`<textarea class="lg-pede" rows="3" maxlength="2000" aria-label="O que mudar na logo" value=${pede} disabled=${!!aj} placeholder="Deixe o símbolo mais arredondado e troque a segunda cor por um laranja queimado" onInput=${(e) => setPede(e.target.value)} /><${Pilula} class="peq" disabled=${!!aj || !pede.trim() || !restaIA('mudanca') || (CLIENTE && (IA.fora || !!(IA.estado && !IA.estado.logo)))} onClick=${ajustar}>${aj ? `Mudando ${relogio(aj.inicio)}` : 'Pedir a mudança'}<//>${CLIENTE && IA.estado && IA.estado.logo && html`<p class="q">${restam(restaIA('mudanca'), 'mudança', 'mudanças') || 'Você já usou as 5 mudanças de hoje. Libera de novo à meia-noite.'}</p>`}`)}
      ${C('baixar', 6, 'Leve', 'os arquivos.', `Vai sair a versão ${VERSOES.find((x) => x[0] === v)[1].toLowerCase()}, ${TONS.find((x) => x[0] === t)[1].toLowerCase()}. Para mudar, volte às versões.`, html`<div class="lg-forms">${FORMATOS.map(([f, n, d]) => html`<button type="button" disabled=${!!ocupado} aria-busy=${ocupado === f} onClick=${() => baixa(f)}><b>${n}</b><small>${d}</small><${Ic} n="baixar" /></button>`)}</div><div class="lg-zip"><div><b>Pacote completo</b><small>As 4 versões, nas 4 cores e nos 6 formatos, em um ZIP.</small><label><input type="checkbox" checked=${com} onChange=${(e) => setCom(e.target.checked)} />Incluir o mini manual</label></div><${Pilula} disabled=${!!ocupado} onClick=${zipar}>${ocupado.startsWith('zip') ? `Montando ${ocupado.slice(4) || 0}%` : 'Baixar o ZIP'}<//></div>${marcaPropria() && html`<button type="button" class="acao" disabled=${!!ocupado} onClick=${usar}>${ocupado === 'usar' ? 'Aplicando' : 'Usar esta logo no meu estúdio'}</button>`}`)}
      ${C('manual', 7, 'Mini manual', 'da marca.', 'Cores, letra, espaço e o que não fazer. Mande junto com a logo para gráfica, social media e parceiros.', html`${man ? html`<div class="lg-man" data-lenis-prevent tabindex="0" role="group" aria-label="Páginas do mini manual">${man.map(([n, s]) => html`<figure key=${n}><div dangerouslySetInnerHTML=${{ __html: s }} /><figcaption>${n}</figcaption></figure>`)}</div>` : html`<p class="q">Montando as páginas</p>`}<${Pilula} class="peq" disabled=${!man || !!ocupado} onClick=${() => faz('manual', async () => { baixar(await manualPdf(p), `Mini-manual_${limpo(p.nome.texto)}.pdf`); dizer('Mini manual baixado.'); })}>${ocupado === 'manual' ? 'Gerando o PDF' : 'Baixar o manual em PDF'}<//>`)}
    </div><aside class="pz-palco"><div class="pz-cena">${m && html`<${Aparelhos} foco="" claro=${claro} marca=${m} />`}</div><footer><div class="pz-qual"><nav aria-label="Etapas da logo" class="lg-nav">${CAMADAS.map(([k, n]) => html`<button type="button" aria-label=${n} aria-current=${foco === k ? 'step' : undefined} onClick=${() => vai(k)}><span>${n}</span></button>`)}</nav></div><button type="button" class="pz-tema" aria-pressed=${claro} onClick=${() => setVer(!claro)}>${claro ? 'Ver no escuro' : 'Ver no claro'}</button></footer></aside></section>`;
}

export function Logomarca() {
  useEstado(); const l = lado(), m = modo, [foco, setFoco] = useState(false), convite = useConvite(foco || !!l.ideia || m !== 'logo'), area = useRef(), fazendo = ORDEM.some((c) => fila.has(c)), atual = l.propostas.find((p) => p.id === l.escolhida);
  const daVez = ORDEM.map((c) => [c, l.rodada ? l.propostas.find((p) => p.caminho === c && p.em >= l.rodada && !p.ajustada) : null]), feitas = daVez.some((d) => d[1]), outras = l.propostas.filter((p) => !daVez.some((d) => d[1] === p)), falhou = ORDEM.some((c) => falhas.has(c));
  const pode = l.nome.trim() && (l.ideia.trim().length > 11 || l.tracos.length || l.desenhos.length || l.refs.length);
  const desligada = CLIENTE && (IA.fora || !!(IA.estado && !IA.estado.logo)), cheio = restaIA('logo') < ORDEM.length, sobra = CLIENTE && IA.estado ? restam(Math.floor(restaIA('logo') / 3), 'criação', 'criações') : ''; useEffect(() => { verIA(); }, []);
  const pista = (t) => { const a = lado().ideia; mudaLogo({ ideia: a + (a && !a.endsWith('\n') ? '\n' : '') + t }); setTimeout(() => { const e = area.current; e.focus(); e.setSelectionRange(e.value.length, e.value.length); }, 30); };
  const gerar = () => { mudaLogo({ rodada: Date.now() }); for (const c of ORDEM) pedir(c, { caminho: c }); setTimeout(() => { const e = document.querySelector('.lg-props'); e && rolarAte(e, { folga: 90 }); }, 80); };
  return html`<main class="pagina pz lg"><${Relevo} /><header class="lg-ola"><div><h1>${m === 'logo' ? html`A sua logo,<em>do traço ao arquivo.</em>` : html`A sua imagem,<em>em alta resolução.</em>`}</h1><p>${m === 'logo' ? 'Conte a ideia, mostre referências e rabisque. O Claude desenha três caminhos, e você leva tudo pronto para usar.' : 'Jogue uma imagem pequena ou borrada e escolha o tamanho em que ela precisa sair.'}</p></div><${Alterna} nome="O que fazer nesta aba" v=${m} muda=${abreModo} ops=${[['logo', 'Criar logomarca'], ['imagem', 'Melhorar imagem']]} /></header>
    ${m === 'imagem' ? html`<${Melhoria} />` : html`<section class="lg-mesa">
      <div class="lg-conta cristal"><header><span class="num">01</span><h2>Conte <em>o que você imagina.</em></h2></header><div class="lg-nomes"><${Campo} rot="Nome da marca" v=${l.nome} muda=${(v) => mudaLogo({ nome: v })} maxlength="60" placeholder="Como se escreve" /><${Campo} rot="Slogan, se tiver" v=${l.slogan} muda=${(v) => mudaLogo({ slogan: v })} maxlength="90" placeholder="Opcional" /></div>
        <textarea ref=${area} class="papel" data-lenis-prevent aria-label="Descreva a logo que você imagina" maxlength="6000" lang="pt-BR" spellcheck="true" placeholder=${foco ? 'Escreva com as suas palavras. Quanto mais detalhe, melhor.' : convite} value=${l.ideia} onFocus=${() => setFoco(true)} onBlur=${() => setFoco(false)} onInput=${(e) => mudaLogo({ ideia: e.target.value })} />
        <div class="lg-pistas" role="group" aria-label="Pistas para a descrição">${PISTAS.map(([n, t]) => html`<button type="button" onClick=${() => pista(t)}><${Ic} n="mais" t="13" />${n}</button>`)}</div>
        <div class="lg-anexos"><${Soltar} class="acao" recebe=${anexar('refs', 5, 'referências')}><${Ic} n="clipe" t="16" />Colocar referências<//>${l.refs.map((d) => html`<${Anexo} key=${d.src} d=${d} tira=${tirar('refs', d)} />`)}</div></div>
      <div class="lg-quadro cristal"><header><span class="num">02</span><h2>Desenhe <em>do seu jeito.</em></h2></header><${Quadro} /></div></section>
    <div class="lg-gera"><div class="lg-botoes"><${Pilula} class="halo" disabled=${!pode || fazendo || cheio || desligada} onClick=${gerar}>${fazendo ? 'Criando as suas logos' : feitas ? 'Criar outras três' : 'Criar a minha logo'}<//><${BotaoIdeias} pode=${pode} /></div><p>${desligada ? 'A criação de logos ainda não foi ligada neste site. Fale com a Tutory.' : cheio && !fazendo ? 'Você já usou as 3 criações de hoje. Libera de novo à meia-noite.' : pode && l.inspira ? 'O Claude vai partir da ideia em imagem que você escolheu.' : pode ? 'Três propostas, em cerca de 1 minuto. Pode continuar usando o estúdio enquanto isso.' : l.nome.trim() ? 'Descreva a ideia, desenhe ou envie uma referência para continuar.' : 'Comece pelo nome da marca.'}${sobra && !desligada ? ' ' + sobra : ''}</p></div>
    <${Ideias} />
    ${(fazendo || feitas || falhou) && html`<section class="lg-props"><header class="lg-sub"><span class="num">03</span><h2>Três caminhos,<em>uma escolha.</em></h2></header><div class="lg-tres">${daVez.map(([c, p]) => (fila.has(c) ? html`<${Esboco} key=${c} t=${CAMINHOS[c][0]} desde=${fila.get(c).inicio} />` : p ? html`<${Proposta} key=${p.id} p=${p} escolhida=${p.id === l.escolhida} />` : falhas.has(c) ? html`<article key=${c} class="lg-prop cristal"><header><h3>${CAMINHOS[c][0]}</h3></header><p role="alert">${falhas.get(c)}</p><button type="button" class="pilula peq vazada" disabled=${!restaIA('logo')} onClick=${() => pedir(c, { caminho: c })}>Tentar de novo</button></article>` : null))}</div></section>`}
    ${outras.length > 0 && html`<section class="lg-outras"><h3>Guardadas</h3><ul>${outras.map((p) => html`<li key=${p.id}><button type="button" aria-pressed=${p.id === l.escolhida} aria-label=${'Abrir ' + p.titulo} onClick=${() => escolher(p.id)}><${Logo} p=${p} v="empilhada" /></button><button type="button" class="lg-tira-x" aria-label=${'Excluir ' + p.titulo} onClick=${() => excluir(p)}><${Ic} n="fechar" t="13" /></button></li>`)}</ul></section>`}
    ${atual && html`<${Escolhida} key="escolhida" p=${atual} />`}`}</main>`;
}
