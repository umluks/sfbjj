import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WhatsAppService } from './whatsappService';

const invokeMock = vi.fn(async (fn: string, opts?: unknown): Promise<{ data: unknown; error: unknown }> => {
  void fn;
  void opts;
  return { data: null, error: null };
});
const insertMock = vi.fn(async (rows: unknown[]) => {
  void rows;
  return { error: null };
});
const fromMock = vi.fn((table: string) => {
  void table;
  return { insert: insertMock };
});

vi.mock('@/infrastructure/lib/supabaseClient', () => ({
  supabase: {
    functions: {
      invoke: (fn: string, opts?: unknown) => invokeMock(fn, opts),
    },
    from: (table: string) => fromMock(table),
  },
}));

describe('WhatsAppService', () => {
  let service: WhatsAppService;

  beforeEach(() => {
    service = new WhatsAppService();
    invokeMock.mockReset();
    insertMock.mockReset();
    fromMock.mockClear();
    insertMock.mockResolvedValue({ error: null });
  });

  it('envia notificação de aprovação via Edge Function e grava log de sucesso', async () => {
    invokeMock.mockResolvedValue({
      data: { success: true, messageId: 'wamid.123', message: 'Enviado' },
      error: null,
    });

    const result = await service.sendApprovalNotification({
      id: 10,
      nome: 'João Silva',
      turma: 'Adulto',
      telefone: '(61) 98158-0353',
    });

    expect(result.success).toBe(true);
    expect(result.messageId).toBe('wamid.123');
    expect(invokeMock).toHaveBeenCalledWith('send-whatsapp', {
      body: {
        to: '5561981580353',
        type: 'template',
        templateName: 'd61_aprovacao_cadastro',
        languageCode: 'pt_BR',
        parameters: ['João Silva'],
      },
    });
    expect(fromMock).toHaveBeenCalledWith('logs_envio_whatsapp');
    expect(insertMock).toHaveBeenCalledWith([
      expect.objectContaining({
        aluno_id: 10,
        telefone_destino: '5561981580353',
        tipo_evento: 'aprovacao_cadastro',
        modo: 'api',
        status: 'Sucesso',
        message_id: 'wamid.123',
      }),
    ]);
  });

  it('direciona cobrança de aluno Kids para o telefone do responsável', async () => {
    invokeMock.mockResolvedValue({
      data: { success: true, messageId: 'wamid.kids' },
      error: null,
    });

    const result = await service.sendPaymentOverdueNotice(
      {
        id: 22,
        nome: 'Enzo Kids',
        turma: 'Kids',
        telefone: '61911111111',
        contatoEmergenciaTel: '61988887777',
      },
      '2026-12',
      'R$ 180,00'
    );

    expect(result.success).toBe(true);
    expect(invokeMock).toHaveBeenCalledWith('send-whatsapp', {
      body: expect.objectContaining({
        to: '5561988887777',
        templateName: 'd61_cobranca_atraso',
        parameters: [
          'Enzo Kids',
          'Dezembro/2026',
          'R$ 180,00',
          '61981580353',
          expect.stringMatching(/^000201/),
          expect.stringContaining('?pix=000201'),
        ],
      }),
    });
    expect(decodeURIComponent(result.manualUrl || '')).toContain('Responsável');
  });

  it('bloqueia disparo automático quando whatsappOptIn é false', async () => {
    const result = await service.sendBirthdayGreeting({
      id: 30,
      nome: 'Aluno OptOut',
      turma: 'Adulto',
      telefone: '61981580353',
      whatsappOptIn: false,
    });

    expect(result.success).toBe(false);
    expect(invokeMock).not.toHaveBeenCalled();
  });

  it('retorna manualUrl como fallback quando Edge Function falha e registra log de falha', async () => {
    invokeMock.mockResolvedValue({
      data: { success: false, error: 'Secret não configurado' },
      error: null,
    });

    const result = await service.sendPaymentConfirmation(
      {
        id: 40,
        nome: 'Maria',
        turma: 'Adulto',
        telefone: '61981580353',
      },
      '2026-12',
      'R$ 180,00',
      '2026-12-23'
    );

    expect(result.success).toBe(false);
    expect(result.manualUrl).toContain('https://wa.me/5561981580353');
    expect(insertMock).toHaveBeenCalledWith([
      expect.objectContaining({
        status: 'Falha',
        erro: 'Secret não configurado',
      }),
    ]);
  });

  it('abre link manual e grava log com modo manual', async () => {
    const openMock = vi.fn();
    vi.stubGlobal('window', { open: openMock });

    try {
      const result = await service.openManualWhatsApp(
        {
          id: 50,
          nome: 'Rafael',
          turma: 'Adulto',
          telefone: '61981580353',
        },
        'Olá Rafael',
        'contato_manual'
      );

      expect(result.success).toBe(true);
      expect(openMock).toHaveBeenCalledWith(
        'https://wa.me/5561981580353?text=Ol%C3%A1%20Rafael',
        '_blank',
        'noopener,noreferrer'
      );
      expect(insertMock).toHaveBeenCalledWith([
        expect.objectContaining({
          modo: 'manual',
          status: 'Sucesso',
        }),
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
