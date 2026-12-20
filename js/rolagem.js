// Rolagem da criação: entre uma etapa e outra sobe uma colina de luz, que cobre a etapa que sai e revela a que entra.
import { html, useEffect, useRef } from './lib/preact-htm.js';
import { calmo } from './movimento.js';
import { fitas } from './fitas.js';

const prende = (v, a, b) => Math.max(a, Math.min(b, v));
// a rolagem suave (Lenis) é criada em app.js e guardada aqui para quem precisa rolar até um ponto
export const motor = { lenis: null };
export function rolarAte(el, { folga = 0, pula = false } = {}) {
  if (!el) return; const a = el.previousElementSibling, topo = a && a.classList.contains("passagem") ? a.getBoundingClientRect().bottom : el.getBoundingClientRect().top, y = Math.max(0, topo + scrollY - folga); // a etapa desliza ao entrar: o fim da passagem é o lugar certo
  if (motor.lenis) motor.lenis.scrollTo(y, pula ? { immediate: true, force: true } : { duration: Math.min(2.6, 1 + Math.abs(y - scrollY) / 4200) }); else scrollTo({ top: y, behavior: pula || calmo() ? 'instant' : 'smooth' });
}

export function Passagem({ nome }) {
  const r = useRef();
  useEffect(() => {
    const e = r.current, a = e.previousElementSibling, b = e.nextElementSibling; if (calmo()) return; let q = 0, ult = -1, y0 = scrollY, desce = true; const w = e.querySelector('b');
    // a palavra se forma da fumaça quando a página desce e se desfaz em fumaça quando a página sobe
    const palavra = (k) => {
      const d = scrollY - y0; if (Math.abs(d) > 3) { desce = d > 0; y0 = scrollY; }
      const c = w.className, n = k <= 0 ? '' : k >= 1 ? 'inteira' : desce ? (c === 'desfaz' || (k > 0.2 && !c) ? 'forma' : c) : k < 0.72 && c ? 'desfaz' : c;
      if (n !== c) w.className = n;
    };
    const f = () => {
      q = 0; const c = e.getBoundingClientRect(), t = (innerHeight - c.top) / (innerHeight + c.height), d = t > 0 && t < 1, k = prende(t, 0, 1); palavra(k); if (k === ult) return; ult = k;
      e.style.setProperty('--t', k.toFixed(3)); e.style.setProperty('--p', Math.sin(Math.PI * k).toFixed(3)); e.classList.toggle('viva', d);
      if (a && a.classList.contains('etapa')) a.style.setProperty('--sai', prende((k - 0.34) / 0.3, 0, 1).toFixed(3));
      if (b && b.classList.contains('etapa')) b.style.setProperty('--entra', prende((k - 0.46) / 0.32, 0, 1).toFixed(3));
    }, g = () => { q = q || requestAnimationFrame(f); };
    addEventListener('scroll', g, { passive: true }); addEventListener('resize', g); const o = new ResizeObserver(g); o.observe(document.body); f();
    return () => { removeEventListener('scroll', g); removeEventListener('resize', g); o.disconnect(); cancelAnimationFrame(q); };
  }, []);
  return html`<div class="passagem" ref=${r} aria-hidden="true"><i class="pas-longe" /><i class="pas-perto" /><i class="pas-graos" /><b>${[...nome].map((l, i) => html`<span style=${`--l:${i}`}>${l}</span>`)}</b></div>`;
}

// as fitas do login dentro de um cartão
export function FundoFitas() {
  const r = useRef(); useEffect(() => { const f = fitas(r.current, { largura: 460, passo: 50 }); return () => f && f.fim(); }, []);
  return html`<span class="cx-fitas" aria-hidden="true"><canvas ref=${r} /></span>`;
}
