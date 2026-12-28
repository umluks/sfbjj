import type { AppNotification, NotificationViewerContext } from '../models/notification';

export interface INotificationRepository {
  getNotificationsByStudent(alunoId: number): Promise<AppNotification[]>;
  getNotificationsForUser(viewer: NotificationViewerContext): Promise<AppNotification[]>;
  createNotification(
    notification: Omit<AppNotification, 'id' | 'created_at' | 'lida'>
  ): Promise<AppNotification>;
  markAsRead(id: number, alunoId?: number): Promise<void>;
  markAllAsRead(alunoId: number): Promise<void>;
  markAllAsReadForUser(viewer: NotificationViewerContext): Promise<void>;
}
