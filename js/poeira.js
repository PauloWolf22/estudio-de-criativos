// Poeira espacial do estúdio inteiro: partículas azuis bem leves, atrás de todas as telas.
// Três profundidades: as de perto andam mais com a rolagem e com o mouse. Para quando a aba some e respeita "reduzir movimento".
export function poeira() {
  const cv = document.createElement('canvas'); cv.className = 'poeira'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv);
  const x = cv.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; let W = 0, H = 0, D = 1, pts = [], quadro = 0, t0 = 0, mx = 0, my = 0, px = 0, py = 0, claro = false;
  const acaso = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(9157);
  const medir = () => {
    W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    const n = Math.min(240, Math.round(W * H / 7200)); while (pts.length < n) { const z = acaso(); pts.push({ x: acaso(), y: acaso(), z: z < 0.62 ? 0.25 : z < 0.9 ? 0.55 : 1, v: 0.4 + acaso() * 0.6, f: acaso() * 7, d: (acaso() - 0.5) * 0.6 }); } pts.length = n; pede();
  };
  const pinta = (t) => {
    quadro = 0; if (document.hidden) return; if (t - t0 < 33 && !calmo) { pede(); return; } const dt = Math.min(80, t - t0 || 33); t0 = t;
    claro = document.documentElement.dataset.tema === 'claro'; px += (mx - px) * 0.05; py += (my - py) * 0.05;
    const rola = scrollY, cor = claro ? '0,64,200' : '127,166,255', forca = claro ? 0.32 : 0.55; x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
    for (const p of pts) {
      if (!calmo) { p.y -= dt * 0.0000075 * p.v * (0.5 + p.z); p.x += dt * 0.000002 * p.d; }
      const X = ((p.x * W - px * p.z * 22) % W + W) % W, Y = ((p.y * H - rola * p.z * 0.06 - py * p.z * 14) % H + H) % H, b = calmo ? 0.8 : 0.5 + 0.5 * Math.sin(t / 2100 * p.v + p.f), r = 0.45 + p.z * 0.95;
      x.fillStyle = `rgba(${cor},${forca * (0.25 + 0.75 * p.z) * b})`; x.beginPath(); x.arc(X, Y, r, 0, 6.2832); x.fill();
      if (p.z === 1 && b > 0.8) { x.fillStyle = `rgba(${cor},${0.08 * b})`; x.beginPath(); x.arc(X, Y, r * 4, 0, 6.2832); x.fill(); }
    }
    if (!calmo) pede();
  };
  const pede = () => { if (!quadro) quadro = requestAnimationFrame(pinta); };
  addEventListener('resize', medir); addEventListener('scroll', () => { if (calmo) pede(); }, { passive: true });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5; } }, { passive: true });
  document.addEventListener('visibilitychange', pede); new MutationObserver(pede).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] }); medir();
}
