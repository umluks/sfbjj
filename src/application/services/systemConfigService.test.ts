import { describe, it, expect, vi } from 'vitest';

vi.mock('@/infrastructure/lib/supabaseClient', () => ({
  supabase: {},
}));

import { SystemConfigService } from './systemConfigService';
import type { ISystemConfigRepository } from '@/domain/repositories/systemConfigRepository';
import { DEFAULT_MAINTENANCE_MESSAGE, DEFAULT_SYSTEM_CONFIG } from '@/domain/models/systemConfig';

describe('SystemConfigService', () => {
  it('retorna configuração carregada do repositório', async () => {
    const repo: ISystemConfigRepository = {
      getConfig: vi.fn().mockResolvedValue({
        id: 'default',
        emManutencao: true,
        mensagemManutencao: 'Manutenção programada até 22h.',
      }),
      updateConfig: vi.fn(),
    };

    const service = new SystemConfigService(repo);
    const config = await service.getConfig();

    expect(config.emManutencao).toBe(true);
    expect(config.mensagemManutencao).toBe('Manutenção programada até 22h.');
  });

  it('normaliza mensagem vazia para a mensagem padrão ao ativar manutenção', async () => {
    const updateConfig = vi.fn().mockResolvedValue({
      ...DEFAULT_SYSTEM_CONFIG,
      emManutencao: true,
    });
    const repo: ISystemConfigRepository = {
      getConfig: vi.fn(),
      updateConfig,
    };

    const service = new SystemConfigService(repo);
    await service.setMaintenanceMode(true, '   ', 'Admin Teste');

    expect(updateConfig).toHaveBeenCalledWith({
      emManutencao: true,
      mensagemManutencao: DEFAULT_MAINTENANCE_MESSAGE,
      atualizadoPor: 'Admin Teste',
    });
  });

  it('preserva mensagem personalizada ao ativar ou desativar manutenção', async () => {
    const updateConfig = vi.fn().mockResolvedValue({
      id: 'default',
      emManutencao: false,
      mensagemManutencao: 'Atualizando banco de dados.',
    });
    const repo: ISystemConfigRepository = {
      getConfig: vi.fn(),
      updateConfig,
    };

    const service = new SystemConfigService(repo);
    await service.setMaintenanceMode(false, '  Atualizando banco de dados.  ', 'Lucas');

    expect(updateConfig).toHaveBeenCalledWith({
      emManutencao: false,
      mensagemManutencao: 'Atualizando banco de dados.',
      atualizadoPor: 'Lucas',
    });
  });
});
