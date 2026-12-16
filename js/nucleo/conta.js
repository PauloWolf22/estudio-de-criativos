// Contas do site (modo cliente). Provisório: qualquer login com a senha de teste entra, e cada login tem o próprio
// estúdio zerado, guardado só neste navegador. Contas e senhas de verdade ficam para a etapa com servidor.
import { SENHA_TESTE } from '../config.js';
const K = 'contaEstudio';
export const contaAtual = () => { try { return JSON.parse(localStorage[K] || 'null'); } catch { return null; } };
const idDe = (n) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
export function entrar(login, senha) {
  const nome = login.trim(), id = idDe(nome);
  if (!id) throw new Error('Digite o seu login.');
  if (senha !== SENHA_TESTE) throw new Error('Login ou senha não conferem.');
  const c = { id, nome }; localStorage[K] = JSON.stringify(c);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  return c;
}
export function sair() { delete localStorage[K]; location.hash = ''; location.reload(); }
