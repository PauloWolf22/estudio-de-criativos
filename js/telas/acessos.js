// Acessos por tempo, do lado do administrador: avisa quando o tempo de um login acaba e, ali mesmo, pede a senha nova
// e o tempo novo. Quem decide é o servidor (nuvem/6-reabrir-acesso.sql): ele recusa qualquer senha já usada naquele login.
import { html, useState, useEffect, useRef } from '../lib/preact-htm.js';
import { contaAtual } from '../nucleo/conta.js';
import * as nv from '../nucleo/nuvem.js';
import { Ic, dizer } from '../ui.js';

const E = { lista: null, aberto: false }, ouvem = new Set(), avisa = () => ouvem.forEach((f) => f({}));
const useAcessos = () => { const [, f] = useState(); useEffect(() => { ouvem.add(f); return () => ouvem.delete(f); }, []); return E; };
const admin = () => !!(contaAtual() || {}).admin && nv.temLogin();
const terminou = (a) => !!a.fim && a.fim <= Date.now(), marca = (a) => a.id + '|' + a.expira;
const vistos = () => { try { return JSON.parse(localStorage.acessosVistos || '[]'); } catch { return []; } };
const duracao = (h) => (h % 24 ? (h === 1 ? '1 hora' : h + ' horas') : h === 24 ? '24 horas' : h / 24 + ' dias');
const falta = (ms) => { const m = Math.ceil(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? `${d} d ${h % 24} h` : h ? `${h} h ${m % 60} min` : `${m} min`; };
const quando = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às');

async function buscar() {
  if (!admin()) return;
  try { E.lista = await nv.acessos(); } catch (e) { if (e.status === 404) E.lista = null; } // sem internet: fica a última lista
  avisa();
}

export function BotaoAcessos({ aoAbrir }) {
  const { lista } = useAcessos(); if (!lista || !lista.length) return null; const n = lista.filter(terminou).length;
  return html`<button type="button" class=${'elo acessos-bt' + (n ? ' alerta' : '')} title=${n ? 'O tempo de um acesso terminou' : 'Acessos por tempo'} onClick=${() => { aoAbrir && aoAbrir(); E.aberto = true; avisa(); buscar(); }}>Acessos${n > 0 && html`<i aria-hidden="true" /><span class="so-leitor">: ${n} terminado</span>`}</button>`;
}

export function Acessos() {
  const e = useAcessos();
  useEffect(() => {
    if (!admin()) return; let t, vivo = true;
    const volta = async () => {
      clearTimeout(t); await buscar(); if (!vivo) return;
      const novo = (E.lista || []).some((a) => terminou(a) && !vistos().includes(marca(a))), ocupado = document.querySelector('dialog[open]');
      if (novo && !E.aberto && !ocupado) { E.aberto = true; avisa(); }
      const prox = Math.min(...(E.lista || []).filter((a) => a.fim > Date.now()).map((a) => a.fim - Date.now() + 1200), novo && ocupado ? 4000 : 60000);
      t = setTimeout(volta, prox);
    };
    volta(); const v = () => document.visibilityState === 'visible' && volta(); document.addEventListener('visibilitychange', v);
    return () => { vivo = false; clearTimeout(t); document.removeEventListener('visibilitychange', v); };
  }, []);
  return e.aberto && e.lista && e.lista.length ? html`<${Painel} lista=${e.lista} />` : null;
}

function Painel({ lista }) {
  const r = useRef(), fim = lista.filter(terminou);
  useEffect(() => { r.current.showModal(); document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = ''; }; }, []);
  const fechou = () => { try { localStorage.acessosVistos = JSON.stringify((E.lista || []).filter(terminou).map(marca)); } catch { /* sem armazenamento: avisa de novo na próxima */ } E.aberto = false; avisa(); };
  return html`<dialog ref=${r} class="bv acs" aria-labelledby="acs-t" data-lenis-prevent onClose=${fechou}><div class="acs-cx">
    <button type="button" class="acs-x" aria-label="Fechar" onClick=${() => r.current.close()}><${Ic} n="fechar" t="20" /></button>
    <h2 id="acs-t">${fim.length === 1 ? `O tempo do ${fim[0].nome} terminou` : fim.length ? 'O tempo de alguns acessos terminou' : 'Acessos por tempo'}</h2>
    <p class="acs-lead">${fim.length ? 'A conta está fechada e só você vê o que foi criado nela. Para abrir de novo, escolha outra senha e o tempo de uso.' : 'Quando o tempo de um acesso acabar, o aviso aparece aqui para você.'}</p>
    ${lista.map((a) => html`<${Acesso} key=${marca(a)} a=${a} so=${lista.length === 1} />`)}
    ${fim.length > 0 && html`<button type="button" class="acs-depois" onClick=${() => r.current.close()}>Agora não, deixar fechada</button>`}</div></dialog>`;
}

const TEMPOS = [[24, '24 horas'], [48, '2 dias'], [72, '3 dias'], [168, '7 dias'], [0, 'Outro']];
function Acesso({ a, so }) {
  const acabou = terminou(a), [abre, setAbre] = useState(acabou), [senha, setSenha] = useState(''), [outra, setOutra] = useState(''), [ver, setVer] = useState(false), [t, setT] = useState(24), [horas, setHoras] = useState('12'), [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  const situacao = acabou ? `Terminou em ${quando(a.fim)}` : a.fim ? `Aberto. Faltam ${falta(a.fim - Date.now())}` : `Liberado por ${duracao(a.horas)}. O relógio começa na primeira entrada`;
  const manda = async (e) => {
    e.preventDefault(); if (indo) return; const h = t || Number(horas);
    if (senha.length < 8) return setErro('A senha precisa de pelo menos 8 caracteres.');
    if (senha !== outra) return setErro('As duas senhas estão diferentes. Digite de novo.');
    if (!Number.isInteger(h) || h < 1 || h > 720) return setErro('Escreva o tempo em horas inteiras, de 1 a 720.');
    setErro(''); setIndo(true);
    try { await nv.reabrirAcesso(a.id, senha, h); dizer(`${a.nome} aberto por ${duracao(h)}. O relógio começa quando a pessoa entrar com a senha nova.`, null, 9000); await buscar(); }
    catch (x) { setErro(x instanceof TypeError ? 'Sem internet. Nada foi mudado.' : x.message); setIndo(false); }
  };
  const campo = (nome, v, muda, olho) => html`<label class="acs-campo"><span>${nome}</span><input type=${ver ? 'text' : 'password'} value=${v} autocomplete="new-password" autocapitalize="off" spellcheck=${false} maxlength="72" onInput=${(e) => { muda(e.target.value); setErro(''); }} />${olho && html`<button type="button" aria-label=${ver ? 'Esconder a senha' : 'Mostrar a senha'} onClick=${() => setVer(!ver)}><${Ic} n=${ver ? 'olhoNao' : 'olho'} t="20" /></button>`}</label>`;
  return html`<section class="acs-um"><header>${!(so && acabou) && html`<b>${a.nome}</b>`}<span class=${'acs-st' + (acabou ? ' fim' : '')}>${situacao}</span><span>Login: <b>${a.login}</b></span></header>
    ${!abre && !a.fim && html`<button type="button" class="acs-depois" onClick=${() => setAbre(true)}>Trocar a senha ou o tempo</button>`}
    ${abre && html`<form onSubmit=${manda} novalidate><div class="acs-dois">${campo('Senha nova', senha, setSenha, true)}${campo('Repita a senha nova', outra, setOutra)}</div>
      <p class="acs-nota">Uma senha que já foi usada neste login não é aceita.</p>
      <fieldset><legend>Tempo de uso</legend><div class="acs-tempos">${TEMPOS.map(([h, n]) => html`<label><input type="radio" name=${'t' + a.id} checked=${t === h} onChange=${() => { setT(h); setErro(''); }} /><span>${n}</span></label>`)}</div>
        ${!t && html`<label class="acs-campo acs-horas"><span>Quantas horas</span><input type="number" inputmode="numeric" min="1" max="720" step="1" value=${horas} onInput=${(e) => { setHoras(e.target.value); setErro(''); }} /></label>`}</fieldset>
      <p class="acs-erro" role="alert">${erro}</p><button type="submit" class="acs-vai" disabled=${indo}>${indo ? 'Abrindo a conta' : 'Trocar a senha e abrir'}</button></form>`}</section>`;
}
