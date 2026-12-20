// Acesso por tempo: o cronômetro discreto na lateral direita e a tela de quando as horas acabam.
import { html, useState, useEffect, useRef } from '../lib/preact-htm.js';
import { fimDoPrazo, conferirPrazo, fecharPorPrazo } from '../nucleo/conta.js';
import { agora } from '../nucleo/nuvem.js';
import { RECUPERAR_SENHA } from '../config.js';
import { fitas } from '../fitas.js';
import { dizer } from '../ui.js';

const FIM_PERTO = 30 * 60000, dd = (n) => String(n).padStart(2, '0');
export const acabou = () => { try { return localStorage.prazoAcabou === '1'; } catch { return false; } };

export function Cronometro() {
  const [falta, setFalta] = useState(() => fimDoPrazo() - Date.now()), m = useRef({ avisos: {}, confere: 0, fechando: false, salvou: false });
  useEffect(() => {
    if (!fimDoPrazo()) return; let vivo = true; const e = m.current;
    const bate = async () => {
      const f = fimDoPrazo(), r = f - Date.now(); if (!f) return; setFalta(r);
      for (const [min, t] of [[30, 'Faltam 30 minutos deste acesso. Baixe o que quiser levar.'], [5, 'Faltam 5 minutos deste acesso.']]) if (r > 0 && r <= min * 60000 && r > min * 60000 - 60000 && !e.avisos[min]) { e.avisos[min] = 1; dizer(t, null, 9000); }
      if (r > 0 && r < 20000 && !e.salvou) { e.salvou = true; agora().catch(() => {}); } // sobe o que faltar antes de fechar
      if (e.fechando || (r > 0 && Date.now() - e.confere < 300000) || (r <= 0 && Date.now() - e.confere < 4000)) return;
      e.confere = Date.now(); e.fechando = true;
      try { const fim = await conferirPrazo(); if (fim <= Date.now()) return await fecharPorPrazo(); if (fim - Date.now() > FIM_PERTO) { e.avisos = {}; e.salvou = false; } } catch { /* sem internet: a tela já está fechada pelo relógio daqui; confere de novo em instantes */ }
      e.fechando = false; if (vivo) setFalta(fimDoPrazo() - Date.now());
    };
    bate(); const t = setInterval(bate, 1000), v = () => document.visibilityState === 'visible' && bate(); document.addEventListener('visibilitychange', v);
    return () => { vivo = false; clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, []);
  if (!fimDoPrazo()) return null;
  if (falta <= 0) return html`<div class="prazo-fim"><${Acabou} /></div>`;
  const s = Math.ceil(falta / 1000), h = Math.floor(s / 3600), min = Math.floor(s / 60) % 60;
  return html`<div class=${'prazo' + (falta <= FIM_PERTO ? ' perto' : '')} role="timer" aria-label=${`Faltam ${h} horas e ${min} minutos deste acesso`} title="Tempo que falta deste acesso"><i aria-hidden="true" style=${`--r:${Math.min(1, falta / 86400000)}`} /><span aria-hidden="true"><b>${dd(h)}</b><b>${dd(min)}</b><b>${dd(s % 60)}</b></span></div>`;
}

export function Acabou() {
  const fd = useRef();
  useEffect(() => { delete document.documentElement.dataset.tema; const l = fitas(fd.current); return () => l && l.fim(); }, []);
  const volta = () => { delete localStorage.prazoAcabou; location.hash = ''; location.reload(); };
  return html`<main class="entrada acabou"><div class="entrada-fundo"><canvas ref=${fd} aria-hidden="true" /></div>
    <section class="entrada-vidro" role="alertdialog" aria-labelledby="acabou-t"><img class="entrada-logo" src="marca/logos/tutory_branca.png" alt="Tutory" />
      <h1 id="acabou-t">Seu tempo terminou</h1><p class="entrada-ajuda">O que você criou continua guardado com a Tutory. Para voltar a usar o estúdio, fale com a gente.</p>
      <a class="entrada-botao acabou-bt" href=${RECUPERAR_SENHA} target="_blank" rel="noopener">Falar com a Tutory</a><button type="button" class="acabou-volta" onClick=${volta}>Voltar ao login</button></section></main>`;
}
