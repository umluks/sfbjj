import { supabase } from '@/infrastructure/lib/supabaseClient';
import type { ISystemConfigRepository } from '@/domain/repositories/systemConfigRepository';
import {
  DEFAULT_MAINTENANCE_MESSAGE,
  DEFAULT_SYSTEM_CONFIG,
  type SystemConfig,
} from '@/domain/models/systemConfig';
import { handleSupabaseError } from './errorHelper';

export class SystemConfigRepository implements ISystemConfigRepository {
  async getConfig(): Promise<SystemConfig> {
    try {
      const { data, error } = await supabase
        .from('configuracoes_sistema')
        .select('*')
        .eq('id', 'default')
        .maybeSingle();

      if (error) {
        console.warn('Falha ao consultar configuracoes_sistema; usando fallback seguro:', error.message);
        return { ...DEFAULT_SYSTEM_CONFIG };
      }

      if (!data) {
        return { ...DEFAULT_SYSTEM_CONFIG };
      }

      return {
        id: data.id,
        emManutencao: Boolean(data.em_manutencao),
        mensagemManutencao: data.mensagem_manutencao || DEFAULT_MAINTENANCE_MESSAGE,
        atualizadoEm: data.atualizado_em,
        atualizadoPor: data.atualizado_por ?? null,
      };
    } catch {
      return { ...DEFAULT_SYSTEM_CONFIG };
    }
  }

  async updateConfig(config: Partial<Omit<SystemConfig, 'id'>>): Promise<SystemConfig> {
    const payload: Record<string, unknown> = {
      id: 'default',
      atualizado_em: new Date().toISOString(),
    };

    if (config.emManutencao !== undefined) {
      payload.em_manutencao = config.emManutencao;
    }
    if (config.mensagemManutencao !== undefined) {
      payload.mensagem_manutencao =
        config.mensagemManutencao.trim() || DEFAULT_MAINTENANCE_MESSAGE;
    }
    if (config.atualizadoPor !== undefined) {
      payload.atualizado_por = config.atualizadoPor;
    }

    try {
      const { data, error } = await supabase
        .from('configuracoes_sistema')
        .upsert(payload, { onConflict: 'id' })
        .select('*')
        .single();

      if (error) {
        throw error;
      }

      return {
        id: data.id,
        emManutencao: Boolean(data.em_manutencao),
        mensagemManutencao: data.mensagem_manutencao || DEFAULT_MAINTENANCE_MESSAGE,
        atualizadoEm: data.atualizado_em,
        atualizadoPor: data.atualizado_por ?? null,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro desconhecido';
      throw handleSupabaseError(
        error,
        `Erro ao atualizar configurações do sistema: ${message}`,
      );
    }
  }
}
