import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { insertMock, invokeMock, fromMock } = vi.hoisted(() => {
  const insert = vi.fn(async (_payload?: Record<string, unknown>) => ({ error: null }));
  const invoke = vi.fn<() => Promise<{ data: unknown; error: unknown }>>();
  const from = vi.fn(() => ({ insert }));
  return { insertMock: insert, invokeMock: invoke, fromMock: from };
});

vi.mock('@/infrastructure/lib/supabaseClient', () => ({
  supabase: {
    from: fromMock,
    functions: {
      invoke: invokeMock,
    },
  },
}));

import { EmailService } from './emailService';

describe('EmailService', () => {
  let service: EmailService;

  beforeEach(() => {
    service = new EmailService();
    insertMock.mockClear();
    invokeMock.mockClear();
    fromMock.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('envia e-mail via endpoint PHP primário e grava log de sucesso', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, message: 'Enviado via PHP' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await service.sendApprovalEmail(
      { id: 1, nome: 'Atleta Teste', email: 'atleta@exemplo.com' },
      'Admin'
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(invokeMock).toHaveBeenCalledTimes(0);
    expect(res.success).toBe(true);
    expect(insertMock).toHaveBeenCalledTimes(1);
    const logged = insertMock.mock.calls[0][0] as unknown as Record<string, unknown>;
    expect(logged.aluno_id).toBe(1);
    expect(logged.email_destino).toBe('atleta@exemplo.com');
    expect(logged.status).toBe('Sucesso');
  });

  it('faz fallback para Edge Function quando endpoint PHP falha', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('PHP indisponível');
    }));
    invokeMock.mockResolvedValueOnce({
      data: { success: true },
      error: null,
    });

    const res = await service.sendEmail({
      to: 'atleta@exemplo.com',
      subject: 'Teste',
      html: '<p>Olá</p>',
    });

    expect(invokeMock).toHaveBeenCalledTimes(1);
    expect(res.success).toBe(true);
  });

  it('registra falha sem chamar fetch quando aluno não possui e-mail válido', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await service.sendApprovalEmail({ id: 2, nome: 'Sem Email', email: '' });

    expect(fetchMock).toHaveBeenCalledTimes(0);
    expect(res.success).toBe(false);
    const logged = insertMock.mock.calls[0][0] as unknown as Record<string, unknown>;
    expect(logged.aluno_id).toBe(2);
    expect(logged.status).toBe('Falha');
  });

  it('envia comunicado geral por e-mail escapando HTML e grava log de sucesso', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, message: 'Enviado' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await service.sendAnnouncementEmail(
      { id: 10, nome: 'Lucas', email: 'lucas@exemplo.com' },
      'Treino de Sábado',
      'Teremos treino <geral> às 10h!\nNão falte.'
    );

    expect(res.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, reqInit] = fetchMock.mock.calls[0] as unknown as [string, { body: string }];
    expect(reqInit.body).toContain('&lt;geral&gt;');
    expect(reqInit.body).toContain('<br />');
    const logged = insertMock.mock.calls[0][0] as unknown as Record<string, unknown>;
    expect(logged.aluno_id).toBe(10);
    expect(logged.status).toBe('Sucesso');
  });

  it('envia cobrança de campanha por e-mail com valor e chave Pix', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, message: 'Enviado' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await service.sendCampaignChargeEmail(
      { id: 15, nome: 'Lucas Santiago', email: 'lucas@exemplo.com' },
      'Rash Guard SFBJJ',
      'R$ 76,00',
      { detalhe: 'Tam. G', chavePix: 'pix@sfbjj.com.br', dataLimite: '30/12/2026' }
    );

    expect(res.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, reqInit] = fetchMock.mock.calls[0] as unknown as [string, { body: string }];
    expect(reqInit.body).toContain('Rash Guard SFBJJ');
    expect(reqInit.body).toContain('R$ 76,00');
    expect(reqInit.body).toContain('pix@sfbjj.com.br');
  });
});
