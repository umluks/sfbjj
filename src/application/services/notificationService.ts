import { notificationRepository } from '@/infrastructure/repositories/notificationRepository';
import type { AppNotification, NotificationViewerContext } from '@/domain/models/notification';

export class NotificationService {
  async getNotificationsByStudent(alunoId: number): Promise<AppNotification[]> {
    return notificationRepository.getNotificationsByStudent(alunoId);
  }

  async getNotificationsForUser(viewer: NotificationViewerContext): Promise<AppNotification[]> {
    return notificationRepository.getNotificationsForUser(viewer);
  }

  async createNotification(
    notification: Omit<AppNotification, 'id' | 'created_at' | 'lida'>
  ): Promise<AppNotification> {
    return notificationRepository.createNotification(notification);
  }

  async markAsRead(id: number, alunoId?: number): Promise<void> {
    return notificationRepository.markAsRead(id, alunoId);
  }

  async markAllAsRead(alunoId: number): Promise<void> {
    return notificationRepository.markAllAsRead(alunoId);
  }

  async markAllAsReadForUser(viewer: NotificationViewerContext): Promise<void> {
    return notificationRepository.markAllAsReadForUser(viewer);
  }
}

export const notificationService = new NotificationService();
export default notificationService;
