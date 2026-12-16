// Site público: sem as diretrizes, números e pastas internas da Tutory. Cada conta registra as próprias regras em Memória.
import { S } from './dados.js';

export const HIERARQUIA = [
  ['Diretrizes da sua marca', 'Valem sempre. Você registra aqui embaixo.'],
  ['Modelos aprovados', 'Os que passaram pela aprovação aqui dentro.'],
  ['Referências de campanha', 'O que você enviou como referência.'],
  ['Recomendações dos conselheiros', 'Corrigem a peça sem passar por cima das três de cima.'],
  ['Briefing da criação', 'Copy, formato e o que você escolher à mão entram como estão, dentro da marca.'],
];
export const DIRETRIZES = [];
export const HISTORICO = [];
export const FATOS = [];
export const FONTE_FATOS = '';
export const VENCIDOS = [];
export const AUTOELOGIO = /\b(a|o) melhor (plataforma|do mercado|do brasil)|n[ºo°]\s?1 |l[ií]der (de|do|no) (mercado|setor)/i;
// sem uma lista de números oficiais da conta, nenhum número é marcado como solto
export const numerosSoltos = () => [];
export const ORIGENS = [];
export const extras = () => (S.brand && S.brand.extras) || [];
export const todasDiretrizes = () => extras().map((x) => ({ id: x.id, g: x.g, t: x.t, f: x.f || 'Incluída por você', sua: true }));
export const GRUPOS = ['Tipografia', 'Cor', 'Texto e tom', 'Imagem', 'Layout'];
export const textoBrand = () => todasDiretrizes().map((d) => '- ' + d.t).join('\n');
