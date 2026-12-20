// Elementos para pôr por cima da peça: logos da casa e luzes desenhadas aqui mesmo, em PNG transparente.
// As luzes entram com mesclagem "Divisão" (screen), que só clareia: funcionam em fundo claro e escuro.

import { marcaPropria } from './conta.js';
import { identidade } from './identidade.js';
const CASA_LOGOS = [
  ['tutory_branca.png', 'Tutory branca'], ['tutory_preta.png', 'Tutory preta'], ['tutory_azul.png', 'Tutory azul'],
  ['simbolo_branco.png', 'Símbolo branco'], ['simbolo_azul.png', 'Símbolo azul'], ['tmb_branco.png', 'TMB branco'],
  ['tmb_preto.png', 'TMB preto'], ['blackbook_mono.png', 'Black Book'], ['avatar.png', 'Avatar'],
].map(([a, nome]) => ({ src: 'marca/logos/' + a, nome }));
// no site, as logos são as que o cliente subiu em Personalização
export const logos = () => marcaPropria() ? [['clara', 'Logo clara'], ['escura', 'Logo escura'], ['avatar', 'Símbolo']].map(([k, nome]) => ({ src: identidade()[k], nome })).filter((l) => l.src) : CASA_LOGOS;

const AZUL = '127,166,255', BRANCO = '255,255,255', OURO = '232,210,154';
export const LUZES = [
  { id: 'brilho-azul', nome: 'Brilho azul', cor: AZUL, forma: 'brilho' },
  { id: 'brilho-branco', nome: 'Brilho branco', cor: BRANCO, forma: 'brilho' },
  { id: 'brilho-ouro', nome: 'Brilho dourado', cor: OURO, forma: 'brilho' },
  { id: 'halo', nome: 'Halo', cor: AZUL, forma: 'halo' },
  { id: 'feixe', nome: 'Feixe diagonal', cor: BRANCO, forma: 'feixe' },
  { id: 'faixa', nome: 'Faixa de luz', cor: AZUL, forma: 'faixa' },
  { id: 'reflexo', nome: 'Reflexo de lente', cor: BRANCO, forma: 'reflexo' },
  { id: 'bokeh', nome: 'Bokeh', cor: AZUL, forma: 'bokeh' },
];

const glow = (x, cx, cy, r, cor, a = 1) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(0.18, `rgba(${cor},${a * 0.55})`); g.addColorStop(0.5, `rgba(${cor},${a * 0.14})`); g.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };

// desenha a luz num canvas e devolve um arquivo PNG pronto para subir como elemento
export function desenharLuz(L) {
  const c = document.createElement('canvas'), W = L.forma === 'faixa' ? 2048 : 1200, H = L.forma === 'faixa' ? 512 : 1200; c.width = W; c.height = H; const x = c.getContext('2d'), m = W / 2, n = H / 2;
  if (L.forma === 'brilho') { glow(x, m, n, m, L.cor); glow(x, m, n, m * 0.18, '255,255,255', 0.9); }
  else if (L.forma === 'halo') { x.filter = 'blur(26px)'; x.lineWidth = 60; x.strokeStyle = `rgba(${L.cor},.7)`; x.beginPath(); x.arc(m, n, m * 0.62, 0, 7); x.stroke(); x.filter = 'blur(6px)'; x.lineWidth = 10; x.strokeStyle = 'rgba(255,255,255,.75)'; x.stroke(); x.filter = 'none'; }
  else if (L.forma === 'feixe') { x.translate(m, n); x.rotate(-Math.PI / 4); const g = x.createLinearGradient(0, -170, 0, 170); g.addColorStop(0, `rgba(${L.cor},0)`); g.addColorStop(0.5, `rgba(${L.cor},.75)`); g.addColorStop(1, `rgba(${L.cor},0)`); x.filter = 'blur(30px)'; x.fillStyle = g; x.fillRect(-W, -170, W * 2, 340); x.filter = 'blur(4px)'; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(-W, -6, W * 2, 12); x.filter = 'none'; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-in'; const v = x.createRadialGradient(m, n, 0, m, n, m); v.addColorStop(0.35, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v; x.fillRect(0, 0, W, H); }
  else if (L.forma === 'faixa') { const g = x.createRadialGradient(m, n, 0, m, n, m); g.addColorStop(0, `rgba(${L.cor},.9)`); g.addColorStop(1, `rgba(${L.cor},0)`); x.save(); x.translate(m, n); x.scale(1, 0.09); x.translate(-m, -n); x.fillStyle = g; x.beginPath(); x.arc(m, n, m, 0, 7); x.fill(); x.restore(); glow(x, m, n, 150, '255,255,255', 0.95); }
  else if (L.forma === 'reflexo') { glow(x, W * 0.3, H * 0.3, 330, L.cor); glow(x, W * 0.3, H * 0.3, 70, '255,255,255', 1); [[0.52, 0.52, 60, '127,166,255', 0.35], [0.64, 0.64, 26, '255,255,255', 0.5], [0.78, 0.78, 90, '127,166,255', 0.22], [0.9, 0.9, 40, '232,210,154', 0.3]].forEach(([a, b, r, cor, o]) => { x.fillStyle = `rgba(${cor},${o})`; x.filter = 'blur(3px)'; x.beginPath(); x.arc(W * a, H * b, r, 0, 7); x.fill(); }); x.filter = 'none'; }
  else if (L.forma === 'bokeh') { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const rr = 20 + r() * 90; x.filter = `blur(${2 + r() * 10}px)`; x.fillStyle = `rgba(${r() > 0.7 ? '255,255,255' : L.cor},${0.12 + r() * 0.35})`; x.beginPath(); x.arc(rr + r() * (W - rr * 2), rr + r() * (H - rr * 2), rr, 0, 7); x.fill(); } x.filter = 'none'; }
  return new Promise((ok) => c.toBlob((b) => ok(new File([b], 'luz-' + L.id + '.png', { type: 'image/png' })), 'image/png'));
}
