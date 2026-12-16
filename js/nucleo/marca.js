// Tudo o que é regra da marca mora aqui. Fonte: cofre do Paulo (direção de arte, padrão de carrossel aprovado em dez/2026,
// registro de 17 a 19/11 e conversa de criativos de dez/2026). Mudou a regra da casa? Muda neste arquivo.

import { logo } from './identidade.js';
import { CLIENTE } from '../config.js';
import { FOTOS, MODELOS_CASA, PRODUTOS } from './acervo.js';
export { FOTOS, MODELOS_CASA, PRODUTOS };
export const PALETA = {
  preto: '#020308', tinta: '#0b0d12', azul: '#0040c8', beam: '#3b7bf5', azulClaro: '#7fa6ff', gelo: '#d0ddef',
  branco: '#fdfdfe', cinza: '#bcbaba', apoio: '#3a3d47', perfil: '#5f6470', perfilEscuro: '#c4cbd8', deep: '#0a1a3a',
  ouro: '#c9a96e', ouroClaro: '#e8d29a',
};
export const NOMES_COR = { preto: 'Abyss', tinta: 'Tinta', azul: 'Electric', beam: 'Beam', azulClaro: 'Azul claro', gelo: 'Ice', branco: 'Branco', cinza: 'Cinza', apoio: 'Texto de apoio', perfil: 'Perfil', perfilEscuro: 'Perfil escuro', deep: 'Deep', ouro: 'Gold', ouroClaro: 'Gold claro' };

// seg = área segura [topo, direita, base, esquerda]
export const FORMATOS = [
  { id: 'feed', nome: 'Feed', canal: 'feed', w: 1080, h: 1350, spec: '1080 × 1350', seg: [70, 80, 70, 80], assinatura: 'perfil' },
  { id: 'stories', nome: 'Stories', canal: 'stories', w: 1080, h: 1920, spec: '1080 × 1920', seg: [200, 80, 260, 80], assinatura: 'perfil' },
  { id: 'carrossel', nome: 'Carrossel', canal: 'feed', w: 1080, h: 1350, spec: '1080 × 1350 por página', seg: [70, 80, 70, 80], assinatura: 'perfil', paginas: true },
  { id: 'popup', nome: 'Pop-up', canal: 'popup', w: 1920, h: 900, spec: '1920 × 900', seg: [80, 100, 80, 110], assinatura: 'logo' },
  { id: 'anuncio', nome: 'Anúncio feed', canal: 'anuncio', w: 1080, h: 1350, spec: '1080 × 1350', seg: [70, 80, 70, 80], assinatura: 'logo' },
  { id: 'anuncioStories', nome: 'Anúncio stories', canal: 'anuncio', w: 1080, h: 1920, spec: '1080 × 1920', seg: [200, 80, 260, 80], assinatura: 'logo' },
  { id: 'linkedin', nome: 'LinkedIn', canal: 'linkedin', w: 1920, h: 900, spec: '1920 × 900', seg: [80, 100, 80, 110], assinatura: 'logo' },
  { id: 'tiktok', nome: 'TikTok', canal: 'tiktok', w: 1080, h: 1920, spec: '1080 × 1920', seg: [200, 140, 400, 80], assinatura: 'perfil' },
  { id: 'quadrado', nome: 'Quadrado', canal: 'feed', w: 1080, h: 1080, spec: '1080 × 1080', seg: [60, 80, 60, 80], assinatura: 'perfil' },
  { id: 'comunidade', nome: 'Comunidade', canal: 'comunidade', w: 1080, h: 1350, spec: '1080 × 1350', seg: [70, 80, 70, 80], assinatura: 'logo' },
];
export const formato = (id) => FORMATOS.find((f) => f.id === id) || FORMATOS[0];

// Padrão de CTA por canal, registrado em 18/11/2026. LinkedIn e TikTok usam a frase de anúncio (confirmado em 11/12/2026).
export const CTA = {
  feed: 'Clique no link da bio e cadastre-se', stories: 'Clique e cadastre-se gratuitamente', anuncio: 'Clique e cadastre-se gratuitamente',
  comunidade: 'Clique no link abaixo e fale com nosso time para ativar', popup: 'Clique aqui e fale com nosso time para ativar',
  linkedin: 'Clique e cadastre-se gratuitamente', tiktok: 'Clique e cadastre-se gratuitamente',
};
export const CTA_FECHO = 'Clique no link da bio';

const M = 'Manrope', U = 'Urbanist';
export const TEMAS = {
  claro: {
    id: 'claro', nome: 'Claro', fundo: 'marca/fundos/bg_light.jpg', base: '#f4f4f5', titulo: PALETA.tinta, destaque: PALETA.azul, apoio: PALETA.apoio, forte: PALETA.tinta,
    perfil: PALETA.perfil, rotulo: PALETA.azul, ctaFundo: PALETA.azul, ctaTexto: PALETA.branco, cartao: 'rgba(255,255,255,0.86)', cartaoBorda: 'rgba(255,255,255,0.9)',
    cartaoSombra: { x: 0, y: 14, b: 40, cor: 'rgba(20,30,60,0.12)' }, cartaoTexto: PALETA.tinta, vidro: 0, icone: PALETA.azul, iconeTraco: PALETA.branco, numero: PALETA.azul,
    get logo() { return logo('escura'); }, veu: '244,244,245', fontes: { titulo: M, texto: M },
  },
  escuro: {
    id: 'escuro', nome: 'Escuro', fundo: 'marca/fundos/bg_dark.jpg', base: PALETA.preto, titulo: PALETA.branco, destaque: PALETA.azulClaro, apoio: PALETA.gelo, forte: PALETA.branco,
    perfil: PALETA.perfilEscuro, rotulo: PALETA.azulClaro, ctaFundo: PALETA.branco, ctaTexto: PALETA.tinta, cartao: 'rgba(253,253,254,0.07)', cartaoBorda: 'rgba(253,253,254,0.18)',
    cartaoSombra: null, cartaoTexto: PALETA.branco, vidro: 14, icone: PALETA.azul, iconeTraco: PALETA.branco, numero: PALETA.azulClaro,
    get logo() { return logo('clara'); }, veu: '2,3,8', fontes: { titulo: M, texto: M },
  },
  blackbook: {
    id: 'blackbook', nome: 'Black Book', fundo: null, base: '#030303', titulo: PALETA.branco, destaque: PALETA.branco, apoio: '#d8d4cc', forte: PALETA.ouro,
    perfil: '#d8d4cc', rotulo: PALETA.ouro, ctaFundo: PALETA.ouro, ctaTexto: '#0b0905', cartao: 'rgba(201,169,110,0.08)', cartaoBorda: 'rgba(201,169,110,0.4)',
    cartaoSombra: null, cartaoTexto: PALETA.branco, vidro: 12, icone: PALETA.ouro, iconeTraco: '#0b0905', numero: PALETA.ouro,
    get logo() { return logo('clara'); }, veu: '3,3,3', fontes: { titulo: U, texto: M }, campanha: true,
  },
};
export const temaDoc = (id) => TEMAS[id] || TEMAS.claro;

export const TIPOS_FOTO = { pessoa: 'Pessoas', recorte: 'Recortes', grupo: 'Equipe', cena: 'Cenas', tela: 'Telas reais', livro: 'Black Book', enviada: 'Enviadas' };


export const FONTES_CASA = ['Manrope', 'Gilroy', 'Urbanist', 'Archivo'].filter((f) => !CLIENTE || f !== 'Gilroy'); // Gilroy é licença da casa: não vai para o site
