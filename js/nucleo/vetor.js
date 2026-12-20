// Desenho vetorial sem biblioteca: lê formas SVG, calcula medidas e escreve SVG, PDF, EPS e imagem.
// Um traçado é uma lista de [comando, ...números] em coordenadas absolutas: M, L, C e Z.
const nums = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iy;
export function lerD(d) {
  const s = [], t = String(d || ''); let i = 0, x = 0, y = 0, x0 = 0, y0 = 0, px = 0, py = 0, ant = '';
  const pula = () => { while (i < t.length && /[\s,]/.test(t[i])) i++; }, num = () => { pula(); nums.lastIndex = i; const m = nums.exec(t); if (!m) throw new Error('traçado'); i = nums.lastIndex; return +m[0]; }, sinal = () => { pula(); const c = t[i++]; if (c !== '0' && c !== '1') throw new Error('traçado'); return +c; };
  const C = (a, b, c, e, f, g) => { s.push(['C', a, b, c, e, f, g]); px = c; py = e; x = f; y = g; };
  for (;;) {
    pula(); if (i >= t.length) break; let k = t[i]; if (/[a-z]/i.test(k)) i++; else { if (!ant || /z/i.test(ant)) throw new Error('traçado'); k = ant === 'M' ? 'L' : ant === 'm' ? 'l' : ant; }
    const r = k === k.toLowerCase(), dx = r ? x : 0, dy = r ? y : 0, K = k.toUpperCase(), A = ant.toUpperCase();
    if (K === 'M') { x = dx + num(); y = dy + num(); x0 = x; y0 = y; s.push(['M', x, y]); }
    else if (K === 'L') { x = dx + num(); y = dy + num(); s.push(['L', x, y]); } else if (K === 'H') { x = dx + num(); s.push(['L', x, y]); } else if (K === 'V') { y = dy + num(); s.push(['L', x, y]); }
    else if (K === 'C') C(dx + num(), dy + num(), dx + num(), dy + num(), dx + num(), dy + num());
    else if (K === 'S') { const a = /[CS]/.test(A) ? [2 * x - px, 2 * y - py] : [x, y]; C(...a, dx + num(), dy + num(), dx + num(), dy + num()); }
    else if (K === 'Q' || K === 'T') { const q = K === 'Q' ? [dx + num(), dy + num()] : /[QT]/.test(A) ? [2 * x - px, 2 * y - py] : [x, y], X = dx + num(), Y = dy + num(); C(x + (q[0] - x) * 2 / 3, y + (q[1] - y) * 2 / 3, X + (q[0] - X) * 2 / 3, Y + (q[1] - Y) * 2 / 3, X, Y); [px, py] = q; }
    else if (K === 'A') { const a = [num(), num(), num(), sinal(), sinal()], X = dx + num(), Y = dy + num(); for (const c of arco(x, y, ...a, X, Y)) s.push(c); x = X; y = Y; }
    else if (K === 'Z') { s.push(['Z']); x = x0; y = y0; } else throw new Error('traçado');
    if (!s.length || s[0][0] !== 'M') throw new Error('traçado'); ant = k;
  }
  return s;
}
function arco(x1, y1, rx, ry, ang, grande, varre, x2, y2) {
  rx = Math.abs(rx); ry = Math.abs(ry); if (!rx || !ry) return [['L', x2, y2]]; if (x1 === x2 && y1 === y2) return [];
  const f = ang * Math.PI / 180, c = Math.cos(f), s = Math.sin(f), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, a = c * dx + s * dy, b = c * dy - s * dx, l = a * a / rx / rx + b * b / ry / ry; if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  const n = rx * rx * ry * ry - rx * rx * b * b - ry * ry * a * a, k = (grande === varre ? -1 : 1) * Math.sqrt(Math.max(0, n / (rx * rx * b * b + ry * ry * a * a))), u = k * rx * b / ry, v = -k * ry * a / rx, X = c * u - s * v + (x1 + x2) / 2, Y = s * u + c * v + (y1 + y2) / 2;
  const t1 = Math.atan2((b - v) / ry, (a - u) / rx); let d = Math.atan2((-b - v) / ry, (-a - u) / rx) - t1; if (varre && d < 0) d += 2 * Math.PI; if (!varre && d > 0) d -= 2 * Math.PI;
  const q = Math.max(1, Math.ceil(Math.abs(d) / (Math.PI / 2) - 1e-9)), e = d / q, h = 4 / 3 * Math.tan(e / 4), p = (t, w) => [X + rx * Math.cos(t) * c - ry * Math.sin(t) * s + w * (-rx * Math.sin(t) * c - ry * Math.cos(t) * s), Y + rx * Math.cos(t) * s + ry * Math.sin(t) * c + w * (-rx * Math.sin(t) * s + ry * Math.cos(t) * c)];
  return Array.from({ length: q }, (_, i) => { const t = t1 + i * e; return ['C', ...p(t, h), ...p(t + e, -h), ...(i === q - 1 ? [x2, y2] : p(t + e, 0))]; });
}
// matrizes [a, b, c, d, e, f], como no SVG
export const vezes = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
export const leva = (s, m) => s.map((c) => { const r = [c[0]]; for (let i = 1; i < c.length; i += 2) r.push(m[0] * c[i] + m[2] * c[i + 1] + m[4], m[1] * c[i] + m[3] * c[i + 1] + m[5]); return r; });
export const tamanhoDe = (m) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
export const levaForma = (f, m) => ({ ...f, segs: leva(f.segs, m), traco: f.traco && { ...f.traco, l: f.traco.l * tamanhoDe(m) } });
function matriz(t) {
  let m = [1, 0, 0, 1, 0, 0]; for (const [, n, a] of String(t || '').matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const v = (a.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi) || []).map(Number), r = (v[0] || 0) * Math.PI / 180;
    if (n === 'translate') m = vezes(m, [1, 0, 0, 1, v[0] || 0, v[1] || 0]); else if (n === 'scale') m = vezes(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]); else if (n === 'matrix' && v.length === 6) m = vezes(m, v);
    else if (n === 'rotate') m = vezes(vezes(vezes(m, [1, 0, 0, 1, v[1] || 0, v[2] || 0]), [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]), [1, 0, 0, 1, -(v[1] || 0), -(v[2] || 0)]);
    else if (n === 'skewX') m = vezes(m, [1, 0, Math.tan(r), 1, 0, 0]); else if (n === 'skewY') m = vezes(m, [1, Math.tan(r), 0, 1, 0, 0]);
  } return m;
}
// só entram formas geométricas e cores por apelido (c1, c2, c3): nada de script, imagem, link ou texto
export function lerFormas(svg) {
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${String(svg || '').replace(/<\?xml[^>]*>|<!DOCTYPE[^>]*>/gi, '')}</svg>`, 'image/svg+xml'); if (doc.querySelector('parsererror')) throw new Error('O desenho veio incompleto.');
  const out = [], cor = (v) => (v === 'none' || v === 'transparent' ? null : /^c[123]$/.test(v) ? v : 'c1');
  const anda = (e, m, h) => {
    const g = (n) => e.getAttribute(n), N = (n, p = 0) => { const v = parseFloat(g(n)); return isFinite(v) ? v : p; }, o = { ...h }; for (const n of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule']) if (g(n) != null) o[n] = g(n).trim();
    if (g('transform')) m = vezes(m, matriz(g('transform'))); const tag = e.localName; let d = '';
    if (tag === 'svg' || tag === 'g') { for (const f of e.children) anda(f, m, o); return; }
    if (tag === 'path') d = g('d'); else if (tag === 'circle' || tag === 'ellipse') { const a = tag === 'circle' ? N('r') : N('rx'), b = tag === 'circle' ? a : N('ry'), x = N('cx'), y = N('cy'); if (a > 0 && b > 0) d = `M${x - a} ${y}A${a} ${b} 0 1 1 ${x + a} ${y}A${a} ${b} 0 1 1 ${x - a} ${y}Z`; }
    else if (tag === 'rect') { const x = N('x'), y = N('y'), w = N('width'), a = N('height'); let r = Math.min(N('rx', N('ry')), w / 2, a / 2); if (w > 0 && a > 0) d = r > 0 ? `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + a - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + a}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + a - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z` : `M${x} ${y}H${x + w}V${y + a}H${x}Z`; }
    else if (tag === 'polygon' || tag === 'polyline') { const p = (g('points') || '').trim(); if (p) d = 'M' + p + (tag === 'polygon' ? 'Z' : ''); } else if (tag === 'line') d = `M${N('x1')} ${N('y1')}L${N('x2')} ${N('y2')}`;
    if (!d || out.length > 400) return; const segs = leva(lerD(d), m), f = tag === 'line' ? null : cor(o.fill ?? 'c1'), t = o.stroke && cor(o.stroke), l = parseFloat(o['stroke-width'] ?? 1) * tamanhoDe(m);
    if (f) out.push({ segs, cor: f, par: o['fill-rule'] === 'evenodd' }); if (t && l > 0) out.push({ segs, cor: t, traco: { l, ponta: o['stroke-linecap'] || 'butt', junta: o['stroke-linejoin'] || 'miter' } });
  };
  anda(doc.documentElement, [1, 0, 0, 1, 0, 0], {}); if (!out.length) throw new Error('O desenho veio vazio.'); return out;
}
export function caixa(formas) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const p = (x, y, o) => { a = Math.min(a, x - o); b = Math.min(b, y - o); c = Math.max(c, x + o); d = Math.max(d, y + o); };
  for (const f of formas) { const o = f.traco ? f.traco.l / 2 : 0; let x = 0, y = 0; for (const s of f.segs) { if (s[0] === 'Z') continue; if (s[0] === 'C') { const t = [0, 1]; for (const [p0, p1, p2, p3] of [[x, s[1], s[3], s[5]], [y, s[2], s[4], s[6]]]) { const A = -p0 + 3 * p1 - 3 * p2 + p3, B = 2 * (p0 - 2 * p1 + p2), C = p1 - p0; if (Math.abs(A) < 1e-9) { if (Math.abs(B) > 1e-9) t.push(-C / B); } else { const D = B * B - 4 * A * C; if (D >= 0) t.push((-B + Math.sqrt(D)) / 2 / A, (-B - Math.sqrt(D)) / 2 / A); } } for (const u of t) if (u >= 0 && u <= 1) { const v = 1 - u; p(v * v * v * x + 3 * v * v * u * s[1] + 3 * v * u * u * s[3] + u * u * u * s[5], v * v * v * y + 3 * v * v * u * s[2] + 3 * v * u * u * s[4] + u * u * u * s[6], o); } } else p(s[1], s[2], o); x = s[s.length - 2]; y = s[s.length - 1]; } }
  return c < a ? { x: 0, y: 0, w: 0, h: 0 } : { x: a, y: b, w: c - a, h: d - b };
}
const n3 = (v) => String(Math.round(v * 1000) / 1000 || 0);
export const paraD = (s) => s.map((c) => c[0] + c.slice(1).map(n3).join(' ')).join('');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// desenho = { w, h, formas }, cada forma com a cor já em hexadecimal. margem e fundo são opcionais
export const itemSvg = (f) => f.txt != null ? `<text x="${n3(f.x)}" y="${n3(f.y)}" font-family="Urbanist" font-weight="${f.forte ? 600 : 300}" font-size="${n3(f.tam)}" fill="${f.cor}" style="font-kerning:none">${esc(f.txt)}</text>` : f.traco ? `<path d="${paraD(f.segs)}" fill="none" stroke="${f.cor}" stroke-width="${n3(f.traco.l)}" stroke-linecap="${f.traco.ponta}" stroke-linejoin="${f.traco.junta}"/>` : `<path d="${paraD(f.segs)}" fill="${f.cor}"${f.par ? ' fill-rule="evenodd"' : ''}/>`;
export const svgDe = (d, { titulo = '', fundo, margem = 0, classe } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n3(-margem)} ${n3(-margem)} ${n3(d.w + margem * 2)} ${n3(d.h + margem * 2)}"${classe ? ` class="${classe}"` : ` width="${n3(d.w + margem * 2)}" height="${n3(d.h + margem * 2)}"`}${titulo ? ` role="img" aria-label="${esc(titulo)}"` : ''}>${titulo && !classe ? `<title>${esc(titulo)}</title>` : ''}${fundo ? `<rect x="${n3(-margem)}" y="${n3(-margem)}" width="${n3(d.w + margem * 2)}" height="${n3(d.h + margem * 2)}" fill="${fundo}"/>` : ''}${d.formas.map(itemSvg).join('')}</svg>`;
export function pinta(x, d, m) { for (const f of d.formas) { const p = new Path2D(paraD(leva(f.segs, m))); if (f.traco) { x.strokeStyle = f.cor; x.lineWidth = f.traco.l * tamanhoDe(m); x.lineCap = f.traco.ponta; x.lineJoin = f.traco.junta; x.stroke(p); } else { x.fillStyle = f.cor; x.fill(p, f.par ? 'evenodd' : 'nonzero'); } } }
const telaDe = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') { const c = new OffscreenCanvas(w, h); if (c.getContext('2d')) return c; } const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export async function pintarImagem(d, { lado = 2400, fundo, margem = 0, tipo = 'image/png', quadrada } = {}) {
  let W = d.w + margem * 2, H = d.h + margem * 2; if (quadrada) W = H = Math.max(W, H); const k = lado / Math.max(W, H), c = telaDe(Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k))), x = c.getContext('2d', { willReadFrequently: true }); if (fundo) { x.fillStyle = fundo; x.fillRect(0, 0, c.width, c.height); }
  pinta(x, d, [k, 0, 0, k, (W - d.w) / 2 * k, (H - d.h) / 2 * k]); const b = c.convertToBlob ? await c.convertToBlob({ type: tipo, quality: 0.95 }) : await new Promise((r) => c.toBlob(r, tipo, 0.95)); if (!b) throw new Error('A imagem ficou grande demais para o navegador.'); return b;
}
// manda para o trabalhador (pintar.js); sem ele, pinta aqui mesmo
let pintor = null, sem = typeof Worker === 'undefined', vez = 0; const espera = new Map();
function semPintor() { sem = true; const l = [...espera.values()]; espera.clear(); if (pintor) pintor.terminate(); pintor = null; for (const e of l) pintarImagem(e.d, e.o).then(e.r, e.j); }
export function imagemDe(d, o = {}) {
  if (sem) return pintarImagem(d, o);
  if (!pintor) { try { pintor = new Worker(new URL('../pintar.js', import.meta.url), { type: 'module' }); } catch { sem = true; return pintarImagem(d, o); } pintor.onerror = semPintor; pintor.onmessage = ({ data }) => { const e = espera.get(data.n); espera.delete(data.n); if (!e) return; if (data.blob) e.r(data.blob); else pintarImagem(e.d, e.o).then(e.r, e.j); }; }
  return new Promise((r, j) => { const n = ++vez; espera.set(n, { r, j, d, o }); pintor.postMessage({ n, d, o }); });
}
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const tinta = (h) => rgb(h).map((v) => n3(v / 255)).join(' '), PONTA = { butt: 0, round: 1, square: 2 }, JUNTA = { miter: 0, round: 1, bevel: 2 };
function caminho(f, H, ps) { // PDF e PostScript contam a altura de baixo para cima
  const op = ps ? { M: 'moveto', L: 'lineto', C: 'curveto', Z: 'closepath' } : { M: 'm', L: 'l', C: 'c', Z: 'h' }, t = f.segs.map((c) => c.slice(1).map((v, i) => n3(i % 2 ? H - v : v)).join(' ') + ' ' + op[c[0]]).join('\n');
  if (f.traco) return `${tinta(f.cor)} ${ps ? 'setrgbcolor' : 'RG'}\n${n3(f.traco.l)} ${ps ? 'setlinewidth' : 'w'} ${PONTA[f.traco.ponta] ?? 0} ${ps ? 'setlinecap' : 'J'} ${JUNTA[f.traco.junta] ?? 0} ${ps ? 'setlinejoin' : 'j'}\n${ps ? 'newpath\n' : ''}${t}\n${ps ? 'stroke' : 'S'}\n`;
  return `${tinta(f.cor)} ${ps ? 'setrgbcolor\nnewpath' : 'rg'}\n${t}\n${f.par ? (ps ? 'eofill' : 'f*') : ps ? 'fill' : 'f'}\n`;
}
export const epsDe = (d, titulo) => new Blob([`%!PS-Adobe-3.0 EPSF-3.0\n%%Title: ${String(titulo).normalize('NFD').replace(/[^\x20-\x7e]/g, '')}\n%%Creator: Estudio de criativos\n%%BoundingBox: 0 0 ${Math.ceil(d.w)} ${Math.ceil(d.h)}\n%%HiResBoundingBox: 0 0 ${n3(d.w)} ${n3(d.h)}\n%%LanguageLevel: 2\n%%EndComments\ngsave\n${d.formas.map((f) => caminho(f, d.h, true)).join('')}grestore\nshowpage\n%%EOF\n`], { type: 'application/postscript' });
const apertar = async (b) => { try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); } catch { return null; } };
// WinAnsi: o que não for acento comum vira o equivalente do padrão do PDF
const WIN = { '–': 150, '—': 151, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '…': 133, '€': 128, '™': 153 }, ansi = (t) => [...t].map((c) => WIN[c] || (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63)).map((v) => v.toString(16).padStart(2, '0')).join('');
// páginas = [{ w, h, formas }]. letras = { leve, forte } (fontes lidas por letra.js), só quando houver texto
export async function pdfDe(paginas, { titulo = '', letras, escala = 1 } = {}) {
  const enc = new TextEncoder(), partes = [], pos = []; let tam = 0; const poe = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); tam += b.length; }, obj = (n, f) => { pos[n] = tam; poe(n + ' 0 obj\n'); f(); poe('\nendobj\n'); };
  const corrente = async (n, dados, extra = '') => { const b = typeof dados === 'string' ? enc.encode(dados) : dados, z = await apertar(b), c = z || b; obj(n, () => { poe(`<< ${extra}${z ? '/Filter /FlateDecode ' : ''}/Length ${c.length} >>\nstream\n`); poe(c); poe('\nendstream'); }); };
  const F = letras ? [letras.leve, letras.forte] : [], base = 4 + F.length * 3; poe('%PDF-1.5\n%'); poe(new Uint8Array([226, 227, 207, 211, 10]));
  obj(1, () => poe('<< /Type /Catalog /Pages 2 0 R >>')); obj(2, () => poe(`<< /Type /Pages /Count ${paginas.length} /Kids [${paginas.map((_, i) => base + i * 2 + ' 0 R').join(' ')}] >>`));
  obj(3, () => poe(`<< /Title <feff${[...titulo].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')}> /Producer (Estudio de criativos) >>`));
  for (const [i, f] of F.entries()) {
    const n = 4 + i * 3, k = 1000 / f.em, car = (c) => (c < 128 || c > 159 ? String.fromCharCode(c) : Object.keys(WIN).find((x) => WIN[x] === c) || ' '); obj(n, () => poe(`<< /Type /Font /Subtype /TrueType /BaseFont /${f.id} /FirstChar 32 /LastChar 255 /Widths [${Array.from({ length: 224 }, (_, j) => Math.round(f.avanco(car(j + 32)) * k)).join(' ')}] /FontDescriptor ${n + 1} 0 R /Encoding /WinAnsiEncoding >>`));
    obj(n + 1, () => poe(`<< /Type /FontDescriptor /FontName /${f.id} /Flags 32 /FontBBox [${f.bbox.map((v) => Math.round(v * k)).join(' ')}] /ItalicAngle 0 /Ascent ${Math.round(f.sobe * k)} /Descent ${Math.round(f.desce * k)} /CapHeight 700 /StemV 80 /FontFile2 ${n + 2} 0 R >>`)); await corrente(n + 2, new Uint8Array(f.buf), `/Length1 ${f.buf.byteLength} `);
  }
  for (const [i, p] of paginas.entries()) {
    const n = base + i * 2; obj(n, () => poe(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n3(p.w * escala)} ${n3(p.h * escala)}] /Resources << ${F.length ? `/Font << /F0 4 0 R /F1 7 0 R >> ` : ''}>> /Contents ${n + 1} 0 R >>`));
    await corrente(n + 1, `${escala} 0 0 ${escala} 0 0 cm\n` + p.formas.map((f) => f.txt != null ? `BT ${tinta(f.cor)} rg /F${f.forte ? 1 : 0} ${n3(f.tam)} Tf ${n3(f.x)} ${n3(p.h - f.y)} Td <${ansi(f.txt)}> Tj ET\n` : caminho(f, p.h)).join(''));
  }
  const ini = tam; poe(`xref\n0 ${pos.length}\n0000000000 65535 f \n${pos.slice(1).map((x) => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${pos.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${ini}\n%%EOF`); return new Blob(partes, { type: 'application/pdf' });
}
