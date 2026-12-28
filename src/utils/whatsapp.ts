import type { Gender } from '@/domain/models/student';
import { buildPixQrPageUrl, DEFAULT_PIX_KEY, generatePixBrCode, parseCurrencyValue } from '@/utils/pix';

export interface WhatsAppTargetStudent {
  nome: string;
  turma?: 'Kids' | 'Adulto';
  genero?: Gender;
  telefone?: string | null;
  contatoEmergenciaNome?: string | null;
  contatoEmergenciaTel?: string | null;
}

export interface ResolvedWhatsAppTarget {
  phone: string | null;
  isGuardian: boolean;
  contactName: string;
  genero?: Gender;
}

export interface WhatsAppRecipientContext {
  isGuardian?: boolean;
  contactName?: string;
  genero?: Gender;
}

const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

/**
 * Extrai nome e sobrenome (primeiro nome + último sobrenome) de um nome completo.
 */
export function getFirstAndLastName(fullName?: string | null, fallback = 'Aluno'): string {
  const cleaned = (fullName || '').trim();
  if (!cleaned) return fallback;
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

/**
 * Formata competência "YYYY-MM" para "Mês/AAAA" (ex.: "2026-12" -> "Dezembro/2026").
 */
export function formatWhatsAppMonthRef(mesReferencia: string): string {
  const trimmed = (mesReferencia || '').trim();
  const match = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;

  const [, year, monthStr] = match;
  const monthIndex = Number(monthStr) - 1;
  const monthName = MONTH_NAMES_PT[monthIndex];
  return monthName ? `${monthName}/${year}` : trimmed;
}

/**
 * Formata data "YYYY-MM-DD" para "DD/MM/AAAA" (ex.: "2026-12-28" -> "28/12/2026").
 */
export function formatWhatsAppDate(dateStr: string): string {
  const trimmed = (dateStr || '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;

  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/**
 * Monta saudação e referência ao aluno conforme destinatário (aluno adulto ou responsável Kids).
 */
function buildRecipientLabels(nomeAluno: string, recipient?: WhatsAppRecipientContext) {
  const isFemale = recipient?.genero === 'Feminino';
  const alunoWord = isFemale ? 'aluna' : 'aluno';
  const studentFirstName = getFirstAndLastName(nomeAluno, alunoWord);
  const isGuardian = Boolean(recipient?.isGuardian);
  const rawContact = (recipient?.contactName || '').trim();
  const guardianName = rawContact.startsWith('Responsável por ')
    ? 'Responsável'
    : getFirstAndLastName(rawContact, '');
  const greetingName = isGuardian && guardianName ? guardianName : studentFirstName;

  return {
    studentFirstName,
    isGuardian,
    greetingName,
    artigo: isFemale ? 'a' : 'o',
    doDa: isFemale ? 'da' : 'do',
    proPra: isFemale ? 'pra' : 'pro',
    alunoWord,
    bemVindo: isFemale ? 'bem-vinda' : 'bem-vindo',
  };
}

/**
 * Normaliza um número de telefone brasileiro para o padrão internacional DDI+DDD+Número (apenas dígitos).
 * Retorna null quando o número não possui tamanho válido (12 ou 13 dígitos com DDI 55).
 */
export function normalizeWhatsAppPhone(phone?: string | null): string | null {
  if (!phone) return null;

  let digits = phone.replace(/\D/g, '');
  if (!digits) return null;

  // Remove zero à esquerda de DDD (ex: 061...)
  if (digits.startsWith('0') && (digits.length === 11 || digits.length === 12)) {
    digits = digits.slice(1);
  }

  // Adiciona DDI 55 se vier apenas DDD + número
  if (digits.length === 10 || digits.length === 11) {
    digits = `55${digits}`;
  }

  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    return digits;
  }

  return null;
}

/**
 * Resolve o telefone de destino respeitando a regra da categoria Kids (prioriza responsável legal).
 */
export function resolveStudentWhatsAppTarget(student: WhatsAppTargetStudent): ResolvedWhatsAppTarget {
  const displayName = getFirstAndLastName(student.nome, student.genero === 'Feminino' ? 'Aluna' : 'Aluno');
  const studentPhone = normalizeWhatsAppPhone(student.telefone);
  const guardianPhone = normalizeWhatsAppPhone(student.contatoEmergenciaTel);
  const genderField = student.genero ? { genero: student.genero } : {};

  if (student.turma === 'Kids' && guardianPhone) {
    return {
      phone: guardianPhone,
      isGuardian: true,
      contactName: student.contatoEmergenciaNome?.trim() || `Responsável por ${displayName}`,
      ...genderField,
    };
  }

  if (studentPhone) {
    return {
      phone: studentPhone,
      isGuardian: false,
      contactName: displayName,
      ...genderField,
    };
  }

  if (guardianPhone) {
    return {
      phone: guardianPhone,
      isGuardian: true,
      contactName: student.contatoEmergenciaNome?.trim() || `Responsável por ${displayName}`,
      ...genderField,
    };
  }

  return {
    phone: null,
    isGuardian: student.turma === 'Kids',
    contactName: displayName,
    ...genderField,
  };
}

/**
 * Constrói uma URL oficial wa.me com mensagem codificada.
 */
export function buildWhatsAppUrl(phone: string, message?: string): string {
  const normalized = normalizeWhatsAppPhone(phone) || phone.replace(/\D/g, '');
  const baseUrl = `https://wa.me/${normalized}`;
  if (!message?.trim()) {
    return baseUrl;
  }
  return `${baseUrl}?text=${encodeURIComponent(message.trim())}`;
}

/**
 * Monta as linhas padronizadas de pagamento Pix (chave, link do QR Code e Copia e Cola).
 */
function buildPixPaymentLines(params: {
  chavePix: string;
  pixCode: string;
  titulo: string;
  valorFormatado: string;
}): string[] {
  const qrCodeUrl = buildPixQrPageUrl({
    pixCode: params.pixCode,
    titulo: params.titulo,
    valor: params.valorFormatado,
    chavePix: params.chavePix,
  });

  return [
    `• Chave Pix: *${params.chavePix}*`,
    `• QR Code Pix: ${qrCodeUrl}`,
    '',
    'Pix Copia e Cola:',
    params.pixCode,
  ];
}

/**
 * Templates de texto em português para links manuais (wa.me) e fallback.
 */
export const WhatsAppMessageBuilders = {
  support: () =>
    'Olá! Gostaria de saber mais informações sobre a *Distrito61 BJJ*.',

  passwordReset: (identifier?: string) =>
    `Olá! Esqueci minha senha no Portal Distrito61 BJJ.\nMeu CPF/E-mail de cadastro é: ${identifier?.trim() || '[Não informado]'}.\nConseguem me ajudar a redefinir?`,

  studentContact: (nome: string, recipient?: WhatsAppRecipientContext) => {
    const { studentFirstName, isGuardian, greetingName, artigo, alunoWord } = buildRecipientLabels(nome, recipient);
    if (isGuardian) {
      return `Olá, *${greetingName}*! Tudo bem? Aqui é da equipe *Distrito61 BJJ*, falando sobre ${artigo} ${alunoWord} *${studentFirstName}*.`;
    }
    return `Oss, *${greetingName}*! Tudo bem? Aqui é da equipe *Distrito61 BJJ*.`;
  },

  approval: (nome: string, recipient?: WhatsAppRecipientContext) => {
    const { studentFirstName, isGuardian, greetingName, bemVindo } = buildRecipientLabels(nome, recipient);
    if (isGuardian) {
      return [
        `Olá, *${greetingName}*! Tudo bem?`,
        `O cadastro de *${studentFirstName}* no Portal *Distrito61 BJJ* já foi aprovado!`,
        '',
        'Agora é só acessar usando o CPF e a senha cadastrados. Esperamos vocês no tatame!',
      ].join('\n');
    }

    return [
      `Oss, *${greetingName}*! Seja muito ${bemVindo} à *Distrito61 BJJ*!`,
      'Seu cadastro no Portal Distrito61 BJJ já foi aprovado.',
      '',
      'Agora é só entrar usando seu CPF e a senha que você cadastrou. Te esperamos no tatame!',
    ].join('\n');
  },

  paymentReminder: (
    nome: string,
    mesReferencia: string,
    valorFormatado: string,
    recipient?: WhatsAppRecipientContext,
    chavePix: string = DEFAULT_PIX_KEY
  ) => {
    const { studentFirstName, isGuardian, greetingName, doDa } = buildRecipientLabels(nome, recipient);
    const mesFormatado = formatWhatsAppMonthRef(mesReferencia);
    const pixCode = generatePixBrCode({
      chavePix,
      valor: parseCurrencyValue(valorFormatado),
      txId: `SFBJJ${mesReferencia.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`,
    });

    const pixLines = buildPixPaymentLines({
      chavePix,
      pixCode,
      titulo: `Mensalidade ${mesFormatado}`,
      valorFormatado,
    });

    if (isGuardian) {
      return [
        `Olá, *${greetingName}*! Tudo bem?`,
        `Passando só pra lembrar da mensalidade ${doDa} *${studentFirstName}* na *Distrito61 BJJ*:`,
        `• Referente a *${mesFormatado}*`,
        `• Valor: *${valorFormatado}*`,
        ...pixLines,
        '',
        'Se já tiver feito o pagamento, pode mandar o comprovante por aqui mesmo ou desconsiderar. Qualquer coisa, só chamar!',
      ].join('\n');
    }

    return [
      `Oss, *${greetingName}*!`,
      'Passando só pra lembrar da sua mensalidade da *Distrito61 BJJ*:',
      `• Referente a *${mesFormatado}*`,
      `• Valor: *${valorFormatado}*`,
      ...pixLines,
      '',
      'Se já pagou, pode mandar o comprovante por aqui mesmo ou desconsiderar. Qualquer coisa, só chamar!',
    ].join('\n');
  },

  paymentOverdue: (
    nome: string,
    mesReferencia: string,
    valorFormatado: string,
    recipient?: WhatsAppRecipientContext,
    chavePix: string = DEFAULT_PIX_KEY
  ) => {
    const { studentFirstName, isGuardian, greetingName, doDa } = buildRecipientLabels(nome, recipient);
    const mesFormatado = formatWhatsAppMonthRef(mesReferencia);
    const pixCode = generatePixBrCode({
      chavePix,
      valor: parseCurrencyValue(valorFormatado),
      txId: `SFBJJ${mesReferencia.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`,
    });

    const pixLines = buildPixPaymentLines({
      chavePix,
      pixCode,
      titulo: `Mensalidade ${mesFormatado}`,
      valorFormatado,
    });

    if (isGuardian) {
      return [
        `Olá, *${greetingName}*! Tudo bem?`,
        `Vimos aqui que a mensalidade de *${mesFormatado}* ${doDa} *${studentFirstName}* (*${valorFormatado}*) ainda está em aberto na *Distrito61 BJJ*.`,
        ...pixLines,
        '',
        'Se precisar de alguma ajuda pra acertar, é só chamar por aqui!',
      ].join('\n');
    }

    return [
      `Oss, *${greetingName}*! Tudo certo?`,
      `Vimos aqui que a mensalidade de *${mesFormatado}* (*${valorFormatado}*) ainda está em aberto na *Distrito61 BJJ*.`,
      ...pixLines,
      '',
      'Se precisar de uma força ou quiser acertar por aqui, só dar um alô!',
    ].join('\n');
  },

  paymentConfirmed: (
    nome: string,
    mesReferencia: string,
    valorFormatado: string,
    dataPagamento: string,
    recipient?: WhatsAppRecipientContext
  ) => {
    const { studentFirstName, isGuardian, greetingName, doDa } = buildRecipientLabels(nome, recipient);
    const mesFormatado = formatWhatsAppMonthRef(mesReferencia);
    const dataFormatada = formatWhatsAppDate(dataPagamento);

    if (isGuardian) {
      return [
        `Olá, *${greetingName}*! Tudo certo por aqui.`,
        `Já confirmamos o pagamento da mensalidade ${doDa} *${studentFirstName}* na *Distrito61 BJJ*:`,
        `• Referente a *${mesFormatado}*`,
        `• Valor: *${valorFormatado}*`,
        `• Pago em: *${dataFormatada}*`,
        '',
        'Valeu demais!',
      ].join('\n');
    }

    return [
      `Oss, *${greetingName}*! Tudo certo por aqui.`,
      'Já confirmamos o pagamento da sua mensalidade da *Distrito61 BJJ*:',
      `• Referente a *${mesFormatado}*`,
      `• Valor: *${valorFormatado}*`,
      `• Pago em: *${dataFormatada}*`,
      '',
      'Valeu demais e bons treinos no tatame!',
    ].join('\n');
  },

  graduation: (nome: string, novaFaixa: string, graus: number, recipient?: WhatsAppRecipientContext) => {
    const { studentFirstName, isGuardian, greetingName } = buildRecipientLabels(nome, recipient);
    const faixaTexto = `Faixa ${novaFaixa}${graus > 0 ? ` (${graus}º grau)` : ''}`;

    if (isGuardian) {
      return [
        `Olá, *${greetingName}*! Que notícia boa!`,
        `A nova graduação de *${studentFirstName}* na *Distrito61 BJJ* já foi registrada:`,
        `• *${faixaTexto}*`,
        '',
        'Parabéns pela dedicação no tatame! Oss!',
      ].join('\n');
    }

    return [
      `Parabéns, *${greetingName}*!`,
      'Sua nova graduação na *Distrito61 BJJ* já foi registrada:',
      `• *${faixaTexto}*`,
      '',
      'Todo esforço no tatame vale a pena. Oss!',
    ].join('\n');
  },

  absenceAlert: (nome: string, diasSemTreinar?: number, recipient?: WhatsAppRecipientContext) => {
    const { studentFirstName, isGuardian, greetingName, doDa } = buildRecipientLabels(nome, recipient);

    if (isGuardian) {
      return diasSemTreinar
        ? `Olá, *${greetingName}*! Tudo bem?\nSentimos falta ${doDa} *${studentFirstName}* no tatame — já faz *${diasSemTreinar} dias* do último treino na *Distrito61 BJJ*. Tá tudo certo por aí?`
        : `Olá, *${greetingName}*! Tudo bem?\nSentimos falta ${doDa} *${studentFirstName}* nos treinos da *Distrito61 BJJ*. Esperamos vocês de volta no tatame!`;
    }

    return diasSemTreinar
      ? `Oss, *${greetingName}*! Sentimos sua falta no tatame.\nJá faz *${diasSemTreinar} dias* do seu último treino na *Distrito61 BJJ*. Tá tudo bem por aí? Bora voltar pros treinos!`
      : `Oss, *${greetingName}*! Sentimos sua falta nos treinos da *Distrito61 BJJ*.\nTá tudo bem por aí? Bora voltar pro tatame!`;
  },

  announcement: (titulo: string, mensagem: string) =>
    `*Comunicado Distrito61 BJJ — ${titulo}*\n\n${mensagem}`,

  birthday: (nome: string, recipient?: WhatsAppRecipientContext) => {
    const { studentFirstName } = buildRecipientLabels(nome, recipient);
    return `Parabéns, *${studentFirstName}*!\nA família *Distrito61 BJJ* te deseja muita saúde, paz e muitos anos de tatame com a gente. Aproveita muito o seu dia! Oss!`;
  },

  scheduleChange: (nome: string, detalhe: string, recipient?: WhatsAppRecipientContext) => {
    const { isGuardian, greetingName } = buildRecipientLabels(nome, recipient);
    const saudacao = isGuardian ? `Olá, *${greetingName}*!` : `Oss, *${greetingName}*!`;
    return `${saudacao} Passando pra avisar sobre a grade de treinos da *Distrito61 BJJ*:\n${detalhe}`;
  },

  campaignCharge: (
    nome: string,
    tituloCampanha: string,
    valorFormatado: string,
    options?: {
      detalhe?: string | null;
      chavePix?: string | null;
      dataLimite?: string | null;
      recipient?: WhatsAppRecipientContext;
    }
  ) => {
    const { studentFirstName, isGuardian, greetingName, doDa } = buildRecipientLabels(nome, options?.recipient);
    const lines = [
      isGuardian ? `Olá, *${greetingName}*! Tudo bem?` : `Oss, *${greetingName}*! Tudo certo?`,
      isGuardian
        ? `Passando pra enviar a cobrança de *${tituloCampanha}* ${doDa} *${studentFirstName}* na *Distrito61 BJJ*:`
        : `Passando pra enviar a cobrança de *${tituloCampanha}* na *Distrito61 BJJ*:`,
      `• Valor: *${valorFormatado}*`,
    ];

    const effectivePix = options?.chavePix?.trim() || DEFAULT_PIX_KEY;
    const pixCode = generatePixBrCode({
      chavePix: effectivePix,
      valor: parseCurrencyValue(valorFormatado),
      txId: `SFBJJCAMP`,
    });

    if (options?.detalhe?.trim()) {
      lines.push(`• Detalhe: ${options.detalhe.trim()}`);
    }
    if (options?.dataLimite?.trim()) {
      lines.push(`• Prazo: ${formatWhatsAppDate(options.dataLimite)}`);
    }
    lines.push(
      ...buildPixPaymentLines({
        chavePix: effectivePix,
        pixCode,
        titulo: tituloCampanha,
        valorFormatado,
      })
    );

    lines.push('', 'Assim que pagar, pode mandar o comprovante por aqui mesmo. Qualquer dúvida, só chamar!');
    return lines.join('\n');
  },

  campaignPaymentConfirmed: (
    nome: string,
    tituloCampanha: string,
    valorFormatado: string,
    dataPagamento: string,
    recipient?: WhatsAppRecipientContext
  ) => {
    const { studentFirstName, isGuardian, greetingName, doDa } = buildRecipientLabels(nome, recipient);
    const dataFormatada = formatWhatsAppDate(dataPagamento);

    if (isGuardian) {
      return [
        `Olá, *${greetingName}*! Tudo certo por aqui.`,
        `Confirmamos o pagamento de *${tituloCampanha}* ${doDa} *${studentFirstName}* na *Distrito61 BJJ*:`,
        `• Valor: *${valorFormatado}*`,
        `• Pago em: *${dataFormatada}*`,
        '',
        'Valeu demais!',
      ].join('\n');
    }

    return [
      `Oss, *${greetingName}*! Tudo certo por aqui.`,
      `Confirmamos o pagamento de *${tituloCampanha}* na *Distrito61 BJJ*:`,
      `• Valor: *${valorFormatado}*`,
      `• Pago em: *${dataFormatada}*`,
      '',
      'Valeu demais e bons treinos!',
    ].join('\n');
  },
};
