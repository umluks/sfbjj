import type { AppNotification } from '../models/notification';

export interface INotificationRepository {
  getNotificationsByStudent(alunoId: number): Promise<AppNotification[]>;
  createNotification(
    notification: Omit<AppNotification, 'id' | 'created_at' | 'lida'>
  ): Promise<AppNotification>;
  markAsRead(id: number, alunoId: number): Promise<void>;
  markAllAsRead(alunoId: number): Promise<void>;
}
