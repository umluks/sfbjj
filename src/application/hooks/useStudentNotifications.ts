import { useCallback, useEffect, useMemo, useState } from 'react';
import { notificationService } from '@/application/services/notificationService';
import type { AppNotification, NotificationViewerContext } from '@/domain/models/notification';

export function useNotifications(viewer?: NotificationViewerContext | null) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);

  const role = viewer?.role;
  const alunoId = viewer?.alunoId;
  const professorId = viewer?.professorId;
  const adminId = viewer?.adminId;

  const fetchNotifications = useCallback(async () => {
    if (!role) {
      setNotifications([]);
      return;
    }
    if (role === 'student' && !alunoId) {
      setNotifications([]);
      return;
    }

    setLoading(true);
    try {
      const data = await notificationService.getNotificationsForUser({
        role,
        alunoId,
        professorId,
        adminId,
      });
      setNotifications(data);
    } catch (err) {
      console.error('Erro ao carregar notificações:', err);
    } finally {
      setLoading(false);
    }
  }, [role, alunoId, professorId, adminId]);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.lida).length,
    [notifications]
  );

  const markAsRead = useCallback(
    async (id: number) => {
      await notificationService.markAsRead(id, alunoId);
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, lida: true } : item))
      );
    },
    [alunoId]
  );

  const markAllAsRead = useCallback(async () => {
    if (!role) return;
    await notificationService.markAllAsReadForUser({
      role,
      alunoId,
      professorId,
      adminId,
    });
    setNotifications((prev) => prev.map((item) => ({ ...item, lida: true })));
  }, [role, alunoId, professorId, adminId]);

  const sendNotification = useCallback(
    async (payload: Omit<AppNotification, 'id' | 'created_at' | 'lida'>) => {
      return notificationService.createNotification(payload);
    },
    []
  );

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    sendNotification,
    refetch: fetchNotifications,
  };
}

export function useStudentNotifications(alunoId?: number) {
  return useNotifications(alunoId ? { role: 'student', alunoId } : null);
}

export default useNotifications;
