import type { SystemConfig } from '@/domain/models/systemConfig';

export interface ISystemConfigRepository {
  getConfig(): Promise<SystemConfig>;
  updateConfig(config: Partial<Omit<SystemConfig, 'id'>>): Promise<SystemConfig>;
}
