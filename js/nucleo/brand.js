// Site público: a conta tutory usa as regras da casa; as outras, as regras que registrarem.
import * as C from './brand-casa.js';
import * as N from './brand-neutra.js';
const tutory = (() => { try { return JSON.parse(localStorage.contaEstudio || 'null').tipo === 'tutory'; } catch { return false; } })();
const B = tutory ? C : N;
export const { HIERARQUIA, DIRETRIZES, HISTORICO, FATOS, FONTE_FATOS, VENCIDOS, AUTOELOGIO, numerosSoltos, ORIGENS, extras, todasDiretrizes, GRUPOS, textoBrand } = B;
