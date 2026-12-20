// Editor de camadas. O estado vive em E (mutável); cada mudança passa por mudar(), que guarda histórico e grava.
import { html, useState, useEffect, useRef, useLayoutEffect } from '../lib/preact-htm.js';
import { S, useEstado, peca as acharPeca, gravarPeca, enviarFoto, garantirOriginal, criarVersao, mudouDesdeVersao } from '../nucleo/dados.js';
import { formato, PALETA } from '../nucleo/marca.js';
import { clonar, uid, prender, prepararPaginas, desenharPagina, camadaEm, paraLocal, paraPagina, acomodar, medirTexto, medirBotao, semMarca } from '../nucleo/motor.js';
import { limites, corHex } from '../nucleo/medidas.js';
import { Ic, Pilula, Mini, dizer, ir, tentar } from '../ui.js';
import { Exportador } from './pecas.js';
import { nomeEstado, tocou } from '../nucleo/memoria.js';
import { restaurarVersao } from './fluxo.js';
import { Painel } from './paineis.js';
import { Previa } from './previa.js';

const FERR = [['mover', 'Mover', 'V'], ['texto', 'Texto', 'T'], ['ret', 'Retângulo', 'R'], ['elipse', 'Elipse', 'E'], ['linha', 'Linha', 'L'], ['imagem', 'Imagem', 'I'], ['estrela', 'Ícone', 'K'], ['pincel', 'Pincel', 'B'], ['borracha', 'Borracha da camada', 'X'], ['gotas', 'Conta-gotas', 'C'], ['mao', 'Mão', 'H']];
const DICAS = { texto: 'Clique onde o texto começa', ret: 'Arraste para desenhar', elipse: 'Arraste para desenhar', linha: 'Arraste para desenhar', borracha: 'Apaga só a camada escolhida. Dá para voltar', gotas: 'Clique na cor que quer copiar' };
const ALCAS = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
const baseCam = (tipo, nome, o) => ({ id: uid(), tipo, nome, x: 0, y: 0, w: 100, h: 100, rot: 0, op: 1, ...o });
export const uniao = (cs) => { const b = cs.map(limites), x = Math.min(...b.map((q) => q.x)), y = Math.min(...b.map((q) => q.y)); return { x, y, w: Math.max(...b.map((q) => q.x + q.w)) - x, h: Math.max(...b.map((q) => q.y + q.h)) - y }; };

export function Editor({ id, aba }) {
  useEstado(); const [, f] = useState(0), re = () => f((n) => n + 1), ref = useRef(null);
  if (!ref.current) { const p = acharPeca(id); ref.current = p ? criarMesa(clonar(p), aba) : { nada: true }; }
  const E = ref.current; E.re = re;
  if (E.nada) return html`<main style="display:grid;place-content:center;height:100vh;gap:20px;justify-items:start"><h1>Peça não encontrada.</h1><${Pilula} onClick=${() => ir('/pecas')}>Ver as peças<//></main>`;
  return html`<${Mesa} E=${E} re=${re} />`;
}

function criarMesa(p, aba) {
  const E = { peca: p, i: 0, sel: [], ferr: 'mover', aba: ['editar', 'camadas', 'modelo', 'conselho', 'fluxo', 'versoes', 'medidas'].includes(aba) ? aba : 'editar', cor: PALETA.azul, tam: 40, suave: 0, z: 0.4, ox: 0, oy: 0, guias: [], seguro: false, grade: false, refe: 0, hist: [], fut: [], ver: 0, escreve: null, marca: null, chave: '', quando: 0 };
  E.pag = () => E.peca.paginas[E.i]; E.cam = (id) => E.pag().camadas.find((c) => c.id === id); E.esc = () => E.sel.map(E.cam).filter(Boolean);
  const foto = () => JSON.stringify({ p: E.peca.paginas, i: E.i });
  const agenda = () => {
    const t = Date.now(), d = t - (E.ult || t); if (d < 60000) E.peca.tempos.edicao = (E.peca.tempos.edicao || 0) + d; E.ult = t;
    clearTimeout(E.tg); E.sujo = true; E.tg = setTimeout(E.gravar, 600);
  };
  E.gravar = () => { clearTimeout(E.tg); if (!E.sujo) return Promise.resolve(); E.sujo = false; E.peca.layout = E.peca.paginas[0].layout; E.peca.tema = E.peca.paginas[0].tema; return gravarPeca(E.peca); };
  // a mesma chave em sequência (arrastar um controle, digitar) vira um passo só no histórico
  E.guardar = (chave = '') => { garantirOriginal(E.peca).catch((e) => dizer(e.message)); const t = Date.now(); if (!chave || chave !== E.chave || t - E.quando > 1200) { E.hist.push(foto()); if (E.hist.length > 80) E.hist.shift(); E.fut = []; } E.chave = chave; E.quando = t; };
  E.feito = () => { const era = tocou(E.peca); if (era) dizer(era === 'aprovado' ? 'Esta peça voltou para ajustes. A versão aprovada continua na biblioteca.' : 'Esta peça voltou para ajustes.'); E.ver++; agenda(); prepararPaginas([E.pag()]).then(() => { E.pintar && E.pintar(); }); E.re(); };
  E.mudar = (fn, chave) => { E.guardar(chave); fn(E.pag()); E.feito(); };
  E.cada = (fn, chave) => E.mudar(() => E.esc().forEach((c) => { fn(c); acomodar(c); }), chave);
  const volta = (de, para) => { if (!de.length) return; para.push(foto()); const s = JSON.parse(de.pop()); E.peca.paginas = s.p; E.i = Math.min(s.i, s.p.length - 1); E.sel = E.sel.filter(E.cam); E.chave = ''; E.escreve = null; E.feito(); };
  E.desfazer = () => volta(E.hist, E.fut); E.refazer = () => volta(E.fut, E.hist);
  E.por = (c, acima = true) => { E.mudar((pg) => { const k = acima && E.sel.length ? pg.camadas.findIndex((x) => x.id === E.sel[E.sel.length - 1]) : -1; if (k >= 0 && !pg.camadas[k].trava) pg.camadas.splice(k + 1, 0, c); else pg.camadas.push(c); E.sel = [c.id]; E.ferr = 'mover'; }); };
  E.escolher = (c, so, soma) => { const g = !so && c.grupo ? E.pag().camadas.filter((x) => x.grupo === c.grupo).map((x) => x.id) : [c.id]; E.sel = soma ? (g.every((x) => E.sel.includes(x)) ? E.sel.filter((x) => !g.includes(x)) : [...new Set([...E.sel, ...g])]) : g; };
  E.copias = (cs, d = 24) => { const gs = {}; return cs.map((c) => { const n = clonar(c); n.id = uid(); n.x += d; n.y += d; delete n.trava; if (c.grupo) n.grupo = gs[c.grupo] = gs[c.grupo] || uid(); return n; }); };
  E.duplicar = (d) => { const cs = E.pag().camadas.filter((c) => E.sel.includes(c.id)); if (!cs.length) return; E.mudar((pg) => { const n = E.copias(cs, d); pg.camadas.push(...n); E.sel = n.map((c) => c.id); }); };
  E.apagar = () => { const n = E.esc().filter((c) => !c.trava); if (!n.length) return; E.mudar((pg) => { pg.camadas = pg.camadas.filter((c) => !n.includes(c)); E.sel = []; }); };
  E.ordem = (d) => { if (!E.sel.length) return; E.mudar((pg) => { const s = new Set(E.sel), l = pg.camadas, dentro = l.filter((c) => s.has(c.id)), fora = l.filter((c) => !s.has(c.id)); const k = d > 0 ? Math.max(...dentro.map((c) => l.indexOf(c))) : Math.min(...dentro.map((c) => l.indexOf(c))); let pos = l.slice(0, k).filter((c) => !s.has(c.id)).length + d; const piso = fora.filter((c) => c.papel === 'fundo').length; pos = prender(d === 99 ? fora.length : pos, piso, fora.length); fora.splice(pos, 0, ...dentro); pg.camadas = fora; }); };
  E.imagem = async (fs, x, y) => { for (const a of fs) { const r = await tentar(() => enviarFoto(a)); if (r) E.porFoto(r, x, y); } };
  E.porFoto = (r, x = E.peca.w / 2, y = E.peca.h / 2) => { const k = Math.min(E.peca.w * 0.6 / r.w, E.peca.h * 0.6 / r.h), w = Math.round(r.w * k), h = Math.round(r.h * k); E.por(baseCam('img', r.nome, { papel: 'foto', src: r.src, foto: r.id, rosto: r.rosto || undefined, pessoa: r.rosto && r.tipo !== 'grupo' ? r.nome : undefined, ajuste: 'cobrir', x: Math.round(x - w / 2), y: Math.round(y - h / 2), w, h })); };
  // ao sair, o que mudou nesta sessão vira uma versão só
  E.sair = async () => { await E.gravar(); if (mudouDesdeVersao(E.peca)) { await criarVersao(E.peca, { tipo: 'edicao', quem: S.ajustes.responsavel || '' }); await gravarPeca(E.peca); } };
  E.restaurar = (n) => tentar(async () => { E.guardar(); await restaurarVersao(E.peca, n); E.i = Math.min(E.i, E.peca.paginas.length - 1); E.sel = []; E.feito(); dizer(`Versão ${n} de volta.`, ['Desfazer', E.desfazer]); });
  return E;
}

function Mesa({ E, re }) {
  const palco = useRef(), arte = useRef(), [baixa, setBaixa] = useState(false), [previa, setPrevia] = useState(false), [esp, setEsp] = useState(false), P = E.peca, F = formato(P.formatoId), dedos = useRef(new Map()), ato = useRef(null);
  const dpr = Math.min(2, devicePixelRatio || 1);
  E.pintar = () => {
    if (E.q) return; E.q = requestAnimationFrame(() => {
      E.q = 0; const c = arte.current; if (!c) return; const esc = Math.min(E.z * dpr, 2600 / Math.max(P.w, P.h)), w = Math.round(P.w * esc), h = Math.round(P.h * esc);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } desenharPagina(c.getContext('2d', { willReadFrequently: true }), E.pag(), esc, E.escreve && E.escreve.id);
    });
  };
  const caber = () => { const b = palco.current.getBoundingClientRect(), baixo = P.paginas.length > 1 ? 96 : 34, z = Math.min((b.width - 60) / P.w, (b.height - 34 - baixo) / P.h); E.z = prender(z, 0.05, 4); E.ox = (b.width - P.w * E.z) / 2; E.oy = 34 + (b.height - 34 - baixo - P.h * E.z) / 2; E.livre = false; re(); };
  const zoom = (k, cx, cy) => { const b = palco.current.getBoundingClientRect(), x = cx ?? b.width / 2, y = cy ?? b.height / 2, z = prender(E.z * k, 0.05, 8), r = z / E.z; E.ox = x - (x - E.ox) * r; E.oy = y - (y - E.oy) * r; E.z = z; E.livre = true; re(); };
  useLayoutEffect(() => { caber(); prepararPaginas(P.paginas).then(E.pintar); const o = new ResizeObserver(() => { if (!E.livre) caber(); }); o.observe(palco.current); return () => { o.disconnect(); E.sair().catch((e) => dizer(e.message)); }; }, []);
  useLayoutEffect(() => { E.pintar(); }, [E.z, E.i, E.ver, E.escreve]);
  const pt = (e) => { const b = palco.current.getBoundingClientRect(); return [(e.clientX - b.left - E.ox) / E.z, (e.clientY - b.top - E.oy) / E.z]; };

  // ---------- alças da seleção, em px de tela
  const unico = E.sel.length === 1 ? E.cam(E.sel[0]) : null, varios = E.sel.length > 1 ? E.esc() : null;
  const tela = ([x, y]) => [x * E.z + E.ox, y * E.z + E.oy];
  const pontos = () => {
    if (unico && !unico.trava) { const c = unico; return { alcas: ALCAS.filter(([, y]) => c.tipo !== 'linha' || y === 0).filter(([x, y]) => c.tipo !== 'texto' || y === 0 || x !== 0).map(([x, y]) => ({ x, y, p: tela(paraPagina(c, c.w * (x + 1) / 2, c.h * (y + 1) / 2)) })), gira: (() => { const a = tela(paraPagina(c, c.w / 2, 0)), r = (c.rot || 0) * Math.PI / 180; return [a[0] + Math.sin(r) * 26, a[1] - Math.cos(r) * 26]; })() }; }
    if (varios) { const b = uniao(varios); return { caixa: b, alcas: ALCAS.filter(([x, y]) => x && y).map(([x, y]) => ({ x, y, p: tela([b.x + b.w * (x + 1) / 2, b.y + b.h * (y + 1) / 2]) })) }; }
    return null;
  };
  const ima = (b, fora) => {
    const s = F.seg, L = 7 / E.z, vx = [0, P.w / 2, P.w, s[3], P.w - s[1]], vy = [0, P.h / 2, P.h, s[0], P.h - s[2]];
    for (const c of E.pag().camadas) if (!fora.includes(c.id) && c.vis !== false && !['fundo', 'veu'].includes(c.papel)) { const q = limites(c); vx.push(q.x, q.x + q.w / 2, q.x + q.w); vy.push(q.y, q.y + q.h / 2, q.y + q.h); }
    const perto = (vs, ps) => { let m = null; for (const v of vs) for (const p of ps) { const d = v - p; if (Math.abs(d) < L && (!m || Math.abs(d) < Math.abs(m.d))) m = { d, v }; } return m; };
    const mx = perto(vx, [b.x, b.x + b.w / 2, b.x + b.w]), my = perto(vy, [b.y, b.y + b.h / 2, b.y + b.h]); E.guias = [mx && ['x', mx.v], my && ['y', my.v]].filter(Boolean); return [mx ? mx.d : 0, my ? my.d : 0];
  };
  const escrever = (c) => { if (c.tipo !== 'texto' && c.tipo !== 'botao') return; E.sel = [c.id]; E.escreve = { id: c.id, ini: c.texto }; re(); };
  E.escrever = escrever;
  const parar = () => { const w = E.escreve; if (!w) return; E.escreve = null; const c = E.cam(w.id); if (c && !semMarca(c.texto).trim()) { E.pag().camadas = E.pag().camadas.filter((x) => x !== c); E.sel = []; E.feito(); } re(); };

  const baixo = (e) => {
    if (e.target.closest('.ed-pag, textarea')) return; if (E.escreve) parar(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); const b = palco.current.getBoundingClientRect(), sx = e.clientX - b.left, sy = e.clientY - b.top, [x, y] = pt(e); palco.current.setPointerCapture(e.pointerId); dedos.current.set(e.pointerId, [sx, sy]);
    if (dedos.current.size === 2) { const [p, q] = [...dedos.current.values()]; if (ato.current && ato.current.desfaz) ato.current.desfaz(); ato.current = { t: 'pinca', d: Math.hypot(p[0] - q[0], p[1] - q[1]), mx: (p[0] + q[0]) / 2, my: (p[1] + q[1]) / 2 }; return; }
    if (E.ferr === 'mao' || esp || e.button === 1) { ato.current = { t: 'mao', sx, sy, ox: E.ox, oy: E.oy }; return; } if (e.button) return;
    if (E.ferr === 'gotas') { const c = arte.current, k = c.width / P.w, d = c.getContext('2d').getImageData(Math.floor(prender(x, 0, P.w - 1) * k), Math.floor(prender(y, 0, P.h - 1) * k), 1, 1).data, h = corHex([d[0], d[1], d[2]]); E.cor = h; if (E.sel.length) E.cada((l) => { if (l.tipo === 'botao') l.fundo = h; else if (l.tipo !== 'img') l.cor = h; }); E.ferr = 'mover'; dizer('Cor copiada: ' + h); re(); return; }
    if (E.ferr === 'texto') { const c = baseCam('texto', 'Texto', { texto: '', fonte: 'Manrope', tam: Math.round(P.w / 22), peso: 800, cor: E.pag().tema === 'claro' ? PALETA.tinta : PALETA.branco, lh: 1.12, ls: -0.03, al: 'esq', w: Math.round(Math.min(P.w * 0.6, P.w - x - 40)), x: Math.round(x), destaque: { peso: 300, ital: true, cor: E.pag().tema === 'claro' ? PALETA.azul : PALETA.azulClaro, ls: -0.02 }, forte: { peso: 800 } }); acomodar(c); c.y = Math.round(y - c.h / 2); E.por(c); E.escreve = { id: c.id, ini: '' }; re(); return; }
    if (['ret', 'elipse', 'linha'].includes(E.ferr)) { E.guardar(); const c = baseCam(E.ferr, { ret: 'Retângulo', elipse: 'Elipse', linha: 'Linha' }[E.ferr], { x, y, w: 1, h: E.ferr === 'linha' ? 20 : 1, cor: E.cor, esp: 4, raio: 0 }); E.pag().camadas.push(c); E.sel = [c.id]; ato.current = { t: 'cria', c, x, y }; re(); return; }
    if (E.ferr === 'pincel') { E.guardar(); let c = unico && unico.tipo === 'pintura' && !!unico.luz === !!E.luz ? unico : null; if (!c) { c = baseCam('pintura', E.luz ? 'Luz' : 'Pintura', { w: P.w, h: P.h, tracos: [], ...(E.luz ? { luz: true, mistura: 'screen' } : {}) }); E.pag().camadas.push(c); E.sel = [c.id]; } const l = paraLocal(c, x, y), tr = { cor: E.luz ? E.corLuz || '#7fa6ff' : E.cor, tam: E.tam, suave: E.suave / 100, ...(E.luz ? { luz: 1 } : {}), pts: [+(l[0] / c.w).toFixed(4), +(l[1] / c.h).toFixed(4)] }; c.tracos.push(tr); ato.current = { t: 'traco', c, tr }; E.pintar(); return; }
    if (E.ferr === 'borracha') { if (!unico || unico.trava) { dizer('Escolha uma camada destravada antes de apagar.'); return; } E.guardar(); const c = unico, l = paraLocal(c, x, y), tr = { tam: E.tam, suave: E.suave / 100, pts: [+(l[0] / c.w).toFixed(4), +(l[1] / c.h).toFixed(4)] }; c.apagado = [...(c.apagado || []), tr]; ato.current = { t: 'traco', c, tr }; E.pintar(); return; }
    // mover: alças primeiro, depois camadas, depois laço
    const h = pontos(), raio = e.pointerType === 'mouse' ? 9 : 20;
    if (h) {
      if (h.gira && Math.hypot(sx - h.gira[0], sy - h.gira[1]) < raio + 2) { E.guardar(); const c = unico, cx = c.x + c.w / 2, cy = c.y + c.h / 2; ato.current = { t: 'gira', c, cx, cy, a0: Math.atan2(y - cy, x - cx), r0: c.rot || 0 }; return; }
      const a = h.alcas.map((q) => ({ ...q, d: Math.hypot(sx - q.p[0], sy - q.p[1]) })).filter((q) => q.d < raio).sort((p, q) => p.d - q.d)[0];
      if (a) { E.guardar(); ato.current = varios ? { t: 'escalaV', a, b: h.caixa, cs: varios.map((c) => [c, clonar(c)]) } : { t: 'escala', a, c: unico, c0: clonar(unico) }; return; }
    }
    const cs = E.pag().camadas, dentro = camadaEm(cs, x, y, 4 / E.z), jaTem = dentro && E.sel.includes(dentro.id), naSel = !e.shiftKey && E.esc().some((c) => { if (c.trava) return false; const [lx, ly] = paraLocal(c, x, y); return lx >= 0 && ly >= 0 && lx <= c.w && ly <= c.h; });
    if (dentro || naSel) { if (!naSel) E.escolher(dentro, e.ctrlKey || e.metaKey, e.shiftKey); if (E.sel.length) ato.current = { t: 'mover', x, y, alt: e.altKey, cs: E.esc().filter((c) => !c.trava).map((c) => [c, c.x, c.y]), b: uniao(E.esc()), clique: naSel && !jaTem ? dentro : null }; re(); return; }
    if (!e.shiftKey) E.sel = []; ato.current = { t: 'laco', x, y }; E.marca = { x, y, w: 0, h: 0 }; re();
  };
  const move = (e) => {
    const b = palco.current.getBoundingClientRect(), sx = e.clientX - b.left, sy = e.clientY - b.top, A = ato.current; if (dedos.current.has(e.pointerId)) dedos.current.set(e.pointerId, [sx, sy]);
    if (!A) { if (E.ferr === 'pincel' || E.ferr === 'borracha') { E.rato = [sx, sy]; re(); } else if (E.ferr === 'mover' && e.pointerType === 'mouse') { const h = pontos(); let cur = ''; if (h) { if (h.gira && Math.hypot(sx - h.gira[0], sy - h.gira[1]) < 11) cur = 'grab'; const q = h.alcas.find((a) => Math.hypot(sx - a.p[0], sy - a.p[1]) < 9); if (q) { const an = ((Math.atan2(q.y, q.x) * 180 / Math.PI + (unico ? unico.rot || 0 : 0)) % 180 + 180) % 180; cur = an < 22 || an > 158 ? 'ew-resize' : an < 68 ? 'nwse-resize' : an < 112 ? 'ns-resize' : 'nesw-resize'; } } palco.current.style.cursor = cur; } return; }
    const [x, y] = pt(e);
    if (A.t === 'pinca') { const [p, q] = [...dedos.current.values()]; if (!q) return; const d = Math.hypot(p[0] - q[0], p[1] - q[1]), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; E.ox += mx - A.mx; E.oy += my - A.my; zoom(d / A.d, mx, my); A.d = d; A.mx = mx; A.my = my; return; }
    if (A.t === 'mao') { E.ox = A.ox + sx - A.sx; E.oy = A.oy + sy - A.sy; E.livre = true; re(); return; }
    if (A.t === 'traco') { const l = paraLocal(A.c, x, y), p = A.tr.pts, nx = l[0] / A.c.w, ny = l[1] / A.c.h; if (Math.hypot((nx - p[p.length - 2]) * A.c.w, (ny - p[p.length - 1]) * A.c.h) > Math.max(1.5, 2 / E.z)) { p.push(+nx.toFixed(4), +ny.toFixed(4)); E.pintar(); } E.rato = [sx, sy]; re(); return; }
    if (A.t === 'laco') { E.marca = { x: Math.min(x, A.x), y: Math.min(y, A.y), w: Math.abs(x - A.x), h: Math.abs(y - A.y) }; const m = E.marca; E.sel = E.pag().camadas.filter((c) => { if (c.trava || c.vis === false) return false; const q = limites(c); return q.x < m.x + m.w && q.x + q.w > m.x && q.y < m.y + m.h && q.y + q.h > m.y && !(q.w >= P.w * 0.98 && q.h >= P.h * 0.98); }).map((c) => c.id); re(); return; }
    if (A.t === 'mover') {
      let dx = x - A.x, dy = y - A.y; if (!A.foi) { if (Math.hypot(dx, dy) * E.z < 3) return; A.foi = true; E.guardar(); if (A.alt) { const n = E.copias(A.cs.map((q) => q[0]), 0); E.pag().camadas.push(...n); E.sel = n.map((c) => c.id); A.cs = n.map((c) => [c, c.x, c.y]); } }
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; } const g = e.ctrlKey ? (E.guias = [], [0, 0]) : ima({ ...A.b, x: A.b.x + dx, y: A.b.y + dy }, E.sel);
      for (const [c, x0, y0] of A.cs) { c.x = Math.round(x0 + dx + (e.shiftKey && !dx ? 0 : g[0])); c.y = Math.round(y0 + dy + (e.shiftKey && !dy ? 0 : g[1])); }
    } else if (A.t === 'gira') { let r = A.r0 + (Math.atan2(y - A.cy, x - A.cx) - A.a0) * 180 / Math.PI; r = ((r + 180) % 360 + 360) % 360 - 180; if (e.shiftKey) r = Math.round(r / 15) * 15; else for (const k of [-90, 0, 90]) if (Math.abs(r - k) < 2) r = k; A.c.rot = Math.round(r * 10) / 10;
    } else if (A.t === 'cria') { const c = A.c; let w = x - A.x, h = y - A.y; if (c.tipo === 'linha') { let an = Math.atan2(h, w) * 180 / Math.PI; if (e.shiftKey) an = Math.round(an / 45) * 45; const L = Math.max(1, Math.hypot(w, h)), r = an * Math.PI / 180; c.w = L; c.rot = an; c.x = A.x + Math.cos(r) * L / 2 - L / 2; c.y = A.y + Math.sin(r) * L / 2 - c.h / 2; } else { if (e.shiftKey) h = Math.sign(h || 1) * Math.abs(w); c.x = Math.min(A.x, A.x + w); c.y = Math.min(A.y, A.y + h); c.w = Math.max(1, Math.abs(w)); c.h = Math.max(1, Math.abs(h)); }
    } else if (A.t === 'escala') escalar(A.c, A.c0, A.a, x, y, e.shiftKey);
    else if (A.t === 'escalaV') { const { a, b: q } = A, fx = a.x > 0 ? q.x : q.x + q.w, fy = a.y > 0 ? q.y : q.y + q.h, k = Math.max(0.05, Math.max(Math.abs(x - fx) / q.w, Math.abs(y - fy) / q.h)); for (const [c, o] of A.cs) { c.w = o.w * k; c.h = o.h * k; c.x = fx + (o.x - fx) * k; c.y = fy + (o.y - fy) * k; if (o.tam) c.tam = Math.max(6, +(o.tam * k).toFixed(1)); if (o.raio) c.raio = o.raio * k; if (o.esp && o.tipo === 'linha') c.esp = o.esp * k; if (o.tipo === 'texto') c.h = medirTexto(c).h; } }
    E.ver++; E.pintar(); re();
  };
  const solta = (e) => {
    dedos.current.delete(e.pointerId); const A = ato.current; if (!A) return; if (A.t === 'pinca') { if (dedos.current.size < 2) ato.current = null; return; } ato.current = null; E.guias = []; E.marca = null;
    if (A.t === 'mover' && !A.foi) { if (A.clique) E.escolher(A.clique, e.ctrlKey, e.shiftKey); re(); return; } if (A.t === 'cria') { const c = A.c; if (c.w < 6 && (c.h < 6 || c.tipo === 'linha')) { E.pag().camadas = E.pag().camadas.filter((z) => z !== c); E.sel = []; E.hist.pop(); re(); return; } for (const k of ['x', 'y', 'w', 'h']) c[k] = Math.round(c[k]); E.ferr = 'mover'; }
    if (['mao', 'laco'].includes(A.t)) { re(); return; } for (const c of E.esc()) for (const k of ['x', 'y', 'w', 'h']) c[k] = Math.round(c[k]); E.feito();
  };
  const duplo = (e) => { const [x, y] = pt(e), c = camadaEm(E.pag().camadas, x, y, 4 / E.z); if (!c) return; E.escolher(c, true); if (c.tipo === 'texto' || c.tipo === 'botao') escrever(c); else { E.aba = 'editar'; re(); } };
  useEffect(() => {
    const el = palco.current, roda = (e) => { e.preventDefault(); const b = el.getBoundingClientRect(); if (e.ctrlKey || e.metaKey || e.altKey) zoom(Math.exp(-e.deltaY * 0.0022), e.clientX - b.left, e.clientY - b.top); else { E.ox -= e.shiftKey ? e.deltaY : e.deltaX; E.oy -= e.shiftKey ? 0 : e.deltaY; E.livre = true; re(); } };
    el.addEventListener('wheel', roda, { passive: false });
    const digita = (t) => t && (t.tagName === 'INPUT' && !['range', 'color', 'checkbox'].includes(t.type) || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
    const tecla = (e) => {
      const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (m && k === 's') { e.preventDefault(); E.sujo = true; E.gravar().then(() => dizer('Peça gravada.')); return; } if (m && k === 'e') { e.preventDefault(); setBaixa((v) => !v); return; }
      if (digita(e.target)) { if (e.key === 'Escape') { e.target.blur(); parar(); } return; }
      if (m && k === 'z') { e.preventDefault(); e.shiftKey ? E.refazer() : E.desfazer(); } else if (m && k === 'y') { e.preventDefault(); E.refazer(); } else if (m && k === 'd') { e.preventDefault(); E.duplicar(); } else if (m && k === 'a') { e.preventDefault(); E.sel = E.pag().camadas.filter((c) => !c.trava).map((c) => c.id); re(); } else if (m && k === 'c') { S.mochila = clonar(E.esc()); } else if (m && k === 'g') { e.preventDefault(); if (E.sel.length > 1 || e.shiftKey) { const g = uid(); E.mudar(() => E.esc().forEach((c) => { if (e.shiftKey) delete c.grupo; else c.grupo = g; })); } } else if (m && (k === ']' || k === '[')) { e.preventDefault(); E.ordem(k === ']' ? 1 : -1); } else if (m && k === '0') { e.preventDefault(); caber(); } else if (m && k === '1') { e.preventDefault(); zoom(1 / E.z); } else if (m && (k === '=' || k === '+')) { e.preventDefault(); zoom(1.2); } else if (m && k === '-') { e.preventDefault(); zoom(1 / 1.2); } else if (m) return;
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); E.apagar(); } else if (e.key === 'Escape') { E.sel = []; E.ferr = 'mover'; setBaixa(false); re(); } else if (e.key.startsWith('Arrow') && E.sel.length && !e.target.closest('[role=radiogroup]')) { e.preventDefault(); const d = e.shiftKey ? 10 : 1, v = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key]; E.mudar(() => E.esc().forEach((c) => { if (!c.trava) { c.x += v[0]; c.y += v[1]; } }), 'setas'); } else if (e.key === 'Enter' && E.sel.length === 1 && e.target === document.body) { e.preventDefault(); escrever(E.cam(E.sel[0])); } else if (e.code === 'Space' && !['BUTTON', 'A'].includes(e.target.tagName)) { e.preventDefault(); setEsp(true); } else if (k === '[' || k === ']') { E.tam = prender(Math.round(E.tam * (k === ']' ? 1.2 : 1 / 1.2)), 2, 600); re(); } else { const q = FERR.find((z) => z[2].toLowerCase() === k); if (q) usar(q[0]); }
    };
    const sobe = (e) => { if (e.code === 'Space') setEsp(false); };
    const cola = (e) => { if (digita(e.target)) return; const fs = [...(e.clipboardData.files || [])].filter((z) => z.type.startsWith('image/')); if (fs.length) { e.preventDefault(); E.imagem(fs); } else if (S.mochila && S.mochila.length) { e.preventDefault(); E.mudar((pg) => { const n = E.copias(S.mochila); pg.camadas.push(...n); E.sel = n.map((c) => c.id); }); } };
    const sai = () => { if (E.sujo) E.gravar(); }; addEventListener('keydown', tecla); addEventListener('keyup', sobe); addEventListener('paste', cola); addEventListener('pagehide', sai); const some = () => { if (document.visibilityState === 'hidden') sai(); }; document.addEventListener('visibilitychange', some);
    return () => { el.removeEventListener('wheel', roda); removeEventListener('keydown', tecla); removeEventListener('keyup', sobe); removeEventListener('paste', cola); removeEventListener('pagehide', sai); document.removeEventListener('visibilitychange', some); };
  }, []);
  const usar = (t) => { if (t === 'imagem') { E.aba = 'fotos'; E.trocaFoto = false; } else if (t === 'estrela') { E.por(baseCam('icone', 'Ícone', { icone: 'estrela', cor: E.pag().tema === 'claro' ? PALETA.azul : PALETA.azulClaro, esp: 1.8, x: Math.round(P.w / 2 - 60), y: Math.round(P.h / 2 - 60), w: 120, h: 120 })); E.aba = 'editar'; } else { E.ferr = t; E.luz = false; if (t !== 'mover' && t !== 'borracha' && t !== 'gotas' && t !== 'pincel') E.sel = []; E.aba = 'editar'; } re(); };
  const h = E.ferr === 'mover' && !E.escreve ? pontos() : null, w = E.escreve && E.cam(E.escreve.id), [st, sd, sb, se] = F.seg;
  const pgMud = (fn) => { E.guardar(); fn(); E.sel = []; E.feito(); };

  return html`<main class="ed"><h1 class="sr">Editor da peça ${P.codigo}</h1>
    <header class="ed-topo"><button type="button" class="bt" aria-label="Voltar às peças" title="Voltar às peças" onClick=${() => ir('/pecas')}><${Ic} n="volta" /></button><input class="nm" aria-label="Nome da peça" value=${P.nome} onInput=${(e) => { P.nome = e.target.value; E.sujo = true; clearTimeout(E.tg); E.tg = setTimeout(E.gravar, 700); }} /><span class="cd num">${P.codigo} · ${F.nome} · ${P.w} × ${P.h} · ${nomeEstado(P.status)}</span>
      <div class="meio"><button type="button" class="bt" aria-label="Desfazer" title="Desfazer, Ctrl+Z" disabled=${!E.hist.length} onClick=${E.desfazer}><${Ic} n="desfaz" /></button><button type="button" class="bt" aria-label="Refazer" title="Refazer, Ctrl+Shift+Z" disabled=${!E.fut.length} onClick=${E.refazer}><${Ic} n="refaz" /></button><span class="some-cel"><button type="button" class="bt" aria-label="Afastar" onClick=${() => zoom(1 / 1.2)}><${Ic} n="menos" /></button><button type="button" class="acao num" style="min-width:46px;justify-content:center" title="Ajustar à tela, Ctrl+0" onClick=${caber}>${Math.round(E.z * 100)}%</button><button type="button" class="bt" aria-label="Aproximar" onClick=${() => zoom(1.2)}><${Ic} n="mais" /></button></span>
        <button type="button" class="bt" aria-label="Área segura" title="Área segura do formato" aria-pressed=${E.seguro} onClick=${() => { E.seguro = !E.seguro; re(); }}><${Ic} n="ret" /></button><button type="button" class="bt" aria-label="Grade" title="Grade de 12 colunas" aria-pressed=${E.grade} onClick=${() => { E.grade = !E.grade; re(); }}><${Ic} n="grade" /></button></div>
      <button type="button" class="pilula vazada peq previa-bt" onClick=${async () => { parar(); await E.gravar(); setPrevia(true); }}><${Ic} n="celular" t="16" /><span data-t="Prévia"><b>Prévia</b></span></button><${Pilula} class="peq baixar-bt" aria-expanded=${baixa} onClick=${async () => { await E.gravar(); setBaixa(!baixa); }}>Baixar<//></header>
    ${previa && html`<${Previa} p=${P} i=${E.i} versao=${E.ver} fechar=${() => setPrevia(false)} />`}
    ${baixa && html`<div class="pop" role="dialog" aria-label="Baixar a peça"><b>Baixar ${P.codigo}</b>${P.paginas.length > 1 && html`<button type="button" class="acao" aria-pressed=${!!E.soEsta} onClick=${() => { E.soEsta = !E.soEsta; re(); }}><i class="ponto" />Só esta página</button>`}<${Exportador} pecas=${[P]} pagina=${E.soEsta && P.paginas.length > 1 ? E.i : null} depois=${() => { setBaixa(false); re(); }} /></div>`}
    <div class="ed-ferr" role="toolbar" aria-label="Ferramentas">${FERR.map(([k, n, t], i) => html`${(i === 1 || i === 7 || i === 9) && html`<hr />`}<button type="button" class="bt" aria-label=${n} title=${`${n}, tecla ${t}`} aria-pressed=${E.ferr === k} onClick=${() => usar(k)}><${Ic} n=${k} t="20" /></button>`)}<label class="cor-at" style=${`background:${E.cor}`} title="Cor das formas e do pincel"><span class="sr">Cor atual</span><input type="color" value=${E.cor} onInput=${(e) => { E.cor = e.target.value; re(); }} /></label></div>
    <div class="ed-palco" ref=${palco} style=${esp || E.ferr === 'mao' ? 'cursor:grab' : ['pincel', 'borracha'].includes(E.ferr) ? 'cursor:none' : E.ferr !== 'mover' ? 'cursor:crosshair' : ''} onPointerDown=${baixo} onPointerMove=${move} onPointerUp=${solta} onPointerCancel=${solta} onDblClick=${duplo} onPointerLeave=${() => { if (E.rato) { E.rato = null; re(); } }} onDragOver=${(e) => e.preventDefault()} onDrop=${(e) => { e.preventDefault(); const [x, y] = pt(e); E.imagem([...e.dataTransfer.files], x, y); }}>
      <canvas class="arte" ref=${arte} style=${`left:${E.ox}px;top:${E.oy}px;width:${P.w * E.z}px;height:${P.h * E.z}px`} />
      ${E.refe > 0 && E.refSrc && html`<img class="refe" src=${E.refSrc} alt="" style=${`left:${E.ox}px;top:${E.oy}px;width:${P.w * E.z}px;height:${P.h * E.z}px;object-fit:contain;opacity:${E.refe / 100}`} />`}
      <svg class="sobre" aria-hidden="true"><g transform=${`translate(${E.ox} ${E.oy}) scale(${E.z})`}>
        ${E.grade && Array.from({ length: 12 }, (_, i) => { const l = (P.w - se - sd - 11 * 20) / 12; return html`<rect x=${se + i * (l + 20)} y="0" width=${l} height=${P.h} fill="rgba(127,166,255,.1)" />`; })}
        ${E.seguro && html`<path d=${`M0 0H${P.w}V${P.h}H0zM${se} ${st}V${P.h - sb}H${P.w - sd}V${st}z`} fill="rgba(127,166,255,.16)" fill-rule="evenodd" /><rect x=${se} y=${st} width=${P.w - se - sd} height=${P.h - st - sb} fill="none" stroke="#7fa6ff" stroke-width=${1 / E.z} />`}
        ${E.guias.map(([k, v]) => html`<line x1=${k === 'x' ? v : 0} x2=${k === 'x' ? v : P.w} y1=${k === 'y' ? v : 0} y2=${k === 'y' ? v : P.h} stroke="#7fa6ff" stroke-width=${1 / E.z} />`)}
        ${E.esc().map((c) => html`<rect x=${c.x} y=${c.y} width=${c.w} height=${c.h} transform=${`rotate(${c.rot || 0} ${c.x + c.w / 2} ${c.y + c.h / 2})`} fill="none" stroke="#7fa6ff" stroke-opacity=${varios ? 0.5 : 1} stroke-width=${1.4 / E.z} />`)}
        ${h && h.caixa && html`<rect x=${h.caixa.x} y=${h.caixa.y} width=${h.caixa.w} height=${h.caixa.h} fill="none" stroke="#c9daff" stroke-width=${1.4 / E.z} stroke-dasharray=${`${5 / E.z} ${4 / E.z}`} />`}
        ${E.marca && html`<rect ...${{ x: E.marca.x, y: E.marca.y, width: E.marca.w, height: E.marca.h }} fill="rgba(127,166,255,.14)" stroke="#7fa6ff" stroke-width=${1 / E.z} />`}</g>
        ${h && h.alcas.map((a) => html`<rect x=${a.p[0] - 4.5} y=${a.p[1] - 4.5} width="9" height="9" rx="2" fill="#f2ede6" stroke="#2c4f9e" stroke-width="1" />`)}${h && h.gira && html`<circle cx=${h.gira[0]} cy=${h.gira[1]} r="5.5" fill="#c9daff" stroke="#2c4f9e" />`}
        ${E.rato && ['pincel', 'borracha'].includes(E.ferr) && html`<circle cx=${E.rato[0]} cy=${E.rato[1]} r=${Math.max(2, E.tam * E.z / 2)} fill="none" stroke="#fff" stroke-width="1.2" style="mix-blend-mode:difference" />`}</svg>
      ${w && html`<${Escreve} key=${w.id} E=${E} c=${w} parar=${parar} />`}${DICAS[E.ferr] && html`<div class="ed-dica">${DICAS[E.ferr]}</div>`}
      ${P.paginas.length > 1 && html`<div class="ed-pag">${P.paginas.map((pg, i) => html`<button type="button" class="pg" key=${pg.id} aria-current=${i === E.i} aria-label=${'Página ' + (i + 1)} onClick=${() => { parar(); E.i = i; E.sel = []; re(); }}><${Mini} p=${P} i=${i} larg=${54} versao=${i === E.i ? E.ver : E.hist.length} /></button>`)}
        <button type="button" class="bt" title="Duplicar página" aria-label="Duplicar página" onClick=${() => pgMud(() => { const n = clonar(E.pag()); n.id = uid(); n.camadas.forEach((c) => { c.id = uid(); }); P.paginas.splice(E.i + 1, 0, n); E.i++; })}><${Ic} n="copia" /></button><button type="button" class="bt" title="Passar página para trás" aria-label="Passar página para trás" disabled=${!E.i} onClick=${() => pgMud(() => { const [g] = P.paginas.splice(E.i, 1); P.paginas.splice(--E.i, 0, g); })}><${Ic} n="volta" /></button><button type="button" class="bt" title="Apagar página" aria-label="Apagar página" onClick=${() => pgMud(() => { P.paginas.splice(E.i, 1); E.i = Math.min(E.i, P.paginas.length - 1); })}><${Ic} n="lixo" /></button></div>`}
    </div><${Painel} E=${E} re=${re} /></main>`;
}

// redimensiona no eixo da própria camada, mantendo o lado oposto parado mesmo girada
function escalar(c, o, a, px, py, shift) {
  const [lx, ly] = paraLocal(o, px, py); let l = 0, t = 0, r = o.w, b = o.h; if (a.x > 0) r = Math.max(8, lx); if (a.x < 0) l = Math.min(o.w - 8, lx); if (a.y > 0) b = Math.max(4, ly); if (a.y < 0) t = Math.min(o.h - 4, ly);
  const canto = a.x && a.y, prop = canto && (['texto', 'botao', 'icone', 'img'].includes(o.tipo) ? !shift || ['texto', 'botao'].includes(o.tipo) : shift);
  if (prop) { const k = Math.max((r - l) / o.w, (b - t) / o.h); if (a.x > 0) r = o.w * k; else l = o.w - o.w * k; if (a.y > 0) b = o.h * k; else t = o.h - o.h * k; if (o.tam) c.tam = Math.max(6, +(o.tam * k).toFixed(1)); }
  c.w = r - l; c.h = b - t; if (o.tipo === 'botao' && !prop) { if (a.x) c.auto = false; } if (o.tipo === 'botao' && prop && c.auto !== false) c.w = medirBotao(c).w;
  let cy = (t + b) / 2; if (o.tipo === 'texto') { c.h = medirTexto(c).h; if (!canto) cy = c.h / 2; } const [cx2, cy2] = paraPagina(o, (l + r) / 2, cy); c.x = cx2 - c.w / 2; c.y = cy2 - c.h / 2;
}

function Escreve({ E, c, parar }) {
  const r = useRef(); useEffect(() => { const t = setTimeout(() => { if (r.current) { r.current.focus(); r.current.select(); } }, 0); return () => clearTimeout(t); }, []);
  const bt = c.tipo === 'botao'; useLayoutEffect(() => { const t = r.current; if (!t || bt) return; t.style.height = '0'; t.style.height = t.scrollHeight + 'px'; t.scrollTop = 0; }); const fundo = typeof c.fundo === 'string' ? c.fundo : '#b98f4e';
  return html`<textarea class="escreve" ref=${r} aria-label="Editar texto. Use asteriscos para o destaque" value=${c.texto} spellcheck="true" lang="pt-BR" onBlur=${parar} onInput=${(e) => { const v = bt ? e.target.value.replace(/\n/g, ' ') : e.target.value; E.mudar(() => { c.texto = v; if (!bt || c.auto !== false) acomodar(c); }, 'escreve' + c.id); }}
    style=${`left:${E.ox + c.x * E.z}px;top:${E.oy + c.y * E.z}px;width:${c.w}px;height:${Math.max(c.h, c.tam * 1.2)}px;transform:scale(${E.z}) translate(${c.w / 2}px,${c.h / 2}px) rotate(${c.rot || 0}deg) translate(${-c.w / 2}px,${-c.h / 2}px);font-family:"${c.fonte || 'Manrope'}",Manrope;font-size:${c.tam}px;font-weight:${c.peso || 800};font-style:${c.ital ? 'italic' : 'normal'};line-height:${bt ? c.h + 'px' : c.lh || 1.2};letter-spacing:${c.ls || 0}em;text-align:${bt || c.al === 'centro' ? 'center' : c.al === 'dir' ? 'right' : 'left'};text-transform:${c.caixa === 'alta' ? 'uppercase' : 'none'};color:${c.cor};${bt ? `background:${fundo};border-radius:${c.raio ?? c.h / 2}px` : ''}`} />`;
}
