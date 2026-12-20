// Motor de desenho: o mesmo código pinta a miniatura, a tela do editor e o arquivo exportado. O que se vê é o que sai.

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
export const prender = (v, a, b) => Math.max(a, Math.min(b, v));
export const clonar = (o) => JSON.parse(JSON.stringify(o));

// ---------- recursos
const imgs = new Map();
export function carregarImagem(src) {
  if (!src) return Promise.resolve(null);
  let r = imgs.get(src);
  if (!r) {
    r = { img: new Image(), ok: false };
    r.p = new Promise((res) => {
      r.img.onload = () => { r.ok = true; res(r.img); };
      r.img.onerror = () => { r.erro = true; res(null); };
    });
    r.img.src = src; imgs.set(src, r);
  }
  return r.p;
}
export const imagemPronta = (src) => { const r = imgs.get(src); return r && r.ok ? r.img : null; };

const fontesPedidas = new Map();
export function carregarFonte(nome) {
  if (!nome) return Promise.resolve();
  if (!fontesPedidas.has(nome)) {
    const q = (e) => document.fonts.load(`${e} 40px "${nome}"`, 'Aação').catch(() => {});
    fontesPedidas.set(nome, Promise.all([q('800'), q('300'), q('400'), q('italic 300'), q('italic 700')]).then(() => { cacheTexto.clear(); }));
  }
  return fontesPedidas.get(nome);
}
export async function prepararPaginas(paginas) {
  const s = new Set(), f = new Set(['Manrope']);
  for (const p of paginas) for (const c of p.camadas) {
    if (c.src) s.add(c.src);
    if (c.fonte) f.add(c.fonte);
    if (c.destaque && c.destaque.fonte) f.add(c.destaque.fonte);
  }
  await Promise.all([...[...s].map(carregarImagem), ...[...f].map(carregarFonte)]);
}

// ---------- texto
const tela0 = document.createElement('canvas').getContext('2d');
const cacheTexto = new Map();

function trechos(txt) {
  // *destaque* e **forte**; quebra de linha vira linha nova
  const out = []; let modo = 'n', i = 0, ac = '';
  const sai = () => { if (ac) out.push({ t: ac, m: modo }); ac = ''; };
  while (i < txt.length) {
    if (txt[i] === '*') {
      if (txt[i + 1] === '*') { sai(); modo = modo === 'f' ? 'n' : 'f'; i += 2; continue; }
      sai(); modo = modo === 'd' ? 'n' : 'd'; i++; continue;
    }
    ac += txt[i++];
  }
  sai(); return out;
}
export const semMarca = (t) => String(t || '').replace(/\*/g, '');

function estilo(c, m) {
  const b = { fonte: c.fonte || 'Manrope', peso: c.peso || 400, ital: !!c.ital, cor: c.cor, ls: c.ls || 0, tam: c.tam };
  const e = m === 'd' ? c.destaque : m === 'f' ? c.forte : null;
  return e ? { ...b, ...e, tam: c.tam * (e.escala || 1) } : b;
}
function aplicar(ctx, e) {
  ctx.font = `${e.ital ? 'italic ' : ''}${e.peso} ${e.tam}px "${e.fonte}", Manrope, sans-serif`;
  ctx.letterSpacing = (e.ls * e.tam).toFixed(2) + 'px';
}
function palavras(c) {
  const alta = c.caixa === 'alta'; const linhas = [[]]; let atual = null;
  const fecha = () => { if (atual) { linhas[linhas.length - 1].push(atual); atual = null; } };
  for (const tr of trechos(String(c.texto ?? ''))) {
    const e = estilo(c, tr.m); aplicar(tela0, e);
    for (const ped of (alta ? tr.t.toUpperCase() : tr.t).split(/(\n| +)/)) {
      if (!ped) continue;
      if (ped === '\n') { fecha(); linhas.push([]); continue; }
      if (ped[0] === ' ') { fecha(); continue; }
      const w = tela0.measureText(ped).width;
      if (!atual) atual = { w: 0, seg: [] };
      atual.seg.push({ t: ped, e, w }); atual.w += w;
    }
  }
  fecha(); return linhas;
}
function quebrar(pars, esp, larg) {
  const out = [];
  for (const par of pars) {
    let l = { p: [], w: 0 };
    for (const p of par) {
      const n = l.p.length ? l.w + esp + p.w : p.w;
      if (l.p.length && n > larg + 0.5) {
        // "e", "o", "de" não ficam pendurados no fim da linha: descem junto com a palavra que abrem
        const u = l.p[l.p.length - 1], solta = l.p.length > 2 && /^[a-zà-ú]{1,2}$/i.test(u.seg.map((s) => s.t).join('')) && u.w + esp + p.w <= larg + 0.5;
        if (solta) { l.p.pop(); l.w -= esp + u.w; }
        out.push(l); l = solta ? { p: [u, p], w: u.w + esp + p.w } : { p: [p], w: p.w };
      } else { l.p.push(p); l.w = n; }
    }
    out.push(l);
  }
  return out;
}
export function medirTexto(c) {
  const k = JSON.stringify([c.texto, c.fonte, c.peso, c.ital, c.tam, c.ls, c.lh, c.w, c.caixa, c.destaque, c.forte, c.cor, c.equilibrar]);
  const g = cacheTexto.get(k); if (g) return g;
  const pars = palavras(c);
  aplicar(tela0, estilo(c, 'n')); const esp = tela0.measureText(' ').width;
  let linhas = quebrar(pars, esp, c.w);
  if (c.equilibrar !== false && linhas.length > pars.length) {
    // linhas de comprimento parecido: menor largura que ainda dá o mesmo número de linhas. Acaba com palavra órfã.
    let a = c.w * 0.45, b = c.w; const n = linhas.length;
    for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (quebrar(pars, esp, m).length <= n) b = m; else a = m; }
    const q = quebrar(pars, esp, b); if (Math.max(...q.map((l) => l.w)) <= c.w + 0.5) linhas = q;
  }
  const alt = c.tam * (c.lh || 1.2);
  const r = { linhas, esp, alt, h: alt * linhas.length, w: Math.max(0, ...linhas.map((l) => l.w)) };
  if (cacheTexto.size > 800) cacheTexto.clear();
  cacheTexto.set(k, r); return r;
}
export function medirBotao(c) {
  aplicar(tela0, { fonte: c.fonte || 'Manrope', peso: c.peso || 800, tam: c.tam, ls: c.ls || 0 });
  const t = c.caixa === 'alta' ? c.texto.toUpperCase() : c.texto;
  const tw = tela0.measureText(t).width;
  return { tw, w: Math.ceil(tw + (c.px ?? c.tam * 1.36) * 2 + (c.seta ? c.tam * 1.5 : 0)) };
}

// ---------- ícones (grade 24)
export const ICONES = {
  check: 'M5 12.5l4.5 4.5L19 7.5', mais: 'M12 5v14M5 12h14', seta: 'M4 12h16M13.5 5.5L20 12l-6.5 6.5', fechar: 'M6 6l12 12M18 6L6 18',
  estrela: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z', livro: 'M4 5.5c3-1 5.500-.8 8 .8 2.500-1.600 5-1.800 8-.8v13c-3-1-5.500-.8-8 .8-2.500-1.600-5-1.800-8-.8zM12 6.300v13',
  grafico: 'M4 20h16M7 16v-5M12 16V6M17 16v-8', cartao: 'M3 7.500A1.500 1.500 0 014.500 6h15A1.500 1.500 0 0121 7.500v9a1.500 1.500 0 01-1.500 1.500h-15A1.500 1.500 0 013 16.500zM3 10.200h18M6.500 14.800h4',
  usuario: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.500 20.500c.8-4 3.800-6 7.500-6s6.700 2 7.500 6', usuarios: 'M9 11.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2.500 19.500c.6-3.600 3.200-5.400 6.500-5.400s5.900 1.800 6.500 5.400M16 4.800a3.400 3.400 0 010 6.500M18 14.600c2 .7 3.200 2.300 3.600 4.900',
  relogio: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5.300l3.500 2', calendario: 'M4 6.500h16v13.500H4zM4 10.500h16M8 3.500v5M16 3.500v5', escudo: 'M12 3l7.500 2.800v5.700c0 4.600-3 7.800-7.500 9.500-4.500-1.700-7.500-4.900-7.500-9.500V5.800zM8.700 12l2.400 2.400 4.300-4.600',
  celular: 'M7 3h10v18H7zM10.800 18h2.400', pausa: 'M9 5.500v13M15 5.500v13', som: 'M5 9.500h3.500L13 5.500v13l-4.500-4H5zM16 9a4.500 4.500 0 010 6M18.500 6.500a8 8 0 010 11', clipe: 'M19 11.500l-7.500 7.500a4.500 4.500 0 01-6.400-6.400l8-8a3 3 0 014.300 4.300l-8 8a1.500 1.500 0 01-2.100-2.100l7-7', lapis: 'M14.500 4.500l5 5L9 20H4v-5z', lista: 'M4 6.500h.01M8 6.500h12M4 12h.01M8 12h12M4 17.500h.01M8 17.500h12', play: 'M8 5.500l10.500 6.500L8 18.500z', mensagem: 'M4 5.500h16v10.800H10.500L6 20v-3.700H4z', alvo: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8z',
  raio: 'M13 3L5.500 13.500H11L10 21l8-11h-5.500z', lupa: 'M10.500 17a6.500 6.500 0 100-13 6.500 6.500 0 000 13zM15.300 15.300L20.500 20.500', cadeado: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3', casa: 'M4 11.500L12 4.500l8 7M6.500 10v9.500h11V10',
};
const caminhos = {};
const caminho = (n) => caminhos[n] || (caminhos[n] = new Path2D(ICONES[n] || ICONES.check));

// ---------- pintura das camadas
function arred(ctx, x, y, w, h, r) {
  ctx.beginPath(); r = prender(r || 0, 0, Math.min(Math.abs(w), Math.abs(h)) / 2); ctx.roundRect(x, y, w, h, r);
}
export function preencher(ctx, p, w, h) {
  if (!p) return 'transparent';
  if (typeof p === 'string') return p;
  let g;
  if (p.tipo === 'radial') g = ctx.createRadialGradient(w * (p.cx ?? 0.5), h * (p.cy ?? 0.5), 0, w * (p.cx ?? 0.5), h * (p.cy ?? 0.5), Math.max(w, h) * (p.r ?? 0.7));
  else {
    const a = ((p.ang ?? 180) - 90) * Math.PI / 180, L = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
    const dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2;
    g = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
  }
  for (const [o, c] of p.paradas) g.addColorStop(prender(o, 0, 1), c);
  return g;
}
export const FILTROS0 = { brilho: 100, contraste: 100, saturacao: 100, matiz: 0, temp: 0, pb: 0, desfoque: 0 };
const textoFiltro = (f, s) => {
  if (!f) return 'none';
  const a = [];
  if ((f.brilho ?? 100) !== 100) a.push(`brightness(${f.brilho}%)`);
  if ((f.contraste ?? 100) !== 100) a.push(`contrast(${f.contraste}%)`);
  if ((f.saturacao ?? 100) !== 100) a.push(`saturate(${f.saturacao}%)`);
  if (f.matiz) a.push(`hue-rotate(${f.matiz}deg)`);
  if (f.pb) a.push(`grayscale(${f.pb}%)`);
  if (f.desfoque) a.push(`blur(${f.desfoque * s}px)`);
  return a.length ? a.join(' ') : 'none';
};
// onde a imagem cai dentro da caixa da camada
export function caixaImagem(c, iw, ih) {
  const z = c.zoom || 1;
  if (c.ajuste === 'esticar') return { x: 0, y: 0, w: c.w, h: c.h };
  const s = (c.ajuste === 'conter' ? Math.min(c.w / iw, c.h / ih) : Math.max(c.w / iw, c.h / ih)) * z;
  const w = iw * s, h = ih * s;
  return { x: (c.w - w) * (c.fx ?? 0.5), y: (c.h - h) * (c.fy ?? 0.5), w, h };
}
function conteudo(ctx, c, esc) {
  const { w, h } = c;
  if (c.tipo === 'ret' || c.tipo === 'elipse') {
    if (c.tipo === 'elipse') { ctx.beginPath(); ctx.ellipse(w / 2, h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, 7); } else arred(ctx, 0, 0, w, h, c.raio);
    if (c.cor) { ctx.fillStyle = preencher(ctx, c.cor, w, h); ctx.fill(); }
    if (c.borda && c.borda.l) { ctx.shadowColor = 'transparent'; ctx.lineWidth = c.borda.l; ctx.strokeStyle = c.borda.cor; ctx.stroke(); }
  } else if (c.tipo === 'linha') {
    ctx.strokeStyle = c.cor; ctx.lineWidth = c.esp || 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
  } else if (c.tipo === 'img') {
    const im = imagemPronta(c.src);
    ctx.save();
    if (c.raio || c.ajuste !== 'conter') { arred(ctx, 0, 0, w, h, c.raio); ctx.clip(); }
    if (!im) { ctx.fillStyle = 'rgba(128,128,128,.25)'; ctx.fillRect(0, 0, w, h); } else {
      const b = caixaImagem(c, im.naturalWidth, im.naturalHeight); const d = (c.filtros && c.filtros.desfoque) || 0;
      if (c.espelhar) { ctx.translate(w, 0); ctx.scale(-1, 1); }
      ctx.filter = textoFiltro(c.filtros, esc); ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(im, b.x - d * 2, b.y - d * 2, b.w + d * 4, b.h + d * 4); ctx.filter = 'none';
      const t = c.filtros && c.filtros.temp;
      if (t) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = t > 0 ? `rgba(255,150,40,${t / 320})` : `rgba(40,110,255,${-t / 320})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; }
    }
    ctx.restore();
    if (c.borda && c.borda.l) { arred(ctx, 0, 0, w, h, c.raio); ctx.lineWidth = c.borda.l; ctx.strokeStyle = c.borda.cor; ctx.stroke(); }
  } else if (c.tipo === 'texto') {
    const m = medirTexto(c); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    m.linhas.forEach((l, i) => {
      let x = c.al === 'centro' ? (w - l.w) / 2 : c.al === 'dir' ? w - l.w : 0;
      const y = m.alt * i + m.alt / 2 + c.tam * 0.35;
      l.p.forEach((p, j) => {
        if (j) x += m.esp;
        for (const s of p.seg) { aplicar(ctx, s.e); ctx.fillStyle = s.e.cor || c.cor; ctx.fillText(s.t, x, y); x += s.w; }
      });
    });
    ctx.letterSpacing = '0px';
  } else if (c.tipo === 'botao') {
    arred(ctx, 0, 0, w, h, c.raio ?? h / 2); ctx.fillStyle = preencher(ctx, c.fundo, w, h); ctx.fill(); ctx.shadowColor = 'transparent';
    if (c.borda && c.borda.l) { ctx.lineWidth = c.borda.l; ctx.strokeStyle = c.borda.cor; ctx.stroke(); }
    const m = medirBotao(c), e = { fonte: c.fonte || 'Manrope', peso: c.peso || 800, tam: c.tam, ls: c.ls || 0 };
    const tot = m.tw + (c.seta ? c.tam * 1.5 : 0); let x = (w - tot) / 2;
    aplicar(ctx, e); ctx.fillStyle = c.cor; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillText(c.caixa === 'alta' ? c.texto.toUpperCase() : c.texto, x, h / 2 + c.tam * 0.35); ctx.letterSpacing = '0px';
    if (c.seta) { x += m.tw + c.tam * 0.45; const s = c.tam * 1.05 / 24; ctx.save(); ctx.translate(x, h / 2 - 12 * s); ctx.scale(s, s); ctx.strokeStyle = c.cor; ctx.lineWidth = 2.3; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(caminho('seta')); ctx.restore(); }
  } else if (c.tipo === 'icone') {
    ctx.save(); ctx.scale(w / 24, h / 24); ctx.strokeStyle = c.cor; ctx.lineWidth = c.esp || 1.8; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(caminho(c.icone)); ctx.restore();
  } else if (c.tipo === 'pintura') tracos(ctx, c.tracos || [], w, h);
}
// pontos em fração da camada; tamanho em px da peça
function tracos(ctx, ts, w, h) {
  ctx.lineCap = ctx.lineJoin = 'round';
  const linha = (p) => { ctx.beginPath(); ctx.moveTo(p[0] * w, p[1] * h); for (let i = 2; i < p.length - 2; i += 2) ctx.quadraticCurveTo(p[i] * w, p[i + 1] * h, (p[i] + p[i + 2]) / 2 * w, (p[i + 1] + p[i + 3]) / 2 * h); ctx.lineTo(p[p.length - 2] * w, p[p.length - 1] * h); };
  for (const t of ts) {
    const p = t.pts, e = ctx._esc || 1;
    // pincel de luz: halo largo e desfocado, depois o miolo claro; a camada entra em "Divisão" e só clareia
    if (t.luz) {
      const ponto = p.length === 2, passa = (larg, blur, cor, a) => { ctx.filter = `blur(${(blur * e).toFixed(1)}px)`; ctx.globalAlpha = a * (t.op ?? 1); ctx.strokeStyle = ctx.fillStyle = cor; ctx.lineWidth = larg; if (ponto) { ctx.beginPath(); ctx.arc(p[0] * w, p[1] * h, larg / 2, 0, 7); ctx.fill(); } else { linha(p); ctx.stroke(); } };
      passa(t.tam * 2.4, t.tam * 1.1, t.cor || '#7fa6ff', 0.55); passa(t.tam, t.tam * 0.45, t.cor || '#7fa6ff', 0.8); passa(Math.max(1, t.tam * 0.28), t.tam * 0.12, '#ffffff', 0.9 * (t.miolo ?? 1));
      continue;
    }
    ctx.strokeStyle = ctx.fillStyle = t.cor || '#000'; ctx.lineWidth = t.tam; ctx.globalAlpha = t.op ?? 1;
    ctx.filter = t.suave ? `blur(${(t.tam * t.suave * 0.5 * e).toFixed(1)}px)` : 'none';
    if (p.length === 2) { ctx.beginPath(); ctx.arc(p[0] * w, p[1] * h, t.tam / 2, 0, 7); ctx.fill(); continue; }
    linha(p); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.filter = 'none';
}
const oficina = [];
function telaAux(w, h) {
  const c = oficina.pop() || document.createElement('canvas');
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else c.getContext('2d').clearRect(0, 0, w, h);
  return c;
}
function posicionar(ctx, c, esc) {
  ctx.setTransform(esc, 0, 0, esc, 0, 0); ctx.translate(c.x + c.w / 2, c.y + c.h / 2); if (c.rot) ctx.rotate(c.rot * Math.PI / 180); ctx.translate(-c.w / 2, -c.h / 2);
}
function sombrear(ctx, s, esc) { if (s) { ctx.shadowColor = s.cor; ctx.shadowBlur = s.b * esc; ctx.shadowOffsetX = s.x * esc; ctx.shadowOffsetY = s.y * esc; } }

// granulado: pontos claros e escuros sorteados uma vez só, para a miniatura e o arquivo saírem iguais
let ruido = null;
function granular(ctx, g, esc, modo) {
  if (!ruido) { ruido = document.createElement('canvas'); ruido.width = ruido.height = 320; const x = ruido.getContext('2d'), d = x.createImageData(320, 320); let s = 20261; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < d.data.length; k += 4) { const v = r() + r() + r() - 1.5, c = v > 0 ? 255 : 0; d.data[k] = d.data[k + 1] = d.data[k + 2] = c; d.data[k + 3] = Math.min(255, Math.abs(v) * 190); } x.putImageData(d, 0, 0); }
  const k = esc * (g.t || 1.6), p = ctx.createPattern(ruido, 'repeat'); p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = modo; ctx.globalAlpha = Math.min(1, g.f / 100) * 0.55; ctx.fillStyle = p; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
}
export function desenharCamada(ctx, c, esc) {
  if (c.vis === false || (c.op ?? 1) <= 0) return;
  const m = c.mascara, temMasc = m && (m.e || m.d || m.t || m.b), temApag = c.apagado && c.apagado.length;
  // sombra de foto ou cartão translúcido pede passagem própria, senão a sombra vaza por dentro
  const separado = (c.grao && c.grao.f) || temMasc || temApag || c.desfoque || (c.sombra && c.tipo !== 'botao' && c.tipo !== 'texto') || (c.filtros && c.filtros.temp);
  ctx.save(); ctx.globalAlpha = c.op ?? 1; if (c.mistura) ctx.globalCompositeOperation = c.mistura;
  if (c.vidro) {
    ctx.save(); posicionar(ctx, c, esc); if (c.tipo === 'elipse') { ctx.beginPath(); ctx.ellipse(c.w / 2, c.h / 2, c.w / 2, c.h / 2, 0, 0, 7); } else arred(ctx, 0, 0, c.w, c.h, c.raio); ctx.clip();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = `blur(${c.vidro * esc}px)`; ctx.drawImage(ctx.canvas, 0, 0); ctx.restore();
  }
  if (!separado) { posicionar(ctx, c, esc); sombrear(ctx, c.sombra, esc); conteudo(ctx, c, esc); ctx.restore(); return; }
  const W = ctx.canvas.width, H = ctx.canvas.height, t = telaAux(W, H), x = t.getContext('2d'); x._esc = esc;
  x.save(); posicionar(x, c, esc); conteudo(x, c, esc); x.restore(); if (c.grao && c.grao.f) granular(x, c.grao, esc, 'source-atop');
  if (temMasc) {
    x.save(); posicionar(x, c, esc); x.globalCompositeOperation = 'destination-in';
    const faixa = (ang, f) => { if (!f) return; x.fillStyle = preencher(x, { ang, paradas: [[0, 'rgba(0,0,0,0)'], [f * 0.5, 'rgba(0,0,0,.45)'], [f, '#000'], [1, '#000']] }, c.w, c.h); x.fillRect(-1, -1, c.w + 2, c.h + 2); };
    faixa(90, m.e); faixa(270, m.d); faixa(180, m.t); faixa(0, m.b); x.restore();
  }
  if (temApag) { x.save(); posicionar(x, c, esc); x.globalCompositeOperation = 'destination-out'; tracos(x, c.apagado, c.w, c.h); x.restore(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (c.desfoque) ctx.filter = `blur(${c.desfoque * esc}px)`;
  if (c.sombra) {
    const translucido = c.tipo === 'ret' && typeof c.cor === 'string' && /rgba/.test(c.cor);
    if (translucido) {
      ctx.save(); posicionar(ctx, c, esc); ctx.beginPath(); ctx.rect(-4000, -4000, 9000, 9000); ctx.roundRect(0, 0, c.w, c.h, Math.min(c.raio || 0, c.h / 2)); ctx.clip('evenodd');
      arred(ctx, 0, 0, c.w, c.h, c.raio); sombrear(ctx, c.sombra, esc); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else sombrear(ctx, c.sombra, esc);
  }
  ctx.drawImage(t, 0, 0); ctx.restore(); if (oficina.length < 4) oficina.push(t);
}
export function desenharPagina(ctx, pag, esc = 1, pular) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const c of pag.camadas) if (c.id !== pular) desenharCamada(ctx, c, esc);
  if (pag.grao && pag.grao.f) granular(ctx, pag.grao, esc, 'source-atop');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
export async function telaDaPagina(peca, i, esc = 1, fundo) {
  const pag = peca.paginas[i]; await prepararPaginas([pag]);
  const c = document.createElement('canvas'); c.width = Math.round(peca.w * esc); c.height = Math.round(peca.h * esc);
  const x = c.getContext('2d', { willReadFrequently: esc < 0.5 }); desenharPagina(x, pag, esc);
  if (fundo) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = fundo; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; }
  return c;
}

// ---------- geometria para o editor
export function paraLocal(c, x, y) {
  const a = -(c.rot || 0) * Math.PI / 180, cx = c.x + c.w / 2, cy = c.y + c.h / 2, dx = x - cx, dy = y - cy;
  return [dx * Math.cos(a) - dy * Math.sin(a) + c.w / 2, dx * Math.sin(a) + dy * Math.cos(a) + c.h / 2];
}
export function paraPagina(c, lx, ly) {
  const a = (c.rot || 0) * Math.PI / 180, dx = lx - c.w / 2, dy = ly - c.h / 2;
  return [c.x + c.w / 2 + dx * Math.cos(a) - dy * Math.sin(a), c.y + c.h / 2 + dx * Math.sin(a) + dy * Math.cos(a)];
}
// a pintura ocupa a peça inteira: só responde ao clique em cima de um traço
const noTraco = (c, x, y) => (c.tracos || []).some((t) => {
  for (let k = 0; k < t.pts.length; k += 2) {
    const ax = t.pts[k] * c.w, ay = t.pts[k + 1] * c.h, bx = (t.pts[k + 2] ?? t.pts[k]) * c.w, by = (t.pts[k + 3] ?? t.pts[k + 1]) * c.h, d = (bx - ax) ** 2 + (by - ay) ** 2, q = d ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / d)) : 0;
    if (Math.hypot(x - ax - q * (bx - ax), y - ay - q * (by - ay)) <= t.tam / 2 + 6) return true;
  } return false;
});
export function camadaEm(camadas, x, y, folga = 0) {
  let veu = null; // véu cobre a foto inteira: só é escolhido se não houver nada embaixo
  for (let i = camadas.length - 1; i >= 0; i--) {
    const c = camadas[i]; if (c.vis === false || c.trava) continue;
    const [lx, ly] = paraLocal(c, x, y); if (c.tipo === 'pintura' && !noTraco(c, lx, ly)) continue; const f = c.tipo === 'linha' ? Math.max(folga, 10) : folga;
    if (lx >= -f && ly >= -f && lx <= c.w + f && ly <= c.h + f) { if (c.papel !== 'veu') return c; veu = veu || c; }
  }
  return veu;
}
// altura do texto e largura do botão acompanham o conteúdo
export function acomodar(c) {
  if (c.tipo === 'texto') c.h = Math.round(medirTexto(c).h);
  if (c.tipo === 'botao' && c.auto !== false) { const w = medirBotao(c).w; if (c.al === 'centro') c.x += (c.w - w) / 2; c.w = w; }
  return c;
}
