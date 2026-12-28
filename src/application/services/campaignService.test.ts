import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CampaignService } from './campaignService';
import { campaignRepository } from '@/infrastructure/repositories/campaignRepository';

vi.mock('@/infrastructure/repositories/campaignRepository', () => ({
  campaignRepository: {
    listCampaigns: vi.fn(),
    createCampaign: vi.fn(),
    toggleCampaignActive: vi.fn(),
    deleteCampaign: vi.fn(),
    listOrdersByCampaign: vi.fn(),
    createOrders: vi.fn(),
    updateOrderStatus: vi.fn(),
    deleteOrder: vi.fn(),
  },
}));

describe('CampaignService', () => {
  let service: CampaignService;

  beforeEach(() => {
    service = new CampaignService();
    vi.clearAllMocks();
  });

  it('valida título e valor ao criar campanha', async () => {
    await expect(
      service.createCampaign({
        titulo: '   ',
        tipo: 'produto',
        valor: 76,
        ativa: true,
      })
    ).rejects.toThrow('Informe o título');

    await expect(
      service.createCampaign({
        titulo: 'Rash Guard',
        tipo: 'produto',
        valor: -10,
        ativa: true,
      })
    ).rejects.toThrow('valor válido');
  });

  it('calcula valor total por quantidade ao gerar pedidos para alunos', async () => {
    vi.mocked(campaignRepository.createOrders).mockResolvedValueOnce([]);

    await service.createOrdersForStudents({
      campanha: {
        id: 1,
        titulo: 'Rash Guard SFBJJ',
        tipo: 'produto',
        valor: 76,
        ativa: true,
      },
      alunoIds: [10, 20, 10],
      quantidade: 2,
      detalhe: 'Tam. G',
    });

    expect(campaignRepository.createOrders).toHaveBeenCalledWith([
      {
        campanhaId: 1,
        alunoId: 10,
        quantidade: 2,
        detalhe: 'Tam. G',
        valorTotal: 152,
      },
      {
        campanhaId: 1,
        alunoId: 20,
        quantidade: 2,
        detalhe: 'Tam. G',
        valorTotal: 152,
      },
    ]);
  });

  it('preenche data de pagamento ao marcar pedido como Pago', async () => {
    await service.markOrderStatus(5, 'Pago', '2026-12-28');
    expect(campaignRepository.updateOrderStatus).toHaveBeenCalledWith(5, 'Pago', '2026-12-28');

    await service.markOrderStatus(5, 'Pendente');
    expect(campaignRepository.updateOrderStatus).toHaveBeenCalledWith(5, 'Pendente', null);
  });
});
