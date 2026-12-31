export interface SystemConfig {
  id: string;
  emManutencao: boolean;
  mensagemManutencao: string;
  atualizadoEm?: string;
  atualizadoPor?: string | null;
}

export const DEFAULT_MAINTENANCE_MESSAGE =
  'Estamos realizando melhorias no sistema da Distrito61 BJJ. Voltaremos em breve.';

export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  id: 'default',
  emManutencao: false,
  mensagemManutencao: DEFAULT_MAINTENANCE_MESSAGE,
};
