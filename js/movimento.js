// Movimento do estúdio: fundo de fitas em todas as telas, luz que segue o cursor, transição em íris e brilho da rolagem.
import { fitas } from './fitas.js';
export const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const MARCADO = "[aria-checked=true],[aria-selected=true],[aria-current],[aria-pressed=true]", LUZ = '.pilula,.alterna,.vidro,.halo,.cristal,.redondo,.acao,.est-it,.esf-enviar,.conversa-vai,.bv-play,.bv-cap', GRUPO = '.alterna,.et-abas,.dock,.abas,.estados,.deal,.nav nav';
// o mesmo fundo do login, mais apagado: azul no escuro, cinza no claro. Para no editor, que tem mesa própria
export function fundo() {
  const cx = document.createElement('div'); cx.className = 'fundo-fitas'; cx.setAttribute('aria-hidden', 'true'); const cv = document.createElement('canvas'); cx.append(cv); document.body.prepend(cx);
  const h = document.documentElement, f = fitas(cv, { claro: h.dataset.tema === 'claro' ? 2 : 0, largura: 760, passo: 50 });
  const r = document.createElement('div'); r.className = 'brilho-rola'; r.setAttribute('aria-hidden', 'true'); document.body.prepend(r);
  let q = 0; const rola = () => { q = 0; const m = h.scrollHeight - innerHeight; r.style.setProperty('--rola', m > 40 ? Math.min(1, scrollY / m).toFixed(3) : 0); }, pede = () => { q = q || requestAnimationFrame(rola); };
  addEventListener('scroll', pede, { passive: true }); let fimRola = 0; addEventListener('scroll', () => { if (!fimRola) h.classList.add('rolando'); clearTimeout(fimRola); fimRola = setTimeout(() => { fimRola = 0; h.classList.remove('rolando'); }, 180); }, { passive: true }); addEventListener('resize', pede); addEventListener('hashchange', pede);
  if (f) { new MutationObserver(() => f.claro(h.dataset.tema === 'claro' ? 2 : 0)).observe(h, { attributes: true, attributeFilter: ['data-tema'] }); const ve = () => f.parar(/^#\/peca\//.test(location.hash)); addEventListener('hashchange', ve); ve(); }
  // a luz dos botões e cartões acompanha o cursor
  addEventListener('pointermove', (e) => { const a = e.target.closest && e.target.closest(LUZ); if (!a) return; const b = a.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, s = a.style; s.setProperty('--mx', x + 'px'); s.setProperty('--my', y + 'px'); s.setProperty('--fx', ((x / b.width - 0.5) * 2).toFixed(2)); s.setProperty('--fy', ((y / b.height - 0.5) * 2).toFixed(2)); }, { passive: true });
  // nos grupos, uma luz só passeia de uma opção para a outra e volta para a escolhida
  const acende = (g, it) => { if (!it) { g.style.setProperty('--lo', 0); return; } const a = (getComputedStyle(g).position === "static" && g.offsetParent || g).getBoundingClientRect(), b = it.getBoundingClientRect(), nova = !(+g.style.getPropertyValue('--lo')); if (nova) g.classList.add('luz-nasce'); for (const [k, v] of [['--lx', b.left - a.left + g.scrollLeft], ['--ly', b.top - a.top + g.scrollTop], ['--lw', b.width], ['--lh', b.height]]) g.style.setProperty(k, v.toFixed(1) + 'px'); g.style.setProperty('--lo', 1); if (nova) requestAnimationFrame(() => requestAnimationFrame(() => g.classList.remove('luz-nasce'))); };
  addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const it = e.target.closest && e.target.closest('button,a'), g = it && it.parentElement && it.parentElement.closest(GRUPO); if (g) acende(g, it); }, { passive: true });
  addEventListener('pointerout', (e) => { const g = e.target.closest && e.target.closest(GRUPO); if (!g || (e.relatedTarget && g.contains(e.relatedTarget))) return; acende(g, g.querySelector(MARCADO)); }, { passive: true });
  // foco: a caixa sob o cursor vem para a frente e as vizinhas recuam. Guardado em data-*, que o Preact não apaga
  const ALVOS = '.hal-hero,.hal-cx,.cristal', CAMPO = '.hal,.br-topo,.deal,.estados,.br-ordem,.br-grupos'; let alvo = null, campo = null, caixa = null, qf = 0;
  const solta = () => { clearTimeout(qf); qf = 0; if (campo) { delete campo.dataset.foco; campo.querySelectorAll('[data-fora],[data-alvo]').forEach((x) => { delete x.dataset.fora; delete x.dataset.alvo; }); } alvo = campo = caixa = null; };
  const foca = (el) => { const c = el && el.closest(CAMPO); if (!c) return; clearTimeout(qf); qf = 0; if (el === alvo) return; if (campo && campo !== c) solta(); alvo = el; campo = c; const b = el.getBoundingClientRect(); caixa = [b.left, b.top - 10, b.right, b.bottom + 12, scrollY]; c.dataset.foco = ''; c.querySelectorAll(ALVOS).forEach((x) => { const e = x === el; if (e) { x.dataset.alvo = ''; delete x.dataset.fora; } else { x.dataset.fora = ''; delete x.dataset.alvo; } }); };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const t = e.target.closest ? e.target.closest(ALVOS) : null; if (t && t.closest(CAMPO)) return foca(t); if (!alvo) return; if (!alvo.isConnected) return solta(); const d = scrollY - caixa[4]; if (e.clientX >= caixa[0] && e.clientX <= caixa[2] && e.clientY >= caixa[1] - d && e.clientY <= caixa[3] - d) { clearTimeout(qf); qf = 0; return; } qf = qf || setTimeout(solta, 160); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', solta); addEventListener('hashchange', solta);
  // parada, a luz fica na opção escolhida, e desliza quando a escolha muda (clique, teclado ou rolagem)
  let ql = 0; const pousa = () => { ql = 0; for (const g of document.querySelectorAll(GRUPO)) if (!g.matches(":hover") || matchMedia("(hover: none)").matches) acende(g, g.querySelector(MARCADO)); }, logo = () => { ql = ql || requestAnimationFrame(pousa); };
  new MutationObserver(logo).observe(document.getElementById("app"), { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-checked", "aria-selected", "aria-current", "aria-pressed"] }); addEventListener("resize", logo);
}

// íris: um disco nasce no ponto do clique, cobre a tela, troca a etapa e abre de novo
try { CSS.registerProperty({ name: '--furo', syntax: '<length>', inherits: false, initialValue: '0px' }); } catch { /* já registrada ou sem suporte */ }
let ocupado = false;
export async function iris(e, fn) {
  if (calmo() || document.hidden || !CSS.registerProperty) return fn(); if (ocupado) return; ocupado = true;
  const x = e && e.clientX ? e.clientX : innerWidth / 2, y = e && e.clientY ? e.clientY : innerHeight / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 60;
  const d = document.createElement('div'); d.className = 'iris'; d.style.setProperty('--x', x + 'px'); d.style.setProperty('--y', y + 'px'); d.innerHTML = '<i></i><b></b><b></b>'; document.body.append(d); const [disco, a1, a2] = d.children;
  for (const a of [a1, a2]) a.style.cssText = `left:${x - R}px;top:${y - R}px;width:${R * 2}px;height:${R * 2}px`;
  const anima = (el, k, o) => Promise.race([el.animate(k, { fill: 'forwards', ...o }).finished.catch(() => {}), espera(o.duration + (o.delay || 0) + 250)]);
  try {
    a2.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1.1)', opacity: 0.1 }], { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    a1.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 0.5 }], { duration: 480, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
    await anima(disco, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }], { duration: 430, easing: 'cubic-bezier(.6,0,.2,1)' });
    await fn(); await espera(60); disco.classList.add('abre');
    await anima(disco, [{ '--furo': '0px' }, { '--furo': R + 'px' }], { duration: 560, easing: 'cubic-bezier(.3,0,.1,1)' });
  } finally { d.remove(); ocupado = false; }
}
