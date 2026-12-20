// Modelos de layout. Cada um nasceu de uma peça real da casa (ver MODELOS_CASA em marca.js).
// Entram formato, tema, textos e foto; sai a lista de camadas soltas, todas editáveis depois.
import { uid, medirTexto, medirBotao, prender, semMarca } from './motor.js';
import { formato, temaDoc, PALETA } from './marca.js';
import { logo, arroba } from './identidade.js';

export const LAYOUTS = [
  { id: 'card', nome: 'Foto em card', uso: 'Foto com moldura arredondada, texto limpo embaixo', foto: 'pessoa', base: 'Vagas SDR, capa do Checkout' },
  { id: 'retrato', nome: 'Retrato cheio', uso: 'A pessoa ocupa a peça, texto na base', foto: 'pessoa', base: 'Vagas Closer e Espaço' },
  { id: 'coluna', nome: 'Texto e pessoa', uso: 'Texto à esquerda, pessoa à direita', foto: 'pessoa', base: 'Black Friday, modelo B' },
  { id: 'lista', nome: 'Lista', uso: 'Título e cartões 01, 02, 03', foto: null, base: 'Checkout, páginas 2 e 4' },
  { id: 'numero', nome: 'Número', uso: 'Um dado gigante segura a peça', foto: null, base: 'Checkout, páginas 3 e 6' },
  { id: 'recorte', nome: 'Herói recortado', uso: 'Pessoa sem fundo e um cartão de dado', foto: 'recorte', base: 'A parceria voltou' },
  { id: 'tela', nome: 'Tela da plataforma', uso: 'O produto real como herói', foto: 'tela', base: 'Banco de Questões' },
  { id: 'fecho', nome: 'Fecho', uso: 'Time ao fundo, logo, frase e CTA', foto: 'grupo', base: 'Último slide dos carrosséis' },
];
export const layoutDoc = (id) => LAYOUTS.find((l) => l.id === id) || LAYOUTS[0];

const R = Math.round;
const cam = (tipo, nome, papel, o) => ({ id: uid(), tipo, nome, papel, x: 0, y: 0, w: 100, h: 100, rot: 0, op: 1, ...o });
const texto = (nome, papel, o) => { const c = cam('texto', nome, papel, { fonte: 'Manrope', peso: 400, lh: 1.3, ls: 0, al: 'esq', ...o }); c.h = R(medirTexto(c).h); return c; };
const estiloDestaque = (T) => T.campanha ? { peso: 700, ital: true, cor: T.destaque, ls: 0 } : { peso: 300, ital: true, cor: T.destaque, ls: -0.02 };

function tTitulo(T, t, w, tam, al) {
  return texto('Título', 'titulo', T.campanha
    ? { texto: t, w, tam, fonte: 'Urbanist', peso: 300, cor: T.titulo, caixa: 'alta', lh: 1.06, ls: -0.005, al, destaque: estiloDestaque(T), forte: { peso: 600 } }
    : { texto: t, w, tam, peso: 800, cor: T.titulo, lh: 1.07, ls: -0.03, al, destaque: estiloDestaque(T), forte: { peso: 800, cor: T.destaque } });
}
const tApoio = (T, t, w, tam, al) => texto('Apoio', 'apoio', { texto: t, w, tam, peso: 300, cor: T.apoio, lh: 1.42, ls: -0.005, al, forte: { peso: 800, cor: T.forte }, destaque: { ital: true, peso: 300, cor: T.destaque } });
const tRotulo = (T, t, w, tam, al) => texto('Rótulo', 'rotulo', { texto: t, w, tam, peso: T.campanha ? 600 : 800, cor: T.rotulo, caixa: 'alta', ls: 0.24, lh: 1.3, al });
function bCta(T, t, tam, al) {
  const c = cam('botao', 'CTA', 'cta', { texto: t, tam, fonte: T.campanha ? 'Urbanist' : 'Manrope', peso: T.campanha ? 600 : 800, caixa: T.campanha ? 'alta' : undefined, ls: T.campanha ? 0.06 : -0.01, cor: T.ctaTexto, fundo: T.campanha ? { tipo: 'linear', ang: 90, paradas: [[0, '#b98f4e'], [0.5, '#e8d29a'], [1, '#c5a15a']] } : T.ctaFundo, seta: true, al, auto: true });
  c.h = R(tam * 2.9); c.w = medirBotao(c).w; return c;
}
// o fim da frase em light itálico azul é a assinatura da casa: se a copy não marcou, marca o final sozinho
export function destacarFinal(t) {
  t = String(t || '').trim(); if (!t || t.includes('*')) return t;
  const linhas = t.split('\n'); if (linhas.length > 1) return linhas.slice(0, -1).join('\n') + '\n*' + linhas[linhas.length - 1] + '*';
  const m = t.match(/^(.+?[.!?:,])\s+(.{6,})$/s); if (m && m[2].length <= t.length * 0.74) return m[1] + ' *' + m[2] + '*';
  const p = t.split(/\s+/); if (p.length < 4) return t;
  let n = Math.max(2, Math.round(p.length * 0.4));
  if (/^(a|o|e|de|da|do|em|na|no|com|por|para|que|um|uma|sua|seu|as|os|sem)$/i.test(p[p.length - n - 1]) && n < p.length - 2) n++;
  return p.slice(0, -n).join(' ') + ' *' + p.slice(-n).join(' ') + '*';
}

// ---------- pilha de texto: rótulo, título, número, apoio, itens e CTA, com tamanho que se ajusta ao espaço
function pilha(A, o, k) {
  const { T, c } = A, w = o.w, al = o.al, out = []; let y = 0;
  const poe = (l, antes) => { if (out.length) y += antes * k; l.y = R(y); l.x = al === 'centro' ? R((w - l.w) / 2) : 0; y += l.h; out.push(l); return l; };
  const sem = o.sem || [];
  if (c.rotulo && !sem.includes('rotulo')) poe(tRotulo(T, c.rotulo, w, R(Math.max(20, 23 * k)), al), 0);
  if (c.titulo && !sem.includes('titulo')) poe(tTitulo(T, c.titulo, w, R(o.titulo * k * (A.kt || 1)), al), 24);
  if (c.numero && !sem.includes('numero')) {
    let tam = (o.numero || 110) * k; const n = () => texto('Número', 'numero', { texto: c.numero, w, tam: R(tam), peso: 300, ital: true, cor: T.numero, lh: 1.02, ls: -0.045, al, equilibrar: false });
    let l = n(); while ((medirTexto(l).linhas.length > 1 || medirTexto(l).w > w) && tam > 48) { tam *= 0.94; l = n(); } poe(l, 14);
  }
  if (c.apoio && !sem.includes('apoio')) poe(tApoio(T, c.apoio, Math.min(w, o.wApoio || w), R(Math.max(24, (o.apoio || 34) * k)), al), 26);
  if (c.itens && c.itens.length && !sem.includes('itens')) {
    const tam = R(Math.max(23, (o.item || 29) * k)), curtos = c.itens.length > 1 && c.itens.every((i) => semMarca(i).length <= 22);
    if (out.length) y += 30 * k;
    if (curtos) {
      let x = 0; const h = R(tam * 2.15);
      for (const it of c.itens) {
        const t = texto('Item', 'item', { texto: it, w: 1000, tam, peso: 600, cor: T.cartaoTexto, lh: 1.2 }); t.w = Math.ceil(medirTexto(t).w) + 2; const cw = t.w + R(tam * 1.9);
        if (x && x + cw > w) { x = 0; y += h + 12 * k; }
        const g = uid();
        out.push(cam('ret', 'Pílula', 'cartao', { grupo: g, x: R(x), y: R(y), w: cw, h, raio: h / 2, cor: T.cartao, borda: { cor: T.cartaoBorda, l: 1.5 }, sombra: T.cartaoSombra, vidro: T.vidro }));
        t.x = R(x + tam * 0.95); t.y = R(y + (h - t.h) / 2); t.grupo = g; out.push(t); x += cw + 12 * k;
      }
      y += h;
    } else for (const it of c.itens) {
      const g = uid(), d = R(tam * 1.35), t = texto('Item', 'item', { texto: it, w: w - d - 20, tam, peso: 600, cor: T.cartaoTexto, lh: 1.3, forte: { peso: 800, cor: T.destaque } }), h = Math.max(d, t.h);
      out.push(cam('elipse', 'Marcador', 'icone', { grupo: g, x: 0, y: R(y + (tam * 1.3 - d) / 2), w: d, h: d, cor: T.icone }), cam('icone', 'Check', 'icone', { grupo: g, icone: 'check', x: R(d * 0.2), y: R(y + (tam * 1.3 - d) / 2 + d * 0.2), w: R(d * 0.6), h: R(d * 0.6), cor: T.iconeTraco, esp: 3.2 }));
      t.x = d + 20; t.y = R(y); t.grupo = g; out.push(t); y += h + 16 * k;
    }
    if (!curtos) y -= 16 * k;
  }
  if (c.cta && !sem.includes('cta')) { let tam = R(Math.max(23, (o.cta || 28) * k)), l = bCta(T, c.cta, tam, al); while (l.w > w && tam > 18) l = bCta(T, c.cta, --tam, al); poe(l, 44); }
  return { camadas: out, h: R(y), k };
}
function encaixar(A, o, hMax) { let p; for (let k = 1; k > 0.5; k -= 0.04) { p = pilha(A, o, k); if (p.h <= hMax) return p; } return p; }
const mover = (cs, dx, dy) => { for (const c of cs) { c.x += R(dx); c.y += R(dy); } return cs; };

// ---------- foto enquadrada pelo rosto: topo da cabeça na linha pedida, sem cortar queixo
function enquadrar(f, box, o = {}) {
  const base = { src: f.src, foto: f.id, pessoa: f.rosto && f.tipo !== 'grupo' ? f.nome : undefined, rosto: f.rosto || undefined, ajuste: 'cobrir', zoom: 1, fx: 0.5, fy: f.rosto ? 0.3 : 0.5, ...box };
  if (!f.rosto) return base;
  const [topo, queixo, cx] = f.rosto, s0 = Math.max(box.w / f.w, box.h / f.h);
  let z = 1; if (o.altRosto) z = prender(o.altRosto / ((queixo - topo) * f.h * s0), 1, o.zMax || 1.6);
  const s = s0 * z, iw = f.w * s, ih = f.h * s;
  const ox = prender(box.w * (o.cx ?? 0.5) - cx * iw, box.w - iw, 0), oy = prender((o.topo ?? box.h * 0.12) - topo * ih, box.h - ih, 0);
  base.zoom = +z.toFixed(3); base.fx = iw > box.w + 0.5 ? +(ox / (box.w - iw)).toFixed(4) : 0.5; base.fy = ih > box.h + 0.5 ? +(oy / (box.h - ih)).toFixed(4) : 0.5;
  return base;
}
function fundo(A) {
  const { T, W, H } = A;
  const b = [cam('ret', 'Cor de fundo', 'fundo', { w: W, h: H, cor: T.base, trava: true })];
  if (T.fundo) b.push(cam('img', 'Fundo', 'fundo', { w: W, h: H, src: T.fundo, ajuste: 'cobrir', trava: true }));
  if (T.campanha) b.push(
    cam('ret', 'Luz âmbar', 'fundo', { w: W, h: H, trava: true, cor: { tipo: 'radial', cx: 0.85, cy: 0.35, r: 0.62, paradas: [[0, 'rgba(201,140,70,.34)'], [0.45, 'rgba(140,90,35,.14)'], [1, 'rgba(0,0,0,0)']] } }),
    cam('ret', 'Luz da base', 'fundo', { w: W, h: H, trava: true, cor: { tipo: 'radial', cx: 0.1, cy: 1.05, r: 0.5, paradas: [[0, 'rgba(197,161,90,.2)'], [1, 'rgba(0,0,0,0)']] } }));
  return b;
}
function assinatura(A, sobreFoto) {
  const { T, F } = A, x = F.seg[3], y = F.seg[0] > 120 ? F.seg[0] + 20 : F.seg[0];
  const logoEscuro = sobreFoto || T.id !== 'claro';
  if (F.assinatura === 'logo') { const h = 44, src = logoEscuro ? logo('clara') : T.logo; return { y2: y + h, cs: !src ? [] : [cam('img', 'Logo', 'logo', { src, ajuste: 'conter', x, y, w: R(h * 4.248), h, fx: 0 })] }; }
  const g = uid(), cs = [], av = logo('avatar'), dx = av ? 62 : 0;
  if (!av && !arroba()) return { y2: y, cs };
  const t = texto('Perfil', 'assinatura', { grupo: g, texto: arroba(), w: 400, tam: 24, peso: 800, cor: sobreFoto ? PALETA.branco : T.perfil, lh: 1.3, ls: -0.01, x: x + dx }); t.w = Math.ceil(medirTexto(t).w) + 2; t.y = R(y + (48 - t.h) / 2);
  if (sobreFoto) cs.push(cam('ret', 'Base do perfil', 'assinatura', { grupo: g, x: x - 10, y: y - 10, w: t.w + dx + 34, h: 68, raio: 34, cor: 'rgba(2,3,8,.34)', vidro: 16 }));
  if (av) cs.push(cam('img', 'Avatar', 'logo', { grupo: g, src: av, x, y, w: 48, h: 48, raio: 24 })); cs.push(t);
  return { y2: y + 48, cs };
}
function etiqueta(A, x, yBase, al) {
  if (!A.c.etiqueta) return [];
  const g = uid(), t = texto('Etiqueta', 'etiqueta', { grupo: g, texto: A.c.etiqueta, w: 700, tam: 22, peso: 600, cor: PALETA.branco, lh: 1.3 }); t.w = Math.ceil(medirTexto(t).w) + 2;
  const w = t.w + 40, X = al === 'dir' ? x - w : x; t.x = X + 20; t.y = yBase - 46 + R((46 - t.h) / 2);
  return [cam('ret', 'Base da etiqueta', 'etiqueta', { grupo: g, x: X, y: yBase - 46, w, h: 46, raio: 23, cor: 'rgba(2,3,8,.5)', vidro: 14 }), t];
}
const setaPagina = (A) => A.seta ? [cam('icone', 'Seta da página', 'seta', { icone: 'seta', x: A.W - 76 - 52, y: A.H - 150 + 49, w: 52, h: 52, cor: A.corSeta || A.T.titulo, esp: 1.9 })] : [];
const SOMBRA_FOTO = { x: 0, y: 26, b: 60, cor: 'rgba(10,16,36,.26)' };
const deitado = (A) => A.W / A.H > 1.3;
const base = (A) => A.H - A.F.seg[2];
// itens por cima de um número grande ou da lista: usado em lista e número
function cartoes(A, x, y, w, hDisp) {
  const { T, c } = A, n = c.itens.length, gap = n > 4 ? 14 : 20, hMax = deitado(A) ? 190 : 214; let tam = n > 4 ? 28 : 33, alt, ts;
  const wt = () => w - 64 - 92;
  do { ts = c.itens.map((i) => texto('Item', 'item', { texto: i, w: wt(), tam, peso: 600, cor: T.cartaoTexto, lh: 1.3, ls: -0.01, forte: { peso: 800, cor: T.cartaoTexto }, destaque: { peso: 300, ital: true, cor: T.destaque } })); alt = Math.max(...ts.map((t) => t.h)) + 56; tam -= 1; } while (alt * n + gap * (n - 1) > hDisp && tam > 20);
  const h = R(prender((hDisp - gap * (n - 1)) / n, alt, Math.max(alt, hMax))); const out = [];
  ts.forEach((t, i) => {
    const g = uid(), Y = R(y + i * (h + gap));
    const num = texto('Ordem', 'ordem', { grupo: g, texto: String(i + 1).padStart(2, '0'), w: 80, tam: 38, peso: 300, cor: T.numero, lh: 1.2, ls: -0.03 });
    num.x = x + 32; num.y = R(Y + (h - num.h) / 2); t.x = x + 32 + 92; t.y = R(Y + (h - t.h) / 2); t.grupo = g;
    out.push(cam('ret', 'Cartão ' + (i + 1), 'cartao', { grupo: g, x, y: Y, w, h, raio: 26, cor: T.cartao, borda: { cor: T.cartaoBorda, l: 1.5 }, sombra: T.cartaoSombra, vidro: T.vidro }), num, t);
  });
  return { cs: out, h: n * h + gap * (n - 1) };
}

const M = {
  card(A) {
    const { T, F, W, H, f } = A, L = F.seg[3], cs = fundo(A), a = assinatura(A);
    if (deitado(A)) {
      const fw = R(W * 0.4), fx = W - F.seg[1] - fw + 20, w = fx - L - 80, p = encaixar(A, { w, titulo: 78, apoio: 32, numero: 130, item: 28 }, H - a.y2 - 60 - F.seg[2]);
      const Y = a.y2 + 40 + Math.max(0, (base(A) - a.y2 - 40 - p.h) / 2);
      const box = { x: fx, y: 70, w: fw, h: H - 140, raio: 44, sombra: SOMBRA_FOTO };
      return [...cs, cam('img', 'Foto', 'foto', enquadrar(f, box, { topo: box.h * 0.12, altRosto: box.h * 0.42 })), ...etiqueta(A, fx + 26, box.y + box.h - 26), ...a.cs, ...mover(p.camadas, L, Y)];
    }
    const y0 = a.y2 + 38, w = W - L - F.seg[1], disp = base(A) - y0, alto = H > 1600;
    const p = encaixar(A, { w, titulo: alto ? 76 : 70, apoio: alto ? 36 : 32, numero: alto ? 130 : 108 }, disp - 44 - Math.max(360, disp * 0.4));
    const fh = R(prender(disp - 44 - p.h, 320, alto ? 900 : 700)), box = { x: 60, y: y0, w: W - 120, h: fh, raio: 44, sombra: SOMBRA_FOTO };
    return [...cs, ...a.cs, cam('img', 'Foto', 'foto', enquadrar(f, box, { topo: fh * 0.1, altRosto: fh * 0.5, zMax: 1.3 })), ...etiqueta(A, 86, y0 + fh - 26), ...mover(p.camadas, L, Math.max(y0 + fh + 44, base(A) - p.h)), ...setaPagina(A)];
  },
  retrato(A) {
    const { T, F, W, H, f } = A; if (deitado(A)) return M.coluna(A);
    const L = F.seg[3], cs = fundo(A), claro = T.id === 'claro', w = W - L - F.seg[1], alto = H > 1600, a = assinatura(A, true);
    const p = encaixar(A, { w, titulo: alto ? 84 : 76, apoio: alto ? 36 : 33, numero: alto ? 150 : 120 }, H * (alto ? 0.42 : 0.46)), y = base(A) - p.h;
    // o rosto inteiro precisa caber entre o perfil e o começo do texto
    const topo = a.y2 + (alto ? 60 : 24), livre = y - 50 - topo;
    const foto = cam('img', 'Foto', 'foto', enquadrar(f, { x: 0, y: 0, w: W, h: claro ? R(Math.min(H, y + 190)) : H }, { topo, altRosto: Math.min(livre, H * 0.36), zMax: 1.35 }));
    if (claro) { foto.mascara = { b: 0.36 }; cs.push(foto); } else cs.push(foto,
      cam('ret', 'Escurecido da base', 'veu', { w: W, h: R(H - y + 300), y: R(y - 300), cor: { tipo: 'linear', ang: 180, paradas: [[0, `rgba(${T.veu},0)`], [0.3, `rgba(${T.veu},.52)`], [0.55, `rgba(${T.veu},.86)`], [1, `rgba(${T.veu},.96)`]] } }),
      cam('ret', 'Escurecido do topo', 'veu', { w: W, h: 260, cor: { tipo: 'linear', ang: 180, paradas: [[0, `rgba(${T.veu},.5)`], [1, `rgba(${T.veu},0)`]] } }));
    return [...cs, ...a.cs, ...mover(p.camadas, L, y), ...setaPagina(A)];
  },
  coluna(A) {
    const { T, F, W, H, f } = A, L = F.seg[3], cs = fundo(A), d = deitado(A), a = assinatura(A), alto = H > 1600;
    if (d) {
      const w = R(W * 0.43), p = encaixar(A, { w, titulo: 78, apoio: 32, numero: 130, item: 28 }, base(A) - a.y2 - 40), y = a.y2 + 30 + Math.max(0, (base(A) - a.y2 - 30 - p.h) / 2);
      const foto = cam('img', 'Foto', 'foto', { ...enquadrar(f, { x: R(W * 0.45), y: 0, w: R(W * 0.55), h: H }, { topo: H * 0.12, altRosto: H * 0.42, cx: 0.52 }), mascara: { e: 0.38 } });
      return [...cs, foto, ...a.cs, ...mover(p.camadas, L, y), ...etiqueta(A, W - F.seg[1], base(A), 'dir')];
    }
    // em pé: pessoa à direita no alto, texto em coluna que desce para a base
    const w = W - L - F.seg[1], p = encaixar(A, { w: Math.min(w, 800), titulo: alto ? 84 : 76, apoio: alto ? 35 : 32, numero: 130 }, (base(A) - a.y2) * 0.56), y = base(A) - p.h, hf = R(Math.min(H, y + 210));
    const foto = cam('img', 'Foto', 'foto', { ...enquadrar(f, { x: R(W * 0.2), y: 0, w: R(W * 0.8), h: hf }, { topo: a.y2 + 10, altRosto: Math.min(y - a.y2 - 70, H * 0.3), cx: 0.6, zMax: 1.35 }), mascara: { e: 0.34, b: 0.4 } });
    return [...cs, foto, ...a.cs, ...mover(p.camadas, L, y), ...setaPagina(A)];
  },
  lista(A) {
    const { F, W, H, c } = A, L = F.seg[3], cs = fundo(A), a = assinatura(A), alto = H > 1600;
    if (!c.itens || !c.itens.length) return M.numero(A);
    if (deitado(A)) {
      const w = R(W * 0.42), p = encaixar(A, { w, titulo: 78, apoio: 32, numero: 120, sem: ['itens'] }, base(A) - a.y2 - 40), xx = L + w + 90, wc = W - F.seg[1] - xx, k = cartoes(A, xx, 0, wc, H - 200);
      return [...cs, ...a.cs, ...mover(p.camadas, L, a.y2 + 30 + Math.max(0, (base(A) - a.y2 - 30 - p.h) / 2)), ...mover(k.cs, 0, (H - k.h) / 2)];
    }
    const w = W - L - F.seg[1], y0 = a.y2 + (alto ? 90 : 62), cta = c.cta ? bCta(A.T, c.cta, 28, 'esq') : null, pe = A.seta && !cta ? 90 : cta ? cta.h + 44 : 0, disp = base(A) - y0 - pe;
    const p = encaixar(A, { w, titulo: alto ? 84 : 74, apoio: alto ? 36 : 33, numero: 120, sem: ['itens', 'cta'] }, disp * 0.5), k = cartoes(A, L, 0, w, disp - p.h - 48), folga = Math.max(0, disp - p.h - 48 - k.h);
    mover(p.camadas, L, y0 + folga * 0.35); mover(k.cs, 0, y0 + folga * 0.35 + p.h + 48);
    if (cta) { while (cta.w > w && cta.tam > 18) { cta.tam--; cta.w = medirBotao(cta).w; } cta.x = L; cta.y = base(A) - cta.h; }
    return [...cs, ...a.cs, ...p.camadas, ...k.cs, ...(cta ? [cta] : []), ...setaPagina(A)];
  },
  numero(A) {
    const { F, W, H, c, f } = A, L = F.seg[3], cs = fundo(A), a = assinatura(A), alto = H > 1600, d = deitado(A), w = d ? R(W * 0.62) : W - L - F.seg[1];
    if (d && f && f.tipo !== 'tela') return M.coluna(A);
    if (d) {
      // deitado: o número segura a metade direita, para não sobrar campo vazio
      const wl = R(W * 0.42), q = encaixar(A, { w: wl, titulo: 78, apoio: 32, item: 28, sem: ['numero'] }, base(A) - a.y2 - 40), xx = L + wl + 70, wn = W - F.seg[1] - xx; let tam = 340, n;
      do { tam -= 8; n = texto('Número', 'numero', { texto: c.numero || '', w: wn, tam, peso: 300, ital: true, cor: A.T.numero, lh: 1.02, ls: -0.045, al: 'centro', equilibrar: false }); } while ((medirTexto(n).linhas.length > 1 || medirTexto(n).w > wn) && tam > 60);
      n.x = xx; n.y = R((H - n.h) / 2);
      return [...cs, ...a.cs, ...mover(q.camadas, L, a.y2 + 30 + Math.max(0, (base(A) - a.y2 - 30 - q.h) / 2)), ...(c.numero ? [n] : [])];
    }
    const p = encaixar(A, { w, titulo: d ? 74 : alto ? 88 : 78, apoio: alto ? 38 : 36, numero: d ? 230 : alto ? 300 : 260, item: 31 }, base(A) - a.y2 - 70);
    return [...cs, ...a.cs, ...mover(p.camadas, L, a.y2 + 50 + Math.max(0, (base(A) - a.y2 - 50 - p.h) * 0.46)), ...setaPagina(A)];
  },
  recorte(A) {
    const { T, F, W, H, c, f } = A; if (!f || f.tipo !== 'recorte') return M.coluna(A);
    const L = F.seg[3], cs = fundo(A), a = assinatura(A), d = deitado(A), alto = H > 1600, [tp, qx, cx] = f.rosto || [0.06, 0.34, 0.5]; // recorte enviado sem rosto marcado: cabeça no alto, ao centro
    // recorte que já vem cortado num lado encosta esse lado na borda direita, espelhando se preciso
    const heroi = (cxA, topoA, rostoA) => { const esp = f.corta === 'e', cxR = esp ? 1 - cx : cx; let s = rostoA / ((qx - tp) * f.h); s = Math.max(s, (H - topoA + 10) / ((1 - tp) * f.h)); const iw = f.w * s, ih = f.h * s; return cam('img', 'Pessoa recortada', 'foto', { src: f.src, foto: f.id, pessoa: f.nome, rosto: f.rosto, espelhar: esp || undefined, ajuste: 'cobrir', x: R(f.corta ? Math.max(W - iw, cxA - cxR * iw) : cxA - cxR * iw), y: R(topoA - tp * ih), w: R(iw), h: R(ih) }); };
    const dado = c.numero || (c.itens || [])[0], B = { ...A, c: { ...c, numero: '', itens: c.numero ? c.itens : (c.itens || []).slice(1) } };
    const cartaoDado = (x, y, wMax) => {
      if (!dado) return []; const g = uid();
      const t = texto('Dado', 'numero', c.numero ? { grupo: g, texto: dado, w: wMax - 60, tam: 64, peso: 300, ital: true, cor: T.numero, lh: 1.1, ls: -0.04 } : { grupo: g, texto: dado, w: wMax - 60, tam: 29, peso: 600, cor: T.cartaoTexto, lh: 1.3 });
      t.w = Math.ceil(medirTexto(t).w) + 4; const w = t.w + 60; t.x = x - w + 30; t.y = y + 26;
      return [cam('ret', 'Cartão do dado', 'cartao', { grupo: g, x: x - w, y, w, h: t.h + 52, raio: 26, cor: T.id === 'claro' ? 'rgba(255,255,255,.78)' : 'rgba(2,3,8,.46)', borda: { cor: T.cartaoBorda, l: 1.5 }, sombra: T.cartaoSombra, vidro: 22 }), t];
    };
    if (d) {
      const w = R(W * 0.46), p = encaixar(B, { w, titulo: 78, apoio: 32, item: 28 }, base(A) - a.y2 - 40);
      return [...cs, heroi(W * 0.73, 60, H * 0.36), ...a.cs, ...mover(p.camadas, L, a.y2 + 30 + Math.max(0, (base(A) - a.y2 - 30 - p.h) / 2)), ...cartaoDado(W - F.seg[1], R(H * 0.66), 430), ...etiqueta(A, W - F.seg[1], base(A) + 20, 'dir')];
    }
    const w = W - L - F.seg[1], p = encaixar({ ...B, c: { ...B.c, cta: '' } }, { w, titulo: alto ? 82 : 72, apoio: alto ? 35 : 31 }, (base(A) - a.y2) * 0.46), y0 = a.y2 + (alto ? 60 : 46), topo = y0 + p.h + 34;
    const cta = c.cta ? bCta(T, c.cta, 28, 'esq') : null; if (cta) { cta.x = L; cta.y = base(A) - cta.h; }
    return [...cs, heroi(W * 0.66, topo, Math.min(H * 0.24, (H - topo) * 0.42)), ...(T.id === 'claro' ? [] : [cam('ret', 'Base escurecida', 'veu', { y: H - 330, w: W, h: 330, cor: { tipo: 'linear', ang: 180, paradas: [[0, `rgba(${T.veu},0)`], [1, `rgba(${T.veu},.92)`]] } })]), ...a.cs, ...mover(p.camadas, L, y0), ...cartaoDado(L + 460, R(base(A) - (cta ? cta.h + 36 : 0) - 150), 460), ...(cta ? [cta] : []), ...setaPagina(A)];
  },
  tela(A) {
    const { T, F, W, H, c, f } = A, L = F.seg[3], cs = fundo(A), a = assinatura(A), d = deitado(A), alto = H > 1600; if (!f) return M.lista(A);
    const ehFoto = f.tipo !== 'tela', prop = f.w / f.h;
    const por = (x, y, w, h) => { let iw = Math.min(w, h * prop), ih = iw / prop; if (ehFoto) { iw = w; ih = h; } const r = { src: f.src, foto: f.id, ajuste: 'cobrir', x: R(x + (w - iw) / 2), y: R(y + (h - ih) / 2), w: R(iw), h: R(ih) }; return cam('img', 'Tela da plataforma', 'tela', ehFoto ? { ...r, raio: 36, sombra: SOMBRA_FOTO } : { ...r, sombra: { x: 0, y: 24, b: 50, cor: T.id === 'claro' ? 'rgba(10,20,50,.22)' : 'rgba(0,0,0,.5)' } }); };
    if (d) {
      const w = R(W * 0.45), p = encaixar(A, { w, titulo: 78, apoio: 32, numero: 120, item: 28 }, base(A) - a.y2 - 40);
      return [...cs, por(L + w + 70, 60, W - F.seg[1] - L - w - 70, H - 120), ...a.cs, ...mover(p.camadas, L, a.y2 + 30 + Math.max(0, (base(A) - a.y2 - 30 - p.h) / 2))];
    }
    if (alto || H <= W * 1.1) { // em pé e quadrado, o CTA sobe para junto do texto e o aparelho ocupa a largura toda, sangrando pela base
      const p = encaixar(A, { w: W - L - F.seg[1], titulo: alto ? 84 : 66, apoio: alto ? 36 : 30, numero: 120, item: 30 }, (H - F.seg[2] - a.y2) * 0.5), y0 = a.y2 + (alto ? 60 : 36), yt = y0 + p.h + (alto ? 64 : 44), iw = Math.min(W - 90, (H - yt + 420) * prop), ih = iw / prop, t = por((W - iw) / 2, yt, iw, ehFoto ? H - yt - 70 : ih);
      if (!ehFoto && yt + ih < H - 120) t.y = R(yt + (H - F.seg[2] * 0.5 - yt - ih) / 2);
      return [...cs, t, ...a.cs, ...mover(p.camadas, L, y0), ...setaPagina(A)];
    }
    const w = W - L - F.seg[1], y0 = a.y2 + (alto ? 70 : 44), cta = c.cta ? bCta(T, c.cta, 28, 'centro') : null; if (cta) { while (cta.w > w && cta.tam > 18) { cta.tam--; cta.w = medirBotao(cta).w; } cta.al = 'esq'; cta.x = L; cta.y = base(A) - cta.h; }
    const disp = base(A) - y0 - (cta ? cta.h + 36 : 0), p = encaixar({ ...A, c: { ...c, cta: '' } }, { w, titulo: alto ? 80 : 68, apoio: alto ? 35 : 31, numero: 110 }, disp * 0.48), yt = y0 + p.h + 36;
    return [...cs, ...a.cs, ...mover(p.camadas, L, y0), por(L - 20, yt, w + 40, base(A) - (cta ? cta.h + 36 : 0) - yt), ...(cta ? [cta] : []), ...setaPagina(A)];
  },
  fecho(A) {
    const { F, W, H, c, f } = A, E = { ...temaDoc(A.T.campanha ? 'blackbook' : 'escuro') }, w = Math.min(W - 200, 900), cs = [cam('ret', 'Cor de fundo', 'fundo', { w: W, h: H, cor: PALETA.preto, trava: true })];
    if (f) cs.push(cam('img', 'Foto do time', 'foto', { ...enquadrar(f, { x: 0, y: 0, w: W, h: H }, { topo: H * 0.14 }), rosto: undefined, filtros: { brilho: 78, contraste: 100, saturacao: 92, matiz: 0, temp: 0, pb: 0, desfoque: 7 } }));
    cs.push(cam('ret', 'Vinheta marinho', 'veu', { w: W, h: H, cor: { tipo: 'radial', cx: 0.5, cy: 0.5, r: 0.75, paradas: [[0, 'rgba(4,10,30,.5)'], [0.6, 'rgba(3,7,22,.74)'], [1, 'rgba(2,3,8,.95)']] } }));
    const B = { ...A, T: { ...E, titulo: PALETA.branco, destaque: A.T.campanha ? E.destaque : PALETA.azulClaro }, c: { ...c, rotulo: '' } };
    const p = encaixar(B, { w, titulo: 70, apoio: 32, numero: 120, cta: 30, al: 'centro', sem: ['itens'] }, H - F.seg[0] - F.seg[2] - 130), lh = 49, tot = p.h + lh + 46, y = F.seg[0] + (H - F.seg[0] - F.seg[2] - tot) / 2;
    for (const l of p.camadas) if (l.tipo === 'botao') l.seta = false, l.w = medirBotao(l).w, l.x = R((w - l.w) / 2);
    const lg = logo('clara');
    return [...cs, ...(lg ? [cam('img', 'Logo', 'logo', { src: lg, ajuste: 'conter', x: R((W - 210) / 2), y: R(y), w: 210, h: lh })] : []), ...mover(p.camadas, (W - w) / 2, y + lh + 46)];
  },
};

export function montar({ layout, formatoId, w, h, tema, campos, foto, seta, kt }) {
  const F0 = formato(formatoId), F = w && h && (w !== F0.w || h !== F0.h) ? { ...F0, w, h } : F0;
  const c = { ...campos, itens: (campos.itens || []).filter(Boolean), titulo: campos.destacar === false || campos.numero ? campos.titulo : destacarFinal(campos.titulo) };
  const A = { F, W: F.w, H: F.h, T: temaDoc(tema), c, f: foto, seta, kt };
  let L = layout; if (!M[L]) L = 'card';
  if (!foto && ['card', 'retrato', 'coluna', 'recorte', 'tela'].includes(L)) L = c.itens.length ? 'lista' : 'numero';
  return M[L](A);
}
export const fundoTema = (tema, W, H) => fundo({ T: temaDoc(tema), W, H });
