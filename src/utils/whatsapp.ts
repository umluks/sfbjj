export interface WhatsAppTargetStudent {
  nome: string;
  turma?: 'Kids' | 'Adulto';
  telefone?: string | null;
  contatoEmergenciaNome?: string | null;
  contatoEmergenciaTel?: string | null;
}

export interface ResolvedWhatsAppTarget {
  phone: string | null;
  isGuardian: boolean;
  contactName: string;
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
  const firstName = (student.nome || '').trim().split(' ')[0] || 'Aluno';
  const studentPhone = normalizeWhatsAppPhone(student.telefone);
  const guardianPhone = normalizeWhatsAppPhone(student.contatoEmergenciaTel);

  if (student.turma === 'Kids' && guardianPhone) {
    return {
      phone: guardianPhone,
      isGuardian: true,
      contactName: student.contatoEmergenciaNome?.trim() || `Responsável por ${firstName}`,
    };
  }

  if (studentPhone) {
    return {
      phone: studentPhone,
      isGuardian: false,
      contactName: firstName,
    };
  }

  if (guardianPhone) {
    return {
      phone: guardianPhone,
      isGuardian: true,
      contactName: student.contatoEmergenciaNome?.trim() || `Responsável por ${firstName}`,
    };
  }

  return {
    phone: null,
    isGuardian: student.turma === 'Kids',
    contactName: firstName,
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
 * Templates de texto em português para links manuais (wa.me) e fallback.
 */
export const WhatsAppMessageBuilders = {
  support: () =>
    'Olá, gostaria de obter mais informações sobre a Sagrada Família BJJ.',

  passwordReset: (identifier?: string) =>
    `Olá! Esqueci minha senha no Portal SFBJJ.\nMeu CPF/E-mail de cadastro é: ${identifier?.trim() || '[Não informado]'}.\nPoderiam me ajudar a redefinir?`,

  approval: (nome: string) =>
    `Oss, ${nome}! Seu cadastro no Portal Sagrada Família BJJ foi aprovado. Seu acesso já está liberado com CPF e senha cadastrada.`,

  paymentReminder: (nome: string, mesReferencia: string, valorFormatado: string) =>
    `Oss, ${nome}! Passando para lembrar da mensalidade de ${mesReferencia} (${valorFormatado}) na Sagrada Família BJJ. Qualquer dúvida, estamos à disposição!`,

  paymentOverdue: (nome: string, mesReferencia: string, valorFormatado: string) =>
    `Oss, ${nome}! Consta em nosso sistema a mensalidade de ${mesReferencia} (${valorFormatado}) em aberto na Sagrada Família BJJ. Podemos ajudar com a regularização?`,

  paymentConfirmed: (nome: string, mesReferencia: string, valorFormatado: string, dataPagamento: string) =>
    `Oss, ${nome}! Confirmamos o recebimento da sua mensalidade de ${mesReferencia} (${valorFormatado}) em ${dataPagamento}. Obrigado!`,

  graduation: (nome: string, novaFaixa: string, graus: number) =>
    `Parabéns, ${nome}! Sua graduação na Sagrada Família BJJ foi registrada: Faixa ${novaFaixa}${graus > 0 ? ` (${graus}º grau)` : ''}. Oss!`,

  absenceAlert: (nome: string, diasSemTreinar?: number) =>
    diasSemTreinar
      ? `Oss, ${nome}! Sentimos sua falta no tatame — já faz ${diasSemTreinar} dias desde seu último treino na Sagrada Família BJJ. Está tudo bem por aí?`
      : `Oss, ${nome}! Sentimos sua falta nos treinos da Sagrada Família BJJ. Esperamos você de volta no tatame!`,

  announcement: (titulo: string, mensagem: string) =>
    `📢 *Comunicado SFBJJ — ${titulo}*\n\n${mensagem}`,

  birthday: (nome: string) =>
    `Parabéns, ${nome}! A família Sagrada Família BJJ deseja muita saúde, paz e muitos anos de tatame. Oss!`,

  scheduleChange: (nome: string, detalhe: string) =>
    `Oss, ${nome}! Aviso sobre a grade de treinos da Sagrada Família BJJ: ${detalhe}`,
};
