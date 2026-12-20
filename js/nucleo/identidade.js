// Quem assina as peças: a Tutory no estúdio da casa; no site, a marca que o cliente subiu em Personalização.
import { marcaPropria } from './conta.js';
const CASA = { nome: 'Tutory', clara: 'marca/logos/tutory_branca.png', escura: 'marca/logos/tutory_preta.png', avatar: 'marca/logos/avatar.png', arroba: '@tutoryoficial' };
let cli = {};
export const definirIdentidade = (m) => { cli = m || {}; };
let prova = null;
export const identidade = () => prova || (marcaPropria() ? cli : CASA);
// roda f como se a marca fosse outra: a logo que ainda está sendo escolhida em Logomarca
export const comIdentidade = (m, f) => { if (!m) return f(); prova = m; try { return f(); } finally { prova = null; } };
// clara = logo branca, para fundo escuro; escura = logo escura, para fundo claro. Sem a pedida, usa a outra que existir.
export const logo = (t) => { const i = identidade(); return t === 'avatar' ? i.avatar || '' : i[t] || i.clara || i.escura || ''; };
export const arroba = () => identidade().arroba || '';
