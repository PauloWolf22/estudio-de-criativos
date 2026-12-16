// Entrada do site (modo cliente): login, senha e o atalho para recuperar a senha no site da Tutory.
import { html, useState } from '../lib/preact-htm.js';
import { entrar } from '../nucleo/conta.js';
import { RECUPERAR_SENHA } from '../config.js';

export function Login() {
  const [login, setLogin] = useState(''), [senha, setSenha] = useState(''), [erro, setErro] = useState(''), [vai, setVai] = useState(false), [ver, setVer] = useState(false);
  const enviar = (e) => {
    e.preventDefault(); setErro('');
    try { entrar(login, senha); setVai(true); location.hash = ''; location.reload(); } catch (x) { setErro(x.message); }
  };
  return html`<main class="login">
    <form class="login-caixa" onSubmit=${enviar} novalidate>
      <p class="login-sobre">Estúdio de criativos</p>
      <h1>Entrar</h1>
      <label class="campo"><span class="rot">Login</span><input name="login" autocomplete="username" autocapitalize="none" spellcheck="false" value=${login} onInput=${(e) => setLogin(e.target.value)} required autofocus /></label>
      <label class="campo login-senha"><span class="rot">Senha</span><input name="senha" type=${ver ? 'text' : 'password'} autocomplete="current-password" value=${senha} onInput=${(e) => setSenha(e.target.value)} required />
        <button type="button" class="acao" onClick=${() => setVer(!ver)} aria-label=${ver ? 'Esconder a senha' : 'Mostrar a senha'}>${ver ? 'Esconder' : 'Mostrar'}</button></label>
      ${erro && html`<p class="alerta" role="alert">${erro}</p>`}
      <button type="submit" class="pilula" disabled=${vai}><span data-t="Entrar"><b>Entrar</b></span></button>
      <a class="acao login-esqueci" href=${RECUPERAR_SENHA} target="_blank" rel="noopener">Esqueci minha senha</a>
    </form>
  </main>`;
}
