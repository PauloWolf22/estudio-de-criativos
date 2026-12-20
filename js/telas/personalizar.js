// Personalização (modo cliente): a marca do cliente no lugar da Tutory. Logo nas peças e no topo do site,
// @ do perfil, cor de destaque, fundo do sistema, fonte e os arquivos da marca.
import { html, useState, useEffect, useRef } from '../lib/preact-htm.js';
import { S, useEstado, gravar, enviarImagem, enviarFoto, enviarFonte, excluirFotos, resolver, endereco } from '../nucleo/dados.js';
import { definirIdentidade } from '../nucleo/identidade.js';
import { contaAtual } from '../nucleo/conta.js';
import { Ic, Campo, Soltar, dizer, tentar, pl } from '../ui.js';
import { rolarAte } from '../rolagem.js';
import { Aparelhos, Relevo } from '../aparelhos.js';

export function aplicarAparencia(m = {}) {
  const d = document.documentElement, r = d.style;
  if (m.cor) { r.setProperty('--luz', m.cor); r.setProperty('--luz-clara', m.cor); } else { r.removeProperty('--luz'); r.removeProperty('--luz-clara'); }
  if (m.fundo) { r.setProperty('--fundo-img', `url("${resolver(m.fundo)}")`); d.dataset.fundo = '1'; endereco(m.fundo).then((u) => { if (u && m.fundo && d.dataset.fundo) r.setProperty('--fundo-img', `url("${u}")`); }, () => {}); } else { r.removeProperty('--fundo-img'); delete d.dataset.fundo; }
}
const marca = () => (S.ajustes.marca = S.ajustes.marca || {});
export const mudaMarca = (c) => muda(c);
function muda(campos) { Object.assign(marca(), campos); for (const k in campos) if (campos[k] == null || campos[k] === '') delete marca()[k]; definirIdentidade(marca()); aplicarAparencia(marca()); gravar('ajustes'); }

const LOGOS = [
  ['clara', 'Logo para fundo escuro', 'Branca ou clara. Vai nas peças escuras e no topo do site no modo escuro.'],
  ['escura', 'Logo para fundo claro', 'Preta ou colorida. Vai nas peças claras e no topo no modo claro.'],
  ['avatar', 'Símbolo ou foto de perfil', 'Quadrado. Entra ao lado do @, como no Instagram.'],
];
const TONS = [['#7fa6ff', 'Azul'], ['#8b7bff', 'Violeta'], ['#ff6b8a', 'Coral'], ['#ff9f45', 'Laranja'], ['#f2c94c', 'Amarelo'], ['#37c98b', 'Verde'], ['#27c3d9', 'Turquesa']];
// uma camada por assunto: [chave, nome, título, destaque, o que muda]
const CAMADAS = [
  ['nome', 'Nome', 'Quem assina', 'as peças.', 'O nome aparece no topo do site. O @ entra nas peças, como no Instagram.'],
  ['logos', 'Logos', 'A logo certa', 'em cada fundo.', 'São três versões. O estúdio escolhe sozinho a que aparece melhor.'],
  ['cor', 'Cor', 'A sua cor', 'no estúdio.', 'Muda botões, luzes e marcações do sistema. As suas peças não mudam de cor.'],
  ['fundo', 'Fundo', 'O clima', 'atrás de tudo.', 'Uma imagem atrás de todas as telas, com um véu por cima para o texto continuar fácil de ler.'],
  ['fonte', 'Fonte', 'A letra', 'da sua marca.', 'Os aparelhos mostram um exemplo com ela. Nas peças, você escolhe a fonte no editor.'],
  ['arquivos', 'Arquivos', 'Suas fotos,', 'prontas para usar.', 'Fotos, produtos e cenas que aparecem em Criar, na escolha de imagens.'],
];
function Imagem({ k, nome, ajuda, max = 1400 }) {
  const src = marca()[k], sobe = (fs) => tentar(async () => { const r = await enviarImagem(fs[0], max); muda({ [k]: r.src }); dizer(nome + ' atualizada.'); });
  return html`<div class=${'pz-img' + (k === 'fundo' ? ' larga' : '')}><div class=${'pz-ver' + (k === 'escura' ? ' claro' : '') + (k === 'avatar' ? ' redonda' : '')}>${src ? html`<img src=${src} alt="" />` : html`<${Ic} n="imagem" t="22" />`}</div>
    <div><h3>${nome}</h3><p>${ajuda}</p><div class="pz-bts"><${Soltar} class="acao" varios=${false} recebe=${sobe}>${src ? 'Trocar' : 'Enviar'}<//>${src && html`<button type="button" class="acao" aria-label=${'Remover ' + nome} onClick=${() => muda({ [k]: null })}>Remover</button>`}</div></div></div>`;
}

export function Personalizar() {
  useEstado(); const r = useRef(), m = marca(), conta = contaAtual() || {}, [foco, setFoco] = useState('nome'), [ver, setVer] = useState(null);
  const [claroSite, setClaroSite] = useState(document.documentElement.dataset.tema === 'claro'), claro = ver == null ? claroSite : ver;
  const arquivos = S.fotos.filter((f) => f.tipo === 'enviada' && !(S.ajustes.ocultas || []).includes(f.id));
  const sobeArquivos = (fs) => tentar(async () => { for (const f of fs) await enviarFoto(f, 'enviada', {}, false); gravar('fotos'); dizer(pl(fs.length, 'arquivo enviado', 'arquivos enviados') + '. Já aparecem em Criar, na escolha de fotos.'); });
  const sobeFonte = (fs) => tentar(async () => { const n = await enviarFonte(fs[0]); muda({ fonte: n }); dizer(`Fonte ${n} pronta. Escolha ela no editor, no painel do texto.`); });
  useEffect(() => { const d = document.documentElement, o = new MutationObserver(() => { setClaroSite(d.dataset.tema === 'claro'); setVer(null); }); o.observe(d, { attributes: true, attributeFilter: ['data-tema'] }); setClaroSite(d.dataset.tema === 'claro'); return () => o.disconnect(); }, []);
  // a camada do meio da tela é a que os aparelhos destacam
  useEffect(() => {
    let q = 0; const ve = () => { q = 0; const cel = innerWidth < 1000, meio = innerHeight * (cel ? 0.68 : 0.46); let a = null, d = 1e9; for (const e of r.current.querySelectorAll('.pz-camada')) { const b = e.getBoundingClientRect(), k = meio < b.top ? b.top - meio : meio > b.bottom ? meio - b.bottom : 0; if (k < d) { d = k; a = e.dataset.k; } } a && setFoco(a); }, pede = () => { q = q || requestAnimationFrame(ve); };
    addEventListener('scroll', pede, { passive: true }); addEventListener('resize', pede); ve(); return () => { cancelAnimationFrame(q); removeEventListener('scroll', pede); removeEventListener('resize', pede); };
  }, []);
  const feita = { nome: m.nome || m.arroba, logos: m.clara || m.escura || m.avatar, cor: m.cor, fundo: m.fundo, fonte: m.fonte, arquivos: arquivos.length }, i = CAMADAS.findIndex((c) => c[0] === foco), n2 = (n) => String(n).padStart(2, '0');
  const vai = (k) => { const e = r.current.querySelector(`.pz-${k}`), cel = innerWidth < 1000; rolarAte(e, { folga: cel ? r.current.querySelector('.pz-palco').offsetHeight + 70 : Math.max(90, (innerHeight - e.offsetHeight) / 2) }); };
  const corpo = {
    nome: () => html`<${Campo} rot="Nome da marca" v=${m.nome || ''} muda=${(v) => muda({ nome: v })} placeholder=${conta.nome || 'Sua marca'} /><${Campo} rot="@ do perfil" v=${m.arroba || ''} muda=${(v) => muda({ arroba: v && !v.startsWith('@') ? '@' + v : v })} placeholder="@suamarca" />`,
    logos: () => LOGOS.map(([k, n, a]) => html`<${Imagem} k=${k} nome=${n} ajuda=${a} />`),
    cor: () => html`<div class="pz-tons" role="group" aria-label="Cores prontas">${TONS.map(([c, n]) => html`<button type="button" style=${`--c:${c}`} aria-label=${n} title=${n} aria-pressed=${m.cor === c} onClick=${() => muda({ cor: c })} />`)}</div><label class="pz-outra"><input type="color" value=${m.cor || '#7fa6ff'} onInput=${(e) => muda({ cor: e.target.value })} /><span><b>Escolher outra</b><small>${m.cor ? m.cor.toUpperCase() : 'Padrão do estúdio'}</small></span></label>${m.cor && html`<button type="button" class="acao" onClick=${() => muda({ cor: null })}>Voltar ao padrão</button>`}`,
    fundo: () => html`<${Imagem} k="fundo" nome="Imagem de fundo" ajuda="Deitada e grande fica melhor: 1920 x 1080 ou mais." max=${2400} />`,
    fonte: () => html`<div class="pz-tipo"><b style=${m.fonte ? `font-family:'${m.fonte}'` : ''}>Aa</b><span style=${m.fonte ? `font-family:'${m.fonte}'` : ''}>ABCDEFGHIJKLM nopqrstuvwxyz 0123456789</span></div><p class="pz-dica">${m.fonte ? m.fonte + ' está pronta no editor.' : 'Aceita TTF, OTF e WOFF2.'}</p><div class="pz-bts"><${Soltar} class="acao" varios=${false} aceita=".ttf,.otf,.woff2,font/ttf,font/otf,font/woff2" recebe=${sobeFonte}>${m.fonte ? 'Trocar' : 'Enviar fonte'}<//>${m.fonte && html`<button type="button" class="acao" onClick=${() => muda({ fonte: null })}>Remover</button>`}</div>`,
    arquivos: () => html`<${Soltar} class="pz-soltar" recebe=${sobeArquivos}><${Ic} n="subir" t="20" /><b>Arraste aqui ou toque para escolher</b><small>PNG, JPG ou WebP</small><//>${arquivos.length > 0 && html`<ul class="pz-arqs">${arquivos.map((f) => html`<li><img src=${f.mini || f.src} alt=${f.nome} loading="lazy" /><button type="button" aria-label=${'Excluir ' + f.nome} onClick=${() => excluirFotos([f.id])}><${Ic} n="lixo" t="15" /></button></li>`)}</ul>`}`,
  };
  return html`<main class="pagina pz" ref=${r}><${Relevo} />
    <section class="pz-grade"><div class="pz-esq">
      <header class="pz-ola"><h1>A sua marca,<em>camada por camada.</em></h1><p>Mude qualquer coisa e veja na hora, no computador e no celular ao lado. Tudo é salvo sozinho.</p></header>
      ${CAMADAS.map(([k, , a, b, p], j) => html`<section class=${`pz-camada cristal pz-${k}` + (foco === k ? ' ativa' : '')} data-k=${k} onFocusIn=${() => setFoco(k)}><header><span class="num">${n2(j + 1)}</span><h2>${a} <em>${b}</em></h2>${feita[k] ? html`<span class="pz-ok" title="Preenchida"><${Ic} n="check" t="14" /></span>` : null}</header><p class="pz-para">${p}</p><div class="pz-corpo">${corpo[k]()}</div></section>`)}
    </div>
    <aside class="pz-palco"><div class="pz-cena"><div class="pz-pilha" aria-hidden="true">${CAMADAS.map(([k], j) => html`<i class=${(feita[k] ? 'cheia' : '') + (foco === k ? ' ativa' : '')} style=${`--j:${j}`} />`)}</div><${Aparelhos} foco=${foco} claro=${claro} /></div>
      <footer><div class="pz-qual"><span class="num">${n2(i + 1)} / ${n2(CAMADAS.length)}</span><nav aria-label="Camadas">${CAMADAS.map(([k, n]) => html`<button type="button" aria-label=${n} aria-current=${foco === k ? 'step' : undefined} class=${feita[k] ? 'feita' : ''} onClick=${() => vai(k)}><span>${n}</span></button>`)}</nav></div>
      <button type="button" class="pz-tema" aria-pressed=${claro} onClick=${() => setVer(!claro)}>${claro ? 'Ver no escuro' : 'Ver no claro'}</button></footer></aside></section></main>`;
}
