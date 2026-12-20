// Peças em movimento: esteira inclinada (criações), roda (imagens), esfera (referências) e carrossel conectado.
import { html, useState, useEffect, useRef, useMemo } from './lib/preact-htm.js';
import { Ic, Mini, pl } from './ui.js';
import { calmo } from './movimento.js';

const prende = (v, a, b) => Math.max(a, Math.min(b, v)), mod = (n, m) => ((n % m) + m) % m;
// laço de animação que só roda com o elemento na tela
function laco(el, quadro) {
  let q = 0, t0 = 0, vivo = true, ve = false; const f = (t) => { q = 0; if (!vivo || !ve) return; const dt = Math.min(50, t - t0 || 16); t0 = t; if (quadro(dt, t) !== false) pede(); }, pede = () => { if (!q && vivo && ve) q = requestAnimationFrame(f); };
  const o = new IntersectionObserver(([e]) => { ve = e.isIntersecting; pede(); }, { rootMargin: '80px' }); o.observe(el);
  return { pede, fim: () => { vivo = false; cancelAnimationFrame(q); o.disconnect(); } };
}
const tamanho = (r, f) => { const o = new ResizeObserver(() => { const b = r.getBoundingClientRect(); if (b.width) f(b.width, b.height); }); o.observe(r); return () => o.disconnect(); };

// ---------- esteira: as criações passam em fileiras curvas e inclinadas; o mouse pausa, o clique abre para editar
export function Esteira({ pecas, titulo = 'Criações passando' }) {
  const r = useRef(), [W, setW] = useState(0), [para, setPara] = useState(calmo()), est = useRef({ v: 1, sobre: false, off: [0, 0] }); est.current.para = para;
  useEffect(() => tamanho(r.current, (w) => setW(Math.round(w))), []);
  const alt = W < 700 ? 176 : 250, vao = W < 700 ? 14 : 22, larg = (p) => Math.round(alt * prende(p.w / p.h, 0.5, 1.9));
  const filas = useMemo(() => {
    if (!W) return []; const n = pecas.length, l = pecas.slice(0, 24), fs = n < 6 ? [l] : [l.filter((_, i) => i % 2 === 0), l.filter((_, i) => i % 2)];
    return fs.map((f) => { const s = f.reduce((a, p) => a + larg(p) + vao, 0), curta = s < W * 0.8 && n < 4, its = []; let x = 0, k = 0; const min = curta ? s : W + 2 * Math.max(...f.map(larg)) + vao * 2; do { for (const p of f) { its.push({ p, x, w: larg(p), copia: k > 0 }); x += larg(p) + vao; } k++; } while (x < min && k < 12); return { its, total: x, curta }; });
  }, [pecas, W]);
  useEffect(() => {
    if (!filas.length) return; const E = est.current, els = [...r.current.querySelectorAll('.est-fila')].map((f) => [...f.children]);
    const poe = () => filas.forEach((f, k) => f.its.forEach((it, i) => {
      const e = els[k][i]; if (!e) return; const x = f.curta ? (W - f.total + vao) / 2 + it.x : mod(it.x + E.off[k], f.total) - Math.max(...f.its.map((q) => q.w)) - vao, u = (x + it.w / 2 - W / 2) / (W / 2), a = Math.abs(u);
      e.style.transform = `translate3d(${x.toFixed(1)}px,0,${(Math.min(a, 1.4) ** 2 * (W < 700 ? 60 : 130)).toFixed(1)}px) rotateY(${(prende(-u, -1.3, 1.3) * 24).toFixed(2)}deg)`; e.style.opacity = f.curta ? 1 : prende((1.12 - a) / 0.3, 0, 1).toFixed(2);
    }));
    const l = laco(r.current, (dt) => { const alvo = E.para || E.sobre ? 0 : 1; E.v += (alvo - E.v) * 0.09; if (E.v > 0.002) { E.off[0] -= dt * 0.032 * E.v; E.off[1] += dt * 0.026 * E.v; } poe(); }); poe(); return l.fim;
  }, [filas]);
  const solta = () => { est.current.sobre = false; };
  return html`<div class=${'esteira' + (filas.length === 1 ? ' uma' : '')} ref=${r} role="region" aria-label=${titulo} onPointerEnter=${(e) => { if (e.pointerType === 'mouse') est.current.sobre = true; }} onPointerLeave=${solta}>
    <div class="est-plano" onFocusIn=${() => { est.current.sobre = true; }} onFocusOut=${solta}>
      ${filas.map((f, k) => html`<div class="est-fila" key=${k} style=${`height:${alt}px`}>${f.its.map((it, i) => html`<a key=${it.p.id + i} class="est-it" href=${'#/peca/' + it.p.id} style=${`width:${it.w}px;height:${alt}px`} aria-hidden=${it.copia || undefined} tabindex=${it.copia ? -1 : 0} draggable="false"><span class="est-cv"><${Mini} p=${it.p} larg=${it.w} /></span><span class="est-leg"><b>${it.p.codigo}</b>Editar<${Ic} n="seta" t="14" /></span></a>`)}</div>`)}</div>
    ${filas.some((f) => !f.curta) && html`<button type="button" class="est-pausa" aria-pressed=${para} onClick=${() => setPara(!para)}>${para ? html`<${Ic} n="play" t="14" />Mover` : html`<${Ic} n="pausa" t="14" />Pausar`}</button>`}</div>`;
}

// ---------- roda: a imagem do meio de frente, as dos lados abrindo como numa lente
export function Roda({ itens, marcado, toca, contem = () => false, vazio = "Nenhuma imagem com esse filtro." }) {
  const r = useRef(), n = itens.length, [c, setC] = useState(0), E = useRef({ pos: 0, alvo: 0 }).current, L = useRef();
  E.n = n; const jan = Math.min(4, Math.floor((n - 1) / 2)), vis = n < 3 ? itens.map((_, i) => i) : Array.from({ length: jan * 2 + 1 }, (_, i) => c - jan + i);
  const chave = itens.slice(0, 3).map((x) => x.id).join() + n;
  useEffect(() => { E.pos = E.alvo = 0; setC(0); }, [chave]);
  const poe = () => {
    const el = r.current; if (!el) return; const W = el.clientWidth, w = Math.min(W < 600 ? 190 : 240, W * 0.5);
    for (const e of el.querySelectorAll('.roda-it')) {
      const d = +e.dataset.k - E.pos, a = Math.abs(d), s = Math.sign(d), m = Math.min(1, a), x = s * (m * w * 0.98 + Math.max(0, a - 1) * w * 0.62);
      e.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,0,${(-70 * m + Math.max(0, a - 1) * 64).toFixed(1)}px) rotateY(${(-s * (m * 46 + Math.max(0, a - 1) * 9)).toFixed(2)}deg)`; e.style.opacity = prende(4.3 - a, 0, 1).toFixed(2); e.style.zIndex = 50 - Math.round(a * 5); e.style.setProperty('--longe', Math.min(1, a / 2).toFixed(2)); e.classList.toggle('meio', a < 0.5);
    }
  };
  useEffect(() => { L.current = laco(r.current, () => { const d = E.alvo - E.pos; E.pos = Math.abs(d) < 0.002 || calmo() ? E.alvo : E.pos + d * 0.14; const k = Math.round(E.pos); setC((v) => (v === k ? v : k)); poe(); return E.pos !== E.alvo || !!E.arr; }); return L.current.fim; }, []);
  useEffect(() => { poe(); L.current && L.current.pede(); });
  const vai = (k) => { E.alvo = n < 3 ? prende(k, 0, n - 1) : k; L.current.pede(); };
  const baixo = (e) => { if (e.button) return; E.arr = { x: e.clientX, p: E.alvo, id: e.pointerId, foi: false }; }, move = (e) => { const a = E.arr; if (!a) return; const dx = e.clientX - a.x; if (!a.foi && Math.abs(dx) > 7) { a.foi = true; r.current.setPointerCapture(a.id); } if (a.foi) { E.alvo = n < 3 ? prende(a.p - dx / 170, 0, n - 1) : a.p - dx / 170; L.current.pede(); } };
  const solta = () => { if (E.arr && E.arr.foi) { E.foi = Date.now(); vai(Math.round(E.alvo)); } E.arr = null; };
  const clica = (k, it) => { if (Date.now() - (E.foi || 0) < 250) return; if (Math.round(E.pos) !== k) vai(k); else toca(it); };
  if (!n) return html`<div class="roda vazia" ref=${r}><p class="q">${vazio}</p></div>`;
  const at = itens[mod(c, n)];
  return html`<div class="roda-cx"><div class="roda" ref=${r} tabindex="0" role="group" aria-label="Imagens. Use as setas para girar e Enter para escolher." onPointerDown=${baixo} onPointerMove=${move} onPointerUp=${solta} onPointerCancel=${solta} onKeyDown=${(e) => { if (e.key === 'ArrowRight') vai(Math.round(E.alvo) + 1); else if (e.key === 'ArrowLeft') vai(Math.round(E.alvo) - 1); else if (e.key === 'Enter' || e.key === ' ') toca(at); else return; e.preventDefault(); }}>
      ${vis.map((k) => { const it = itens[mod(k, n)], on = marcado(it); return html`<button type="button" key=${k} data-k=${k} tabindex="-1" class=${'roda-it' + (on ? ' sim' : '') + (contem(it) ? ' contem' : '')} aria-pressed=${on} aria-label=${it.nome} onClick=${() => clica(k, it)}><img src=${it.mini || it.src} alt="" draggable="false" />${on && html`<span class="roda-ok"><${Ic} n="check" t="16" /></span>`}</button>`; })}</div>
    <div class="roda-pe"><button type="button" class="redondinho halo" aria-label="Imagem anterior" onClick=${() => vai(Math.round(E.alvo) - 1)}><${Ic} n="volta" /></button><div><b>${at.nome}</b><span class="q3">${at.time ? at.time + ' · ' : ''}${mod(c, n) + 1} de ${n}</span></div><button type="button" class="redondinho halo" aria-label="Próxima imagem" onClick=${() => vai(Math.round(E.alvo) + 1)}><${Ic} n="seta" /></button>
      <button type="button" class=${'pilula peq' + (marcado(at) ? ' vazada' : '')} onClick=${() => toca(at)}><span data-t=${marcado(at) ? 'Tirar' : 'Usar esta'}><b>${marcado(at) ? 'Tirar' : 'Usar esta'}</b></span></button></div></div>`;
}

// ---------- esfera de referências: gira sozinha, dá para arrastar, o toque abre
export function Esfera({ itens, abrir, children }) {
  const r = useRef(), [cel, setCel] = useState(innerWidth < 700), E = useRef({ ry: 0, rx: -8, vy: 0.006, vx: 0 }).current;
  // anéis de latitude: a cada altura cabem só as peças que não encostam nas vizinhas
  const casas = useMemo(() => { const g = Math.PI / 180, an = cel ? [[0, 8], [38, 6], [-38, 6]] : [[0, 11], [31, 9], [-31, 9], [61, 5], [-61, 5]], o = []; an.forEach(([lat, q], k) => { for (let i = 0; i < q; i++) o.push({ lat: lat * g, lon: (i + (k % 2 ? 0.5 : 0) + (k > 2 ? 0.25 : 0)) / q * Math.PI * 2 }); }); return o; }, [cel]);
  const l = useMemo(() => { const q = casas.length, p = Math.max(1, itens.length / q); return Array.from({ length: Math.min(q, itens.length) }, (_, i) => itens[Math.floor(i * p)]); }, [itens.length, itens[0] && itens[0].id, casas]);
  // com poucas peças, elas se repartem pela linha do meio em vez de ficarem de um lado só
  const pts = useMemo(() => (l.length >= casas.length ? casas : l.length <= casas.filter((c) => !c.lat).length ? l.map((_, i) => ({ lat: 0, lon: i / l.length * Math.PI * 2 })) : casas.slice(0, l.length)), [l, casas]);
  useEffect(() => tamanho(r.current, (w) => setCel(w < 700)), []);
  useEffect(() => {
    const el = r.current, bola = el.querySelector('.esf-bola'), ts = [...bola.children], K = Math.PI / 180;
    const poe = () => {
      const R = Math.min(el.clientWidth * (cel ? 0.6 : 0.36), el.clientHeight * (cel ? 0.4 : 0.46)), tw = Math.round(R * (cel ? 0.42 : 0.34)); if (E.R !== R) { E.R = R; bola.style.setProperty('--tw', tw + 'px'); } bola.style.transform = `rotateX(${E.rx}deg) rotateY(${E.ry}deg)`;
      pts.forEach((p, i) => { const e = ts[i]; if (!e) return; const x = Math.cos(p.lat) * Math.sin(p.lon), y = Math.sin(p.lat), z = Math.cos(p.lat) * Math.cos(p.lon), z1 = -x * Math.sin(E.ry * K) + z * Math.cos(E.ry * K), zf = z1 * Math.cos(E.rx * K) - y * Math.sin(E.rx * K);
        if (e._R !== R) { e._R = R; e.style.transform = `translate(-50%,-50%) rotateY(${p.lon / K}deg) rotateX(${p.lat / K}deg) translateZ(${R}px)`; } const op = prende((zf - 0.34) / 0.26, 0, 1); e.style.opacity = op.toFixed(2); e.style.visibility = op ? '' : 'hidden'; e.style.pointerEvents = zf > 0.45 ? '' : 'none'; });
    };
    const q = laco(el, (dt) => { if (!E.arr) { const base = calmo() || E.sobre ? 0 : 0.006; E.vy += (base - E.vy) * 0.04; E.ry += E.vy * dt; E.rx = prende(E.rx + E.vx * dt, -22, 22); E.vx *= 0.94; } poe(); }); poe(); return q.fim;
  }, [l, cel]);
  const baixo = (e) => { if (e.target.closest('.esf-meio')) return; E.arr = { x: e.clientX, y: e.clientY, foi: false, id: e.pointerId }; }, move = (e) => { const a = E.arr; if (!a) return; const dx = e.clientX - a.x, dy = e.clientY - a.y; if (!a.foi && Math.hypot(dx, dy) > 6) { a.foi = true; r.current.setPointerCapture(a.id); } if (!a.foi) return; a.x = e.clientX; a.y = e.clientY; E.ry += dx * 0.22; E.rx = prende(E.rx - dy * 0.16, -22, 22); E.vy = prende(dx * 0.013, -0.12, 0.12); E.vx = -dy * 0.006; };
  const solta = () => { if (E.arr && E.arr.foi) E.foi = Date.now(); E.arr = null; };
  return html`<div class="esfera" ref=${r} onPointerDown=${baixo} onPointerMove=${move} onPointerUp=${solta} onPointerCancel=${solta} onPointerOver=${(e) => { E.sobre = e.pointerType === 'mouse' && !!e.target.closest('.esf-it'); }} onPointerLeave=${() => { E.sobre = false; }}><div class="esf-bola">${l.map((x) => html`<button type="button" key=${x.id} class="esf-it" aria-label=${'Abrir ' + x.nome} onClick=${() => { if (Date.now() - (E.foi || 0) > 250) abrir(x); }}><img src=${x.mini || x.src} alt="" loading="lazy" draggable="false" /></button>`)}</div><div class="esf-meio">${children}</div></div>`;
}

// ---------- carrossel inteiro: as páginas coladas, do jeito que o dedo arrasta no Instagram
export function Inteiro({ p, abrir }) {
  const r = useRef(), [W, setW] = useState(0), n = p.paginas.length; useEffect(() => tamanho(r.current, (w) => setW(Math.round(w))), []);
  const cabe = Math.floor((W - (innerWidth <= 700 ? 26 : 38)) / n), lg = Math.max(Math.min(cabe, Math.round(430 * p.w / p.h)), Math.round(Math.min(W < 600 ? 150 : 170, 300 * p.w / p.h)));
  return html`<div class="int cristal" ref=${r}>${W > 0 && html`<div class="int-rola" data-lenis-prevent-horizontal tabindex="0" role="group" aria-label=${`${p.codigo} inteiro, ${n} páginas lado a lado`}><div class="int-fita" style=${`width:${lg * n}px`}>${p.paginas.map((g, i) => html`<button type="button" key=${g.id} style=${`width:${lg}px;height:${Math.round(lg * p.h / p.w)}px`} aria-label=${`Ver a página ${i + 1} de perto`} onClick=${() => abrir(i)}><${Mini} p=${p} i=${i} larg=${lg} /><span class="num">${i + 1}</span></button>`)}</div></div>`}</div>`;
}

// ---------- carrossel conectado: a página aberta no meio, as vizinhas ligadas a ela por pontes
export function Conectado({ p, legenda, acoes, ini = 0 }) {
  const [i, setI] = useState(ini), r = useRef(), [W, setW] = useState(0), n = p.paginas.length, at = Math.min(i, n - 1), t = useRef(null);
  useEffect(() => tamanho(r.current, (w) => setW(Math.round(w))), []);
  const alt = W < 600 ? Math.min(430, W * 1.02) : 470, lg = Math.round(Math.min(alt * p.w / p.h, W * 0.72)), h = Math.round(lg * p.h / p.w), viz = W < 600 ? 34 : 74, vai = (k) => setI(prende(k, 0, n - 1));
  return html`<div class="cnx" ref=${r} tabindex="0" role="group" aria-label=${`${p.codigo}, página ${at + 1} de ${n}. Use as setas para passar.`} onKeyDown=${(e) => { if (e.target !== r.current) return; if (e.key === 'ArrowRight') vai(at + 1); else if (e.key === 'ArrowLeft') vai(at - 1); else return; e.preventDefault(); }}>
    ${W > 0 && html`<div class="cnx-faixa" style=${`height:${h}px`} onPointerDown=${(e) => { t.current = e.clientX; }} onPointerUp=${(e) => { if (t.current == null) return; const d = e.clientX - t.current; t.current = null; if (Math.abs(d) > 40) vai(at + (d < 0 ? 1 : -1)); }}>${p.paginas.map((g, k) => { const d = Math.abs(k - at), w = d === 0 ? lg : d === 1 ? viz : d === 2 && W > 900 ? 44 : 0; return html`<div key=${g.id} class=${'cnx-pg' + (d ? '' : ' aberta') + (w ? '' : ' fora')} style=${`width:${w}px`}><button type="button" tabindex=${w ? 0 : -1} aria-label=${d ? `Abrir a página ${k + 1}` : `Página ${k + 1}, aberta`} onClick=${() => vai(k)}><span style=${`width:${lg}px;height:${h}px;margin-left:${-lg / 2}px`}>${d < 4 && html`<${Mini} p=${p} i=${k} larg=${lg} />`}</span></button></div>`; })}</div>
    <div class="cnx-abas" role="tablist" aria-label="Páginas">${p.paginas.map((g, k) => html`<button type="button" role="tab" key=${g.id} aria-selected=${k === at} aria-label=${'Página ' + (k + 1)} onClick=${() => vai(k)}><i /></button>`)}</div>
    <div class="cnx-pe"><button type="button" class="redondinho halo" aria-label="Página anterior" disabled=${!at} onClick=${() => vai(at - 1)}><${Ic} n="volta" /></button><div><b>Página ${at + 1} de ${n}</b><span class="q3">${legenda(p.paginas[at])}</span></div><button type="button" class="redondinho halo" aria-label="Próxima página" disabled=${at === n - 1} onClick=${() => vai(at + 1)}><${Ic} n="seta" /></button></div>
    ${acoes && html`<div class="cnx-acoes">${acoes(at, vai)}</div>`}`}</div>`;
}
