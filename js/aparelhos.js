// Os aparelhos da Personalização: MacBook e celular em 3D (feitos no Blender, celular3d/aparelhos.py) com a prévia viva encaixada na tela.
// O Blender entrega os quadros do giro e, para cada um, onde caem os quatro cantos da tela (cantos.json). Aqui a prévia, que é HTML, é dobrada para caber ali.
import { html, useEffect, useRef, useState } from './lib/preact-htm.js';
import { S, resolver, endereco } from './nucleo/dados.js';
import { identidade, comIdentidade } from './nucleo/identidade.js';
import { montarPagina } from './nucleo/briefing.js';
import { desenharPagina, prepararPaginas } from './nucleo/motor.js';
import { calmo } from './movimento.js';

const PASTA = 'marca/aparelhos/', MAC = [1010, 662], CEL = [390, 844];
// transformação que leva o retângulo w x h para os quatro cantos (cima esq., cima dir., baixo dir., baixo esq.)
function dobra(w, h, [x0, y0, x1, y1, x2, y2, x3, y3]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
  const a = (x1 - x0 + g * x1) / w, b = (x3 - x0 + k * x3) / h, c = (y1 - y0 + g * y1) / w, e = (y3 - y0 + k * y3) / h;
  return `matrix3d(${a},${c},0,${g / w},${b},${e},0,${k / h},0,0,1,0,${x0},${y0},0,1)`;
}

// uma peça de exemplo, montada e desenhada pelo mesmo motor das peças de verdade
function Peca({ tema, m, foto, prova }) {
  const r = useRef(), chave = JSON.stringify([tema, m.clara, m.escura, m.avatar, m.arroba, m.fonte, m.nome, foto && foto.id]);
  useEffect(() => {
    let vivo = true; const q = setTimeout(async () => {
      const p = comIdentidade(prova && m, () => montarPagina({ layout: foto ? 'card' : 'numero', formatoId: 'feed', tema, fotoId: foto && foto.id, campos: { rotulo: m.nome || 'Sua marca', titulo: foto ? 'Uma campanha com a sua cara' : 'Uma campanha', numero: foto ? '' : 'com a sua cara', apoio: 'A logo, o perfil e a fonte entram assim nas suas peças.', itens: [], cta: 'Saiba mais', etiqueta: '' } }));
      if (m.fonte) for (const c of p.camadas) if (c.tipo === 'texto' || c.tipo === 'botao') c.fonte = m.fonte;
      await prepararPaginas([p]); const cv = r.current; if (!vivo || !cv) return; cv.width = 648; cv.height = 810; desenharPagina(cv.getContext('2d'), p, 0.6);
    }, 60); return () => { vivo = false; clearTimeout(q); };
  }, [chave]);
  return html`<canvas ref=${r} class="pv-peca" width="648" height="810" />`;
}

const nomeDe = (m) => m.nome || 'Sua marca';
function Marca({ m, claro }) { const src = claro ? m.escura || m.clara : m.clara || m.escura; return src ? html`<img class="pv-logo" data-p="logos" src=${src} alt="" />` : html`<b class="pv-nome" data-p="nome">${nomeDe(m)}</b>`; }
function useFundo(src) { const [u, setU] = useState(src ? resolver(src) : ''); useEffect(() => { let v = true; setU(src ? resolver(src) : ''); if (src) endereco(src).then((x) => v && x && setU(x), () => {}); return () => { v = false; }; }, [src]); return u; }

// o estúdio em miniatura, na tela do MacBook
function TelaMac({ m, claro, foto, prova }) {
  const f = useFundo(m.fundo);
  return html`<div class=${'pv pv-mac' + (claro ? ' claro' : '') + (f ? ' com-fundo' : '')} style=${(f ? `--pv-fundo:url("${f}");` : '') + (m.cor ? `--pv-cor:${m.cor}` : '')}>
    <header><span>Criar</span><span>Peças</span><span>Carrosséis</span><${Marca} m=${m} claro=${claro} /><span>Memória</span><span>Referências</span><span class="aqui" data-p="cor">Marca</span></header>
    <div class="pv-corpo"><div class="pv-esq"><h4>Suas peças,<em>da copy ao arquivo.</em></h4><ol data-p="cor"><li class="on"><i>1</i>Campanha</li><li><i>2</i>Formatos</li><li><i>3</i>Copy</li></ol><label>Nome da campanha<b>Lançamento</b></label><span class="pv-bt">Começar</span></div>
    <div class="pv-dir"><${Peca} tema="escuro" m=${m} foto=${foto} prova=${prova} /><${Peca} tema="claro" m=${m} foto=${foto} prova=${prova} /></div></div></div>`;
}
// a peça publicada, na tela do celular
function TelaCel({ m, claro, foto, prova }) {
  const arr = m.arroba || '@' + (nomeDe(m).normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'suamarca');
  const quem = html`<div class="pv-quem"><span class="pv-av" data-p="logos">${m.avatar ? html`<img src=${m.avatar} alt="" />` : nomeDe(m)[0]}</span><b data-p="nome">${arr.replace('@', '')}</b><i>•••</i></div>`;
  const post = (t) => html`<article>${quem}<${Peca} tema=${t} m=${m} foto=${foto} prova=${prova} /><div class="pv-acoes"><svg viewBox="0 0 24 24"><path d="M12 20S4 15 4 9.500A4.200 4.200 0 0112 7.500a4.200 4.200 0 018 2c0 5.500-8 10.500-8 10.500z" /></svg><svg viewBox="0 0 24 24"><path d="M20 11.500a8 8 0 01-11.700 7.100L4 20l1.400-4.300A8 8 0 1120 11.500z" /></svg><svg viewBox="0 0 24 24"><path d="M20 4L3.500 10l7 3.500L14 20.500z" /></svg></div><p><b>${arr.replace('@', '')}</b> Uma campanha com a sua cara.</p></article>`;
  return html`<div class=${'pv pv-cel' + (claro ? ' claro' : '')}><i class="pv-ilha" /><div class="pv-st"><b>9:41</b><span><i /><i /><i /></span></div><h5>Publicações</h5>${post(claro ? 'claro' : 'escuro')}${post(claro ? 'escuro' : 'claro')}</div>`;
}

const quadros = { mac: [], cel: [] }; let dados = null;
const lerDados = () => (dados = dados || fetch(PASTA + 'cantos.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { dados = null; throw e; }));

export function Aparelhos({ foco, claro, marca }) {
  const r = useRef(), m = marca || identidade(), foto = S.fotos.find((f) => f.tipo === 'enviada' && !(S.ajustes.ocultas || []).includes(f.id));
  useEffect(() => {
    const cx = r.current, parado = calmo(); let vivo = true, q = 0, D = null, pos = 0, mouse = null, ult = '', visivel = true, t0 = performance.now();
    const ap = ['mac', 'cel'].map((k) => { const e = cx.querySelector('.ap-' + k), cv = e.querySelector('canvas.ap-3d'); return { k, e, cv, x: cv.getContext('2d'), t: e.querySelector('.ap-tela'), l: 0, a: 0 }; });
    const ok = (k, i) => { const im = quadros[k][i]; return im && im.complete && im.naturalWidth > 0; };
    const busca = (k, i) => { if (!quadros[k][i]) { const im = quadros[k][i] = new Image(); im.decoding = 'async'; im.src = `${PASTA}${k}/${String(i + 1).padStart(2, '0')}.webp`; im.onerror = () => { quadros[k][i] = null; }; } return quadros[k][i]; };
    const mede = () => { for (const a of ap) { a.l = a.e.clientWidth; a.a = a.e.clientHeight; } ult = ''; };
    const pinta = () => {
      if (!D) return; const p = pos * (D.quadros - 1), c = p.toFixed(2) + ap.map((a) => ok(a.k, Math.round(p))).join(); if (c === ult) return; ult = c;
      for (const a of ap) {
        const n = D.quadros; let i = Math.min(n - 1, Math.floor(p)), f = p - i; if (!ok(a.k, i)) { let d = 1; while (d < n && !ok(a.k, i - d) && !ok(a.k, i + d)) d++; if (d >= n) continue; i = ok(a.k, i - d) ? i - d : i + d; f = 0; } if (f && !ok(a.k, i + 1)) f = 0;
        const { l, a: alt } = D[a.k]; a.x.clearRect(0, 0, l, alt); a.x.globalAlpha = 1; a.x.drawImage(quadros[a.k][i], 0, 0); if (f > 0.02) { a.x.globalAlpha = f; a.x.drawImage(quadros[a.k][i + 1], 0, 0); }
        const A = D[a.k].cantos[i], B = D[a.k].cantos[i + 1] || A, pts = A.map((v, j) => (v + (B[j] - v) * f) * (j % 2 ? a.a : a.l)), [w, h] = a.k === 'mac' ? MAC : CEL; a.t.style.transform = dobra(w, h, pts); a.e.classList.add('pronto');
      }
    };
    const laco = (t) => { if (!vivo) return; q = requestAnimationFrame(laco); if (!visivel) return; const alvo = mouse == null ? 0.62 + 0.3 * Math.sin((t - t0) / 3600) : 0.2 + mouse * 0.75; pos += (alvo - pos) * 0.045; pinta(); };
    const mexe = (e) => { if (e.pointerType === 'mouse') mouse = Math.max(0, Math.min(1, e.clientX / innerWidth)); }, sai = () => { mouse = null; };
    const ro = new ResizeObserver(() => { mede(); pinta(); }); ro.observe(cx); const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }); io.observe(cx);
    lerDados().then(async (d) => {
      if (!vivo) return; D = d; pos = 0.66; mede(); for (const a of ap) { a.cv.width = d[a.k].l; a.cv.height = d[a.k].a; }
      const espera = (im) => im.complete ? 0 : new Promise((o) => { im.addEventListener('load', o, { once: true }); im.addEventListener('error', o, { once: true }); }), p0 = Math.round(pos * (d.quadros - 1));
      if (parado) pos = p0 / (d.quadros - 1); await Promise.all(ap.map((a) => espera(busca(a.k, p0)))); if (!vivo) return; ult = ''; pinta(); if (parado) return;
      addEventListener('pointermove', mexe, { passive: true }); document.documentElement.addEventListener('pointerleave', sai); q = requestAnimationFrame(laco);
      for (const passo of [6, 2, 1]) for (let i = 0; i < d.quadros; i += passo) { if (!vivo) return; await Promise.all(ap.map((a) => espera(busca(a.k, i)))); }
    }).catch(() => cx.classList.add('sem-3d'));
    return () => { vivo = false; cancelAnimationFrame(q); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', mexe); document.documentElement.removeEventListener('pointerleave', sai); };
  }, []);
  return html`<div class="aparelhos" ref=${r} data-foco=${foco} role="img" aria-label="Prévia ao vivo da sua marca em um MacBook e em um celular">
    <div class="ap ap-mac"><canvas class="ap-3d" /><div class="ap-tela" style=${`width:${MAC[0]}px;height:${MAC[1]}px`} aria-hidden="true"><${TelaMac} m=${m} claro=${claro} foto=${foto} prova=${!!marca} /></div></div>
    <div class="ap ap-cel"><canvas class="ap-3d" /><div class="ap-tela" style=${`width:${CEL[0]}px;height:${CEL[1]}px`} aria-hidden="true"><${TelaCel} m=${m} claro=${claro} foto=${foto} prova=${!!marca} /></div></div></div>`;
}

// curvas de nível que respiram devagar atrás da página, na cor da marca
export function Relevo() {
  const r = useRef();
  useEffect(() => {
    const cv = r.current, x = cv.getContext('2d'), G = 18; let q = 0, vivo = true, W, H, n, o, v, ult = 0, cor = '';
    const mede = () => { const e = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * e; cv.height = H * e; x.setTransform(e, 0, 0, e, 0, 0); n = Math.ceil(W / G) + 2; o = Math.ceil(H / G) + 2; v = new Float32Array(n * o); };
    const desenha = (t) => {
      const s = t / 16000, d = scrollY / 2600; cor = getComputedStyle(cv).color;
      for (let j = 0; j < o; j++) for (let i = 0; i < n; i++) { const a = i * G / 900, b = j * G / 900 + d; v[j * n + i] = 5.2 * (Math.sin(a * 2.1 + s + Math.cos(b * 1.7 - s)) + Math.cos(b * 2.4 - s * 0.7 + Math.sin(a * 1.6)) + 0.45 * Math.sin((a + b) * 3.1 + s * 1.3)); }
      x.clearRect(0, 0, W, H); x.strokeStyle = cor; const fino = new Path2D(), forte = new Path2D();
      for (let j = 0; j < o - 1; j++) for (let i = 0; i < n - 1; i++) {
        const a = v[j * n + i], b = v[j * n + i + 1], c = v[(j + 1) * n + i + 1], e = v[(j + 1) * n + i], X = i * G, Y = j * G;
        for (let l = Math.ceil(Math.min(a, b, c, e)), m = Math.max(a, b, c, e); l < m; l++) {
          const P = []; if ((a < l) !== (b < l)) P.push(X + (l - a) / (b - a) * G, Y); if ((b < l) !== (c < l)) P.push(X + G, Y + (l - b) / (c - b) * G); if ((e < l) !== (c < l)) P.push(X + (l - e) / (c - e) * G, Y + G); if ((a < l) !== (e < l)) P.push(X, Y + (l - a) / (e - a) * G);
          const p = l % 5 ? fino : forte; for (let k = 0; k + 3 < P.length; k += 4) { p.moveTo(P[k], P[k + 1]); p.lineTo(P[k + 2], P[k + 3]); }
        }
      }
      x.lineWidth = 1; x.globalAlpha = 0.16; x.stroke(fino); x.lineWidth = 1.3; x.globalAlpha = 0.36; x.stroke(forte);
    };
    const laco = (t) => { if (!vivo) return; q = requestAnimationFrame(laco); if (t - ult < 50 || document.documentElement.classList.contains('rolando')) return; ult = t; desenha(t); }, muda = () => { mede(); desenha(performance.now()); };
    muda(); addEventListener('resize', muda); if (!calmo()) q = requestAnimationFrame(laco); return () => { vivo = false; cancelAnimationFrame(q); removeEventListener('resize', muda); };
  }, []);
  return html`<canvas class="relevo" ref=${r} aria-hidden="true" />`;
}
