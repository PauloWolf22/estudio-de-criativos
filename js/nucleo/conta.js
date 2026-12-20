// Contas do site (modo cliente).
// Com a nuvem ligada (nuvem-config.js preenchido), o login é o do Supabase: a senha é conferida no servidor e cada
// login abre o estúdio ligado a ele na tabela perfis. O administrador (a conta Tutory) também abre os outros estúdios.
// Sem a nuvem configurada, ninguém entra: nenhuma senha, nem resumo dela, fica no código.
// tutory: o estúdio com a marca da casa. teste: estúdio zerado, com a Personalização para pôr outra marca.
import { CLIENTE, PREVIA } from '../config.js';
import * as nv from './nuvem.js';
import { limpo as recomecou } from './recomeco.js';
const K = 'contaEstudio', VISTA = 'contaVista';
const CONTAS = [
  { id: 'tutory', nome: 'Tutory Criativos', tipo: 'tutory' },
  { id: 'teste', nome: 'Teste', tipo: 'teste' },
];
const tipoDe = (id) => (id === 'tutory' ? 'tutory' : 'teste');
const quemEntrou = () => {
  let c; try { c = JSON.parse(localStorage[K] || 'null'); } catch { return null; }
  if (!c || !/^[a-z0-9-]{1,40}$/.test(c.id || '')) return null;
  if (nv.ligada() ? !c.nuvem || !nv.temLogin() : !CONTAS.some((x) => x.id === c.id)) return null; // entrou pelo modo antigo: precisa entrar de novo
  return c;
};
// o estúdio aberto agora: o da própria conta ou, para o administrador, o que ele escolheu ver
export const contaAtual = () => {
  const c = quemEntrou(); if (!c) return null;
  const v = c.admin && localStorage[VISTA];
  if (v && v !== c.id) { const o = (c.contas || []).find((x) => x.id === v); if (o) return { id: v, nome: o.nome || v, tipo: tipoDe(v), admin: true, dono: c.id, contas: c.contas }; }
  return c;
};
// true quando a conta usa a própria marca (a de teste); a conta Tutory e o estúdio do PC usam a marca da casa
export const marcaPropria = () => PREVIA || (CLIENTE && (contaAtual() || {}).tipo !== 'tutory');
const limpo = (n) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
async function contaNaNuvem(login, senha) {
  try { await nv.entrarNuvem(limpo(login) + '@' + nv.DOMINIO, senha); }
  catch (e) {
    if (e.status === 400 || e.status === 401 || e.status === 422) throw new Error('Login ou senha não conferem.');
    if (e instanceof TypeError) throw new Error('Sem internet. Para entrar, o aparelho precisa estar conectado.');
    throw new Error('O servidor de contas não respondeu (' + e.message + '). Tente de novo em instantes.');
  }
  let ps; try { ps = await nv.perfis(); } catch (e) { nv.sairNuvem(); throw new Error('Entrou, mas não conseguiu ler o estúdio desta conta (' + e.message + ').'); }
  const eu = ps.find((p) => p.id === nv.uid());
  if (!eu) { nv.sairNuvem(); throw new Error('Esse login ainda não está ligado a um estúdio.'); }
  let fim = 0;
  if (eu.horas) {
    try { fim = await nv.prazo(); } catch (e) { nv.sairNuvem(); throw new Error('Entrou, mas não conseguiu ler o prazo deste acesso (' + e.message + ').'); }
    if (!fim || fim <= Date.now()) { nv.sairNuvem(); throw new Error('O tempo deste acesso terminou. Fale com a Tutory para continuar.'); }
  }
  return { id: eu.conta, nome: eu.nome || eu.conta, tipo: tipoDe(eu.conta), nuvem: true, fim, admin: !!eu.admin, contas: eu.admin ? ps.map((p) => ({ id: p.conta, nome: p.nome || p.conta })) : undefined };
}
export async function entrar(login, senha, area) {
  if (!limpo(login)) throw new Error('Digite o seu login.');
  if (!senha) throw new Error('Digite a sua senha.');
  await recomecou;
  let c;
  if (CLIENTE && nv.ligada()) c = await contaNaNuvem(login, senha);
  else throw new Error('O login está desligado nesta cópia.');
  if (area && c.tipo !== area) { if (c.nuvem) nv.sairNuvem(); throw new Error(`Esse login é da área ${c.tipo === 'tutory' ? 'Tutory' : 'Teste'}. Troque a aba acima.`); }
  // conta Tutory no site: a senha também gera a chave que abre a base criptografada (pacote.js)
  if (CLIENTE && c.tipo === 'tutory') { const p = await import('./pacote.js'); await p.guardarChave(await p.derivar(login, senha)); }
  localStorage[K] = JSON.stringify({ id: c.id, nome: c.nome, tipo: c.tipo, nuvem: !!c.nuvem, fim: c.fim || undefined, admin: !!c.admin, contas: c.contas });
  delete localStorage[VISTA]; delete localStorage.baseFechada; delete localStorage.temaTela; delete localStorage.guiaEstudio; // entra sempre no escuro e com as boas-vindas (passo a passo e vídeo)
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  return c;
}
// administrador: abre outro estúdio (ou volta para o próprio)
export async function verConta(id) {
  const c = quemEntrou(); if (!c || !c.admin) return;
  await nv.esvaziar().catch(() => {}); // o que estava esperando para subir vai antes de trocar de estúdio
  if (!id || id === c.id) delete localStorage[VISTA]; else localStorage[VISTA] = id;
  location.hash = ''; location.reload();
}
export async function sair() {
  if (nv.ligada()) await nv.esvaziar().catch(() => {});
  delete localStorage[K]; delete localStorage[VISTA];
  if (nv.ligada()) nv.sairNuvem();
  if (CLIENTE) { try { await (await import('./pacote.js')).esquecerChave(); } catch { /* sem chave guardada */ } }
  location.hash = ''; location.reload();
}
// ---------- acesso por tempo (a hora do fim vem do servidor; é ele quem corta, aqui só se mostra e se fecha a tela)
export const fimDoPrazo = () => { const c = quemEntrou(); return (c && c.fim) || 0; };
// confere com o servidor e guarda a hora certa (o administrador pode ter dado mais tempo)
export async function conferirPrazo() {
  const fim = await nv.prazo(), c = quemEntrou(); if (c && fim) localStorage[K] = JSON.stringify({ ...c, fim }); return fim;
}
// o tempo acabou: some a cópia deste aparelho, sai da conta e deixa a tela de aviso. Na nuvem fica tudo, para o administrador
export async function fecharPorPrazo() {
  const c = quemEntrou(); if (!c) return; localStorage.prazoAcabou = '1';
  await import('./local.js'); const L = globalThis.EstudioLocal;
  for (const loja of ['pecas', 'docs', 'versoes', 'lixeira', 'arquivos']) for (const k of await L.chaves(loja, c.id)) await L.tirar(loja, k);
  delete localStorage['nuvemFila:' + c.id]; delete localStorage['nuvemCursor:' + c.id];
  await sair();
}
