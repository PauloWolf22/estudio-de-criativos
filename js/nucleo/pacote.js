// Base da conta Tutory no site: as peças, versões, fotos, referências e o acervo do estúdio do PC, publicados
// criptografados em pacote/ (AES-GCM). A chave sai da senha da conta no login e fica guardada neste navegador como
// chave não exportável; sem ela, os arquivos publicados são ilegíveis. As imagens descem uma a uma, quando aparecem.
const enc = new TextEncoder();
const limpo = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const BANCO = 'estudio-chaves';

export async function derivar(login, senha) {
  const b = await crypto.subtle.importKey('raw', enc.encode(limpo(login) + ':' + senha), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('estudio-tutory-pacote-v1'), iterations: 250000, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}
const banco = () => new Promise((ok, erro) => { const r = indexedDB.open(BANCO, 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
async function op(modo, f) { const d = await banco(); return new Promise((ok, erro) => { const t = d.transaction('k', modo), q = f(t.objectStore('k')); t.oncomplete = () => ok(q.result); t.onerror = () => erro(t.error); }); }
export const guardarChave = (K) => op('readwrite', (s) => s.put(K, 'tutory'));
export const lerChave = () => op('readonly', (s) => s.get('tutory')).catch(() => null);
export const esquecerChave = () => op('readwrite', (s) => s.delete('tutory')).catch(() => {});

async function abrirBin(K, buf) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 0, 12) }, K, new Uint8Array(buf, 12)); }
let K = null, arquivos = {};
const urls = new Map();
export const normal = (s) => { let k = String(s).replace(/^\.?\//, ''); try { k = decodeURI(k); } catch { /* já decodificado */ } return k; };
export const temArquivo = (s) => typeof s === 'string' && !!arquivos[normal(s)];
// endereço blob: de um arquivo do pacote (desce, abre e guarda na memória da página)
export function urlDe(s) {
  const k = normal(s), a = arquivos[k]; if (!a) return Promise.resolve(s);
  if (!urls.has(k)) urls.set(k, fetch('pacote/' + a[0]).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((b) => abrirBin(K, b)).then((d) => URL.createObjectURL(new Blob([d], { type: a[1] })))
    .catch(() => { urls.delete(k); return s; }));
  return urls.get(k);
}
// lê o índice; null quando não há pacote publicado ou a chave não abre (senha trocada)
export async function abrir(chave) {
  const r = await fetch('pacote/indice.bin', { cache: 'no-cache' }).catch(() => null); if (!r || !r.ok) return null;
  let gz; try { gz = await abrirBin(chave, await r.arrayBuffer()); } catch { return false; }
  const base = JSON.parse(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  K = chave; arquivos = base.arquivos || {}; return base;
}
