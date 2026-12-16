// Acervo da casa: fotos do time, modelos aprovados e produtos da Tutory. A cópia do site público troca este arquivo por uma versão vazia.
// rosto = [topo da cabeça, queixo, centro x] em fração da foto. Serve para alinhar todo mundo pelo topo da cabeça.
const P = (arq, nome, w, h, rosto, tipo = 'pessoa', corta) => ({ id: arq, src: 'marca/fotos/' + arq, mini: 'marca/mini/' + arq, nome, w, h, rosto, tipo, corta });
const FOTOS_CASA = [
  ...[['questoes', 'Banco de questões', 548, 625], ['questao_tablet', 'Questões no tablet', 611, 741], ['aluno_tablet', 'Área do aluno', 620, 740], ['redacoes', 'Redações', 592, 703], ['faturamento', 'Faturamento', 545, 695],
    ['checkout', 'Checkout', 505, 627], ['maia', 'Maia, a IA', 448, 540], ['hub_mockup', 'Hub, monitor e celular', 697, 673], ['hub_card', 'Cartão da Hub', 558, 473], ['cronograma', 'Cronograma da semana', 892, 416]]
    .map(([a, n, w, h]) => ({ id: 'tela_' + a, src: `marca/telas/${a}.png`, mini: `marca/mini/${a}.png`, nome: n, w, h, rosto: null, tipo: 'tela' })),
  ...[['livro_mesa', 'Black Book na mesa', 676, 746], ['livro_fumaca', 'Livro caindo, luz âmbar', 803, 903], ['livro_spot', 'Black Book no spot', 1080, 1350]]
    .map(([a, n, w, h]) => ({ id: a, src: `marca/livros/${a}.jpg`, mini: `marca/mini/${a}.jpg`, nome: n, w, h, rosto: null, tipo: 'livro' })),
];

// Peças reais da casa que serviram de gabarito. `layout` diz qual modelo do sistema nasceu de cada uma.
const G = (arq, nome, campanha, layout, tema, fmt, ap) => ({ id: 'casa_' + arq, src: `marca/modelos/${arq}.jpg`, nome, campanha, layout, tema, formato: fmt, origem: 'casa', aprovado: !!ap });
const V = 'Vagas SDR e Closer', C1 = 'Carrossel Checkout', C2 = 'Carrossel Questões', PV = 'A parceria voltou', DV = 'Dobre suas vendas';
const MODELOS_DA_CASA = [
  G('Vagas_Feed_02_SDR', 'SDR', V, 'card', 'claro', 'feed', 1), G('Vagas_Feed_05_Espaco', 'Espaço', V, 'retrato', 'escuro', 'feed', 1), G('Vagas_Feed_04_Perfil', 'Perfil', V, 'card', 'claro', 'feed', 1),
  G('Vagas_Feed_03_Closer', 'Closer', V, 'retrato', 'escuro', 'feed', 1), G('Vagas_Feed_01_Ganhos', 'Ganhos', V, 'retrato', 'escuro', 'feed', 1), G('Vagas_Feed_06_Remuneracao', 'Remuneração', V, 'card', 'claro', 'feed', 1),
  G('Vagas_Story_01_Ganhos', 'Ganhos', V, 'retrato', 'escuro', 'stories', 1), G('Vagas_Story_02_SDR', 'SDR', V, 'card', 'claro', 'stories', 1), G('Vagas_Story_03_Closer', 'Closer', V, 'retrato', 'escuro', 'stories', 1),
  G('Vagas_Story_04_Perfil', 'Perfil', V, 'card', 'claro', 'stories', 1), G('Vagas_Story_05_Espaco', 'Espaço', V, 'retrato', 'escuro', 'stories', 1), G('Vagas_Story_06_Remuneracao', 'Remuneração', V, 'card', 'claro', 'stories', 1),
  G('Carrossel1_01_Capa', 'Capa', C1, 'card', 'claro', 'carrossel', 1), G('Carrossel1_02_Custo', 'Custo', C1, 'lista', 'escuro', 'carrossel', 1), G('Carrossel1_03_Taxa', 'Taxa', C1, 'numero', 'claro', 'carrossel', 1),
  G('Carrossel1_04_OrderBump', 'Order bump', C1, 'lista', 'escuro', 'carrossel', 1), G('Carrossel1_05_Pagamentos', 'Pagamentos', C1, 'lista', 'claro', 'carrossel', 1), G('Carrossel1_06_Volume', 'Volume', C1, 'numero', 'escuro', 'carrossel', 1), G('Carrossel1_07_CTA', 'Fecho', C1, 'fecho', 'escuro', 'carrossel', 1),
  G('Carrossel2_01_Capa_02', 'Capa', C2, 'card', 'claro', 'carrossel', 1), G('Carrossel2_02_Pratica', 'Prática', C2, 'tela', 'escuro', 'carrossel', 1), G('Carrossel2_03_SemAssinatura_02', 'Sem assinatura', C2, 'card', 'claro', 'carrossel', 1), G('Carrossel2_04_Parceria_02', 'Parceria', C2, 'recorte', 'escuro', 'carrossel', 1),
  G('Carrossel2_05_Simulados', 'Simulados', C2, 'tela', 'claro', 'carrossel', 1), G('Carrossel2_06_Maia', 'Maia', C2, 'lista', 'escuro', 'carrossel', 1), G('Carrossel2_07_Dados', 'Dados', C2, 'tela', 'claro', 'carrossel', 1), G('Carrossel2_08_CTA', 'Fecho', C2, 'fecho', 'escuro', 'carrossel', 1),
  G('BF_Equipe_Arte1_1080x1350', 'Equipe, arte 1', 'Black Friday humanizada', 'retrato', 'escuro', 'feed', 1), G('BF_v3_Modelo_B_1080x1350', 'Modelo B', 'Black Friday humanizada', 'coluna', 'escuro', 'feed', 1),
  G('Estrategia_ParceriaVoltou_01_PopUp_escuro_1920x900', 'Pop-up escuro', PV, 'recorte', 'escuro', 'popup'), G('Estrategia_ParceriaVoltou_02_PopUp_claro_1920x900', 'Pop-up claro', PV, 'recorte', 'claro', 'popup'), G('Estrategia_ParceriaVoltou_03_Feed_escuro_1080x1350', 'Feed escuro', PV, 'recorte', 'escuro', 'feed'), G('Estrategia_ParceriaVoltou_04_Feed_claro_1080x1350', 'Feed claro', PV, 'recorte', 'claro', 'feed'),
  G('01_PopUp_A_escuro_1920x900', 'Pop-up escuro', DV, 'card', 'escuro', 'popup'), G('02_PopUp_B_claro_1920x900', 'Pop-up claro', DV, 'card', 'claro', 'popup'), G('03_Feed_A_escuro_1080x1350', 'Feed escuro', DV, 'card', 'escuro', 'feed'), G('04_Feed_B_claro_1080x1350', 'Feed claro', DV, 'card', 'claro', 'feed'),
  G('Feed_claro_1080x1350', 'Feed claro', 'Limite do cartão', 'tela', 'claro', 'feed'), G('PopUp_escuro_1920x900', 'Pop-up escuro', 'Limite do cartão', 'tela', 'escuro', 'popup'), G('PerguntaHonesta_Feed_claro_1080x1350', 'Feed claro', 'Pergunta honesta', 'card', 'claro', 'feed'), G('PerguntaHonesta_PopUp_claro_1920x900', 'Pop-up claro', 'Pergunta honesta', 'card', 'claro', 'popup'),
  G('QuantasAprovacoes_Feed_claro_1080x1350', 'Feed claro', 'Quantas aprovações', 'numero', 'claro', 'feed'), G('QuantasAprovacoes_Feed_escuro_1080x1350', 'Feed escuro', 'Quantas aprovações', 'lista', 'escuro', 'feed'), G('LinkedIn_claro_02', 'LinkedIn claro', 'Integração', 'tela', 'claro', 'linkedin'), G('LinkedIn_escuro_02', 'LinkedIn escuro', 'Integração', 'tela', 'escuro', 'linkedin'),
  G('03_FEED_ANTES_DO_CARRINHO', 'Antes do carrinho', 'Black Book', 'coluna', 'blackbook', 'feed', 1), G('07_FEED_3_DIAS', 'Faltam 3 dias', 'Black Book', 'coluna', 'blackbook', 'feed', 1), G('07_POP_UP_3_DIAS', 'Faltam 3 dias', 'Black Book', 'coluna', 'blackbook', 'popup', 1),
  G('M5_Bastidor_e_tela_real_Feed_escuro_1080x1350', 'Bastidor e tela real', 'Nova marca', 'tela', 'escuro', 'feed'), G('M11_Tecnico_03_Feed_1080x1350', 'Técnico, página 3', 'Nova marca', 'tela', 'claro', 'carrossel'), G('M9_Prova_social_07_Feed_1080x1350', 'Prova social, página 7', 'Nova marca', 'numero', 'claro', 'carrossel'),
];

const PRODUTOS_CASA = [
  { id: 'hub', nome: 'Tutory Hub', linha: 'Cursos, checkout, questões', rotulo: 'TUTORY HUB' }, { id: 'mentoria', nome: 'Mentoria', linha: 'Cronograma, metas, alunos', rotulo: 'TUTORY MENTORIA' },
  { id: 'blackbook', nome: 'Black Book', linha: 'Campanha em preto e Gold', rotulo: 'BLACK BOOK' }, { id: 'marca', nome: 'Marca', linha: 'Institucional, vagas, eventos', rotulo: 'TUTORY' },
];

// Site público: escolhe pelo tipo da conta (a página recarrega ao entrar, então isto vale para a sessão toda).
const tutory = (() => { try { return JSON.parse(localStorage.contaEstudio || 'null').tipo === 'tutory'; } catch { return false; } })();
void MODELOS_DA_CASA; // modelos da casa têm gente do time: ficam fora do site
export const FOTOS = tutory ? FOTOS_CASA : [];
export const MODELOS_CASA = [];
export const PRODUTOS = tutory ? PRODUTOS_CASA : [
  { id: 'hub', nome: 'Produto ou serviço', linha: 'Venda, lançamento, oferta', rotulo: '' },
  { id: 'mentoria', nome: 'Educação', linha: 'Curso, aula, conteúdo', rotulo: '' },
  { id: 'marca', nome: 'Marca', linha: 'Institucional, valores, time', rotulo: '' },
  { id: 'blackbook', nome: 'Premium', linha: 'Campanha em preto e dourado', rotulo: '' },
];
