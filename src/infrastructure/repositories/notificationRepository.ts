import { supabase, cache } from '@/infrastructure/lib/supabaseClient';
import type { AppNotification, NotificationViewerContext } from '@/domain/models/notification';
import type { INotificationRepository } from '@/domain/repositories/notificationRepository';
import { handleSupabaseError } from './errorHelper';

function getViewerCacheKey(viewer: NotificationViewerContext): string {
  return `notifications_${viewer.role}_${viewer.alunoId ?? viewer.professorId ?? viewer.adminId ?? 'all'}`;
}

export class NotificationRepository implements INotificationRepository {
  async getNotificationsByStudent(alunoId: number): Promise<AppNotification[]> {
    const cacheKey = `notifications_student_${alunoId}`;
    const cached = cache.getFresh<AppNotification[]>(cacheKey);
    if (cached) return cached;

    try {
      const { data, error } = await supabase
        .from('notificacoes')
        .select('*')
        .eq('aluno_id', alunoId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const results = (data as AppNotification[]) || [];
      cache.set(cacheKey, results);
      return results;
    } catch (error: unknown) {
      const stale = cache.get<AppNotification[]>(cacheKey);
      if (stale) return stale;
      throw handleSupabaseError(error, 'Falha ao carregar notificações do aluno.');
    }
  }

  async getNotificationsForUser(viewer: NotificationViewerContext): Promise<AppNotification[]> {
    if (viewer.role === 'student' && viewer.alunoId) {
      return this.getNotificationsByStudent(viewer.alunoId);
    }

    const cacheKey = getViewerCacheKey(viewer);
    const cached = cache.getFresh<AppNotification[]>(cacheKey);
    if (cached) return cached;

    try {
      let query = supabase
        .from('notificacoes')
        .select('*')
        .eq('destinatario_role', viewer.role)
        .order('created_at', { ascending: false });

      if (viewer.role === 'teacher' && viewer.professorId) {
        query = query.or(`professor_id.eq.${viewer.professorId},professor_id.is.null`);
      } else if (viewer.role === 'admin' && viewer.adminId) {
        query = query.or(`admin_id.eq.${viewer.adminId},admin_id.is.null`);
      }

      const { data, error } = await query;
      if (error) throw error;

      const results = (data as AppNotification[]) || [];
      cache.set(cacheKey, results);
      return results;
    } catch (error: unknown) {
      const stale = cache.get<AppNotification[]>(cacheKey);
      if (stale) return stale;
      throw handleSupabaseError(error, 'Falha ao carregar notificações.');
    }
  }

  async createNotification(
    notification: Omit<AppNotification, 'id' | 'created_at' | 'lida'>
  ): Promise<AppNotification> {
    const payload = {
      ...notification,
      destinatario_role: notification.destinatario_role ?? 'student',
      lida: false,
    };

    const { data, error } = await supabase
      .from('notificacoes')
      .insert(payload)
      .select()
      .single();

    if (error) {
      throw handleSupabaseError(error, `Erro ao criar notificação: ${error.message}`);
    }

    if (notification.aluno_id) {
      cache.clear(`notifications_student_${notification.aluno_id}`);
    }
    cache.clearByPrefix('notifications_');
    return data as AppNotification;
  }

  async markAsRead(id: number, alunoId?: number): Promise<void> {
    const { error } = await supabase
      .from('notificacoes')
      .update({ lida: true })
      .eq('id', id);

    if (error) {
      throw handleSupabaseError(error, `Erro ao marcar notificação como lida: ${error.message}`);
    }

    if (alunoId) {
      cache.clear(`notifications_student_${alunoId}`);
    }
    cache.clearByPrefix('notifications_');
  }

  async markAllAsRead(alunoId: number): Promise<void> {
    const { error } = await supabase
      .from('notificacoes')
      .update({ lida: true })
      .eq('aluno_id', alunoId)
      .eq('lida', false);

    if (error) {
      throw handleSupabaseError(error, `Erro ao marcar todas notificações como lidas: ${error.message}`);
    }

    cache.clear(`notifications_student_${alunoId}`);
    cache.clearByPrefix('notifications_');
  }

  async markAllAsReadForUser(viewer: NotificationViewerContext): Promise<void> {
    if (viewer.role === 'student' && viewer.alunoId) {
      return this.markAllAsRead(viewer.alunoId);
    }

    let query = supabase
      .from('notificacoes')
      .update({ lida: true })
      .eq('destinatario_role', viewer.role)
      .eq('lida', false);

    if (viewer.role === 'teacher' && viewer.professorId) {
      query = query.or(`professor_id.eq.${viewer.professorId},professor_id.is.null`);
    } else if (viewer.role === 'admin' && viewer.adminId) {
      query = query.or(`admin_id.eq.${viewer.adminId},admin_id.is.null`);
    }

    const { error } = await query;
    if (error) {
      throw handleSupabaseError(error, `Erro ao marcar todas notificações como lidas: ${error.message}`);
    }

    cache.clear(getViewerCacheKey(viewer));
    cache.clearByPrefix('notifications_');
  }
}

export const notificationRepository = new NotificationRepository();
