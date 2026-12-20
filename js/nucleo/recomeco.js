// Recomeço dos acessos: quando ACESSO (config.js) sobe de número, todo aparelho que já tinha entrado sai sozinho na
// próxima abertura, e o estúdio de teste guardado nele é apagado. O que é da conta Tutory continua no aparelho.
import { CLIENTE, ACESSO } from '../config.js';
const V = String(ACESSO), guarda = (() => { try { return localStorage; } catch { return null; } })();
if (CLIENTE && guarda && guarda.acesso !== V) {
  for (const k of ['contaEstudio', 'contaVista', 'nuvemSessao', 'nuvemCursor:teste', 'nuvemFila:teste']) guarda.removeItem(k);
  guarda.acesso = V;
}
async function limpar() {
  if (!CLIENTE || !guarda || guarda.acessoDados === V || !globalThis.indexedDB) return;
  await import('./local.js'); const L = globalThis.EstudioLocal;
  for (const loja of ['pecas', 'docs', 'versoes', 'lixeira', 'arquivos']) for (const k of await L.chaves(loja, 'teste')) await L.tirar(loja, k);
  await (await import('./pacote.js')).esquecerChave(); guarda.acessoDados = V;
}
export const limpo = limpar().catch((e) => console.warn('Recomeço: não limpou o estúdio de teste', e && e.message));
