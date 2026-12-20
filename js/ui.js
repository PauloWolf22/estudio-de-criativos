// Componentes comuns da interface.
import { html, useState, useEffect, useLayoutEffect, useRef } from './lib/preact-htm.js';
import { ICONES, desenharPagina, prepararPaginas } from './nucleo/motor.js';

export const ir = (h) => { location.hash = h; };
export const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;
export const fmt = (v, d = 0) => (v ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const reais = (v, d = 2) => v == null || !isFinite(v) ? 'sem dado' : 'R$ ' + fmt(v, d);
export const pct = (v, d = 1) => fmt(v * 100, d) + '%';
export const tempo = (ms) => { if (ms > 0 && ms < 950) return Math.max(1, Math.round(ms)) + " ms"; const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}` : `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min`; };
export const bytes = (b) => b > 1048576 ? fmt(b / 1048576, 1) + ' MB' : fmt(b / 1024) + ' KB';

const EXTRA = {
  mover: 'M5 3l13.500 7.800-6 1.700-2.800 5.700z', texto: 'M5 6V4.500h14V6M12 4.500V19.500M9 19.500h6', ret: 'M4.500 5.500h15v13h-15z', elipse: 'M12 20a8 8 0 100-16 8 8 0 000 16z', linha: 'M4.500 19.500l15-15', pincel: 'M14.500 4.500l5 5L10 19c-1.500 1.500-5.500 1.500-5.500 1.500s0-4 1.500-5.500z', borracha: 'M8.500 19.500L3.800 14.800a1.500 1.500 0 010-2.100l8-8a1.500 1.500 0 012.100 0l5.300 5.300a1.500 1.500 0 010 2.100l-7.400 7.400zM8.500 19.500H20M8 9l7 7',
  filme: 'M3.500 6.500h11.500v11H3.500zM15 10.800l5.500-3v8.400l-5.500-3', gotas: 'M13.500 6.500l4 4M11.500 8.500L4.500 15.500v4h4l7-7M14 8l2.800-3.200a1.900 1.900 0 012.700 2.700L16.200 10.200z', mao: 'M8 12V5.500a1.500 1.500 0 013 0V11M11 10.500V4.500a1.500 1.500 0 013 0v6M14 11V6a1.500 1.500 0 013 0v8c0 4-2 6.500-5.500 6.500S7 19 4.500 14.500c-.8-1.500 1-2.500 2-1.500L8 14.500', imagem: 'M4 5h16v14H4zM4 16l4.500-4.500 4 4 3-3L20 17M15.500 9.500h.01',
  olho: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 14.700a2.700 2.700 0 100-5.400 2.700 2.700 0 000 5.400z', olhoNao: 'M4 4l16 16M9.500 5.900A9 9 0 0112 5.500c6 0 9.500 6.500 9.500 6.500a16 16 0 01-2.700 3.400M6.200 7.500A15 15 0 002.500 12S6 18.500 12 18.500a9 9 0 004-.9', aberto: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 016.600-1.600', lixo: 'M4.500 7h15M9 7V4.500h6V7M6.500 7l1 13h9l1-13M10 11v5M14 11v5', copia: 'M8.500 8.500h11v11h-11zM15.500 8.500v-4h-11v11h4',
  baixar: 'M12 4v11.500M7 11l5 5 5-5M5 20h14', desfaz: 'M8.500 5L4 9.500 8.500 14M4.500 9.500H14a5.500 5.500 0 010 11h-3', refaz: 'M15.500 5L20 9.500 15.500 14M19.500 9.500H10a5.500 5.500 0 000 11h3', menos: 'M5 12h14', volta: 'M20 12H4M10.500 5.500L4 12l6.500 6.500', desce: 'M12 4v16M5.500 13.500L12 20l6.500-6.500', menu: 'M3 8.500h18M3 15.500h18', pasta: 'M3.500 6h6l2 2.500h9V19h-17z', subir: 'M12 20V8.500M7 13l5-5 5 5M5 4h14', grade: 'M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16', cima: 'M6 14.500l6-6 6 6', baixo: 'M6 9.500l6 6 6-6', centroH: 'M12 3v18M6 7.500h12M8 15.500h8', centroV: 'M3 12h18M7.500 6v12M15.500 8v8',
};
export const Ic = ({ n, t = 18 }) => html`<svg class="ic" width=${t} height=${t} style=${`width:${t}px;height:${t}px`} viewBox="0 0 24 24" aria-hidden="true"><path d=${EXTRA[n] || ICONES[n]} /></svg>`;
export const Pilula = ({ children, class: c = '', ...p }) => html`<button type="button" class=${'pilula ' + c} aria-label=${typeof children === 'string' ? children : undefined} ...${p}><span data-t=${children}><b>${children}</b></span></button>`;

export function useVisto(margem = '0px 0px -12% 0px') {
  const r = useRef();
  useEffect(() => {
    const e = r.current; if (!e) return; const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { e.classList.add('visto'); o.disconnect(); } }, { rootMargin: margem });
    o.observe(e); return () => o.disconnect();
  }, []);
  return r;
}
export const Titulo = ({ l, tag = 'h2' }) => html`<${tag}>${l.map((t, i) => html`<span class="linha" style=${`--i:${i}`}><span>${t}</span></span>`)}<//>`;
export function Secao({ titulo, lead, children, tag, id }) {
  const r = useVisto();
  return html`<section class="secao" id=${id} ref=${r}><header class="cab"><${Titulo} l=${titulo} tag=${tag} />${lead && html`<p class="lead entra">${lead}</p>`}</header><div class="entra" style="--i:3">${children}</div></section>`;
}
export function Alterna({ ops, v, muda, nome, desligado }) {
  const r = useRef(), [m, setM] = useState(null);
  const pos = () => { const b = r.current && r.current.querySelector('[aria-checked=true]'); if (b) setM({ left: b.offsetLeft + 3, width: b.offsetWidth - 6 }); };
  useLayoutEffect(pos, [v, ops.length]);
  useEffect(() => { const o = new ResizeObserver(pos); o.observe(r.current); return () => o.disconnect(); }, []);
  const tecla = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = ops.findIndex((o) => o[0] === v), n = ops[(i + d + ops.length) % ops.length]; muda(n[0]); setTimeout(() => r.current && r.current.querySelector('[aria-checked=true]').focus()); };
  return html`<div class="alterna" role="radiogroup" aria-label=${nome} ref=${r} style=${m ? `--px:${m.left + m.width / 2}px` : undefined} onKeyDown=${tecla}>${m && html`<i style=${m} />`}${ops.map(([k, t]) => html`<button type="button" role="radio" aria-checked=${k === v} tabindex=${k === v ? 0 : -1} disabled=${desligado} onClick=${() => muda(k)}>${t}</button>`)}</div>`;
}
export const Passo = ({ v, muda, min = 0, max = 30, nome }) => html`<div class="passo" role="group" aria-label=${nome}><button type="button" aria-label=${'Menos ' + nome} disabled=${v <= min} onClick=${() => muda(v - 1)}><${Ic} n="menos" t="15" /></button><b aria-live="polite">${v}</b><button type="button" aria-label=${'Mais ' + nome} disabled=${v >= max} onClick=${() => muda(v + 1)}><${Ic} n="mais" t="15" /></button></div>`;
export const Campo = ({ rot, area, v, muda, linhas = 2, ...p }) => html`<label class="campo"><span class="rot">${rot}</span>${area ? html`<textarea rows=${linhas} value=${v} onInput=${(e) => muda(e.target.value)} ...${p} />` : html`<input value=${v} onInput=${(e) => muda(e.target.value)} ...${p} />`}</label>`;
export const Sel = ({ nome, v, ops, muda }) => html`<span class="sel"><select aria-label=${nome} value=${v} onChange=${(e) => muda(e.target.value)}>${ops.map(([k, t]) => html`<option value=${k} selected=${k === v}>${t}</option>`)}</select></span>`;
export function Soltar({ class: c = 'soltar', aceita = 'image/png,image/jpeg,image/webp', varios = true, recebe, children }) {
  const [s, setS] = useState(false); const passa = (fs) => fs && fs.length && recebe([...fs]);
  return html`<label class=${c + (s ? ' sobre' : '')} onDragOver=${(e) => { e.preventDefault(); setS(true); }} onDragLeave=${() => setS(false)} onDrop=${(e) => { e.preventDefault(); setS(false); passa(e.dataTransfer.files); }}>${children}<input class="sr" type="file" accept=${aceita} multiple=${varios} onChange=${(e) => { passa(e.target.files); e.target.value = ''; }} /></label>`;
}
export function Gaveta({ fechar, children, nome, larga }) {
  const r = useRef(); useEffect(() => { r.current.showModal(); document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = ''; }; }, []);
  return html`<dialog ref=${r} class=${larga ? 'larga' : ''} aria-label=${nome} data-lenis-prevent onClose=${fechar} onClick=${(e) => { if (e.target === r.current) { const b = r.current.getBoundingClientRect(); if (e.clientX < b.left) r.current.close(); } }}><button type="button" class="fecha" aria-label="Fechar" onClick=${() => r.current.close()}><${Ic} n="fechar" t="22" /></button>${children}</dialog>`;
}

// miniatura viva: pinta a peça com o mesmo motor, só quando entra na tela
export function Mini({ p, i = 0, larg = 300, versao }) {
  const r = useRef(), [ver, setVer] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { setVer(true); o.disconnect(); } }, { rootMargin: '500px' }); o.observe(r.current); return () => o.disconnect(); }, []);
  useEffect(() => {
    if (!ver || !p.paginas[i]) return; let vivo = true; const esc = Math.min(1, larg * Math.min(2, devicePixelRatio || 1) / p.w);
    prepararPaginas([p.paginas[i]]).then(() => { if (!vivo || !r.current) return; const c = r.current; c.width = Math.round(p.w * esc); c.height = Math.round(p.h * esc); desenharPagina(c.getContext('2d'), p.paginas[i], esc); });
    return () => { vivo = false; };
  }, [ver, p, i, larg, versao ?? p.alterada]);
  return html`<canvas ref=${r} style=${`aspect-ratio:${p.w}/${p.h};width:100%`} role="img" aria-label=${p.codigo + ', ' + p.nome} />`;
}

// número que roda até o valor, algarismo por algarismo; letras e sinais ficam parados
export function Rola({ v }) {
  const r = useRef(), [on, setOn] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches), t = String(v);
  useEffect(() => { const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { setTimeout(() => setOn(true), 120); o.disconnect(); } }); o.observe(r.current); return () => o.disconnect(); }, []);
  return html`<span class="odo" ref=${r}><span class="sr">${t}</span><span aria-hidden="true">${[...t].map((c, i) => /\d/.test(c) ? html`<span class="odo-d" key=${'d' + (t.length - i)}><span style=${`--d:${on ? c : 0};--i:${i}`}>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => html`<span>${n}</span>`)}</span></span>` : html`<span key=${'t' + (t.length - i)}>${c === ' ' ? '\u00a0' : c}</span>`)}</span></span>`;
}

let por; let fila = [];
export function Avisos() {
  const [l, setL] = useState([]), r = useRef(); por = setL; // na camada de cima, para aparecer também sobre a gaveta
  useEffect(() => { const e = r.current; if (!e || !e.showPopover) return; if (e.matches(':popover-open')) e.hidePopover(); if (l.length) e.showPopover(); }, [l]);
  return html`<div ref=${r} popover="manual" class="avisos" role="status" aria-live="polite">${l.map((a) => html`<div key=${a.id}><span>${a.t}</span>${a.acao && html`<button type="button" onClick=${() => { a.acao[1](); tirar(a.id); }}>${a.acao[0]}</button>`}</div>`)}</div>`;
}
const tirar = (id) => { fila = fila.filter((a) => a.id !== id); por && por(fila); };
export function dizer(t, acao, ms = acao ? 8000 : 4200) { const id = Math.random(); fila = [...fila.slice(-2), { id, t, acao }]; por && por(fila); setTimeout(() => tirar(id), ms); }
export const tentar = async (f) => { try { return await f(); } catch (e) { dizer(e.message || 'Algo falhou.'); return null; } };
