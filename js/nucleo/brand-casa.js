// Brand Tutory: a camada que vem antes de tudo. Cada diretriz diz de onde saiu. O que foi superado fica como histórico,
// para ninguém resgatar uma referência antiga achando que ainda vale.
import { S } from './dados.js';

export const HIERARQUIA = [
  ['Diretrizes oficiais de brand', 'Valem sempre. Só cedem a uma campanha especial registrada, como a Black Book.'],
  ['Modelos aprovados da marca', 'Os que passaram pela aprovação aqui dentro.'],
  ['Referências de campanha', 'Modelos da casa e o que você enviou.'],
  ['Recomendações dos conselheiros', 'Corrigem a peça sem passar por cima das três de cima.'],
  ['Briefing da criação', 'Copy, formato e o que você escolher à mão entram como estão, dentro da marca.'],
];

const F1 = 'Padrão de carrossel aprovado, dez/2026', F2 = 'Resumo de marca, 17 a 19/11/2026', F3 = 'Direção de arte, out/2026', F4 = 'Pedidos registrados do Paulo', F5 = 'Decisão de 11/12/2026', F6 = 'Rebranding 2026, apresentação oficial', F7 = 'Deck comercial da Tutory, 2026', F8 = 'Criativos do Drive, set a dez/2026';
// auto: o conselheiro de brand mede isso em toda peça
export const DIRETRIZES = [
  { g: 'Identidade visual', t: 'Logo oficial, pequena, no alto. Preta no claro, branca no escuro.', f: F2, auto: true },
  { g: 'Identidade visual', t: 'Em peça social, o perfil @tutoryoficial assina no lugar da logo.', f: F1, auto: true },
  { g: 'Cores', t: 'Azul #0040C8 no claro e #7FA6FF no escuro. Apoio em #020308, #3B7BF5, #D0DDEF, #FDFDFE e #BCBABA.', f: F1, auto: true },
  { g: 'Identidade visual', t: 'O símbolo é o cérebro redesenhado em ângulos. Não redesenhar, distorcer nem trocar a cor fora de preto, branco e azul.', f: F6 },
  { g: 'Cores', t: 'Dourado só na campanha Black Book.', f: F3, auto: true },
  { g: 'Tipografia', t: 'Manrope em tudo. Título em 800, final da frase em 300 itálico azul, apoio em 300.', f: F1, auto: true },
  { g: 'Estilo fotográfico', t: 'Gente real do time, em luz natural. Nunca gerar rosto.', f: F2 },
  { g: 'Estilo fotográfico', t: 'Cabeça e tronco inteiros, topo da cabeça alinhado entre as fotos.', f: F4, auto: true },
  { g: 'Estilo fotográfico', t: 'Não repetir o mesmo rosto dentro da campanha.', f: F4, auto: true },
  { g: 'Direção de arte', t: 'Um só destaque por peça e bastante respiro.', f: F3 },
  { g: 'Direção de arte', t: 'Elemento tem que parecer o que é: boleto parece boleto, tela é a tela real da plataforma.', f: F2 },
  { g: 'Direção de arte', t: 'Efeito sempre discreto. Na dúvida, reduzir.', f: F4 },
  { g: 'Linguagem', t: 'A copy entra como veio. Nunca inventar texto, número, preço ou depoimento.', f: F1 },
  { g: 'Linguagem', t: 'Autoridade sem autoelogio: em vez de "a melhor plataforma do mercado", mostrar quem já escolheu.', f: F6, auto: true },
  { g: 'Linguagem', t: 'Direta, em segunda pessoa, falando com quem ensina. Sem travessão e sem emoji.', f: F3, auto: true },
  { g: 'Posicionamento', t: 'Plataforma para professores e mentores venderem e acompanharem alunos, feita por quem entende de educação.', f: 'Folder do HUB, abr/2026' },
  { g: 'Posicionamento', t: 'Focada em educação, feita para ensinar. Plataforma genérica é feita para vender.', f: F7 },
  { g: 'Posicionamento', t: 'Ecossistema: Hub, Mentoria, Academy, Pay e Experience.', f: F7 },
  { g: 'Posicionamento', t: 'Escada de produtos: mentoria, infoproduto na Hub e as duas juntas.', f: 'Folder do HUB, abr/2026' },
  { g: 'Elementos gráficos', t: 'Fundo prata ou preto com luz azul, cartões numerados 01, 02, 03 e CTA em pílula.', f: F1 },
  { g: 'Composição', t: 'Um objeto real como herói (distintivo, balança, tela, pessoa), título no alto com um trecho em azul, apoio curto e pílula na base.', f: F8 },
  { g: 'Composição', t: 'Margem lateral de 80 px. Stories com 200 px livres no alto e 260 px na base.', f: F1, auto: true },
  { g: 'Composição', t: 'Carrossel alterna páginas claras e escuras, com um fundo inteiro por página.', f: F1, auto: true },
  { g: 'Padrões de comunicação', t: 'Cada canal tem o seu CTA. TikTok e LinkedIn usam a frase de anúncio.', f: F5, auto: true },
  { g: 'Padrões de comunicação', t: 'As versões claras são as mais usadas pela equipe.', f: F2 },
];
export const HISTORICO = [
  { t: 'HUB em laranja e amarelo', d: 'Folder e estande de abril de 2026, com degradê laranja, amarelo e fundo preto.', p: 'Desde outubro a Hub usa o azul da marca. Só volta com orientação sua.', f: 'Folder do HUB e estande do congresso' },
  { t: 'Dourado institucional', d: 'Cenografia do congresso de março de 2026: tecido e luz dourados.', p: 'É projeto de evento, não guia de marca. O dourado ficou reservado ao Black Book.', f: 'Apresentação v8 do congresso' },
  { t: 'Fogo, laranja neon e "taxa de 4,5%"', d: 'Anúncios estáticos de agosto de 2025 ao começo de 2026.', p: 'Visual anterior ao rebranding e taxa vencida: o deck atual diz 7%. Não usar como modelo.', f: 'Drive, Início do ano, Estáticos' },
  { t: 'Azul-petróleo na aplicação de cor', d: 'Tons #00364A, #427484 e #6AB9CE em telas internas do site de rebranding.', p: 'A paleta oficial do mesmo site é a de azul elétrico. Os dois não combinam.', f: F6 },
  { t: 'Gilroy nos títulos', d: 'Está na apresentação do rebranding e foi padrão até novembro de 2026.', p: 'O carrossel aprovado em dezembro trocou por Manrope. Gilroy segue na logo.', f: F2 },
  { t: 'Paleta Caderno e "Ensinar é humano"', d: 'Proposta de marca de novembro, com traço à mão e marca-texto.', p: 'Aguarda validação da diretoria. Não entra como regra até lá.', f: 'Nova marca, v6' },
];
// números que a Tutory já publica. Qualquer outro número na copy pede confirmação antes de aprovar.
export const FATOS = [['3.700', 'mentores, professores e cursinhos no ecossistema'], ['280', 'milhões de reais transacionados pela Tutory Pay'], ['7%', 'de taxa de transação, mais R$ 2 por venda'], ['795', 'TB de vídeos transmitidos'], ['5', 'milhões de questões inclusas'], ['18x', 'de parcelamento no checkout'], ['12x', 'no boleto parcelado com a TMB'], ['24h', 'de atendimento da Maia ao aluno']];
export const FONTE_FATOS = F7;
export const VENCIDOS = [[/4[,.]5\s*%/, 'Taxa de 4,5% é antiga. O deck atual diz 7% mais R$ 2.'], [/99\s*%\s*off/i, '"99% OFF" é texto de demonstração da tela, não oferta.']];
export const AUTOELOGIO = /\b(a|o) melhor (plataforma|do mercado|do brasil)|n[ºo°]\s?1 |l[ií]der (de|do|no) (mercado|setor)/i;
// números da copy que a Tutory ainda não publicou em material próprio. Contagem de um dígito não conta
export function numerosSoltos(t) {
  const l = t.match(/(R\$\s?)?\d[\d.,]*\s?(%|x\b|mil\b|milh[õo]es|bilh[õo]es|tb\b|h\b)?/gi) || [];
  return [...new Set(l.map((x) => x.trim().replace(/[.,]$/, '')).filter((x) => { const d = x.replace(/\s|R\$/gi, '').toLowerCase(); if (/^\d$/.test(d) || /^0\d$/.test(d)) return false; return !FATOS.some(([f]) => { const k = f.toLowerCase(), so = (s) => s.replace(/milh[õo]es|mil|tb/g, ''); return d === k || so(d) === k; }); }))];
}
// o material que deu origem a tudo isto. Fica como atalho: nada foi copiado para cá.
export const ORIGENS = [];

export const extras = () => (S.brand && S.brand.extras) || [];
export const todasDiretrizes = () => [...extras().map((x) => ({ id: x.id, g: x.g, t: x.t, f: x.f || 'Incluída por você', sua: true })), ...DIRETRIZES];
export const GRUPOS = [...new Set(DIRETRIZES.map((d) => d.g))];
export const textoBrand = () => todasDiretrizes().map((d) => '- ' + d.t).join('\n');
