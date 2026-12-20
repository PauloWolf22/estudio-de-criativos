// Entrada do site: cartão de vidro fosco no centro, o globo girando atrás dele e fitas de luz em azul Tutory no fundo.
// Duas áreas, Tutory e Teste. "Esqueci minha senha" leva ao site da Tutory até existir recuperação de verdade.
import { html, useState, useEffect, useRef } from '../lib/preact-htm.js';
import { entrar } from '../nucleo/conta.js';
import { RECUPERAR_SENHA } from '../config.js';
import { globo } from '../globo.js';
import { fitas } from '../fitas.js';

// pontos só para desenhar a rede: sem imagem, sem nome, ligados por grupos para os arcos aparecerem
const REDE = Array.from({ length: 26 }, (_, i) => ({ pecaId: 'n' + i, tipo: i % 5 === 0 ? 'aprovado' : 'peca', nome: '', sub: '', prop: 1, rel: ['a' + (i % 4), 'b' + (i % 3), 'c' + (i % 7)], origem: [] }));
const AREAS = [['tutory', 'Tutory', 'Aqui a sua criatividade não tem fronteiras'], ['teste', 'Teste', 'Estúdio zerado para testar com outra marca.']];
const ICONE = {
  login: html`<circle cx="12" cy="8" r="3.6" /><path d="M4.8 20c.7-3.9 3.5-6 7.2-6s6.5 2.1 7.2 6" />`,
  senha: html`<rect x="5" y="10.5" width="14" height="9.5" rx="2.4" /><path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7" />`,
  ver: html`<path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12Z" /><circle cx="12" cy="12" r="2.8" />`,
  esconder: html`<path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12Z" /><circle cx="12" cy="12" r="2.8" /><path d="m4.5 4.5 15 15" />`,
};
const Icone = ({ n }) => html`<svg class="entrada-icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE[n]}</svg>`;

// o globo deixa folga para o cérebro da logo, que o envolve (1,13 raio para os lados e 1,29 para cima e para baixo)
// onde o globo fica: na tela larga, atrás do cartão e maior que ele; na tela em pé, nascendo por cima do cartão
export const lugarDoGlobo = (cartao) => (W, H) => {
  if (W > H * 1.05 && W > 700) return [Math.min(W * 0.33, Math.max(H * 0.375, 250)), W / 2, H * 0.485];
  const topo = cartao ? cartao.offsetTop : H * 0.3, R = Math.min(W * 0.42, H * 0.22, Math.max(topo * 0.76, 110)); return [R, W / 2, Math.max(topo - R * 0.12, R * 1.32)];
};

export function Login() {
  const cv = useRef(), fd = useRef(), vidro = useRef(), luz = useRef(), [area, setArea] = useState('tutory'), [login, setLogin] = useState(''), [senha, setSenha] = useState(''), [erro, setErro] = useState(''), [vai, setVai] = useState(false), [ver, setVer] = useState(false);
  useEffect(() => {
    delete document.documentElement.dataset.tema; const cor = document.querySelector('meta[name=theme-color]'); if (cor) cor.content = '#020308';
    luz.current = fitas(fd.current); const g = globo(cv.current, REDE, () => {}, lugarDoGlobo(vidro.current), 'marca/logos/simbolo_branco.png');
    // o brilho do vidro acompanha o cursor
    const move = (e) => { const b = vidro.current.getBoundingClientRect(); vidro.current.style.setProperty('--bx', e.clientX - b.left + 'px'); vidro.current.style.setProperty('--by', e.clientY - b.top + 'px'); };
    addEventListener('pointermove', move, { passive: true });
    return () => { removeEventListener('pointermove', move); if (g) g(); if (luz.current) luz.current.fim(); };
  }, []);
  const troca = (a) => { if (a === area) return; setArea(a); setErro(''); setSenha(''); setLogin(''); if (luz.current) luz.current.tom(a === 'teste' ? 1 : 0); };
  const enviar = async (e) => {
    e.preventDefault(); setErro(''); setVai(true);
    try {
      await entrar(login, senha, area);
      location.hash = ''; location.reload();
    } catch (x) { setErro(x.message); setVai(false); }
  };
  const info = AREAS.find((a) => a[0] === area);
  return html`<main class="entrada">
    <div class="entrada-fundo"><canvas ref=${fd} aria-hidden="true" /></div>
    <div class="entrada-globo"><canvas ref=${cv} role="img" aria-label="Globo terrestre girando com uma rede de conexões" /></div>
    <section class="entrada-vidro" ref=${vidro} aria-labelledby="entrada-t">
      <img class="entrada-logo" src="marca/logos/tutory_branca.png" alt="Tutory" />
      <h1 id="entrada-t">Entre no universo Tutory</h1>
      <p class="entrada-ajuda">${info[2]}</p>
      <div class="entrada-abas" role="tablist" aria-label="Área de acesso">
        ${AREAS.map(([k, t]) => html`<button type="button" role="tab" id=${'aba-' + k} aria-selected=${area === k} aria-controls="entrada-form" class=${area === k ? 'sim' : ''} onClick=${() => troca(k)}>${t}</button>`)}
        <i class=${'entrada-marcador ' + area} aria-hidden="true" />
      </div>
      <form id="entrada-form" role="tabpanel" aria-labelledby=${'aba-' + area} onSubmit=${enviar} novalidate>
        <label class="entrada-campo"><span>Login</span><${Icone} n="login" /><input name="login" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Seu login" value=${login} onInput=${(e) => setLogin(e.target.value)} /></label>
        <label class="entrada-campo"><span>Senha</span><${Icone} n="senha" /><input name="senha" type=${ver ? 'text' : 'password'} autocomplete="current-password" placeholder="Sua senha" value=${senha} onInput=${(e) => setSenha(e.target.value)} />
          <button type="button" class="entrada-ver" onClick=${() => setVer(!ver)} aria-label=${ver ? 'Esconder a senha' : 'Mostrar a senha'} title=${ver ? 'Esconder a senha' : 'Mostrar a senha'}><${Icone} n=${ver ? 'esconder' : 'ver'} /></button></label>
        <a class="entrada-esqueci" href=${RECUPERAR_SENHA} target="_blank" rel="noopener">Esqueci minha senha</a>
        <p class="entrada-erro" role="alert">${erro}</p>
        <button type="submit" class="entrada-botao" disabled=${vai}>${vai ? 'Entrando' : 'Entrar'}</button>
      </form>
    </section>
    <p class="entrada-rodape">Estúdio de criativos · Tutory 2026</p>
  </main>`;
}
