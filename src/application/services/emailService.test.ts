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
});
