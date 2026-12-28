import { supabase } from '@/infrastructure/lib/supabaseClient';
import {
  buildPixQrPageUrl,
  DEFAULT_PIX_KEY,
  generatePixBrCode,
  parseCurrencyValue,
} from '@/utils/pix';
import {
  buildWhatsAppUrl,
  formatWhatsAppDate,
  formatWhatsAppMonthRef,
  resolveStudentWhatsAppTarget,
  WhatsAppMessageBuilders,
  type WhatsAppTargetStudent,
} from '@/utils/whatsapp';

export type WhatsAppEventType =
  | 'aprovacao_cadastro'
  | 'lembrete_mensalidade'
  | 'cobranca_atraso'
  | 'confirmacao_pagamento'
  | 'aviso_graduacao'
  | 'alerta_ausencia'
  | 'comunicado_geral'
  | 'aniversario'
  | 'alteracao_aula'
  | 'contato_manual';

export const WHATSAPP_TEMPLATES: Record<Exclude<WhatsAppEventType, 'contato_manual'>, string> = {
  aprovacao_cadastro: 'd61_aprovacao_cadastro',
  lembrete_mensalidade: 'd61_lembrete_mensalidade',
  cobranca_atraso: 'd61_cobranca_atraso',
  confirmacao_pagamento: 'd61_confirmacao_pagamento',
  aviso_graduacao: 'd61_aviso_graduacao',
  alerta_ausencia: 'd61_alerta_ausencia',
  comunicado_geral: 'd61_comunicado_geral',
  aniversario: 'd61_aniversario',
  alteracao_aula: 'd61_alteracao_aula',
};

export interface SendWhatsAppPayload {
  to: string;
  type?: 'template' | 'text';
  templateName?: string;
  languageCode?: string;
  parameters?: string[];
  text?: string;
}

export interface WhatsAppLogEntry {
  aluno_id?: number;
  telefone_destino: string;
  nome_usuario?: string;
  tipo_evento: WhatsAppEventType;
  template_nome?: string;
  modo: 'api' | 'manual';
  status: 'Sucesso' | 'Falha' | 'Entregue' | 'Lido';
  message_id?: string;
  erro?: string;
  enviado_por?: string;
}

export interface WhatsAppStudentInput extends WhatsAppTargetStudent {
  id: number;
  whatsappOptIn?: boolean;
}

export interface WhatsAppDispatchResult {
  success: boolean;
  message?: string;
  messageId?: string;
  manualUrl?: string;
}

export class WhatsAppService {
  /**
   * Grava log de auditoria na tabela logs_envio_whatsapp.
   */
  async recordLog(entry: WhatsAppLogEntry): Promise<void> {
    try {
      const { error } = await supabase.from('logs_envio_whatsapp').insert([
        {
          aluno_id: entry.aluno_id || null,
          telefone_destino: entry.telefone_destino,
          nome_usuario: entry.nome_usuario || null,
          tipo_evento: entry.tipo_evento,
          template_nome: entry.template_nome || null,
          modo: entry.modo,
          status: entry.status,
          message_id: entry.message_id || null,
          erro: entry.erro || null,
          enviado_por: entry.enviado_por || 'Sistema SFBJJ',
        },
      ]);

      if (error) {
        console.warn('[WhatsAppService] Erro ao salvar log de WhatsApp:', error.message);
      }
    } catch (err: unknown) {
      console.error('[WhatsAppService] Exceção ao gravar log de WhatsApp:', err);
    }
  }

  /**
   * Invoca a Edge Function send-whatsapp (Meta Cloud API).
   */
  async sendViaApi(payload: SendWhatsAppPayload): Promise<{ success: boolean; messageId?: string; message?: string }> {
    const { data, error } = await supabase.functions.invoke('send-whatsapp', {
      body: payload,
    });

    if (error || (data && !data.success)) {
      let detailedError: string | undefined;
      const errWithContext = error as { context?: { json?: () => Promise<{ error?: string }> } } | null;
      if (errWithContext?.context && typeof errWithContext.context.json === 'function') {
        try {
          const body = await errWithContext.context.json();
          if (body?.error) detailedError = body.error;
        } catch {
          // ignora se o corpo não for JSON
        }
      }
      throw new Error(
        detailedError || data?.error || error?.message || 'Falha ao enviar mensagem via WhatsApp Cloud API'
      );
    }

    return {
      success: true,
      messageId: data?.messageId || undefined,
      message: data?.message || 'Mensagem WhatsApp enviada com sucesso',
    };
  }

  /**
   * Abre o WhatsApp Web/App com mensagem pré-preenchida e registra ação manual.
   */
  async openManualWhatsApp(
    student: WhatsAppStudentInput,
    message: string,
    tipoEvento: WhatsAppEventType = 'contato_manual',
    enviadoPor?: string
  ): Promise<WhatsAppDispatchResult> {
    const target = resolveStudentWhatsAppTarget(student);
    if (!target.phone) {
      const errorMsg = 'Aluno (ou responsável) não possui telefone WhatsApp válido cadastrado.';
      await this.recordLog({
        aluno_id: student.id,
        telefone_destino: 'não-cadastrado',
        nome_usuario: student.nome,
        tipo_evento: tipoEvento,
        modo: 'manual',
        status: 'Falha',
        erro: errorMsg,
        enviado_por: enviadoPor,
      });
      return { success: false, message: errorMsg };
    }

    const manualUrl = buildWhatsAppUrl(target.phone, message);
    if (typeof window !== 'undefined') {
      window.open(manualUrl, '_blank', 'noopener,noreferrer');
    }

    await this.recordLog({
      aluno_id: student.id,
      telefone_destino: target.phone,
      nome_usuario: student.nome,
      tipo_evento: tipoEvento,
      modo: 'manual',
      status: 'Sucesso',
      enviado_por: enviadoPor,
    });

    return { success: true, manualUrl, message: 'WhatsApp aberto para envio manual.' };
  }

  /**
   * Sanitiza parâmetros de template conforme regras da Meta Cloud API
   * (proíbe quebras de linha, tabs, >4 espaços consecutivos e strings vazias).
   */
  private sanitizeTemplateParameter(value: unknown): string {
    const normalized = String(value ?? '')
      .replace(/[\r\n\t]+/g, ' • ')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, 1024);
    return normalized || '-';
  }

  /**
   * Núcleo unificado de disparo automático via template oficial com fallback informativo de link manual.
   */
  private async dispatchTemplateEvent(
    student: WhatsAppStudentInput,
    tipoEvento: Exclude<WhatsAppEventType, 'contato_manual'>,
    parameters: string[],
    fallbackText: string,
    enviadoPor?: string
  ): Promise<WhatsAppDispatchResult> {
    if (student.whatsappOptIn === false) {
      const errorMsg = 'Aluno optou por não receber notificações automáticas via WhatsApp (LGPD opt-out).';
      return { success: false, message: errorMsg };
    }

    const target = resolveStudentWhatsAppTarget(student);
    if (!target.phone) {
      const errorMsg = 'Aluno (ou responsável) não possui telefone WhatsApp válido cadastrado.';
      await this.recordLog({
        aluno_id: student.id,
        telefone_destino: 'não-cadastrado',
        nome_usuario: student.nome,
        tipo_evento: tipoEvento,
        template_nome: WHATSAPP_TEMPLATES[tipoEvento],
        modo: 'api',
        status: 'Falha',
        erro: errorMsg,
        enviado_por: enviadoPor,
      });
      return { success: false, message: errorMsg };
    }

    const templateName = WHATSAPP_TEMPLATES[tipoEvento];
    const manualUrl = buildWhatsAppUrl(target.phone, fallbackText);

    try {
      const sanitizedParameters = parameters.map((p) => this.sanitizeTemplateParameter(p));
      const res = await this.sendViaApi({
        to: target.phone,
        type: 'template',
        templateName,
        languageCode: 'pt_BR',
        parameters: sanitizedParameters,
      });

      await this.recordLog({
        aluno_id: student.id,
        telefone_destino: target.phone,
        nome_usuario: student.nome,
        tipo_evento: tipoEvento,
        template_nome: templateName,
        modo: 'api',
        status: 'Sucesso',
        message_id: res.messageId,
        enviado_por: enviadoPor,
      });

      return { success: true, messageId: res.messageId, message: res.message, manualUrl };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      await this.recordLog({
        aluno_id: student.id,
        telefone_destino: target.phone,
        nome_usuario: student.nome,
        tipo_evento: tipoEvento,
        template_nome: templateName,
        modo: 'api',
        status: 'Falha',
        erro: errorMsg,
        enviado_por: enviadoPor,
      });
      return { success: false, message: errorMsg, manualUrl };
    }
  }

  /**
   * Tenta enviar mensagem de texto livre pela Meta Cloud API e retorna manualUrl (wa.me) como fallback.
   */
  async sendTextNotification(
    student: WhatsAppStudentInput,
    text: string,
    tipoEvento: WhatsAppEventType = 'contato_manual',
    enviadoPor?: string
  ): Promise<WhatsAppDispatchResult> {
    if (student.whatsappOptIn === false) {
      return {
        success: false,
        message: 'Aluno optou por não receber notificações automáticas via WhatsApp (LGPD opt-out).',
      };
    }

    const target = resolveStudentWhatsAppTarget(student);
    if (!target.phone) {
      const errorMsg = 'Aluno (ou responsável) não possui telefone WhatsApp válido cadastrado.';
      await this.recordLog({
        aluno_id: student.id,
        telefone_destino: 'não-cadastrado',
        nome_usuario: student.nome,
        tipo_evento: tipoEvento,
        modo: 'api',
        status: 'Falha',
        erro: errorMsg,
        enviado_por: enviadoPor,
      });
      return { success: false, message: errorMsg };
    }

    const manualUrl = buildWhatsAppUrl(target.phone, text);

    try {
      const res = await this.sendViaApi({
        to: target.phone,
        type: 'text',
        text,
      });

      await this.recordLog({
        aluno_id: student.id,
        telefone_destino: target.phone,
        nome_usuario: student.nome,
        tipo_evento: tipoEvento,
        modo: 'api',
        status: 'Sucesso',
        message_id: res.messageId,
        enviado_por: enviadoPor,
      });

      return { success: true, messageId: res.messageId, message: res.message, manualUrl };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      await this.recordLog({
        aluno_id: student.id,
        telefone_destino: target.phone,
        nome_usuario: student.nome,
        tipo_evento: tipoEvento,
        modo: 'api',
        status: 'Falha',
        erro: errorMsg,
        enviado_por: enviadoPor,
      });
      return { success: false, message: errorMsg, manualUrl };
    }
  }

  async sendApprovalNotification(student: WhatsAppStudentInput, enviadoPor?: string) {
    const target = resolveStudentWhatsAppTarget(student);
    return this.dispatchTemplateEvent(
      student,
      'aprovacao_cadastro',
      [student.nome],
      WhatsAppMessageBuilders.approval(student.nome, target),
      enviadoPor
    );
  }

  private buildPixTemplateData(
    mesReferencia: string,
    valorFormatado: string,
    chavePix: string = DEFAULT_PIX_KEY
  ) {
    const mesFormatado = formatWhatsAppMonthRef(mesReferencia);
    const effectivePix = chavePix.trim() || DEFAULT_PIX_KEY;
    const pixCode = generatePixBrCode({
      chavePix: effectivePix,
      valor: parseCurrencyValue(valorFormatado),
      txId: `SFBJJ${mesReferencia.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`,
    });
    const qrCodeUrl = buildPixQrPageUrl({
      pixCode,
      titulo: `Cobrança ${mesFormatado}`,
      valor: valorFormatado,
      chavePix: effectivePix,
    });

    return {
      mesFormatado,
      effectivePix,
      pixCode,
      qrCodeUrl,
    };
  }

  async sendPaymentReminder(
    student: WhatsAppStudentInput,
    mesReferencia: string,
    valorFormatado: string,
    enviadoPor?: string,
    chavePix: string = DEFAULT_PIX_KEY
  ) {
    const target = resolveStudentWhatsAppTarget(student);
    const { mesFormatado, effectivePix, qrCodeUrl } = this.buildPixTemplateData(
      mesReferencia,
      valorFormatado,
      chavePix
    );
    return this.dispatchTemplateEvent(
      student,
      'lembrete_mensalidade',
      [student.nome, mesFormatado, valorFormatado, effectivePix, qrCodeUrl],
      WhatsAppMessageBuilders.paymentReminder(student.nome, mesReferencia, valorFormatado, target, effectivePix),
      enviadoPor
    );
  }

  async sendPaymentOverdueNotice(
    student: WhatsAppStudentInput,
    mesReferencia: string,
    valorFormatado: string,
    enviadoPor?: string,
    chavePix: string = DEFAULT_PIX_KEY
  ) {
    const target = resolveStudentWhatsAppTarget(student);
    const { mesFormatado, effectivePix, qrCodeUrl } = this.buildPixTemplateData(
      mesReferencia,
      valorFormatado,
      chavePix
    );
    return this.dispatchTemplateEvent(
      student,
      'cobranca_atraso',
      [student.nome, mesFormatado, valorFormatado, effectivePix, qrCodeUrl],
      WhatsAppMessageBuilders.paymentOverdue(student.nome, mesReferencia, valorFormatado, target, effectivePix),
      enviadoPor
    );
  }

  async sendPaymentConfirmation(
    student: WhatsAppStudentInput,
    mesReferencia: string,
    valorFormatado: string,
    dataPagamento: string,
    enviadoPor?: string
  ) {
    const target = resolveStudentWhatsAppTarget(student);
    const mesFormatado = formatWhatsAppMonthRef(mesReferencia);
    const dataFormatada = formatWhatsAppDate(dataPagamento);
    return this.dispatchTemplateEvent(
      student,
      'confirmacao_pagamento',
      [student.nome, mesFormatado, valorFormatado, dataFormatada],
      WhatsAppMessageBuilders.paymentConfirmed(student.nome, mesReferencia, valorFormatado, dataPagamento, target),
      enviadoPor
    );
  }

  async sendGraduationNotice(
    student: WhatsAppStudentInput,
    novaFaixa: string,
    graus: number,
    enviadoPor?: string
  ) {
    const target = resolveStudentWhatsAppTarget(student);
    return this.dispatchTemplateEvent(
      student,
      'aviso_graduacao',
      [student.nome, novaFaixa, String(graus)],
      WhatsAppMessageBuilders.graduation(student.nome, novaFaixa, graus, target),
      enviadoPor
    );
  }

  async sendAbsenceAlert(
    student: WhatsAppStudentInput,
    diasSemTreinar?: number,
    enviadoPor?: string
  ) {
    const target = resolveStudentWhatsAppTarget(student);
    return this.dispatchTemplateEvent(
      student,
      'alerta_ausencia',
      [student.nome, String(diasSemTreinar || 7)],
      WhatsAppMessageBuilders.absenceAlert(student.nome, diasSemTreinar, target),
      enviadoPor
    );
  }

  async sendAnnouncement(
    student: WhatsAppStudentInput,
    titulo: string,
    mensagem: string,
    enviadoPor?: string
  ) {
    return this.dispatchTemplateEvent(
      student,
      'comunicado_geral',
      [student.nome, titulo, mensagem],
      WhatsAppMessageBuilders.announcement(titulo, mensagem),
      enviadoPor
    );
  }

  async sendBirthdayGreeting(student: WhatsAppStudentInput, enviadoPor?: string) {
    const target = resolveStudentWhatsAppTarget(student);
    return this.dispatchTemplateEvent(
      student,
      'aniversario',
      [student.nome],
      WhatsAppMessageBuilders.birthday(student.nome, target),
      enviadoPor
    );
  }

  async sendScheduleChangeNotice(
    student: WhatsAppStudentInput,
    detalhe: string,
    enviadoPor?: string
  ) {
    const target = resolveStudentWhatsAppTarget(student);
    return this.dispatchTemplateEvent(
      student,
      'alteracao_aula',
      [student.nome, detalhe],
      WhatsAppMessageBuilders.scheduleChange(student.nome, detalhe, target),
      enviadoPor
    );
  }
}

export const whatsappService = new WhatsAppService();
export default whatsappService;
