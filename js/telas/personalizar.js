// Personalização (modo cliente): a marca do cliente no lugar da Tutory. Logo nas peças e no topo do site,
// @ do perfil, cor de destaque, fundo do sistema, fonte e os arquivos da marca.
import { html } from '../lib/preact-htm.js';
import { S, useEstado, gravar, enviarImagem, enviarFoto, enviarFonte, excluirFotos, resolver } from '../nucleo/dados.js';
import { definirIdentidade } from '../nucleo/identidade.js';
import { contaAtual } from '../nucleo/conta.js';
import { Titulo, Campo, Soltar, dizer, tentar, pl, useVisto } from '../ui.js';

export function aplicarAparencia(m = {}) {
  const d = document.documentElement, r = d.style;
  if (m.cor) { r.setProperty('--luz', m.cor); r.setProperty('--luz-clara', m.cor); } else { r.removeProperty('--luz'); r.removeProperty('--luz-clara'); }
  if (m.fundo) { r.setProperty('--fundo-img', `url("${resolver(m.fundo)}")`); d.dataset.fundo = '1'; } else { r.removeProperty('--fundo-img'); delete d.dataset.fundo; }
}
const marca = () => (S.ajustes.marca = S.ajustes.marca || {});
function muda(campos) { Object.assign(marca(), campos); for (const k in campos) if (campos[k] == null || campos[k] === '') delete marca()[k]; definirIdentidade(marca()); aplicarAparencia(marca()); gravar('ajustes'); }

const LOGOS = [
  ['clara', 'Logo para fundo escuro', 'Versão branca ou clara. Vai nas peças escuras e no topo do site no modo escuro.'],
  ['escura', 'Logo para fundo claro', 'Versão preta ou colorida. Vai nas peças claras e no topo no modo claro.'],
  ['avatar', 'Símbolo ou foto de perfil', 'Quadrado. Entra ao lado do @ nas peças, como no Instagram.'],
];
function Imagem({ k, nome, ajuda, max = 1400 }) {
  const src = marca()[k], sobe = (fs) => tentar(async () => { const r = await enviarImagem(fs[0], max); muda({ [k]: r.src }); dizer(nome + ' atualizada.'); });
  return html`<div class="perso-item"><div class=${'perso-ver' + (k === 'escura' ? ' claro' : '') + (k === 'fundo' ? ' fundo' : '')}>${src ? html`<img src=${src} alt="" />` : html`<span class="q3">Sem imagem</span>`}</div>
    <div><h3>${nome}</h3><p class="q3">${ajuda}</p><div class="perso-bts"><${Soltar} class="acao" varios=${false} recebe=${sobe}>${src ? 'Trocar' : 'Enviar'}<//>${src && html`<button type="button" class="acao perigo" onClick=${() => muda({ [k]: null })}>Remover</button>`}</div></div></div>`;
}

export function Personalizar() {
  useEstado(); const r = useVisto(), m = marca(), conta = contaAtual() || {};
  const arquivos = S.fotos.filter((f) => f.tipo === 'enviada' && !(S.ajustes.ocultas || []).includes(f.id));
  const sobeArquivos = (fs) => tentar(async () => { for (const f of fs) await enviarFoto(f, 'enviada', {}, false); gravar('fotos'); dizer(pl(fs.length, 'arquivo enviado', 'arquivos enviados') + '. Já aparecem em Criar, na escolha de fotos.'); });
  const sobeFonte = (fs) => tentar(async () => { const n = await enviarFonte(fs[0]); muda({ fonte: n }); dizer(`Fonte ${n} pronta. Escolha ela no editor, no painel do texto.`); });
  return html`<main class="pagina"><section class="secao perso" ref=${r}>
    <header class="cab"><${Titulo} tag="h1" l=${['A sua marca', 'no estúdio.']} /><p class="lead entra">Tudo aqui vale só para a conta ${conta.nome}. A logo entra nas peças novas e no topo do site.</p></header>
    <div class="perso-grade">
      <div class="perso-col">
        <h2 class="perso-t">Identidade</h2>
        <${Campo} rot="Nome da marca" v=${m.nome || ''} muda=${(v) => muda({ nome: v })} placeholder=${conta.nome} />
        <${Campo} rot="@ do perfil, para a assinatura das peças" v=${m.arroba || ''} muda=${(v) => muda({ arroba: v && !v.startsWith('@') ? '@' + v : v })} placeholder="@suamarca" />
        <label class="campo perso-cor"><span class="rot">Cor de destaque do sistema</span><span class="perso-cor-l"><input type="color" value=${m.cor || '#7fa6ff'} onInput=${(e) => muda({ cor: e.target.value })} /><span>${m.cor || 'Padrão'}</span>${m.cor && html`<button type="button" class="acao" onClick=${() => muda({ cor: null })}>Voltar ao padrão</button>`}</span></label>
        <div class="perso-item"><div class="perso-ver fonte"><span style=${m.fonte ? `font-family:'${m.fonte}'` : ''}>Aa</span></div><div><h3>Fonte da marca</h3><p class="q3">${m.fonte ? m.fonte + ', disponível no editor.' : 'TTF, OTF ou WOFF2. Fica disponível no editor.'}</p><div class="perso-bts"><${Soltar} class="acao" varios=${false} aceita=".ttf,.otf,.woff2,font/ttf,font/otf,font/woff2" recebe=${sobeFonte}>${m.fonte ? 'Trocar' : 'Enviar'}<//></div></div></div>
      </div>
      <div class="perso-col">
        <h2 class="perso-t">Logos</h2>
        ${LOGOS.map(([k, n, a]) => html`<${Imagem} k=${k} nome=${n} ajuda=${a} />`)}
      </div>
      <div class="perso-col">
        <h2 class="perso-t">Fundo do sistema</h2>
        <${Imagem} k="fundo" nome="Imagem de fundo" ajuda="Fica atrás de todas as telas, com um véu por cima para o texto continuar legível." max=${2400} />
      </div>
      <div class="perso-col">
        <h2 class="perso-t">Arquivos da marca</h2>
        <p class="q">Fotos, produtos e cenas para usar nas peças. ${arquivos.length ? pl(arquivos.length, 'arquivo', 'arquivos') + ' na conta.' : 'Nenhum ainda.'}</p>
        <${Soltar} class="soltar perso-soltar" recebe=${sobeArquivos}><span>Arraste aqui ou toque para escolher</span><span class="q3">PNG, JPG ou WebP</span><//>
        ${arquivos.length > 0 && html`<ul class="perso-arqs">${arquivos.map((f) => html`<li><img src=${f.mini || f.src} alt=${f.nome} loading="lazy" /><button type="button" class="acao perigo" aria-label=${'Excluir ' + f.nome} onClick=${() => excluirFotos([f.id])}>Excluir</button></li>`)}</ul>`}
      </div>
    </div>
  </section></main>`;
}
