// Grava a logo em PNG ou JPEG fora da tela principal: a página não trava nem fica lenta se a pessoa trocar de aba.
import { pintarImagem } from './nucleo/vetor.js';
onmessage = async ({ data: { n, d, o } }) => { try { postMessage({ n, blob: await pintarImagem(d, o) }); } catch (e) { postMessage({ n, erro: e.message }); } };
