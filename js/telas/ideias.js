// Ideias em imagem: três desenhos de inspiração feitos na Cloudflare (cota diária grátis). A pessoa escolhe um e o
// Claude parte dele para criar a logo em vetor. No PC, a chave fica no servidor, cifrada pelo Windows; no site, a nuvem
// guarda a chave e limita as rodadas por dia.
import { html, useState, useEffect } from '../lib/preact-htm.js';
import { avisar, enviarImagem, restaIA, temIdeias, ligarIdeias, desligarIdeias } from '../nucleo/dados.js';
import { CLIENTE } from '../config.js';
import { lado, mudaLogo, ideiaEmImagem, ESTILOS } from '../nucleo/logo.js';
import { Ic, Campo, Pilula, dizer, tentar } from '../ui.js';
import { rolarAte } from '../rolagem.js';

const MAX = 12, mostra = (n = 20) => setTimeout(() => { const e = document.querySelector('.lg-ideias'); if (e) rolarAte(e, { folga: 90 }); else if (n) mostra(n - 1); }, 80);
// null = ainda não sei; aberto = painel da chave na tela. As imagens continuam saindo se a pessoa trocar de tela.
const est = { ligada: null, aberto: false, depois: false, fila: new Set(), falhas: new Map() };
const muda = (o) => { Object.assign(est, o); avisar(); };
export const ocupada = () => est.fila.size > 0;

async function uma(i) {
  est.fila.add(i); est.falhas.delete(i); avisar();
  try { const b = await ideiaEmImagem(i), r = await enviarImagem(new File([b], `ideia-${i + 1}.${b.type === 'image/png' ? 'png' : 'jpg'}`, { type: b.type }), 1024), l = lado(), t = [{ src: r.src, nome: ESTILOS[i][0], em: Date.now() }, ...l.ideias]; while (t.length > MAX) { let k = t.length - 1; while (k > 0 && t[k].src === l.inspira) k--; t.splice(k, 1); } mudaLogo({ ideias: t }); }
  catch (e) { est.falhas.set(i, e.message); } finally { est.fila.delete(i); avisar(); }
}
function gerar() { if (ocupada()) return; est.falhas.clear(); ESTILOS.forEach((_, i) => uma(i)); mostra(); }
async function comecar() {
  if (est.ligada == null) est.ligada = await temIdeias();
  if (est.ligada) gerar(); else if (CLIENTE) { est.ligada = null; dizer('As imagens com IA não responderam. Tente de novo em instantes.'); } else { muda({ aberto: true, depois: true }); mostra(); }
}

export function BotaoIdeias({ pode }) {
  useEffect(() => { if (est.ligada == null) temIdeias().then((v) => muda({ ligada: v })); }, []);
  if (CLIENTE && !est.ligada) return null; const cheio = restaIA('ideia') < ESTILOS.length;
  return html`<button type="button" class="pilula vazada lg-ver-ideias" disabled=${!pode || ocupada() || cheio} onClick=${comecar}>${ocupada() ? 'Criando as ideias' : cheio ? 'Ideias de hoje usadas' : lado().ideias.length ? 'Ver outras ideias em imagem' : 'Ver ideias em imagem'}</button>`;
}

// a pessoa pode colar o comando de exemplo inteiro da Cloudflare: a chave vem depois de "Bearer"
export function acharChave(t) {
  const s = t.trim(), b = s.match(/Bearer\s+["']?([\w-]{20,200})(?![\w-])/i), k = b ? b[1] : s.replace(/^["'\s]+|["'\s]+$/g, '');
  if (/^[\w-]{20,200}$/.test(k)) return k;
  throw new Error(k.length < 20 ? 'A chave veio curta demais. Na Cloudflare, clique em copiar ao lado dela.' : 'Isso não é só a chave: veio outro texto junto. Na Cloudflare, copie só o código da chave, sem o comando de exemplo.');
}
function Chave() {
  const [id, setId] = useState(''), [ch, setCh] = useState(''), [vai, setVai] = useState(false);
  const liga = (e) => { e.preventDefault(); if (vai) return; setVai(true); tentar(async () => { await ligarIdeias(id.trim(), acharChave(ch)); setCh(''); const d = est.depois; muda({ ligada: true, aberto: false, depois: false }); dizer('Cloudflare ligada.'); if (d) gerar(); }).finally(() => setVai(false)); };
  return html`<form class="lg-liga cristal" onSubmit=${liga} autocomplete="off"><div><h3>Ligue a Cloudflare, uma vez só</h3><ol><li>Entre na página <a href="https://dash.cloudflare.com/?to=/:account/ai/workers-ai" target="_blank" rel="noopener noreferrer">Workers AI da Cloudflare</a> e clique em <b>Use REST API</b> (usar a API REST).</li><li>Clique em <b>Create a Workers AI API Token</b> (criar uma chave), depois em <b>Create API Token</b> e em <b>Copy API Token</b>. Cole em "Chave".</li><li>Na mesma página, copie o <b>Account ID</b> (ID da conta) e cole em "ID da conta".</li></ol></div>
    <div class="lg-liga-campos"><${Campo} rot="ID da conta (Account ID)" v=${id} muda=${setId} maxlength="40" spellcheck="false" autocomplete="off" /><${Campo} rot="Chave (API Token)" v=${ch} muda=${setCh} type="password" maxlength="4000" autocomplete="new-password" /><p class="q">A chave fica cifrada neste computador e só vai para a Cloudflare.</p><div class="lg-liga-fim"><button type="submit" class="pilula peq" disabled=${vai || !id.trim() || !ch.trim()}>${vai ? 'Conferindo' : 'Conferir e ligar'}</button><button type="button" class="acao" onClick=${() => muda({ aberto: false, depois: false })}>Agora não</button></div></div></form>`;
}

export function Ideias() {
  const l = lado(); if (!(est.aberto || l.ideias.length || est.fila.size || est.falhas.size)) return null;
  const escolhe = (d) => { const tira = l.inspira === d.src; mudaLogo({ inspira: tira ? null : d.src }); if (!tira) dizer('O Claude vai partir desta ideia.'); };
  const exclui = (d) => { const a = l.ideias, i = l.inspira; mudaLogo({ ideias: a.filter((x) => x.src !== d.src), inspira: i === d.src ? null : i }); dizer('Ideia excluída.', ['Desfazer', () => mudaLogo({ ideias: a, inspira: i })]); };
  const desliga = () => tentar(async () => { await desligarIdeias(); muda({ ligada: false }); dizer('Chave apagada deste computador.'); });
  return html`<section class="lg-ideias"><header class="lg-sub"><h2>Ideias em imagem,<em>só para inspirar.</em></h2></header>
    ${est.aberto && html`<${Chave} />`}
    <ul>${[...est.fila].map((i) => html`<li key=${'f' + i} class="saindo" aria-busy="true"><div role="status">${ESTILOS[i][0]}</div><p>Criando</p></li>`)}${[...est.falhas].map(([i, m]) => html`<li key=${'e' + i} class="falhou"><div role="alert">${m}</div><button type="button" class="acao" disabled=${est.fila.has(i) || !restaIA('ideia')} onClick=${() => uma(i)}>Tentar de novo</button></li>`)}
      ${l.ideias.map((d) => html`<li key=${d.src} class=${l.inspira === d.src ? 'ativa' : ''}><button type="button" class="lg-ideia" aria-pressed=${l.inspira === d.src} aria-label=${(l.inspira === d.src ? 'Deixar de usar a ideia ' : 'Usar a ideia ') + d.nome} onClick=${() => escolhe(d)}><img src=${d.src} alt=${'Ideia ' + d.nome} /></button><p>${l.inspira === d.src ? 'O Claude vai partir desta' : d.nome}</p><button type="button" class="lg-tira-x" aria-label=${'Excluir a ideia ' + d.nome} onClick=${() => exclui(d)}><${Ic} n="fechar" t="13" /></button></li>`)}</ul>
    <footer>${l.ideias.length > 0 && html`<p class="q">Clique na ideia de que mais gostou. Elas são feitas de pixels: a logo final é o Claude que redesenha, em vetor.</p>`}${est.ligada && !CLIENTE && html`<button type="button" class="acao" onClick=${desliga}>Apagar a chave deste computador</button>`}</footer></section>`;
}
