// Contas do site (modo cliente). Provisório até existir servidor de contas: o login e a senha são conferidos aqui
// mesmo, pelo resumo SHA-256 de "login:senha" (a senha não fica escrita no código, mas isto não é segurança de verdade).
// tutory: o estúdio com a marca da casa. teste: estúdio zerado, com a Personalização para pôr outra marca.
import { CLIENTE } from '../config.js';
const K = 'contaEstudio';
const CONTAS = [
  { id: 'tutory', nome: 'Tutory Criativos', tipo: 'tutory', h: 'dbb64fabaa141c6f9e800ff73132e40350b191fb3bb9041f912d3c49660029fd' },
  { id: 'teste', nome: 'Teste', tipo: 'teste', h: '637f60cf29118f10df2a034b17615e999e3cdd135f1117bc269960c88a9b71f0' },
];
export const contaAtual = () => { try { const c = JSON.parse(localStorage[K] || 'null'); return c && CONTAS.some((x) => x.id === c.id) ? c : null; } catch { return null; } };
// true quando a conta usa a própria marca (a de teste); a conta Tutory e o estúdio do PC usam a marca da casa
export const marcaPropria = () => CLIENTE && (contaAtual() || {}).tipo !== 'tutory';
const limpo = (n) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const resumo = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
export async function entrar(login, senha, area) {
  if (!limpo(login)) throw new Error('Digite o seu login.');
  if (!senha) throw new Error('Digite a sua senha.');
  const h = await resumo(limpo(login) + ':' + senha), c = CONTAS.find((x) => x.h === h);
  if (!c) throw new Error('Login ou senha não conferem.');
  if (area && c.tipo !== area) throw new Error(`Esse login é da área ${c.tipo === 'tutory' ? 'Tutory' : 'Teste'}. Troque a aba acima.`);
  // conta Tutory no site: a senha também gera a chave que abre a base criptografada (pacote.js)
  if (CLIENTE && c.tipo === 'tutory') { const p = await import('./pacote.js'); await p.guardarChave(await p.derivar(login, senha)); }
  localStorage[K] = JSON.stringify({ id: c.id, nome: c.nome, tipo: c.tipo });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  return c;
}
export async function sair() {
  delete localStorage[K];
  if (CLIENTE) { try { await (await import('./pacote.js')).esquecerChave(); } catch { /* sem chave guardada */ } }
  location.hash = ''; location.reload();
}
