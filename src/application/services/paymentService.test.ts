import { describe, expect, it, vi } from 'vitest';

vi.mock('@/infrastructure/lib/supabaseClient', () => ({
  supabase: {},
}));

import { PaymentService } from './paymentService';

describe('PaymentService', () => {
  it('delega registro de pagamento com data e valor corretamente', async () => {
    const service = new PaymentService();
    const registerMock = vi.fn().mockResolvedValue(undefined);

    (service as unknown as { paymentRepo: Record<string, unknown> }).paymentRepo = {
      registerPaymentWithDate: registerMock,
    };

    await service.registerPaymentWithDate(42, '2026-12-22', 180);

    expect(registerMock).toHaveBeenCalledWith(42, '2026-12-22', 180);
  });

  it('delega registro direto e retorna o pagamento criado', async () => {
    const service = new PaymentService();
    const created = { id: 99, alunoId: 7, mesRef: '2026-12', valor: 200, status: 'Pago' };
    const directMock = vi.fn().mockResolvedValue(created);

    (service as unknown as { paymentRepo: Record<string, unknown> }).paymentRepo = {
      registerPaidDirectly: directMock,
    };

    const result = await service.registerPaidDirectly(7, '2026-12', 200, '2026-12-22');

    expect(directMock).toHaveBeenCalledWith(7, '2026-12', 200, '2026-12-22');
    expect(result).toEqual(created);
  });
});
