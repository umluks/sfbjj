export type NotificationTargetRole = 'student' | 'teacher' | 'admin';

export interface AppNotification {
  id: number;
  aluno_id?: number | null;
  professor_id?: number | null;
  admin_id?: number | null;
  destinatario_role?: NotificationTargetRole;
  remetente_nome?: string | null;
  remetente_role?: NotificationTargetRole | null;
  titulo: string;
  mensagem: string;
  tipo: 'posicao_aprovada' | 'posicao_rejeitada' | 'info';
  lida: boolean;
  tecnica_id?: number;
  created_at?: string;
}

export interface NotificationViewerContext {
  role: NotificationTargetRole;
  alunoId?: number;
  professorId?: number;
  adminId?: number;
}
