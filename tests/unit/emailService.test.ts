import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const insertMock = mock.fn(async () => ({ error: null }));
const invokeMock = mock.fn<() => Promise<{ data: unknown; error: unknown }>>();
const fromMock = mock.fn(() => ({ insert: insertMock }));

mock.module('@/infrastructure/lib/supabaseClient', {
  exports: {
    supabase: {
      from: fromMock,
      functions: {
        invoke: invokeMock,
      },
    },
  },
});

const { EmailService } = await import('../../src/application/services/emailService.ts');

describe('EmailService', () => {
  let service: InstanceType<typeof EmailService>;

  beforeEach(() => {
    service = new EmailService();
    insertMock.mock.resetCalls();
    invokeMock.mock.resetCalls();
    fromMock.mock.resetCalls();
    mock.restoreAll();
  });

  it('envia e-mail via endpoint PHP primário e grava log de sucesso', async (t) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => ({
      ok: true,
      json: async () => ({ success: true, message: 'Enviado via PHP' }),
    }));

    const res = await service.sendApprovalEmail(
      { id: 1, nome: 'Atleta Teste', email: 'atleta@exemplo.com' },
      'Admin'
    );

    assert.equal(fetchMock.mock.callCount(), 1);
    assert.equal(invokeMock.mock.callCount(), 0);
    assert.equal(res.success, true);
    assert.equal(insertMock.mock.callCount(), 1);
    const logged = insertMock.mock.calls[0].arguments[0] as Record<string, unknown>;
    assert.equal(logged.aluno_id, 1);
    assert.equal(logged.email_destino, 'atleta@exemplo.com');
    assert.equal(logged.status, 'Sucesso');
  });

  it('faz fallback para Edge Function quando endpoint PHP falha', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => {
      throw new Error('PHP indisponível');
    });
    invokeMock.mock.mockImplementationOnce(async () => ({
      data: { success: true },
      error: null,
    }));

    const res = await service.sendEmail({
      to: 'atleta@exemplo.com',
      subject: 'Teste',
      html: '<p>Olá</p>',
    });

    assert.equal(invokeMock.mock.callCount(), 1);
    assert.equal(res.success, true);
  });

  it('registra falha sem chamar fetch quando aluno não possui e-mail válido', async (t) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => ({ ok: true }));

    const res = await service.sendApprovalEmail({ id: 2, nome: 'Sem Email', email: '' });

    assert.equal(fetchMock.mock.callCount(), 0);
    assert.equal(res.success, false);
    const logged = insertMock.mock.calls[0].arguments[0] as Record<string, unknown>;
    assert.equal(logged.aluno_id, 2);
    assert.equal(logged.status, 'Falha');
  });
});
