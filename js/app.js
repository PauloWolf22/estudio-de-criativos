// Casca do Estúdio: rotas, navegação e rolagem suave.
import { html, render, useState, useEffect, useRef } from './lib/preact-htm.js';
import Lenis from './lib/lenis.mjs';
import { iniciar, useEstado, S, gravar, navegadorDeApp, sincronizarAgora } from './nucleo/dados.js';
import { Avisos, Ic, dizer } from './ui.js';
import { motor } from './rolagem.js';
import { fundo } from './movimento.js';
import { Guia, abrirGuia } from './guia.js';
import { Inicio } from './telas/inicio.js';
import { Pecas } from './telas/pecas.js';
import { Editor } from './telas/editor.js';
import { Carrosseis } from './telas/carrosseis.js';
import { Aprovacao } from './telas/aprovacao.js';
import { Memoria } from './telas/memoria.js';
import { Referencias } from './telas/referencias.js';
import { Conselho } from './telas/conselho.js';
import { Trafego } from './telas/trafego.js';
import { Calculos } from './telas/calculos.js';
import { CLIENTE, BETA } from './config.js';
import { contaAtual, sair, marcaPropria, verConta } from './nucleo/conta.js';
import { identidade } from './nucleo/identidade.js';
import { Login } from './telas/login.js';
import { Personalizar, aplicarAparencia } from './telas/personalizar.js';
import { Logomarca } from './telas/logomarca.js';
import { Cronometro, Acabou, acabou } from './telas/prazo.js';
import { Acessos, BotaoAcessos } from './telas/acessos.js';

const ESQ = [['/', 'Criar'], ['/pecas', 'Peças'], ['/carrosseis', 'Carrosséis'], ['/aprovacao', 'Aprovação'], ['/logomarca', 'Logomarca']], DIR = [['/memoria', 'Memória'], ['/referencias', 'Referências'], ['/conselho', 'Conselho'], ['/trafego', 'Tráfego'], ['/calculos', 'Cálculos'], ...(marcaPropria() ? [['/marca', 'Personalização']] : [])];
// no estúdio da casa a logo é a da Tutory; no site, a que o cliente subiu (ou o nome dele, enquanto não subiu)
function Logo({ claro }) {
  if (!marcaPropria()) return html`<img src=${claro ? 'marca/logos/tutory_preta.png' : 'marca/logos/tutory_branca.png'} alt="Tutory" />`;
  const i = identidade(), src = claro ? i.escura || i.clara : i.clara || i.escura;
  return src ? html`<img src=${src} alt=${i.nome || 'Início'} />` : html`<span class="marca-nome">${i.nome || (contaAtual() || {}).nome || 'Estúdio'}</span>`;
}
// O escuro é o principal. O claro vale só neste aparelho e até o próximo login (conta.js apaga a escolha ao entrar).
const temaSalvo = () => { try { return localStorage.temaTela === 'claro' ? 'claro' : 'escuro'; } catch { return 'escuro'; } };
export const aplicarTema = (t) => { if (t === 'claro') document.documentElement.dataset.tema = 'claro'; else delete document.documentElement.dataset.tema; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'claro' ? '#f3f5f9' : '#0a0e1a'; try { localStorage.temaEstudio = t; } catch { /* sem armazenamento local */ } };
const rota = () => (location.hash.replace(/^#/, '') || '/').split('/').slice(1);
let lenis;
// nuvem: situação da sincronização e, para o administrador, a escolha do estúdio aberto
const NUVEM_TXT = { ok: 'Sincronizado', enviando: 'Enviando', offline: 'Sem internet', erro: 'Falha na nuvem', sessao: 'Entre de novo' };
const NUVEM_DICA = { ok: 'Tudo o que você fez já está na nuvem e aparece nos outros aparelhos. Toque para buscar agora.', enviando: 'Mandando para a nuvem o que você acabou de fazer.', offline: 'Sem internet: o que fizer fica guardado aqui e sobe sozinho quando a conexão voltar.', erro: 'A nuvem não respondeu. O que fizer fica guardado aqui; toque para tentar de novo.', sessao: 'Sua sessão expirou. Toque para entrar de novo; o que está guardado aqui sobe depois.' };
function Nuvem({ fecharMenu }) {
  const c = contaAtual() || {}, n = S.nuvem, contas = c.admin ? c.contas || [] : [];
  return html`${contas.length > 1 && html`<select class="elo ver-conta" aria-label="Estúdio aberto" title="Estúdio aberto" value=${c.id} onChange=${(e) => verConta(e.target.value)}>${contas.map((x) => html`<option value=${x.id}>${x.nome}</option>`)}</select>`}${c.admin && html`<${BotaoAcessos} aoAbrir=${fecharMenu} />`}${n && html`<button type="button" class=${'elo nuvem-st ' + n.estado} title=${NUVEM_DICA[n.estado]} onClick=${() => (n.estado === 'sessao' ? sair() : sincronizarAgora())}><i aria-hidden="true" /><span class="nuvem-txt">${NUVEM_TXT[n.estado]}${n.estado === 'enviando' && n.pendentes ? ' ' + n.pendentes : ''}</span></button>`}`;
}

function Nav({ atual }) {
  const r = useRef(), [ab, setAb] = useState(false);
  useEffect(() => {
    let y0 = scrollY; const f = () => { const y = scrollY, e = r.current; if (!e) return; e.classList.toggle('fosca', y > 60); if (Math.abs(y - y0) > 6) { e.classList.toggle('sumida', y > y0 && y > 200); y0 = y; } };
    addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f);
  }, []);
  useEffect(() => { setAb(false); r.current.classList.remove('sumida'); }, [atual]);
  const [claro, setClaro] = useState(temaSalvo() === 'claro'), troca = () => { const t = claro ? 'escuro' : 'claro'; try { localStorage.temaTela = t; } catch { /* sem armazenamento: vale até recarregar */ } aplicarTema(t); setClaro(!claro); };
  const links = (l) => l.map(([h, t]) => html`<a class="elo" href=${'#' + h} aria-current=${'/' + atual === h ? 'page' : undefined} onClick=${() => setAb(false)}>${t}</a>`);
  return html`<header class=${'nav' + (ab ? ' aberta' : '')} ref=${r} onFocusIn=${() => r.current.classList.remove('sumida')}><nav aria-label="Produção">${links(ESQ)}</nav><a class="marca" href="#/" aria-label="Início"><${Logo} claro=${claro} /></a><nav aria-label="Melhoria">${links(DIR)}<button type="button" class="ajuda" aria-label="Abrir o passo a passo" title="Passo a passo" onClick=${() => { setAb(false); abrirGuia(); }}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 7.500l7 4.500-7 4.500z" /></svg><span>Passo a passo</span></button><button type="button" class="tema" aria-label=${claro ? 'Usar o modo escuro' : 'Usar o modo claro'} title=${claro ? 'Modo escuro' : 'Modo claro'} onClick=${troca}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d=${claro ? 'M19.500 14.500A8 8 0 019.500 4.500a8 8 0 1010 10z' : 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400'} /></svg></button>${CLIENTE && html`<div class="conta-cx"><${Nuvem} fecharMenu=${() => setAb(false)} /><button type="button" class="elo sair" title=${'Sair da conta ' + ((contaAtual() || {}).nome || '')} onClick=${sair}>Sair</button></div>`}</nav><button type="button" class="menu" aria-label=${ab ? 'Fechar menu' : 'Abrir menu'} aria-expanded=${ab} onClick=${() => setAb(!ab)}><${Ic} n=${ab ? 'fechar' : 'menu'} t="24" /></button></header>`;
}
function Trilho() {
  const r = useRef();
  useEffect(() => { let q; const f = () => { q = 0; const h = document.documentElement.scrollHeight, v = innerHeight, i = r.current; if (!i) return; i.style.height = h > v + 2 ? v / h * v + 'px' : 0; i.style.transform = `translateY(${scrollY / h * v}px)`; }, g = () => { q = q || requestAnimationFrame(f); }; addEventListener('scroll', g, { passive: true }); addEventListener('resize', g); const o = new ResizeObserver(g); o.observe(document.body); g(); return () => { removeEventListener('scroll', g); removeEventListener('resize', g); o.disconnect(); }; }, []);
  return html`<div class="trilho" aria-hidden="true"><i ref=${r} /></div>`;
}
const TELAS = { '': Inicio, pecas: Pecas, carrosseis: Carrosseis, aprovacao: Aprovacao, logomarca: Logomarca, memoria: Memoria, referencias: Referencias, conselho: Conselho, trafego: Trafego, calculos: Calculos, ...(marcaPropria() ? { marca: Personalizar } : {}) };
const NOMES = { '': 'Criar', pecas: 'Peças', carrosseis: 'Carrosséis', aprovacao: 'Aprovação', logomarca: 'Logomarca', memoria: 'Memória', referencias: 'Referências', conselho: 'Conselho', trafego: 'Tráfego', calculos: 'Cálculos', peca: 'Editor', marca: 'Personalização' };

function App() {
  useEstado(); const [r, setR] = useState(rota);
  useEffect(() => { const f = () => setR(rota()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const editor = r[0] === 'peca'; useEffect(() => { document.title = (NOMES[r[0]] || 'Criar') + (marcaPropria() ? ' · ' + (identidade().nome || 'Estúdio de criativos') : ' · Estúdio Tutory'); scrollTo(0, 0); lenis && lenis.scrollTo(0, { immediate: true, force: true }); }, [r[0]]);
  useEffect(() => {
    if (editor || matchMedia('(prefers-reduced-motion: reduce)').matches) return; lenis = motor.lenis = new Lenis({ lerp: 0.1, autoRaf: true, allowNestedScroll: true }); return () => { lenis.destroy(); lenis = motor.lenis = null; };
  }, [editor]);
  if (CLIENTE && acabou() && !contaAtual()) return html`<${Acabou} />`;
  if (CLIENTE && !contaAtual()) return html`<${Login} />`;
  if (!S.pronto) return html`<main style="display:grid;place-items:center;height:100vh"><p class="q">Abrindo o estúdio</p></main>`;
  const Tela = TELAS[r[0]] || Inicio;
  return html`${editor ? html`<${Editor} key=${r[1]} id=${r[1]} aba=${r[2]} />` : html`<${Nav} atual=${r[0]} /><${Tela} key=${r[0]} p=${r.slice(1)} /><${Trilho} />`}<${Guia} /><${Avisos} />${CLIENTE && html`<${Cronometro} /><${Acessos} />`}${S.erro && html`<div class="falha" role="alert">${S.erro}</div>`}`;
}
render(html`<${App} />`, document.getElementById('app'));
fundo();
if (BETA) { NUVEM_TXT.ok = 'Beta: fica só aqui'; NUVEM_DICA.ok = 'Versão beta: abre as suas peças de verdade, mas nada do que você fizer aqui vai para a nuvem.'; }
if (!CLIENTE || contaAtual()) iniciar().then(() => { aplicarTema(temaSalvo()); if (marcaPropria()) aplicarAparencia(S.ajustes.marca); if (CLIENTE && navegadorDeApp()) dizer('Você abriu o estúdio dentro de um app. Para enviar imagens e não perder o que fizer, abra o link no Safari ou no Chrome.', null, 12000); });
