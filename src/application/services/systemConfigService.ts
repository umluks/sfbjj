import {
  DEFAULT_MAINTENANCE_MESSAGE,
  type SystemConfig,
} from '@/domain/models/systemConfig';
import type { ISystemConfigRepository } from '@/domain/repositories/systemConfigRepository';
import { SystemConfigRepository } from '@/infrastructure/repositories/systemConfigRepository';

export class SystemConfigService {
  private readonly configRepo: ISystemConfigRepository;

  constructor(
    configRepo: ISystemConfigRepository = new SystemConfigRepository(),
  ) {
    this.configRepo = configRepo;
  }

  async getConfig(): Promise<SystemConfig> {
    return this.configRepo.getConfig();
  }

  async setMaintenanceMode(
    emManutencao: boolean,
    mensagemManutencao?: string,
    atualizadoPor?: string | null,
  ): Promise<SystemConfig> {
    const normalizedMessage = mensagemManutencao?.trim() || DEFAULT_MAINTENANCE_MESSAGE;
    return this.configRepo.updateConfig({
      emManutencao,
      mensagemManutencao: normalizedMessage,
      atualizadoPor: atualizadoPor ?? null,
    });
  }
}

export const systemConfigService = new SystemConfigService();
export default systemConfigService;
