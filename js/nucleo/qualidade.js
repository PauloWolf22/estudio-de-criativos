// Controle de qualidade antes da aprovação: doze critérios, cada um com a evidência ao lado. Sem nota e sem promessa de resultado.
import { S } from './dados.js';
import { semMarca } from './motor.js';
import { formato } from './marca.js';
import { VENCIDOS, AUTOELOGIO, numerosSoltos } from './brand.js';
import { olhar } from './aplicar.js';
import { contextoDe, recuperar, grade, gradeIgual, textoDe, vetor, parecido, conselhosDe, titulosDe } from './memoria.js';

export const ESTADO_Q = { atende: 'Atende', ajustar: 'Ajustar', confirmar: 'Confirmar', sem: 'Sem base' };
const liso = (t) => semMarca(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
const pg1 = (p, i) => p.paginas.length > 1 ? ` (página ${i + 1})` : '';

export async function conferir(p) {
  const pags = []; for (let i = 0; i < p.paginas.length; i++) pags.push(await olhar(p, i)); const ign = S.conselho.ignorados[p.id] || [], todos = pags.flatMap((x) => x.achados), abertos = todos.filter((a) => !ign.includes(a.pagina + '/' + a.id));
  const c = contextoDe(p), rec = recuperar({ ...c, foraId: p.id }, 5), out = [], F = formato(p.formatoId);
  const poe = (id, nome, estado, evidencia, como = '') => out.push({ id, nome, estado, evidencia, como });
  const por = (id, nome, chaves, bom, quem) => { const l = abertos.filter((a) => (chaves.includes(a.chave) || quem && a.quem === quem && !chaves.length) && a.nivel !== 'baixo'); if (l.length) poe(id, nome, 'ajustar', l.slice(0, 2).map((a) => a.titulo + pg1(p, a.pagina)).join('. ') + (l.length > 2 ? `. E mais ${l.length - 2}` : ''), l[0].rotulo || l[0].porque); else poe(id, nome, 'atende', typeof bom === 'function' ? bom() : bom); };

  // 1 briefing: a copy pedida está toda na arte, e os números são conhecidos
  const faltam = []; p.paginas.forEach((g, i) => { const k = g.campos || {}, arte = liso(g.camadas.filter((x) => x.texto && x.vis !== false).map((x) => x.texto).join(' ')); for (const [n, v] of [['título', k.titulo], ['apoio', k.apoio], ['número', k.numero], ...(k.itens || []).map((t) => ['item', t])]) if (v && !arte.includes(liso(v))) faltam.push(n + pg1(p, i)); });
  const soltos = numerosSoltos(textoDe(p)), venc = VENCIDOS.find(([r]) => r.test(textoDe(p)));
  if (faltam.length) poe('briefing', 'Aderência ao briefing', 'confirmar', `Mudou em relação à copy do briefing: ${[...new Set(faltam)].slice(0, 4).join(', ')}.`, 'Se a troca foi de propósito, é só confirmar.');
  else if (soltos.length) poe('briefing', 'Aderência ao briefing', 'confirmar', `A copy entrou inteira. Números que não estão no deck da Tutory: ${soltos.slice(0, 4).join(', ')}.`, 'Confirme a fonte de cada um.'); else poe('briefing', 'Aderência ao briefing', 'atende', 'A copy do briefing está inteira na arte.');
  // 2 marca
  if (venc) poe('marca', 'Consistência com a marca', 'ajustar', venc[1], 'Troque pelo dado atual.'); else if (AUTOELOGIO.test(textoDe(p))) poe('marca', 'Consistência com a marca', 'ajustar', 'Autoelogio direto na copy.', 'O rebranding pede mostrar quem já escolheu, em vez de dizer que é a melhor.');
  else por('marca', 'Consistência com a marca', ['fonte', 'cor', 'dourado', 'peso', 'sem-logo', 'travessao', 'seta-texto', 'foto-proibida'], 'Fonte, cor, logo e escrita dentro do padrão.');
  por('composicao', 'Composição', ['sobreposto', 'vazio', 'excesso', 'ritmo'], () => `${Math.round(pags[0].m.livre * 100)}% de respiro, sem nada sobreposto.`);
  por('hierarquia', 'Hierarquia visual', ['hierarquia'], () => pags[0].m.hierarquia ? `Título ${pags[0].m.hierarquia.toFixed(1).replace('.', ',')} vezes maior que o segundo texto.` : 'Um texto só, sem disputa.');
  por('clareza', 'Clareza da mensagem', ['leitura', 'nota', 'titulo-longo', 'titulo-linhas', 'cliche', 'contraste-retorico'], () => `${pags[0].m.palavras} palavras${p.paginas.length > 1 ? ' na capa' : ''}, cerca de ${Math.round(pags[0].m.leitura)} segundos de leitura.`);
  por('legibilidade', 'Legibilidade', ['contraste', 'pequeno'], () => `Menor contraste em ${Math.min(...pags.map((x) => x.m.contrasteMin ?? 21)).toFixed(1).replace('.', ',')} para 1 e menor texto com ${Math.min(...pags.map((x) => x.m.menorTexto ?? 99)).toFixed(1).replace('.', ',')} pontos no celular.`);
  const temFoto = p.paginas.some((g) => g.camadas.some((x) => x.tipo === 'img' && ['foto', 'tela'].includes(x.papel) && x.vis !== false));
  if (temFoto) por('fotografia', 'Qualidade fotográfica', ['rosto-texto', 'rosto-cortado', 'rosto-repetido', 'filtro', 'foto-proibida'], 'Rosto inteiro e livre de texto, com tratamento leve.'); else poe('fotografia', 'Qualidade fotográfica', 'sem', 'A peça não usa foto.');
  if (p.w !== F.w || p.h !== F.h) poe('formato', 'Adequação ao formato', 'confirmar', `Está em ${p.w} × ${p.h}, e ${F.nome} pede ${F.w} × ${F.h}.`); else por('formato', 'Adequação ao formato', ['area-segura'], `${p.w} × ${p.h}, com tudo dentro da área segura.`);
  const semCta = abertos.filter((a) => ['sem-cta', 'cta'].includes(a.chave)); if (semCta.length) poe('cta', 'Presença do CTA', semCta[0].chave === 'sem-cta' ? 'ajustar' : 'confirmar', semCta[0].titulo + '. ' + semCta[0].porque, semCta[0].rotulo); else poe('cta', 'Presença do CTA', 'atende', 'CTA presente, no padrão do canal.');
  // 10 conselhos
  const cs = conselhosDe(p), ap = cs.filter((x) => x.estado === 'aplicado').length, fora = ign.length, altos = abertos.filter((a) => a.nivel === 'alto').length, rever = abertos.filter((a) => a.nivel === 'medio').length;
  poe('conselhos', 'Aplicação dos conselhos', altos ? 'ajustar' : rever ? 'confirmar' : 'atende', `${ap} aplicados, ${fora} dispensados e ${altos + rever} em aberto.`, altos || rever ? 'Aplicar conselhos resolve o que for automático.' : '');
  // 11 e 12: perto do que já foi aprovado, sem ser cópia
  const g0 = grade(p, p.paginas[0]), perto = rec.aprovados.map((x) => ({ ...x, g: gradeIgual(g0, x.m.dna.grades[0]) })).sort((a, b) => b.g - a.g)[0];
  if (!perto) poe('similaridade', 'Semelhança com os aprovados', 'sem', 'Ainda não há modelo aprovado neste contexto.'); else poe('similaridade', 'Semelhança com os aprovados', 'atende', `A mais próxima é ${perto.m.codigo}: ${Math.round(perto.g * 100)}% da estrutura da capa no mesmo lugar. ${perto.por.slice(0, 2).join(' e ')}.`.replace('.  ', '. '));
  const tit = titulosDe(p.paginas[0]), tx = liso(tit && tit.texto), ft = p.paginas[0].fotoId, gemeas = [];
  for (const m of S.memoria.aprovados) if (m.pecaId !== p.id && m.dna.grades[0] && gradeIgual(g0, m.dna.grades[0]) > 0.85 && (ft && m.dna.fotoId === ft || parecido(vetor(m.texto), vetor(textoDe(p))) > 0.85)) gemeas.push(m.codigo);
  for (const q of S.pecas) if (q.id !== p.id && q.formatoId === p.formatoId && q.paginas[0].layout === p.paginas[0].layout && ft && q.paginas[0].fotoId === ft && liso((titulosDe(q.paginas[0]) || {}).texto) === tx && !gemeas.includes(q.codigo)) gemeas.push(q.codigo);
  if (gemeas.length) poe('originalidade', 'Originalidade', 'ajustar', `Quase igual a ${gemeas.slice(0, 3).join(', ')}: mesma estrutura, com a mesma foto ou a mesma copy.`, 'Troque o modelo ou a foto. A ideia é herdar a lógica, não a arte.'); else poe('originalidade', 'Originalidade', 'atende', 'Não repete nenhuma peça nem modelo aprovado.');

  const f = []; const m0 = pags[0].m; if (m0.hierarquia >= 2) f.push('O título manda na peça'); if (m0.contrasteMin >= 7) f.push('Leitura fácil mesmo em tela ruim'); if (m0.livre > 0.35 && m0.livre < 0.75) f.push('Respiro bem dosado'); if (m0.leitura <= 8) f.push('Mensagem lida em poucos segundos'); if (m0.camadas.some((x) => x.pessoa)) f.push('Gente real'); if (perto && perto.g > 0.35) f.push(`Segue uma estrutura já aprovada (${perto.m.codigo})`);
  return { em: Date.now(), criterios: out, fortes: f.length ? f : out.filter((x) => x.estado === 'atende').slice(0, 3).map((x) => x.nome), problemas: out.filter((x) => x.estado === 'ajustar'), pendentes: out.filter((x) => x.estado === 'confirmar'), atendidos: out.filter((x) => x.estado === 'atende').length };
}
