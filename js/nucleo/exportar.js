// PNG, JPEG, PDF (escrito aqui mesmo, sem biblioteca) e ZIP para lote.
import { telaDaPagina } from './motor.js';
import { formato } from './marca.js';
import { salvarSaida, gravarPeca } from './dados.js';

export const limpo = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'peca';
// o código vai na frente do nome: é por ele que o Tráfego liga o resultado do anúncio à peça
export const nomeArquivo = (p, i, ext, escala = 1) => { const n = `${p.codigo}_${limpo(p.campanha)}_${limpo(formato(p.formatoId).nome)}`, x2 = escala > 1 ? '_' + escala + 'x' : ''; return (p.paginas.length > 1 ? n + (i != null ? '_' + String(i + 1).padStart(2, '0') : '') : n + '_' + p.paginas[0].tema) + x2 + '.' + ext; };
const blobDe = (c, tipo, q) => new Promise((r, j) => c.toBlob((b) => b ? r(b) : j(new Error('A imagem ficou grande demais para o navegador.')), tipo, q));

export async function imagem(p, i, tipo, { escala = 1, qualidade = 0.92 } = {}) {
  const c = await telaDaPagina(p, i, escala, tipo === 'jpg' ? '#ffffff' : null);
  return blobDe(c, tipo === 'jpg' ? 'image/jpeg' : 'image/png', qualidade);
}

export async function pdf(pecas, { escala = 2, qualidade = 0.94 } = {}) {
  const enc = new TextEncoder(), partes = [], pos = []; let tam = 0;
  const poe = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); tam += b.length; };
  const obj = (n, f) => { pos[n] = tam; poe(n + ' 0 obj\n'); f(); poe('\nendobj\n'); };
  const pags = []; for (const p of pecas) p.paginas.forEach((_, i) => pags.push([p, i]));
  poe('%PDF-1.4\n%'); poe(new Uint8Array([226, 227, 207, 211, 10]));
  obj(1, () => poe('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => poe(`<< /Type /Pages /Count ${pags.length} /Kids [${pags.map((_, k) => 3 + k * 3 + ' 0 R').join(' ')}] >>`));
  for (const [k, [p, i]] of pags.entries()) {
    const c = await telaDaPagina(p, i, escala, '#ffffff'), b = new Uint8Array(await (await blobDe(c, 'image/jpeg', qualidade)).arrayBuffer()), n = 3 + k * 3, w = p.w * 0.75, h = p.h * 0.75, s = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
    obj(n, () => poe(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /I ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`));
    obj(n + 1, () => poe(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`));
    obj(n + 2, () => { poe(`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${b.length} >>\nstream\n`); poe(b); poe('\nendstream'); });
  }
  const ini = tam, n = pos.length;
  poe(`xref\n0 ${n}\n0000000000 65535 f \n${pos.slice(1).map((x) => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${ini}\n%%EOF`);
  return new Blob(partes, { type: 'application/pdf' });
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export async function zip(arqs) {
  const enc = new TextEncoder(), partes = [], centro = []; let pos = 0; const d = new Date();
  const hora = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dia = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
  for (const { nome, blob } of arqs) {
    const b = new Uint8Array(await blob.arrayBuffer()), n = enc.encode(nome); let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); c = (c ^ 0xffffffff) >>> 0;
    const cab = (central) => {
      const v = new DataView(new ArrayBuffer(central ? 46 : 30)); let o = 0; const u4 = (x) => { v.setUint32(o, x, true); o += 4; }, u2 = (x) => { v.setUint16(o, x, true); o += 2; };
      u4(central ? 0x02014b50 : 0x04034b50); if (central) u2(20); u2(20); u2(0x800); u2(0); u2(hora); u2(dia); u4(c); u4(b.length); u4(b.length); u2(n.length); u2(0);
      if (central) { u2(0); u2(0); u2(0); u4(0); u4(pos); } return new Uint8Array(v.buffer);
    };
    centro.push(cab(true), n); partes.push(cab(false), n, b); pos += 30 + n.length + b.length;
  }
  const f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, arqs.length, true); f.setUint16(10, arqs.length, true); f.setUint32(12, centro.reduce((s, x) => s + x.length, 0), true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...centro, new Uint8Array(f.buffer)], { type: 'application/zip' });
}
const celular = () => matchMedia("(pointer: coarse)").matches && Math.min(screen.width, innerWidth) < 900;
export function baixar(blob, nome) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

// uma peça, várias ou uma página só; para download ou direto na pasta saida/
export async function exportar(pecas, { tipo = 'png', escala = 1, qualidade = 0.92, pagina = null, destino = 'baixar', pdfUnico = false }, aoAndar = () => {}) {
  const arqs = [], total = tipo === 'pdf' ? pecas.length : pecas.reduce((s, p) => s + (pagina == null ? p.paginas.length : 1), 0); let k = 0;
  if (tipo === 'pdf' && pdfUnico && pecas.length > 1) arqs.push({ nome: `${limpo(pecas[0].campanha)}.pdf`, blob: await pdf(pecas, { escala, qualidade }) });
  else if (tipo === 'pdf') for (const p of pecas) { arqs.push({ nome: nomeArquivo(p, pagina, 'pdf', escala), blob: await pdf([pagina == null ? p : { ...p, paginas: [p.paginas[pagina]] }], { escala, qualidade }) }); aoAndar(++k, total); }
  else for (const p of pecas) for (let i = 0; i < p.paginas.length; i++) {
    if (pagina != null && i !== pagina) continue;
    arqs.push({ nome: nomeArquivo(p, i, tipo, escala), blob: await imagem(p, i, tipo, { escala, qualidade }) }); aoAndar(++k, total);
  }
  for (const p of pecas) {
    p.exportacoes = (p.exportacoes || 0) + 1; p.exportadaEm = Date.now(); const peso = arqs.filter((a) => a.nome.startsWith(p.codigo)).reduce((s, a) => s + a.blob.size, 0);
    if (peso) p.peso = { tipo, bytes: peso }; gravarPeca(p);
  }
  const r = { n: arqs.length, bytes: arqs.reduce((s, a) => s + a.blob.size, 0) };
  if (destino === 'pasta') { const pasta = limpo(pecas[0].campanha); for (const a of arqs) await salvarSaida(pasta, a.nome, a.blob); return { ...r, onde: 'saida/' + pasta }; }
  // no celular: imagens soltas (a galeria não abre ZIP). Onde dá, abre o "Salvar imagem" do próprio aparelho
  if (celular() && tipo !== 'pdf' && arqs.length <= 30) {
    const fs = arqs.map((a) => new File([a.blob], a.nome, { type: a.blob.type }));
    if (navigator.canShare && navigator.canShare({ files: fs })) { try { await navigator.share({ files: fs }); return { ...r, galeria: true }; } catch (e) { if (e.name === 'AbortError') return r; } }
    for (const a of arqs) { baixar(a.blob, a.nome); await new Promise((z) => setTimeout(z, 450)); } return r;
  }
  if (arqs.length === 1) baixar(arqs[0].blob, arqs[0].nome); else baixar(await zip(arqs), `${limpo(pecas[0].campanha)}_${arqs.length}-arquivos.zip`);
  return r;
}
