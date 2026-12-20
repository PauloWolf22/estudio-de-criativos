// Guia do estúdio: boas-vindas na primeira entrada e passo a passo que ilumina o botão de verdade em cada tela.
import { html, useState, useEffect, useRef } from './lib/preact-htm.js';
import { Ic, Pilula, ir } from './ui.js';
import { AUDIOS } from './guia-audios.js';
import { FALAS } from './guia-falas.js';
import { FundoFitas } from './rolagem.js';
import { CAPS, PASSOS } from './guia-passos.js';
import { marcaPropria } from './nucleo/conta.js';

let chama; export const abrirGuia = (o = {}) => chama && chama(o);
const visto = () => { try { return localStorage.guiaEstudio === '1'; } catch { return true; } }, marcaVisto = () => { try { localStorage.guiaEstudio = '1'; } catch { /* sem armazenamento */ } };
const capDaTela = () => { const r = location.hash.replace(/^#\//, '').split('/')[0]; return r === 'peca' ? 'editor' : r === 'logomarca' ? 'logo' : CAPS.some(([k]) => k === r) ? r : 'criar'; }, nomeCap = (k) => CAPS.find((c) => c[0] === k)[1];

// explicação em áudio: toca o MP3 gravado; sem ele, a voz do próprio aparelho lê o texto de guia-falas.js
const fala = () => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis), vozes = () => (fala() ? fala().getVoices().filter((v) => /^pt[-_]BR/i.test(v.lang)) : []), NOTA = (v) => (/natural|neural|premium|enhanced/i.test(v.name) ? 3 : /google|luciana/i.test(v.name) ? 2 : 1), melhorVoz = () => vozes().sort((a, b) => NOTA(b) - NOTA(a))[0];
const ONDAS = Array.from({ length: 26 }, (_, i) => Math.round(22 + 70 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))));
function Audio({ id }) {
  const src = AUDIOS[id], a = useRef(), [toca, setToca] = useState(false), [temVoz, setTemVoz] = useState(() => vozes().length > 0), le = !src && temVoz && FALAS[id];
  useEffect(() => { const f = fala(); if (!f) return; const v = () => setTemVoz(vozes().length > 0); v(); f.addEventListener('voiceschanged', v); return () => f.removeEventListener('voiceschanged', v); }, []);
  useEffect(() => { setToca(false); return () => { if (fala()) fala().cancel(); }; }, [id]);
  const clica = () => { if (src) return toca ? a.current.pause() : a.current.play().catch(() => setToca(false)); fala().cancel(); if (toca) return setToca(false); const u = new SpeechSynthesisUtterance(FALAS[id]); u.lang = 'pt-BR'; u.voice = melhorVoz(); u.rate = 1.02; u.onend = u.onerror = () => { if (a.fala === u) setToca(false); }; a.fala = u; setToca(true); fala().speak(u); };
  return html`<div class=${'audio' + (src || le ? '' : ' espera') + (toca ? ' toca' : '')}><button type="button" class="audio-bt" disabled=${!src && !le} aria-label=${toca ? 'Parar explicação' : 'Ouvir explicação'} onClick=${clica}><${Ic} n=${src || le ? (toca ? 'pausa' : 'play') : 'som'} t="16" /></button><span class="audio-on" aria-hidden="true">${ONDAS.map((h) => html`<i style=${`height:${h}%`} />`)}</span><span class="audio-t">${src || le ? (toca ? 'Tocando' : 'Ouvir') : 'Áudio em breve'}</span>${src && html`<audio key=${src} ref=${a} src=${src} preload="none" onPlay=${() => setToca(true)} onPause=${() => setToca(false)} onEnded=${() => setToca(false)} />`}</div>`;
}

// os celulares em 3D (feitos no Blender): 72 quadros de um giro, que vão e voltam sozinhos e acompanham o cursor
const QUADROS = 72, quadros = [], LuzViva = () => html`<span class="luz-viva" aria-hidden="true"><i /><i /><i /></span>`;
function Celulares() {
  const r = useRef(); useEffect(() => {
    const cv = r.current, x = cv.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, cx = cv.closest('.bv-cx'); let vivo = true, q = 0, mouse = null, pos = 42, ult = -1; cv.width = 760; cv.height = 920;
    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth > 0, perto = (i) => { for (let d = 0; d < QUADROS; d++) { if (pronto(i - d)) return i - d; if (pronto(i + d)) return i + d; } return -1; };
    const carrega = (i) => { if (!quadros[i]) { const m = quadros[i] = new Image(); m.decoding = 'async'; m.src = `marca/celular/${String(i + 1).padStart(4, '0')}.webp?v=2`; m.onerror = () => { quadros[i] = null; }; } return quadros[i]; };
    const pinta = () => { const i = Math.floor(pos), f = pos - i, a = perto(i); if (a < 0) return; const c = a + ':' + (pronto(i + 1) && a === i ? f.toFixed(2) : 0); if (c === ult) return; ult = c; x.clearRect(0, 0, 760, 920); x.globalAlpha = 1; x.drawImage(quadros[a], 0, 0); if (a === i && f > 0.02 && pronto(i + 1)) { x.globalAlpha = f; x.drawImage(quadros[i + 1], 0, 0); } };
    const um = carrega(42); um.addEventListener('load', pinta, { once: true }); if (pronto(42)) pinta(); if (calmo) return;
    const enche = async () => { for (const passo of [8, 4, 2, 1]) for (let i = 0; i < QUADROS; i += passo) { if (!vivo) return; const m = carrega(i); if (!m.complete) await new Promise((ok) => { m.addEventListener('load', ok, { once: true }); m.addEventListener('error', ok, { once: true }); }); } }; enche();
    const t0 = performance.now(), laco = (t) => { if (!vivo) return; q = requestAnimationFrame(laco); const alvo = mouse == null ? (0.5 + 0.5 * Math.sin((t - t0) / 2900 + 0.17)) * (QUADROS - 1) : mouse * (QUADROS - 1); pos += (alvo - pos) * (mouse == null ? 0.03 : 0.06); pinta(); }; q = requestAnimationFrame(laco);
    const mexe = (e) => { if (e.pointerType !== 'mouse') return; const b = cx.getBoundingClientRect(); mouse = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)); }, sai = () => { mouse = null; }; cx.addEventListener('pointermove', mexe); cx.addEventListener('pointerleave', sai);
    return () => { vivo = false; cancelAnimationFrame(q); cx.removeEventListener('pointermove', mexe); cx.removeEventListener('pointerleave', sai); };
  }, []);
  return html`<div class="cels" aria-hidden="true"><canvas ref=${r} /></div>`;
}

// o vídeo de apresentação: deitado no computador, em pé no celular
const VIDEO_DURA = '1 min e 30 s';
function Filme({ comecar, sair }) {
  const r = useRef(), [pe] = useState(() => innerHeight > innerWidth), [falhou, setFalhou] = useState(false), src = `marca/video/passo-a-passo-${pe ? 'celular' : 'computador'}`;
  useEffect(() => { const d = r.current; d.showModal(); const v = d.querySelector('video'); v.play().catch(() => {}); return () => { v.pause(); d.open && d.close(); }; }, []);
  return html`<dialog class=${'bv bv-filme' + (pe ? ' pe' : '')} ref=${r} aria-label="Vídeo do passo a passo" data-lenis-prevent onCancel=${(e) => { e.preventDefault(); sair(); }} onClick=${(e) => { if (e.target === r.current) sair(); }}><div class="bv-cx"><button type="button" class="bv-x" aria-label="Fechar" onClick=${sair}><${Ic} n="fechar" t="20" /></button>
    <video controls playsinline preload="metadata" poster=${src + '.jpg?v=3'} src=${src + '.mp4?v=3'} onError=${() => setFalhou(true)} />${falhou && html`<p class="bv-falha" role="alert">O vídeo não abriu. O guia na tela mostra as mesmas etapas.</p>`}
    <div class="bv-pe"><button type="button" class="acao" onClick=${() => comecar('inicio')}><${Ic} n="play" t="14" />Fazer o passo a passo na tela</button><button type="button" class="acao" onClick=${sair}>Começar a criar</button></div></div></dialog>`;
}

function BoasVindas({ comecar, sair, menu, filme }) {
  const r = useRef(); useEffect(() => { const d = r.current; d.showModal(); return () => d.open && d.close(); }, []);
  return html`<dialog class="bv" ref=${r} aria-label=${menu ? 'Guia do estúdio' : 'Boas-vindas'} data-lenis-prevent onCancel=${(e) => { e.preventDefault(); sair(); }} onClick=${(e) => { if (e.target === r.current) sair(); }}><div class="bv-cx"><${LuzViva} /><${FundoFitas} /><button type="button" class="bv-x" aria-label="Fechar" onClick=${sair}><${Ic} n="fechar" t="20" /></button>
    ${menu ? html`<div class="bv-menu"><h2>Por onde <em>começar?</em></h2><div class="bv-caps"><button type="button" class="bv-cap bv-cap-filme halo" onClick=${filme}><${Ic} n="play" t="14" /><span><b>Assistir ao vídeo</b><small>O caminho inteiro, em ${VIDEO_DURA}</small></span></button>${CAPS.map(([k, n, s]) => html`<button type="button" class=${'bv-cap halo' + (capDaTela() === k ? ' aqui' : '')} onClick=${() => comecar(k)}><${Ic} n="play" t="14" /><span><b>${n}</b><small>${s}</small></span><em>${PASSOS.filter((p) => p.cap === k).length}</em></button>`)}</div></div>`
    : html`<div class="bv-grade"><div class="bv-txt"><h2>Boas-vindas <em>ao estúdio.</em></h2><p>Veja para que serve cada botão: ${marcaPropria() ? 'como deixar com a sua marca, ' : 'como '}criar, incluir e trocar imagens, editar e baixar. Funciona no computador e no celular.</p>
      <button type="button" class="bv-play" onClick=${() => comecar('inicio')}><span class="bv-disco"><${Ic} n="play" t="26" /></span><span><b>Ver o passo a passo</b><small>${PASSOS.length} passos, pare quando quiser</small></span></button>
      <button type="button" class="bv-play bv-video" onClick=${filme}><span class="bv-disco"><${Ic} n="filme" t="20" /></span><span><b>Assistir ao vídeo</b><small>O caminho inteiro, em ${VIDEO_DURA}</small></span></button>
      <div class="bv-outros"><button type="button" class="acao" onClick=${() => comecar(null)}><${Ic} n="lista" t="16" />Escolher um capítulo</button><button type="button" class="acao" onClick=${sair}>Explorar por conta própria</button></div></div><${Celulares} /></div>`}</div></dialog>`;
}

const prende = (v, a, b) => Math.max(a, Math.min(b, v));
function Passeio({ i, vai, sair, capitulos }) {
  const p = PASSOS[i], luz = useRef(), cx = useRef(), [vazio, setVazio] = useState(false), doCap = PASSOS.filter((x) => x.cap === p.cap), n = doCap.indexOf(p) + 1;
  useEffect(() => {
    let vivo = true, q = 0, el = null, rolou = false, sem = false; const t0 = performance.now(); setVazio(false); cx.current.querySelector('.ps-corpo').scrollTop = 0;
    const tela = typeof p.tela === 'function' ? p.tela() : p.tela, aqui = location.hash.replace(/^#/, '') || '/'; if (tela && aqui !== tela) ir(tela); if (p.antes) p.antes();
    const laco = () => {
      if (!vivo) return; q = requestAnimationFrame(laco); const c = cx.current, l = luz.current; if (!c || !l) return;
      const W = innerWidth, H = innerHeight, cel = W < 760, w = c.offsetWidth, h = c.offsetHeight; if (!el || !el.isConnected) { el = [...document.querySelectorAll(p.alvo)].find((e) => e.offsetWidth > 4 && e.offsetHeight > 4) || (p.alvo.startsWith('.nav ') && document.querySelector('.nav .menu')) || null; rolou = false; }
      if (!el) { if (performance.now() - t0 > 2600 && !sem) { sem = true; setVazio(true); } l.style.opacity = 0; if (sem) { c.style.left = (cel ? 10 : W / 2 - w / 2) + 'px'; c.style.top = (cel ? H - h - 10 : H / 2 - h / 2) + 'px'; c.style.opacity = 1; } return; }
      if (!rolou) { rolou = true; if (!el.closest('.nav,.ed,.dock,.hero')) { const b = el.getBoundingClientRect(), topo = cel ? (el.closest('.etapa') ? 150 : 92) : Math.max(150, (H - b.height) / 2); scrollTo({ top: b.top + scrollY - topo, behavior: 'instant' }); } else if (el.closest('.nav,.hero')) scrollTo({ top: 0, behavior: 'instant' }); return; }
      const b = el.getBoundingClientRect(), m = 8, x0 = Math.max(6, b.left - m), y0 = prende(b.top - m, 6, H - 20), x1 = Math.min(W - 6, b.right + m), y1 = prende(b.bottom + m, y0 + 10, H - 6); let x, y;
      l.style.cssText = `opacity:1;transform:translate(${x0}px,${y0}px);width:${Math.max(0, x1 - x0)}px;height:${y1 - y0}px`;
      if (cel) { x = 10; y = y1 - Math.max(y0, h + 20) > Math.min(y1, H - h - 20) - y0 ? 10 : H - h - 10; }
      else if (W - x1 > w + 34) { x = x1 + 18; y = p.cap === 'marca' ? Math.max(16, H - h - 16) : prende(y0, 16, Math.max(16, H - h - 16)); } else if (x0 > w + 34) { x = x0 - w - 18; y = prende(y0, 16, Math.max(16, H - h - 16)); }
      else if (H - y1 > h + 34) { y = y1 + 18; x = prende((x0 + x1 - w) / 2, 16, W - w - 16); } else if (y0 > h + 34) { y = y0 - h - 18; x = prende((x0 + x1 - w) / 2, 16, W - w - 16); } else { x = W - w - 24; y = Math.max(16, H - h - 24); }
      c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.opacity = 1;
    }; laco(); return () => { vivo = false; cancelAnimationFrame(q); };
  }, [i]);
  useEffect(() => { const f = (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; const k = e.key; if (k === 'Escape') sair(); else if (k === 'ArrowRight') vai(i + 1); else if (k === 'ArrowLeft') vai(i - 1); else return; e.preventDefault(); e.stopPropagation(); }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true); }, [i]);
  const prox = PASSOS[i + 1], muda = prox && prox.cap !== p.cap;
  return html`<div class="passeio"><div class="ps-luz" ref=${luz} /><section class="ps-cx" ref=${cx} role="dialog" aria-label=${'Passo a passo: ' + p.titulo}><div class="ps-vidro" aria-hidden="true"><${LuzViva} /></div>
    <header><button type="button" class="ps-cap" aria-label=${'Capítulo ' + nomeCap(p.cap) + '. Trocar de capítulo'} onClick=${capitulos}><${Ic} n="lista" t="15" />${nomeCap(p.cap)}</button><span class="num">${n} de ${doCap.length}</span><button type="button" class="ps-x" aria-label="Fechar o guia" onClick=${sair}><${Ic} n="fechar" t="18" /></button></header>
    <div class="ps-corpo" data-lenis-prevent aria-live="polite"><h3>${p.titulo}</h3><p class="ps-para">${p.para}</p><ol>${p.como.map((t) => html`<li>${t}</li>`)}</ol>${p.dica && html`<p class="ps-dica">${p.dica}</p>`}${vazio && html`<p class="ps-dica">Esta parte aparece quando houver conteúdo na tela.</p>`}</div><${Audio} id=${p.id} />
    <div class="ps-anda"><i style=${`width:${n / doCap.length * 100}%`} /></div><footer><button type="button" class="acao" disabled=${!i} onClick=${() => vai(i - 1)}>Voltar</button><${Pilula} class="peq" onClick=${() => (prox ? vai(i + 1) : sair())}>${!prox ? 'Concluir' : muda ? 'Ir para ' + nomeCap(prox.cap) : 'Próximo'}<//></footer></section></div>`;
}

export function Guia() {
  const [m, setM] = useState(() => (visto() ? null : 'bv')), [i, setI] = useState(0); chama = (o) => setM(o.boas ? 'bv' : 'menu');
  const sair = () => { marcaVisto(); setM(null); }, comecar = (k) => { marcaVisto(); if (!k) return setM('menu'); setI(PASSOS.findIndex((p) => p.cap === k)); setM('passo'); };
  if (!m) return null; if (m === 'filme') return html`<${Filme} comecar=${comecar} sair=${sair} />`;
  return m === 'passo' ? html`<${Passeio} i=${i} vai=${(k) => { if (k >= 0 && k < PASSOS.length) setI(k); }} sair=${sair} capitulos=${() => setM('menu')} />` : html`<${BoasVindas} key=${m} menu=${m === 'menu'} filme=${() => { marcaVisto(); setM('filme'); }} comecar=${comecar} sair=${sair} />`;
}
