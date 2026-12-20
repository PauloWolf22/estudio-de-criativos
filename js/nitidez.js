// Melhoria de imagem, dentro do próprio navegador (a imagem não sai do aparelho). Roda fora da tela principal (worker).
// Dobra o tamanho quantas vezes precisar com filtros treinados (nitidez/treinar.py, método RAISR) e ajusta para a medida pedida.
const R = 4, ANG = 24, filtros = {};
const g1 = Array.from({ length: 9 }, (_, i) => Math.exp(-0.5 * ((i - R) / 2) ** 2)), soma = g1.reduce((a, b) => a + b); for (let i = 0; i < 9; i++) g1[i] /= soma;
const ler = (n) => (filtros[n] = filtros[n] || fetch(`../marca/nitidez/${n}.bin`).then((r) => { if (!r.ok) throw new Error('A melhoria não carregou. Confira a internet.'); return r.arrayBuffer(); }).then((b) => Float32Array.from(new Int16Array(b), (v) => v / 16384)));
// dobra um canal com interpolação alinhada pelo centro do pixel, igual à do treino
function dobro(y, w, h) {
  const W = w * 2, a = new Float32Array(W * h), o = new Float32Array(W * h * 2);
  for (let j = 0; j < h; j++) for (let i = 0, p = j * w, q = j * W; i < w; i++, p++, q += 2) { const c = y[p] * 0.75; a[q] = c + y[i ? p - 1 : p] * 0.25; a[q + 1] = c + y[i < w - 1 ? p + 1 : p] * 0.25; }
  for (let j = 0; j < h; j++) { const p = j * W, s = (j ? j - 1 : 0) * W, d = (j < h - 1 ? j + 1 : j) * W, q = j * 2 * W; for (let i = 0; i < W; i++) { const c = a[p + i] * 0.75; o[q + i] = c + a[s + i] * 0.25; o[q + W + i] = c + a[d + i] * 0.25; } } return o;
}
function nitido(u, W, H, F, anda) {
  // por faixas, para a memória não explodir em imagens grandes
  const o = new Float32Array(u), FX = 128, off = new Int32Array(81); for (let j = 0, n = 0; j < 9; j++) for (let i = 0; i < 9; i++) off[n++] = (j - R) * W + i - R;
  const alt = FX + 8, A = new Float32Array(W * alt), B = new Float32Array(W * alt), C = new Float32Array(W * alt), a1 = new Float32Array(W), b1 = new Float32Array(W), c1 = new Float32Array(W);
  for (let y0 = R + 1; y0 < H - R - 1; y0 += FX) {
    const y1 = Math.min(H - R - 1, y0 + FX), base = y0 - R;
    for (let y = base; y < y1 + R; y++) { const l = (y - base) * W, p = y * W; for (let x = 1; x < W - 1; x++) { const gx = (u[p + x + 1] - u[p + x - 1]) / 2, gy = y > 0 && y < H - 1 ? (u[p + x + W] - u[p + x - W]) / 2 : 0; A[l + x] = gx * gx; B[l + x] = gx * gy; C[l + x] = gy * gy; } }
    for (let y = y0; y < y1; y++) {
      a1.fill(0); b1.fill(0); c1.fill(0); for (let k = 0; k < 9; k++) { const l = (y - base - R + k) * W, g = g1[k]; for (let x = 0; x < W; x++) { a1[x] += A[l + x] * g; b1[x] += B[l + x] * g; c1[x] += C[l + x] * g; } }
      for (let x = R; x < W - R; x++) {
        let a = 0, b = 0, c = 0; for (let k = 0; k < 9; k++) { const g = g1[k], i = x - R + k; a += a1[i] * g; b += b1[i] * g; c += c1[i] * g; }
        const m = (a + c) / 2, d = Math.sqrt((a - c) * (a - c) / 4 + b * b), l1 = Math.sqrt(Math.max(m + d, 0)), l2 = Math.sqrt(Math.max(m - d, 0)), f = l1 > 0.03 ? 2 : l1 > 0.008 ? 1 : 0, h = (l1 - l2) / (l1 + l2 + 1e-6); let t = 0.5 * Math.atan2(2 * b, a - c); if (t < 0) t += Math.PI;
        const s = (((Math.min(ANG - 1, t / Math.PI * ANG | 0) * 3 + f) * 3 + (h > 0.5 ? 2 : h > 0.25 ? 1 : 0)) * 4 + (y & 1) * 2 + (x & 1)) * 81, p = y * W + x, z = u[p]; let v = z; for (let n = 0; n < 81; n++) v += (u[p + off[n]] - z) * F[s + n]; o[p] = v;
      }
    } anda((y1 - R) / H);
  } return o;
}
// não deixa o ajuste criar halo: o resultado fica perto do menor e do maior valor em volta
function segura(o, u, W, H) { const folga = 0.06; for (let y = 1; y < H - 1; y++) for (let x = 1, p = y * W + 1; x < W - 1; x++, p++) { let a = 9, b = -9; for (let j = -W; j <= W; j += W) for (let i = -1; i < 2; i++) { const v = u[p + i + j]; if (v < a) a = v; if (v > b) b = v; } if (o[p] < a - folga) o[p] = a - folga; else if (o[p] > b + folga) o[p] = b + folga; } }
onmessage = async ({ data: { imagem, lado, limpar, tipo } }) => {
  try {
    const F0 = await ler(limpar ? 'comprimida' : 'limpa'), F1 = limpar ? await ler('limpa') : F0, alfa = tipo === 'image/png'; let w = imagem.width, h = imagem.height; const alvo = lado / Math.max(w, h), vezes = alvo <= 1 ? (limpar ? 1 : 0) : Math.min(3, Math.ceil(Math.log2(alvo) - 0.05)), fw = Math.max(1, Math.round(w * alvo)), fh = Math.max(1, Math.round(h * alvo));
    let c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(imagem, 0, 0); const d0 = x.getImageData(0, 0, w, h).data, n0 = w * h; let Y = new Float32Array(n0); for (let i = 0; i < n0; i++) Y[i] = (d0[i * 4] * 0.299 + d0[i * 4 + 1] * 0.587 + d0[i * 4 + 2] * 0.114) / 255;
    for (let k = 0; k < vezes; k++) { const u = dobro(Y, w, h); w *= 2; h *= 2; Y = nitido(u, w, h, k ? F1 : F0, (p) => postMessage({ anda: (k + p) / vezes })); segura(Y, u, w, h); }
    // a cor vem da ampliação comum; o detalhe, do brilho refeito. Em faixas, para caber na memória do celular
    const cor = new OffscreenCanvas(w, h), z = cor.getContext('2d', { willReadFrequently: true }); z.imageSmoothingQuality = 'high'; z.drawImage(imagem, 0, 0, w, h);
    if (vezes) for (let y = 0; y < h; y += 256) { const a = Math.min(256, h - y), im = z.getImageData(0, y, w, a), d = im.data; for (let i = 0, p = y * w, n = w * a; i < n; i++, p++) { const j = i * 4, e = Y[p] * 255 - (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114); d[j] += e; d[j + 1] += e; d[j + 2] += e; } z.putImageData(im, 0, y); }
    let fim = cor; if (w !== fw || h !== fh) { fim = new OffscreenCanvas(fw, fh); const q = fim.getContext('2d'); q.imageSmoothingQuality = 'high'; if (!alfa) { q.fillStyle = '#fff'; q.fillRect(0, 0, fw, fh); } q.drawImage(cor, 0, 0, fw, fh); }
    postMessage({ blob: await fim.convertToBlob({ type: tipo, quality: 0.93 }), w: fw, h: fh });
  } catch (e) { postMessage({ erro: e.message || 'A imagem é grande demais para este aparelho. Escolha uma resolução menor.' }); }
};
