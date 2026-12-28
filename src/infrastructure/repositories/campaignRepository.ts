import { supabase } from '@/infrastructure/lib/supabaseClient';
import type {
  CampanhaPedido,
  CampanhaPedidoStatus,
  CampanhaTipo,
  CampanhaVenda,
} from '@/domain/models/campaign';

interface CampanhaRow {
  id: number;
  titulo: string;
  descricao: string | null;
  tipo: CampanhaTipo;
  valor: number;
  chave_pix: string | null;
  data_limite: string | null;
  ativa: boolean;
  criado_em: string;
}

interface PedidoRow {
  id: number;
  campanha_id: number;
  aluno_id: number;
  quantidade: number;
  detalhe: string | null;
  valor_total: number;
  status: CampanhaPedidoStatus;
  data_pagamento: string | null;
  criado_em: string;
}

function mapCampanhaRow(row: CampanhaRow): CampanhaVenda {
  return {
    id: row.id,
    titulo: row.titulo,
    descricao: row.descricao,
    tipo: row.tipo,
    valor: Number(row.valor),
    chavePix: row.chave_pix,
    dataLimite: row.data_limite,
    ativa: row.ativa,
    criadoEm: row.criado_em,
  };
}

function mapPedidoRow(row: PedidoRow): CampanhaPedido {
  return {
    id: row.id,
    campanhaId: row.campanha_id,
    alunoId: row.aluno_id,
    quantidade: row.quantidade,
    detalhe: row.detalhe,
    valorTotal: Number(row.valor_total),
    status: row.status,
    dataPagamento: row.data_pagamento,
    criadoEm: row.criado_em,
  };
}

export const campaignRepository = {
  async listCampaigns(): Promise<CampanhaVenda[]> {
    const { data, error } = await supabase
      .from('campanhas_vendas')
      .select('*')
      .order('criado_em', { ascending: false });

    if (error) throw error;
    return ((data as CampanhaRow[]) || []).map(mapCampanhaRow);
  },

  async createCampaign(input: Omit<CampanhaVenda, 'id' | 'criadoEm'>): Promise<CampanhaVenda> {
    const { data, error } = await supabase
      .from('campanhas_vendas')
      .insert([
        {
          titulo: input.titulo,
          descricao: input.descricao || null,
          tipo: input.tipo,
          valor: input.valor,
          chave_pix: input.chavePix || null,
          data_limite: input.dataLimite || null,
          ativa: input.ativa,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return mapCampanhaRow(data as CampanhaRow);
  },

  async toggleCampaignActive(id: number, ativa: boolean): Promise<void> {
    const { error } = await supabase
      .from('campanhas_vendas')
      .update({ ativa })
      .eq('id', id);

    if (error) throw error;
  },

  async deleteCampaign(id: number): Promise<void> {
    const { error } = await supabase
      .from('campanhas_vendas')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async listOrdersByCampaign(campanhaId: number): Promise<CampanhaPedido[]> {
    const { data, error } = await supabase
      .from('campanhas_pedidos')
      .select('*')
      .eq('campanha_id', campanhaId)
      .order('criado_em', { ascending: false });

    if (error) throw error;
    return ((data as PedidoRow[]) || []).map(mapPedidoRow);
  },

  async createOrders(
    orders: Array<{
      campanhaId: number;
      alunoId: number;
      quantidade: number;
      detalhe?: string | null;
      valorTotal: number;
    }>
  ): Promise<CampanhaPedido[]> {
    const payload = orders.map((order) => ({
      campanha_id: order.campanhaId,
      aluno_id: order.alunoId,
      quantidade: order.quantidade,
      detalhe: order.detalhe || null,
      valor_total: order.valorTotal,
      status: 'Pendente' as const,
      data_pagamento: null,
    }));

    const { data, error } = await supabase
      .from('campanhas_pedidos')
      .insert(payload)
      .select();

    if (error) throw error;
    return ((data as PedidoRow[]) || []).map(mapPedidoRow);
  },

  async updateOrderStatus(
    orderId: number,
    status: CampanhaPedidoStatus,
    dataPagamento: string | null
  ): Promise<void> {
    const { error } = await supabase
      .from('campanhas_pedidos')
      .update({
        status,
        data_pagamento: dataPagamento,
      })
      .eq('id', orderId);

    if (error) throw error;
  },

  async deleteOrder(orderId: number): Promise<void> {
    const { error } = await supabase
      .from('campanhas_pedidos')
      .delete()
      .eq('id', orderId);

    if (error) throw error;
  },
};
