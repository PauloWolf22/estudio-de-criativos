// Modo do estúdio. 'casa' é o estúdio da Tutory neste PC; a cópia do site público (pasta site/) troca CLIENTE para true:
// aí entra a tela de login e os dados ficam no navegador de quem usa, separados por conta.
export const CLIENTE = true;
// Beta com login: entra com a conta real e lê a nuvem, mas nada do que for feito sobe para ela.
export const BETA = false;
// Sobe um número quando os logins são trocados: todos os aparelhos saem e o estúdio de teste recomeça do zero (recomeco.js).
export const ACESSO = 2;
// Para onde vai o "Esqueci minha senha" enquanto não existe recuperação de verdade (fica para a etapa com servidor).
export const RECUPERAR_SENHA = 'https://www.tutory.com.br/';
// Prévia: abre a Personalização sem login, só para aprovação neste computador.
export const PREVIA = false;
