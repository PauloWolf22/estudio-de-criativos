// Lê arquivos TTF e devolve o contorno de cada letra: o nome da logo vira desenho e não depende de fonte instalada.
export function lerFonte(buf, id) {
  const v = new DataView(buf), u2 = (o) => v.getUint16(o), i2 = (o) => v.getInt16(o), u4 = (o) => v.getUint32(o), T = {}; for (let i = 0; i < u2(4); i++) { const o = 12 + i * 16; T[String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3))] = u4(o + 8); }
  const em = u2(T.head + 18), longo = i2(T.head + 50), nh = u2(T.hhea + 34), mapa = new Map(); let sub = 0, melhor = -1;
  for (let i = 0; i < u2(T.cmap + 2); i++) { const o = T.cmap + 4 + i * 8, s = T.cmap + u4(o + 4), f = u2(s), n = f === 12 ? 2 : f === 4 ? 1 : 0; if (n > melhor && n) { melhor = n; sub = s; } }
  const gid = (c) => {
    if (mapa.has(c)) return mapa.get(c); let g = 0; if (melhor === 2) { for (let i = 0, n = u4(sub + 12); i < n; i++) { const o = sub + 16 + i * 12; if (c >= u4(o) && c <= u4(o + 4)) { g = u4(o + 8) + c - u4(o); break; } } }
    else if (melhor === 1) { const n = u2(sub + 6) / 2; for (let i = 0; i < n; i++) if (c <= u2(sub + 14 + i * 2)) { const a = sub + 16 + n * 2 + i * 2, st = u2(a), de = u2(a + n * 2), ro = a + n * 4, r = u2(ro); if (c >= st) { g = r ? u2(ro + r + (c - st) * 2) : c; if (g || !r) g = (g + de) & 65535; } break; } } mapa.set(c, g); return g;
  };
  const avG = (g) => u2(T.hmtx + Math.min(g, nh - 1) * 4), ondeG = (g) => (longo ? [u4(T.loca + g * 4), u4(T.loca + g * 4 + 4)] : [u2(T.loca + g * 2) * 2, u2(T.loca + g * 2 + 2) * 2]);
  const contorno = (g, nivel = 0) => {
    const [a, b] = ondeG(g); if (a === b || nivel > 5) return []; let o = T.glyf + a; const nc = i2(o); o += 10;
    if (nc < 0) { const r = []; for (let m = 32; m & 32;) { m = u2(o); const h = u2(o + 2); o += 4; let x, y; if (m & 1) { x = i2(o); y = i2(o + 2); o += 4; } else { x = v.getInt8(o); y = v.getInt8(o + 1); o += 2; } if (!(m & 2)) x = y = 0; let k = [1, 0, 0, 1]; const f = () => { const z = i2(o) / 16384; o += 2; return z; }; if (m & 8) { const z = f(); k = [z, 0, 0, z]; } else if (m & 64) k = [f(), 0, 0, f()]; else if (m & 128) k = [f(), f(), f(), f()]; for (const c of contorno(h, nivel + 1)) r.push(c.map(([p, q, d]) => [k[0] * p + k[2] * q + x, k[1] * p + k[3] * q + y, d])); } return r; }
    const fim = []; for (let i = 0; i < nc; i++, o += 2) fim.push(u2(o)); o += 2 + u2(o); const n = fim[nc - 1] + 1, fl = []; while (fl.length < n) { const f = v.getUint8(o++); fl.push(f); if (f & 8) for (let r = v.getUint8(o++); r--;) fl.push(f); }
    const eixo = (c, s) => { let z = 0; return fl.map((f) => { if (f & c) { const d = v.getUint8(o++); z += f & s ? d : -d; } else if (!(f & s)) { z += i2(o); o += 2; } return z; }); }, X = eixo(2, 16), Y = eixo(4, 32); let i = 0; return fim.map((e) => { const c = []; for (; i <= e; i++) c.push([X[i], Y[i], fl[i] & 1]); return c; });
  };
  const segs = (g, k, dx, dy) => {
    const r = [], P = (x, y) => [dx + x * k, dy - y * k]; for (let c of contorno(g)) {
      if (c.length < 2) continue; const z = c.findIndex((p) => p[2]); if (z < 0) { const m = [(c[0][0] + c[c.length - 1][0]) / 2, (c[0][1] + c[c.length - 1][1]) / 2, 1]; c = [m, ...c]; } else c = [...c.slice(z), ...c.slice(0, z)];
      let [x, y] = c[0], q = null; r.push(['M', ...P(x, y)]); const cur = (X, Y) => { r.push(['C', ...P(x + (q[0] - x) * 2 / 3, y + (q[1] - y) * 2 / 3), ...P(X + (q[0] - X) * 2 / 3, Y + (q[1] - Y) * 2 / 3), ...P(X, Y)]); x = X; y = Y; };
      for (const [a, b, on] of [...c.slice(1), c[0]]) { if (on) { if (q) cur(a, b); else { r.push(['L', ...P(a, b)]); x = a; y = b; } q = null; } else { if (q) cur((q[0] + a) / 2, (q[1] + b) / 2); q = [a, b]; } } r.push(['Z']);
    } return r;
  };
  // espaço entre pares (AV, To...), da tabela GPOS
  const cobre = (o, g) => { const n = u2(o + 2); if (u2(o) === 1) { for (let i = 0; i < n; i++) if (u2(o + 4 + i * 2) === g) return i; } else for (let i = 0; i < n; i++) { const p = o + 4 + i * 6; if (g >= u2(p) && g <= u2(p + 2)) return u2(p + 4) + g - u2(p); } return -1; };
  const classe = (o, g) => { if (u2(o) === 1) { const s = u2(o + 2); return g >= s && g < s + u2(o + 4) ? u2(o + 6 + (g - s) * 2) : 0; } for (let i = 0; i < u2(o + 2); i++) { const p = o + 4 + i * 6; if (g >= u2(p) && g <= u2(p + 2)) return u2(p + 4); } return 0; }, bits = (f) => { let n = 0; for (; f; f &= f - 1) n++; return n; }, antes = (f) => bits(f & 3) * 2, pares = [];
  if (T.GPOS) { const G = T.GPOS, fe = G + u2(G + 6), lk = G + u2(G + 8), us = new Set(); for (let i = 0; i < u2(fe); i++) { const o = fe + 2 + i * 6; if (u4(o) === 0x6b65726e) { const f = fe + u2(o + 4); for (let j = 0; j < u2(f + 2); j++) us.add(u2(f + 4 + j * 2)); } } for (const i of us) { const l = lk + u2(lk + 2 + i * 2), t = u2(l), s = []; for (let j = 0; j < u2(l + 4); j++) { let o = l + u2(l + 6 + j * 2), k = t; if (t === 9) { k = u2(o + 2); o += u4(o + 4); } if (k === 2) s.push(o); } pares.push(s); } }
  const junto = (a, b) => { let r = 0; for (const l of pares) for (const o of l) { const c = cobre(o + u2(o + 2), a); if (c < 0) continue; const f1 = u2(o + 4), f2 = u2(o + 6), t = (bits(f1) + bits(f2)) * 2; if (u2(o) === 1) { const p = o + u2(o + 10 + c * 2); let ok = 0; for (let i = 0; i < u2(p); i++) { const q = p + 2 + i * (2 + t); if (u2(q) === b) { if (f1 & 4) r += i2(q + 2 + antes(f1)); ok = 1; break; } } if (ok) break; } else { const n2 = u2(o + 14), q = o + 16 + (classe(o + u2(o + 8), a) * n2 + classe(o + u2(o + 10), b)) * t; if (f1 & 4) r += i2(q + antes(f1)); break; } } return r; };
  const altura = (c) => Math.max(0, ...contorno(gid(c.codePointAt(0))).flat().map((p) => p[1]));
  return { id, buf, em, bbox: [i2(T.head + 36), i2(T.head + 38), i2(T.head + 40), i2(T.head + 42)], sobe: i2(T.hhea + 4), desce: i2(T.hhea + 6), avanco: (c) => avG(gid(c.codePointAt(0))), tem: (c) => c === ' ' || gid(c.codePointAt(0)) > 0, maiuscula: altura('H'), minuscula: altura('x'),
    // texto em contorno, com a base em y = 0
    texto(t, tam, espaco = 0) { const k = tam / em, r = []; let x = 0, ant = 0; for (const c of t) { const g = gid(c.codePointAt(0)); if (ant) x += junto(ant, g) * k + espaco * tam; r.push(...segs(g, k, x, 0)); x += avG(g) * k; ant = g; } return { segs: r, largura: x }; },
    largura(t, tam) { let x = 0; for (const c of t) x += avG(gid(c.codePointAt(0))); return x * tam / em; } };
}
const prontas = new Map();
export function abrirLetra(id) { if (!prontas.has(id)) { const p = fetch(`marca/letras/${id}.ttf`).then((r) => { if (!r.ok) throw new Error('A letra da logo não carregou. Confira a internet.'); return r.arrayBuffer(); }).then((b) => lerFonte(b, id)); prontas.set(id, p); p.catch(() => prontas.delete(id)); } return prontas.get(id); }
