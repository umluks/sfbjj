export type CampanhaTipo = 'produto' | 'evento' | 'graduacao' | 'outro';

export type CampanhaPedidoStatus = 'Pendente' | 'Pago' | 'Cancelado';

export interface CampanhaVenda {
  id: number;
  titulo: string;
  descricao?: string | null;
  tipo: CampanhaTipo;
  valor: number;
  chavePix?: string | null;
  dataLimite?: string | null;
  ativa: boolean;
  criadoEm?: string;
}

export interface CampanhaPedido {
  id: number;
  campanhaId: number;
  alunoId: number;
  quantidade: number;
  detalhe?: string | null;
  valorTotal: number;
  status: CampanhaPedidoStatus;
  dataPagamento: string | null;
  criadoEm?: string;
}
