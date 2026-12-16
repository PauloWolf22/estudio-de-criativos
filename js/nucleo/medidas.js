// Mede a peça de verdade: pinta em tamanho pequeno e lê os pixels. Nada aqui é nota inventada.
import { desenharPagina, prepararPaginas, carregarImagem, medirTexto, caixaImagem, paraPagina, semMarca } from './motor.js';
import { PALETA, formato } from './marca.js';

export function corRgb(c) {
  if (!c || typeof c !== 'string') return null;
  let m = c.match(/^#([0-9a-f]{3,8})$/i);
  if (m) { let h = m[1]; if (h.length < 6) h = [...h].map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); }
  m = c.match(/rgba?\(([^)]+)\)/);
  return m ? m[1].split(/[,/ ]+/).slice(0, 3).map(Number) : null;
}
export const corHex = (r) => '#' + r.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const contraste = (a, b) => { const [x, y] = a > b ? [a, b] : [b, a]; return (x + 0.05) / (y + 0.05); };
export const distancia = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function caixaRosto(c, im) {
  if (!im || !c.rosto) return null;
  const [t, q, cx] = c.rosto, b = caixaImagem(c, im.naturalWidth, im.naturalHeight), alt = (q - t) * b.h, lg = alt * 0.74;
  let x = b.x + cx * b.w - lg / 2; if (c.espelhar) x = c.w - x - lg;
  const y = b.y + t * b.h;
  return { x: c.x + x, y: c.y + y, w: lg, h: alt, dentro: x >= -lg * 0.1 && y >= -2 && x + lg <= c.w + lg * 0.1 && y + alt <= c.h + 2 };
}
export const caixaTexto = (c) => { const m = medirTexto(c), x = c.al === 'centro' ? (c.w - m.w) / 2 : c.al === 'dir' ? c.w - m.w : 0; return { x: c.x + x, y: c.y, w: m.w, h: m.h }; };
export const cruza = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
export function limites(c) {
  let p = [[0, 0], [c.w, 0], [0, c.h], [c.w, c.h]];
  if (c.tipo === 'texto') { const b = caixaTexto(c), x = b.x - c.x; p = [[x, 0], [x + b.w, 0], [x, b.h], [x + b.w, b.h]]; }
  const q = p.map(([x, y]) => paraPagina(c, x, y)), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]), x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
function pintar(peca, camadas, esc) {
  const c = document.createElement('canvas'); c.width = Math.round(peca.w * esc); c.height = Math.round(peca.h * esc);
  const x = c.getContext('2d', { willReadFrequently: true }); desenharPagina(x, { camadas: camadas.map((c) => c.grao ? { ...c, grao: null } : c) }, esc);
  return x.getImageData(0, 0, c.width, c.height);
}
function agrupar(d, passo, perto) {
  const baldes = new Map(), n = d.length / 4; let tot = 0;
  for (let k = 0; k < n; k += passo) {
    const r = d[k * 4], g = d[k * 4 + 1], b = d[k * 4 + 2], id = (r >> 5 << 6) | (g >> 5 << 3) | b >> 5, v = baldes.get(id) || [0, 0, 0, 0];
    v[0] += r; v[1] += g; v[2] += b; v[3]++; tot++; baldes.set(id, v);
  }
  const cores = [];
  for (const v of [...baldes.values()].sort((a, b) => b[3] - a[3])) {
    const c = [v[0] / v[3], v[1] / v[3], v[2] / v[3]], j = cores.find((x) => distancia(x.rgb, c) < perto);
    if (j) j.p += v[3] / tot; else if (cores.length < 14) cores.push({ rgb: c, p: v[3] / tot });
  }
  return cores.sort((a, b) => b.p - a.p);
}

export async function medir(peca, i = 0) {
  const pag = peca.paginas[i]; await prepararPaginas([pag]);
  const cams = pag.camadas.filter((c) => c.vis !== false && (c.op ?? 1) > 0.02), ims = {};
  for (const c of cams) if (c.tipo === 'img') ims[c.id] = await carregarImagem(c.src);
  const esc = Math.min(0.34, 380 / Math.max(peca.w, peca.h)), F = formato(peca.formatoId);
  const cheio = pintar(peca, cams, esc), semTexto = pintar(peca, cams.filter((c) => c.tipo !== 'texto'), esc), W = cheio.width, H = cheio.height;
  const textos = cams.filter((c) => c.tipo === 'texto' && semMarca(c.texto).trim()), botoes = cams.filter((c) => c.tipo === 'botao');

  // contraste: a cor da letra contra o que está atrás dela, no pior pedaço
  const atras = (b) => {
    const ls = [], x0 = Math.max(0, Math.floor(b.x * esc)), y0 = Math.max(0, Math.floor(b.y * esc)), x1 = Math.min(W, Math.ceil((b.x + b.w) * esc)), y1 = Math.min(H, Math.ceil((b.y + b.h) * esc));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y * W + x) * 4; ls.push(lum([semTexto.data[k], semTexto.data[k + 1], semTexto.data[k + 2]])); }
    return ls.sort((p, q) => p - q);
  };
  const pior = (ls, cor) => {
    const r = corRgb(cor); if (!ls.length || !r) return 21; const l = lum(r);
    return Math.min(...[0.12, 0.5, 0.88].map((f) => contraste(l, ls[Math.min(ls.length - 1, Math.floor(f * ls.length))])));
  };
  const lt = textos.map((c) => {
    const b = caixaTexto(c), ls = atras(b), cores = [c.cor]; if (/(^|[^*])\*[^*]/.test(c.texto) && c.destaque && c.destaque.cor) cores.push(c.destaque.cor);
    const n = Math.min(...cores.map((x) => pior(ls, x))), grande = c.tam >= 60 || (c.tam >= 46 && c.peso >= 700);
    return { c, b, contraste: 1 + (n - 1) * (c.op ?? 1), minimo: grande || c.papel === "assinatura" ? 3 : 4.5, celular: c.tam * 390 / peca.w, linhas: medirTexto(c).linhas, fundo: ls[Math.floor(ls.length / 2)] ?? 0.5 };
  });
  const lb = botoes.map((c) => {
    const fu = corRgb(typeof c.fundo === 'string' ? c.fundo : c.fundo.paradas[c.fundo.paradas.length >> 1][1]), ct = corRgb(c.cor);
    return { c, b: limites(c), contraste: fu && ct ? contraste(lum(fu), lum(ct)) : 21, minimo: 4.5, celular: c.tam * 390 / peca.w, fundo: fu ? lum(fu) : 0.5 };
  });

  // peso visual, área livre e quadrantes, pela variação local de brilho
  const L = new Float32Array(W * H); for (let k = 0; k < W * H; k++) L[k] = (cheio.data[k * 4] * 0.299 + cheio.data[k * 4 + 1] * 0.587 + cheio.data[k * 4 + 2] * 0.114) / 255;
  const N = 12, M = Math.max(6, Math.round(N * H / W)), cel = new Float32Array(N * M), nc = new Float32Array(N * M); let mx = 0, my = 0, mt = 0;
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const k = y * W + x, e = Math.abs(L[k] - L[k + 1]) + Math.abs(L[k] - L[k + W]), q = Math.floor(y / H * M) * N + Math.floor(x / W * N);
    cel[q] += e; nc[q]++; if (e > 0.02) { mx += x * e; my += y * e; mt += e; }
  }
  const ocup = [...cel].map((v, k) => v / nc[k] > 0.012), livre = 1 - ocup.filter(Boolean).length / ocup.length;
  const quad = [0, 0, 0, 0], qn = [0, 0, 0, 0]; ocup.forEach((o, k) => { const q = (Math.floor(k / N) >= M / 2 ? 2 : 0) + (k % N >= N / 2 ? 1 : 0); qn[q]++; if (o) quad[q]++; });

  let na = 0, nt = 0; for (let k = 0; k < W * H; k += 3) { const r = cheio.data[k * 4], g = cheio.data[k * 4 + 1], b = cheio.data[k * 4 + 2]; nt++; if (b > 90 && b > r * 1.5 && b > g * 1.22) na++; }
  const contam = textos.filter((c) => !['assinatura', 'ordem'].includes(c.papel));
  const palavras = [...contam, ...botoes].reduce((s, c) => s + semMarca(c.texto).trim().split(/\s+/).length, 0);
  const areaTexto = lt.reduce((s, t) => s + t.b.w * t.b.h, 0) + botoes.reduce((s, c) => s + c.w * c.h, 0);
  const titulo = lt.find((t) => t.c.papel === 'titulo') || [...lt].sort((a, b) => b.c.tam - a.c.tam)[0];
  const resto = Math.max(0, ...lt.filter((t) => t !== titulo && t.c.papel !== 'numero').map((t) => t.c.tam));
  const legiveis = [...lt.filter((t) => t.c.papel !== 'ordem'), ...lb];
  return {
    F, textos: lt, botoes: lb, camadas: cams, rostos: cams.filter((c) => c.tipo === 'img' && c.rosto).map((c) => ({ c, r: caixaRosto(c, ims[c.id]) })).filter((x) => x.r),
    contrasteMin: legiveis.length ? Math.min(...legiveis.map((t) => t.contraste)) : null, areaTexto: areaTexto / (peca.w * peca.h), livre, quadrantes: quad.map((v, k) => v / qn[k]),
    centro: mt ? [mx / mt / W, my / mt / H] : [0.5, 0.5], cores: agrupar(cheio.data, 2, 46).slice(0, 6).map((c) => ({ hex: corHex(c.rgb), p: c.p })), azul: na / nt,
    palavras, leitura: palavras / 3.3, titulo, hierarquia: titulo && resto ? titulo.c.tam / resto : null, menorTexto: legiveis.length ? Math.min(...legiveis.map((t) => t.celular)) : null, brilho: L.reduce((s, v) => s + v, 0) / L.length,
  };
}

// leitura de uma referência (só a imagem): paleta, claro ou escuro, onde está o peso
export function lerReferencia(im) {
  const W = 120, H = Math.max(20, Math.round(120 * im.naturalHeight / im.naturalWidth)), c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data;
  const l = (k) => (d[k * 4] * 0.299 + d[k * 4 + 1] * 0.587 + d[k * 4 + 2] * 0.114) / 255; let mx = 0, my = 0, mt = 0, br = 0;
  for (let y = 0; y < H; y++) for (let X = 0; X < W - 1; X++) { const k = y * W + X, e = Math.abs(l(k) - l(k + 1)); br += l(k); if (e > 0.03) { mx += X * e; my += y * e; mt += e; } }
  br /= (W - 1) * H; const cx = mt ? mx / mt / W : 0.5, cy = mt ? my / mt / H : 0.5, prop = im.naturalWidth / im.naturalHeight, cores = agrupar(d, 1, 50).slice(0, 5);
  const quente = cores.some((z) => z.rgb[0] > z.rgb[2] * 1.6 && z.rgb[0] > 110 && z.p > 0.05), frio = cores.some((z) => z.rgb[2] > z.rgb[0] * 1.4 && z.rgb[2] > 70 && z.p > 0.03);
  return { brilho: br, centro: [cx, cy], cores: cores.map((z) => ({ hex: corHex(z.rgb), p: z.p })), tema: br > 0.5 ? 'claro' : quente && !frio && br < 0.3 ? 'blackbook' : 'escuro', layout: prop > 1.3 ? (cx > 0.56 ? 'coluna' : 'card') : cy < 0.44 ? 'card' : cx > 0.58 ? 'coluna' : 'retrato' };
}
