import type {
  CampanhaPedido,
  CampanhaPedidoStatus,
  CampanhaVenda,
} from '@/domain/models/campaign';
import { campaignRepository } from '@/infrastructure/repositories/campaignRepository';

export class CampaignService {
  async listCampaigns(): Promise<CampanhaVenda[]> {
    return campaignRepository.listCampaigns();
  }

  async createCampaign(input: Omit<CampanhaVenda, 'id' | 'criadoEm'>): Promise<CampanhaVenda> {
    const titulo = input.titulo.trim();
    if (!titulo) {
      throw new Error('Informe o título da campanha ou produto.');
    }
    if (Number.isNaN(input.valor) || input.valor < 0) {
      throw new Error('Informe um valor válido.');
    }

    return campaignRepository.createCampaign({
      ...input,
      titulo,
      descricao: input.descricao?.trim() || null,
      chavePix: input.chavePix?.trim() || null,
    });
  }

  async toggleCampaignActive(id: number, ativa: boolean): Promise<void> {
    return campaignRepository.toggleCampaignActive(id, ativa);
  }

  async deleteCampaign(id: number): Promise<void> {
    return campaignRepository.deleteCampaign(id);
  }

  async listOrdersByCampaign(campanhaId: number): Promise<CampanhaPedido[]> {
    return campaignRepository.listOrdersByCampaign(campanhaId);
  }

  async createOrdersForStudents(params: {
    campanha: CampanhaVenda;
    alunoIds: number[];
    quantidade?: number;
    detalhe?: string;
  }): Promise<CampanhaPedido[]> {
    const quantidade = params.quantidade && params.quantidade > 0 ? params.quantidade : 1;
    const uniqueIds = Array.from(new Set(params.alunoIds));
    if (uniqueIds.length === 0) {
      throw new Error('Selecione pelo menos um aluno.');
    }

    const valorTotal = Number((params.campanha.valor * quantidade).toFixed(2));
    const detalhe = params.detalhe?.trim() || null;

    return campaignRepository.createOrders(
      uniqueIds.map((alunoId) => ({
        campanhaId: params.campanha.id,
        alunoId,
        quantidade,
        detalhe,
        valorTotal,
      }))
    );
  }

  async markOrderStatus(
    orderId: number,
    status: CampanhaPedidoStatus,
    dataPagamento?: string | null
  ): Promise<void> {
    const resolvedDate =
      status === 'Pago'
        ? dataPagamento || new Date().toISOString().split('T')[0]
        : null;
    return campaignRepository.updateOrderStatus(orderId, status, resolvedDate);
  }

  async deleteOrder(orderId: number): Promise<void> {
    return campaignRepository.deleteOrder(orderId);
  }
}

export const campaignService = new CampaignService();
export default campaignService;
