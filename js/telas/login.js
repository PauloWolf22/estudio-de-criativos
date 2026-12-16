// Entrada do site: o globo girando com a rede de conexões (sem as peças) e um painel de vidro com duas áreas,
// Tutory e Teste. "Esqueci minha senha" leva ao site da Tutory até existir recuperação de verdade.
import { html, useState, useEffect, useRef } from '../lib/preact-htm.js';
import { entrar } from '../nucleo/conta.js';
import { RECUPERAR_SENHA } from '../config.js';
import { globo } from '../globo.js';

// pontos só para desenhar a rede: sem imagem, sem nome, ligados por grupos para os arcos aparecerem
const REDE = Array.from({ length: 26 }, (_, i) => ({ pecaId: 'n' + i, tipo: i % 5 === 0 ? 'aprovado' : 'peca', nome: '', sub: '', prop: 1, rel: ['a' + (i % 4), 'b' + (i % 3), 'c' + (i % 7)], origem: [] }));
const AREAS = [['tutory', 'Tutory', 'Estúdio da casa, com a marca Tutory.'], ['teste', 'Teste', 'Estúdio zerado para testar com outra marca.']];

export function Login() {
  const cv = useRef(), [area, setArea] = useState('tutory'), [login, setLogin] = useState(''), [senha, setSenha] = useState(''), [erro, setErro] = useState(''), [vai, setVai] = useState(false), [ver, setVer] = useState(false);
  useEffect(() => { delete document.documentElement.dataset.tema; return globo(cv.current, REDE, () => {}) || undefined; }, []);
  const troca = (a) => { if (a === area) return; setArea(a); setErro(''); setSenha(''); setLogin(''); };
  const enviar = async (e) => {
    e.preventDefault(); setErro(''); setVai(true);
    try {
      const c = await entrar(login, senha);
      if (c.tipo !== area) { localStorage.removeItem('contaEstudio'); throw new Error(`Esse login é da área ${c.tipo === 'tutory' ? 'Tutory' : 'Teste'}. Troque a aba acima.`); }
      location.hash = ''; location.reload();
    } catch (x) { setErro(x.message); setVai(false); }
  };
  const info = AREAS.find((a) => a[0] === area);
  return html`<main class="entrada">
    <div class="entrada-globo"><canvas ref=${cv} role="img" aria-label="Globo terrestre girando com uma rede de conexões" /></div>
    <section class="entrada-vidro" aria-labelledby="entrada-t">
      <img class="entrada-logo" src="marca/logos/tutory_branca.png" alt="Tutory" />
      <p class="entrada-sobre">Estúdio de criativos</p>
      <h1 id="entrada-t">Entre no estúdio.</h1>
      <div class="entrada-abas" role="tablist" aria-label="Área de acesso">
        ${AREAS.map(([k, t]) => html`<button type="button" role="tab" id=${'aba-' + k} aria-selected=${area === k} aria-controls="entrada-form" class=${area === k ? 'sim' : ''} onClick=${() => troca(k)}>${t}</button>`)}
        <i class=${'entrada-marcador ' + area} aria-hidden="true" />
      </div>
      <p class="entrada-ajuda">${info[2]}</p>
      <form id="entrada-form" role="tabpanel" aria-labelledby=${'aba-' + area} onSubmit=${enviar} novalidate>
        <label class="entrada-campo"><span>Login</span><input name="login" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Seu login" value=${login} onInput=${(e) => setLogin(e.target.value)} /></label>
        <label class="entrada-campo"><span>Senha</span><input name="senha" type=${ver ? 'text' : 'password'} autocomplete="current-password" placeholder="Sua senha" value=${senha} onInput=${(e) => setSenha(e.target.value)} />
          <button type="button" class="entrada-ver" onClick=${() => setVer(!ver)} aria-label=${ver ? 'Esconder a senha' : 'Mostrar a senha'}>${ver ? 'Esconder' : 'Mostrar'}</button></label>
        <p class="entrada-erro" role="alert">${erro}</p>
        <button type="submit" class="entrada-botao" disabled=${vai}>${vai ? 'Entrando' : 'Entrar'}</button>
      </form>
      <a class="entrada-esqueci" href=${RECUPERAR_SENHA} target="_blank" rel="noopener">Esqueci minha senha</a>
    </section>
    <p class="entrada-rodape">Tutory · 2026</p>
  </main>`;
}
