// O globo da abertura: a Terra desenhada pixel a pixel em canvas 2D (oceano, continentes, nuvens, luz do sol e atmosfera)
// e, por cima, a rede neural da casa: cada ponto é uma peça de verdade e cada arco é uma relação que existe nos dados.
// Os continentes vêm de app/marca/terra.json (TopoJSON da Natural Earth). Sem esse arquivo, o globo sai só com oceano e meridianos.
// O dourado só aparece perto do cursor.
const OURO = '201,169,110', OURO2 = '232,210,154', TAU = Math.PI * 2, INCL = 0.12, LUZ = norm([-0.62, 0.38, 0.69]), MEIO = norm([LUZ[0], LUZ[1], LUZ[2] + 1]);
function norm(v) { const l = Math.hypot(...v); return v.map((x) => x / l); }

// ---------- mapas: continentes rasterizados uma vez, nuvens e relevo por ruído na esfera (sem emenda no meridiano 180)
let MAPA = null;
export const carregarMapa = () => MAPA || (MAPA = (async () => {
  const m = { w: 2048, h: 1024, terra: null };
  const ruido = ruidos(); // nuvens e relevo em segundo plano, enquanto os continentes chegam
  try { const r = await fetch('marca/terra.json'); if (r.ok) m.tela = rasterizar(await r.json(), m.w, m.h); } catch { /* sem mapa: só oceano */ }
  [m.nuvem, m.relevo] = await ruido; return m;
})());
function rasterizar(topo, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), T = topo.transform;
  const arcos = topo.arcs.map((a) => { let X = 0, Y = 0; return a.map(([p, q]) => T ? [(X += p) * T.scale[0] + T.translate[0], (Y += q) * T.scale[1] + T.translate[1]] : [p, q]); });
  const anel = (l) => { const pts = []; for (const i of l) { const a = i >= 0 ? arcos[i] : arcos[~i].slice().reverse(); pts.push(...(pts.length ? a.slice(1) : a)); } return pts; };
  const o = Object.values(topo.objects)[0], gs = o.type === 'GeometryCollection' ? o.geometries : [o]; x.fillStyle = '#fff';
  for (const g of gs) for (const pol of g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []) {
    x.beginPath(); for (const r of pol) anel(r).forEach(([lo, la], k) => x[k ? 'lineTo' : 'moveTo']((lo + 180) / 360 * w, (90 - la) / 180 * h)); x.fill('evenodd');
  }
  return c;
}
// só para quem não tem placa de vídeo: os continentes como lista de pontos
const pontosTerra = (m) => { if (m.terra || !m.tela) return m.terra; const d = m.tela.getContext('2d').getImageData(0, 0, m.w, m.h).data, t = new Uint8Array(m.w * m.h); for (let i = 0; i < t.length; i++) t[i] = d[i * 4 + 3]; return (m.terra = t); };

function ruidoEsfera(w, h, esc, oit, sem, ey = 1) {
  const hs = (i, j, k) => { let n = (i * 374761393 + j * 668265263 + k * 2147483647 + sem * 974711) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const suave = (t) => t * t * (3 - 2 * t), r3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = suave(x - i), v = suave(y - j), q = suave(z - k), L = (a, b, t) => a + (b - a) * t;
    return L(L(L(hs(i, j, k), hs(i + 1, j, k), u), L(hs(i, j + 1, k), hs(i + 1, j + 1, k), u), v), L(L(hs(i, j, k + 1), hs(i + 1, j, k + 1), u), L(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), u), v), q); };
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const la = (0.5 - (y + 0.5) / h) * Math.PI, cl = Math.cos(la), sl = Math.sin(la); for (let x = 0; x < w; x++) { const lo = (x + 0.5) / w * TAU, px = cl * Math.sin(lo) * esc, py = sl * esc * ey, pz = cl * Math.cos(lo) * esc; let s = 0, a = 0.5, f = 1; for (let o = 0; o < oit; o++) { s += r3(px * f + 31, py * f + 17, pz * f + 7) * a; a *= 0.5; f *= 2.03; } out[y * w + x] = Math.min(255, s * 255 / (1 - 0.5 ** oit)); } }
  return out;
}
// nuvens e relevo são contas longas: rodam fora da página, para ela não travar ao abrir
function ruidos() {
  const pede = [[1024, 512, 4.6, 6, 11, 2.4], [1024, 512, 7, 4, 29]], aqui = () => pede.map((a) => ruidoEsfera(...a));
  return new Promise((ok) => {
    try {
      const u = URL.createObjectURL(new Blob([`const TAU=Math.PI*2;${ruidoEsfera};onmessage=(e)=>postMessage(e.data.map((a)=>ruidoEsfera(...a)))`], { type: 'text/javascript' })), w = new Worker(u), fim = (v) => { w.terminate(); URL.revokeObjectURL(u); ok(v); };
      w.onmessage = (e) => fim(e.data); w.onerror = () => fim(aqui()); w.postMessage(pede);
    } catch { ok(aqui()); }
  });
}

// a mesma Terra desenhada pela placa de vídeo: o processador fica livre para a página
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;uniform float S,g0,tem;uniform sampler2D ter,nuv,rel;const float PI=3.14159265;
const vec3 L=vec3(${LUZ.map((v) => v.toFixed(6))}),M=vec3(${MEIO.map((v) => v.toFixed(6))});
void main(){
  float k=S*.5;vec2 n=(gl_FragCoord.xy-k)/k;float d2=dot(n,n),cob=clamp((1.-sqrt(d2))*k+.5,0.,1.);if(cob<=0.){gl_FragColor=vec4(0.);return;}
  float nz=sqrt(max(0.,1.-d2)),y2=n.y*${Math.cos(INCL).toFixed(6)}+nz*${Math.sin(INCL).toFixed(6)},z2=-n.y*${Math.sin(INCL).toFixed(6)}+nz*${Math.cos(INCL).toFixed(6)};
  vec3 N=vec3(n,nz);float dif=dot(N,L),e=pow(max(0.,dot(N,M)),60.),aro=pow(1.-nz,2.4),la=asin(clamp(y2,-1.,1.)),lo=atan(n.x,z2)/(2.*PI),v=clamp(.5-la/PI,.001,.999),u=fract(lo+g0),un=fract(lo+g0*1.06+.31);
  float luz=max(0.,dif),noite=clamp(-dif*3.+.25,0.,1.),t=tem>1.5?texture2D(ter,vec2(u,v)).a:0.,rv=tem>.5?texture2D(rel,vec2(u,v)).r:.5,cn=tem>.5?(texture2D(nuv,vec2(un,v)).r-.6)*2.6:0.;cn=min(1.,cn*cn);
  float l=.07+.93*luz,ag=1.-t,rl=.55+rv*.75;
  vec3 c=vec3(1.+8.*l,5.+30.*l,20.+92.*l)*ag;
  c+=t*(vec3(70.+120.*rv,104.+112.*rv,170.+70.*rv)*l*rl+vec3(16.,26.,52.)*noite);
  c+=e*ag*210.*vec3(.72,.86,1.);
  if(tem<1.5){float a1=abs(fract(la*12./PI)-.5),a2=abs(fract(u*24.)-.5);if(a1>.484||a2>.484)c+=vec3(6.*l+2.,12.*l+3.,24.*l+6.);}
  c=mix(c,vec3(226.,234.,250.),cn*(.08+.92*luz)*.6);
  c+=vec3(59.,123.,245.)*aro*(.3+.7*luz)*1.1;
  gl_FragColor=vec4(clamp(c/255.,0.,1.)*cob,cob);}`;
function terraGL() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const faz = (q, s) => { const o = gl.createShader(q); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram(), solta = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!hp || !hp.precision) { solta(); return null; }
  gl.attachShader(pr, faz(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, faz(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('Globo: sem placa de vídeo', gl.getShaderInfoLog(gl.getAttachedShaders(pr)[1])); solta(); return null; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n), us = U('S'), ug = U('g0'), ut = U('tem'); ['ter', 'nuv', 'rel'].forEach((n, i) => gl.uniform1i(U(n), i)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); let tem = 0;
  const textura = (i, sobe) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); sobe(); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); };
  return { cv, vivo: () => !gl.isContextLost(), fim: solta,
    mapa: (m) => { if (m.tela) textura(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, gl.ALPHA, gl.UNSIGNED_BYTE, m.tela)); [m.nuvem, m.relevo].forEach((d, i) => textura(i + 1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1024, 512, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, d))); tem = m.tela ? 2 : 1; },
    desenha: (S, giro) => { if (cv.width !== S) { cv.width = cv.height = S; gl.viewport(0, 0, S, S); } gl.uniform1f(us, S); gl.uniform1f(ug, giro % 100); gl.uniform1f(ut, tem); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}

// `medida(W, H)` (opcional) devolve [raio, centro x, centro y] para quem quer o globo em outro lugar.
// `abraco` (opcional) é a imagem do símbolo da casa: as duas metades do cérebro envolvem a Terra, por trás dela e, só na borda, pela frente.
// `forca` (opcional) reforça o cérebro onde o fundo é mais carregado que o do login.
const ABRACO = { largura: 2.26, fresta: 0.035, abre: 0.3, tras: 0.22, frente: 0.11 }; // medidas em raios do globo; tras e frente são opacidades
export function globo(cv, nos, aoTocar, medida, abraco, forca = 1) {
  const x = cv.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, of = document.createElement('canvas'), ox = of.getContext('2d');
  let W = 0, H = 0, D = 1, R = 0, CX = 0, CY = 0, morto = false, visivel = true, quadro = 0, t0 = 0, tTerra = 0, rato = null, px = 0, py = 0, alvo = null, surge = calmo ? 1 : 0, claro = false;
  let giro = 0.36, vel = 0, arrasto = null, mapa = null, P = null, img = null, N = [], L = [], simb = null, metades = null, placa = terraGL(), lado = 64, ult = 0;
  const ci = Math.cos(INCL), si = Math.sin(INCL), tema = () => { claro = document.documentElement.dataset.tema === 'claro'; };

  // pontos do globo: espiral de ouro entre as latitudes habitadas; as ligações saem das relações reais entre as peças
  const montar = () => {
    const q = Math.min(nos.length, W < 900 ? 14 : 26);
    N = nos.slice(0, q).map((n, i) => { const la = Math.asin(0.86 * (1 - 2 * (i + 0.5) / q)) * 0.95 + 0.12, lo = (i * 2.39996) % TAU; return { n, la, lo, v: [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)], luz: 0, f: i * 1.7 }; });
    for (const q of N) { if (q.n._img) q.img = q.n._img; else if (q.n.img) q.n.img().then((im) => { if (morto || !im) return; q.n._img = im; q.img = im; pede(); }, () => {}); }
    L = []; const grau = N.map(() => 0), pares = [];
    for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const a = N[i].n, b = N[j].n, f = a.rel.filter((r) => b.rel.includes(r)).length + ((a.origem || []).includes(b.pecaId) ? 3 : 0) + ((b.origem || []).includes(a.pecaId) ? 3 : 0), d = Math.acos(Math.max(-1, Math.min(1, N[i].v[0] * N[j].v[0] + N[i].v[1] * N[j].v[1] + N[i].v[2] * N[j].v[2]))); if (f) pares.push({ i, j, f, d, s: f * 2 - d }); }
    for (const p of pares.sort((a, b) => b.s - a.s)) if (grau[p.i] < 3 && grau[p.j] < 3 && p.d < 2.2) { grau[p.i]++; grau[p.j]++; L.push({ a: N[p.i], b: N[p.j], f: p.f, d: p.d, v: 0.16 + ((p.i * 13 + p.j * 7) % 10) / 90, o: ((p.i * 31 + p.j * 17) % 100) / 100, volta: (p.i + p.j) % 2 === 1 }); }
  };
  // o que não muda enquanto a Terra gira: latitude, longitude, luz e borda de cada pixel do disco
  const preparar = () => {
    const S = lado = Math.max(64, Math.round(Math.min(2 * R * D, 860))), k = S / 2; if (placa) return; of.width = of.height = S; img = ox.createImageData(S, S);
    const id = [], la = [], lo = [], dif = [], esp = [], aro = [], cob = [];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const nx = (i + 0.5 - k) / k, ny = -(j + 0.5 - k) / k, d2 = nx * nx + ny * ny, a = Math.min(1, Math.max(0, (1 - Math.sqrt(d2)) * k + 0.5)); if (a <= 0) continue;
      const nz = Math.sqrt(Math.max(0, 1 - d2)), y2 = ny * ci + nz * si, z2 = -ny * si + nz * ci, dd = nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2], h = Math.max(0, nx * MEIO[0] + ny * MEIO[1] + nz * MEIO[2]);
      id.push(j * S + i); la.push(Math.asin(Math.max(-1, Math.min(1, y2)))); lo.push(Math.atan2(nx, z2) / TAU); dif.push(dd); esp.push(h ** 60); aro.push((1 - nz) ** 2.4); cob.push(a);
    }
    P = { S, id: Int32Array.from(id), la: Float32Array.from(la), lo: Float32Array.from(lo), dif: Float32Array.from(dif), esp: Float32Array.from(esp), aro: Float32Array.from(aro), cob: Float32Array.from(cob), vt: null, vn: null, vr: null };
    if (mapa) linhas();
  };
  const linhas = () => { const n = P.la.length, vt = new Int32Array(n), vn = new Int32Array(n), vr = new Int32Array(n); for (let q = 0; q < n; q++) { const f = 0.5 - P.la[q] / Math.PI; vt[q] = Math.min(mapa.h - 1, f * mapa.h | 0) * mapa.w; vn[q] = Math.min(511, f * 512 | 0) * 1024; vr[q] = Math.min(511, f * 512 | 0) * 1024; } P.vt = vt; P.vn = vn; P.vr = vr; };
  const terra = () => {
    if (placa) { if (placa.vivo()) { placa.desenha(lado, giro); return; } placa = null; preparar(); } // a placa de vídeo caiu: segue pelo processador
    const d = img.data, n = P.la.length, ter = mapa && pontosTerra(mapa), nuv = mapa && mapa.nuvem, rel = mapa && mapa.relevo, g0 = giro, gn = giro * 1.06 + 0.31, grade = !ter;
    for (let q = 0; q < n; q++) {
      let u = P.lo[q] + g0; u -= Math.floor(u); const dif = P.dif[q], luz = Math.max(0, dif), noite = Math.min(1, Math.max(0, -dif * 3 + 0.25));
      const t = ter ? ter[P.vt[q] + (u * mapa.w | 0)] / 255 : 0, rv = rel ? rel[P.vr[q] + (u * 1024 | 0)] / 255 : 0.5; let un = P.lo[q] + gn; un -= Math.floor(un);
      let cn = nuv ? (nuv[P.vn[q] + (un * 1024 | 0)] / 255 - 0.6) * 2.6 : 0; cn *= cn; cn = cn < 0 ? 0 : cn > 1 ? 1 : cn;
      const l = 0.07 + 0.93 * luz, ag = 1 - t;
      // oceano: fundo abissal, azul elétrico na luz, reflexo do sol
      let r = (1 + 8 * l) * ag, g = (5 + 30 * l) * ag, b = (20 + 92 * l) * ag;
      // continente: relevo em tons de gelo e azul, com o lado da noite levemente aceso
      const rl = 0.55 + rv * 0.75; r += t * ((70 + 120 * rv) * l * rl + 16 * noite); g += t * ((104 + 112 * rv) * l * rl + 26 * noite); b += t * ((170 + 70 * rv) * l * rl + 52 * noite);
      const e = P.esp[q] * ag * 210; r += e * 0.72; g += e * 0.86; b += e;
      if (grade) { const a1 = Math.abs(((P.la[q] * 12 / Math.PI) % 1 + 1) % 1 - 0.5), a2 = Math.abs(((u * 24) % 1) - 0.5); if (a1 > 0.484 || a2 > 0.484) { r += 6 * l + 2; g += 12 * l + 3; b += 24 * l + 6; } }
      const nb = cn * (0.08 + 0.92 * luz) * 0.6; r = r * (1 - nb) + 226 * nb; g = g * (1 - nb) + 234 * nb; b = b * (1 - nb) + 250 * nb;
      const at = P.aro[q] * (0.3 + 0.7 * luz); r += 59 * at * 1.1; g += 123 * at * 1.1; b += 245 * at * 1.1;
      const k = P.id[q] * 4; d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = P.cob[q] * 255;
    }
    ox.putImageData(img, 0, 0);
  };
  // o símbolo em azul gelo, em duas cópias: inteira (atrás) e apagada no miolo (na frente, para o globo continuar mandando)
  const abracar = () => {
    if (!simb || !R) return; const w = R * ABRACO.largura, h = w * simb.naturalHeight / simb.naturalWidth;
    const faz = (frente) => { const c = document.createElement('canvas'), k = c.getContext("2d"); c.width = Math.ceil(w * D); c.height = Math.ceil(h * D); k.scale(D, D); k.imageSmoothingQuality = "high"; k.drawImage(simb, 0, 0, w, h);
      k.globalCompositeOperation = "source-in"; const cor = k.createLinearGradient(0, 0, w, h); cor.addColorStop(0, "#d0ddef"); cor.addColorStop(0.55, "#7fa6ff"); cor.addColorStop(1, "#3b7bf5"); k.fillStyle = cor; k.fillRect(0, 0, w, h);
      if (frente) { k.globalCompositeOperation = "destination-in"; const m = k.createRadialGradient(w / 2, h / 2, R * 0.62, w / 2, h / 2, R); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, "#000"); k.fillStyle = m; k.fillRect(0, 0, w, h); } return c; };
    metades = { w, h, tras: faz(false), frente: faz(true) };
  };
  const desenhaAbraco = (c, cx, cy, op) => {
    const { w, h } = metades, m = c.width / 2, f = (1 - surge) ** 3, d = R * (ABRACO.fresta + ABRACO.abre * f); x.globalAlpha = surge * op;
    x.drawImage(c, 0, 0, m, c.height, cx - w / 2 - d, cy - h / 2, w / 2, h); x.drawImage(c, m, 0, m, c.height, cx + d, cy - h / 2, w / 2, h); x.globalAlpha = surge;
  };
  // de um ponto da Terra (coordenadas do mapa) para a tela
  const proj = (v, h = 1) => { const c = Math.cos(giro * TAU), s = Math.sin(giro * TAU), wx = v[0] * c - v[2] * s, wz = v[0] * s + v[2] * c, wy = v[1], yU = wy * ci - wz * si, nz = wy * si + wz * ci; return [CX + px * 14 + wx * R * h, CY + py * 10 - yU * R * h, nz, Math.hypot(wx, yU) * h]; };
  const medir = () => {
    const b = cv.parentElement.getBoundingClientRect(); if (!b.width || (Math.abs(b.width - W) < 1 && Math.abs(b.height - H) < 1)) return;
    W = b.width; H = b.height; D = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const cel = W < 900; R = cel ? Math.min(W * 0.4, H * 0.24) : Math.min(W * 0.225, H * 0.325); /* folga para o cérebro em volta: 1,13 raio para os lados e 1,29 para cima e para baixo */ CX = W / 2; CY = cel ? H * 0.63 : H * 0.53; if (medida) [R, CX, CY] = medida(W, H); montar(); preparar(); abracar(); tTerra = 0; pede();
  };
  const pinta = (t) => {
    quadro = 0; if (morto || !visivel) return; if (t - ult < 12 && !calmo) { pede(); return; } ult = t; const dt = Math.min(50, t - t0 || 16); t0 = t; surge = Math.min(1, surge + dt / 1600);
    if (!arrasto) { if (!calmo) giro += dt / 150000; giro += vel; vel *= 0.94; if (Math.abs(vel) < 1e-6) vel = 0; }
    const mx = rato ? (rato.x / W - 0.5) * 2 : 0, my = rato ? (rato.y / H - 0.5) * 2 : 0; if (!calmo) { px += (-mx - px) * 0.04; py += (-my - py) * 0.04; }
    if (t - tTerra > (placa ? 30 : 64) || calmo) { terra(); tTerra = t; }
    x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H); x.globalAlpha = surge;
    const cx = CX + px * 14, cy = CY + py * 10, azul = claro ? '0,64,200' : '127,166,255';
    // atmosfera por fora do disco
    const at = x.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.28); at.addColorStop(0, `rgba(59,123,245,${claro ? 0.34 : 0.42})`); at.addColorStop(0.35, `rgba(59,123,245,${claro ? 0.12 : 0.14})`); at.addColorStop(1, 'rgba(59,123,245,0)');
    x.fillStyle = at; x.beginPath(); x.arc(cx, cy, R * 1.28, 0, TAU); x.fill();
    if (metades) desenhaAbraco(metades.tras, cx, cy, ABRACO.tras * forca);
    x.imageSmoothingQuality = 'high'; x.drawImage(placa ? placa.cv : of, cx - R, cy - R, R * 2, R * 2);
    if (metades) { x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip(); desenhaAbraco(metades.frente, cx, cy, ABRACO.frente * forca); x.restore(); }
    // a rede por cima: o ponto atrás da Terra some, o arco sobe da superfície
    for (const n of N) { const [X, Y, z] = proj(n.v, 1.005); n.X = X; n.Y = Y; n.z = z; const k0 = n.cartao, dentro = rato && k0 && rato.x > k0[0] - 8 && rato.x < k0[0] + k0[2] + 8 && rato.y > k0[1] - 8 && rato.y < k0[1] + k0[3] + 40; n.cartao = null; const q = rato && z > 0.05 ? (dentro ? 1 : Math.max(0, 1 - Math.hypot(rato.x - X, rato.y - Y) / 175)) : 0; n.luz += (q - n.luz) * (calmo ? 1 : 0.12); }
    x.lineCap = 'round';
    for (const l of L) {
      const { a, b } = l, g = Math.max(a.luz, b.luz), alto = 0.08 + l.d * 0.09, s0 = Math.sin(l.d), pts = [];
      for (let k = 0; k <= 30; k++) { const u = k / 30, w1 = Math.sin((1 - u) * l.d) / s0, w2 = Math.sin(u * l.d) / s0, v = [a.v[0] * w1 + b.v[0] * w2, a.v[1] * w1 + b.v[1] * w2, a.v[2] * w1 + b.v[2] * w2]; pts.push(proj(v, 1 + alto * Math.sin(u * Math.PI))); }
      const vis = (p) => p[2] > 0 || p[3] > 1.002;
      for (let k = 0; k < 30; k++) { const p = pts[k], q = pts[k + 1]; if (!vis(p) || !vis(q)) continue; const fr = Math.min(1, Math.max(0.15, (p[2] + 0.25) * 1.4)); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.lineWidth = 1; x.strokeStyle = `rgba(${azul},${(0.3 + l.f * 0.05) * fr * (1 - g * 0.8)})`; x.stroke(); if (g > 0.02) { x.lineWidth = 1.2 + g * 0.6; x.strokeStyle = `rgba(${OURO},${g * 0.9 * fr})`; x.stroke(); } }
      // impulsos contínuos: três por ligação, em fluxo sem parada, com rastro curto (a posição desliza entre os pontos do arco)
      if (!calmo) { const at = (u) => { const f = u * 30, k = Math.min(29, f | 0), r = f - k, p = pts[k], q = pts[k + 1]; return [p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r, p[2] + (q[2] - p[2]) * r, p[3] + (q[3] - p[3]) * r]; };
        for (let m = 0; m < 3; m++) { let u = (l.o + m / 3 + t * 0.001 * l.v) % 1; if (l.volta) u = 1 - u;
          for (let j = 5; j >= 0; j--) { const uj = l.volta ? u + j * 0.011 : u - j * 0.011; if (uj < 0 || uj > 1) continue; const p = at(uj); if (!vis(p)) continue; const borda = Math.min(1, uj / 0.05, (1 - uj) / 0.05), a = borda * (1 - j / 6) * Math.min(1, Math.max(0.2, (p[2] + 0.25) * 1.4));
            x.fillStyle = g > 0.3 ? `rgba(${OURO2},${a})` : `rgba(190,212,255,${a * 0.85})`; x.beginPath(); x.arc(p[0], p[1], j ? 1.3 - j * 0.12 : 1.7, 0, TAU); x.fill(); } } }
    }
    for (const n of [...N].sort((a, b) => a.z - b.z)) {
      if (n.z < -0.02) continue; const fr = Math.min(1, n.z * 3 + 0.1), ap = n.n.tipo === 'aprovado', r0 = (ap ? 3.6 : 2.6) * (n === alvo ? 1.5 : 1 + n.luz * 0.4);
      x.fillStyle = n.luz > 0.04 ? `rgba(${OURO},${0.22 * n.luz * fr})` : `rgba(59,123,245,${0.2 * fr})`; x.beginPath(); x.arc(n.X, n.Y, r0 * 3.2, 0, TAU); x.fill();
      x.fillStyle = n.luz > 0.04 ? `rgba(${OURO2},${(0.6 + 0.4 * n.luz) * fr})` : `rgba(${ap ? '236,242,255' : '170,198,255'},${0.95 * fr})`; x.beginPath(); x.arc(n.X, n.Y, r0, 0, TAU); x.fill();
      if (ap) { x.lineWidth = 1; x.strokeStyle = `rgba(208,221,239,${0.7 * fr})`; x.beginPath(); x.arc(n.X, n.Y, r0 + 3.5, 0, TAU); x.stroke(); }
    }
    x.globalAlpha = 1;
    for (const n of N.filter((q) => q.img && q.luz > 0.04 && q.z > 0.05).sort((a, b) => a.luz - b.luz)) {
      const s = n === alvo ? 1 : Math.min(1, n.luz * 1.15), dx = n.X - cx, dy = n.Y - cy, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, w = (W < 900 ? 92 : 132) * (0.72 + 0.28 * s), h = w / Math.max(0.5, Math.min(1.8, n.n.prop || 0.8));
      let X = n.X + ux * (34 + w * 0.62) - w / 2, Y = n.Y + uy * (34 + h * 0.5) - h / 2; X = Math.max(10, Math.min(W - w - 10, X)); Y = Math.max(70, Math.min(H - h - 40, Y)); const a = Math.min(1, s * 1.5);
      x.globalAlpha = a; x.strokeStyle = `rgba(${OURO},${0.75 * s})`; x.lineWidth = 1; x.beginPath(); x.moveTo(n.X, n.Y); x.lineTo(Math.max(X, Math.min(X + w, n.X)), Math.max(Y, Math.min(Y + h, n.Y))); x.stroke();
      x.save(); x.shadowColor = `rgba(${OURO},${0.45 * s})`; x.shadowBlur = 22 * s; x.beginPath(); x.roundRect(X, Y, w, h, 7); x.fillStyle = claro ? '#e6ebf4' : '#1c1a18'; x.fill(); x.shadowColor = 'transparent'; x.clip();
      const iw = n.img.naturalWidth || n.img.width, ih = n.img.naturalHeight || n.img.height, k = Math.max(w / iw, h / ih); x.imageSmoothingQuality = 'high'; x.drawImage(n.img, X + w / 2 - iw * k / 2, Y + h / 2 - ih * k / 2, iw * k, ih * k); x.restore();
      x.beginPath(); x.roundRect(X, Y, w, h, 7); x.lineWidth = 1; x.strokeStyle = `rgba(${OURO2},${0.3 + 0.6 * s})`; x.stroke();
      if (s > 0.55) { x.font = '550 12.5px Archivo, system-ui, sans-serif'; x.fillStyle = claro ? '#14181f' : '#f2ede6'; x.fillText(n.n.nome, X, Y + h + 17, w + 60); x.font = '450 11.5px Archivo, system-ui, sans-serif'; x.fillStyle = claro ? '#5d6470' : '#a8a29a'; x.fillText(n.n.sub, X, Y + h + 32, w + 60); }
      x.globalAlpha = 1; n.cartao = [X, Y, w, h];
    }
    if (!calmo || surge < 1 || vel) pede();
  };
  const pede = () => { if (!quadro && !morto && visivel) quadro = requestAnimationFrame(pinta); };
  const local = (e) => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const quem = (p, f = 12) => N.find((n) => n.cartao && n.luz > 0.3 && p.x > n.cartao[0] && p.x < n.cartao[0] + n.cartao[2] && p.y > n.cartao[1] && p.y < n.cartao[1] + n.cartao[3]) || N.filter((n) => n.z > 0.05).sort((a, b) => Math.hypot(p.x - a.X, p.y - a.Y) - Math.hypot(p.x - b.X, p.y - b.Y)).find((n) => Math.hypot(p.x - n.X, p.y - n.Y) < f) || null;
  const naTerra = (p) => Math.hypot(p.x - CX - px * 14, p.y - CY - py * 10) < R;
  let ini = null;
  const move = (e) => { const p = local(e); if (arrasto) { const d = p.x - arrasto.x; giro -= d / (TAU * R); vel = -d / (TAU * R) * 0.6; arrasto = p; pede(); return; } if (e.pointerType !== 'mouse') return; rato = p; alvo = quem(p); cv.style.cursor = alvo ? 'pointer' : naTerra(p) ? 'grab' : ''; pede(); };
  const sai = () => { rato = null; alvo = null; pede(); };
  const baixo = (e) => { const p = local(e); ini = p; if (naTerra(p) && !quem(p)) { arrasto = p; vel = 0; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; } };
  const solta = (e) => { const p = local(e); if (arrasto) { arrasto = null; cv.style.cursor = 'grab'; pede(); } if (!ini || Math.hypot(p.x - ini.x, p.y - ini.y) > 8) return; const n = quem(p, 16); if (!n) { if (e.pointerType !== 'mouse') sai(); return; } if (e.pointerType !== 'mouse' && alvo !== n) { rato = p; alvo = n; pede(); return; } aoTocar(n.n); };
  cv.addEventListener('pointermove', move); cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !arrasto) sai(); }); cv.addEventListener('pointerdown', baixo); cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', () => { arrasto = null; });
  const o = new ResizeObserver(medir), io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; pede(); }), mo = new MutationObserver(() => { tema(); pede(); });
  o.observe(cv.parentElement); io.observe(cv); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] }); tema(); medir();
  if (abraco) { const i = new Image(); i.onload = () => { if (morto) return; simb = i; abracar(); pede(); }; i.src = abraco; }
  carregarMapa().then((m) => { if (morto) return; mapa = m; if (placa) placa.mapa(m); if (P) linhas(); tTerra = 0; pede(); });
  return () => { morto = true; cancelAnimationFrame(quadro); if (placa) placa.fim(); o.disconnect(); io.disconnect(); mo.disconnect(); };
}
