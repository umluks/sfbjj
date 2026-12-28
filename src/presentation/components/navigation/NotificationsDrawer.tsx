import React, { useMemo, useState } from 'react';
import { Bell, Check, CheckCheck, Megaphone, Pin, Send } from 'lucide-react';
import type { AppNotification, NotificationTargetRole } from '@/domain/models/notification';
import type { Aviso } from '@/domain/models/announcement';
import type { Aluno } from '@/domain/models/student';
import type { Professor } from '@/domain/models/teacher';
import type { LoggedUser } from '@/domain/models/auth';
import { Badge, Button, Drawer, EmptyState, Tabs, useToast } from '@/presentation/components/ui';
import { getErrorMessage } from '@/utils/errorMessage';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  loggedUser: LoggedUser;
  notifications: AppNotification[];
  announcements: Aviso[];
  students?: Aluno[];
  teachers?: Professor[];
  loading?: boolean;
  onMarkAsRead: (id: number) => Promise<void>;
  onMarkAllAsRead: () => Promise<void>;
  onSendNotification: (payload: Omit<AppNotification, 'id' | 'created_at' | 'lida'>) => Promise<AppNotification>;
}

function formatDateBr(dateStr: string): string {
  if (!dateStr) return '';
  if (dateStr.includes('-')) {
    const p = dateStr.slice(0, 10).split('-');
    if (p.length === 3) return `${p[2]}/${p[1]}/${p[0]}`;
  }
  return dateStr;
}

function getRoleBadgeLabel(role?: NotificationTargetRole | null): string {
  if (role === 'admin') return 'Administração';
  if (role === 'teacher') return 'Professor';
  if (role === 'student') return 'Aluno';
  return 'Sistema';
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  loggedUser,
  notifications,
  announcements,
  students = [],
  teachers = [],
  loading = false,
  onMarkAsRead,
  onMarkAllAsRead,
  onSendNotification,
}) => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'recebidas' | 'enviar' | 'mural'>('recebidas');

  // Matriz permitida de destinatários:
  // Aluno -> Professor | Admin
  // Professor -> Aluno | Admin
  // Admin -> Aluno | Professor
  const allowedTargets = useMemo<Array<{ role: NotificationTargetRole; label: string }>>(() => {
    if (loggedUser.role === 'student') {
      return [
        { role: 'teacher', label: 'Professor' },
        { role: 'admin', label: 'Administração' },
      ];
    }
    if (loggedUser.role === 'teacher') {
      return [
        { role: 'student', label: 'Aluno' },
        { role: 'admin', label: 'Administração' },
      ];
    }
    return [
      { role: 'student', label: 'Aluno' },
      { role: 'teacher', label: 'Professor' },
    ];
  }, [loggedUser.role]);

  const [targetRole, setTargetRole] = useState<NotificationTargetRole>(allowedTargets[0].role);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('all');
  const [titulo, setTitulo] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [sending, setSending] = useState(false);

  const unreadCount = notifications.filter((n) => !n.lida).length;

  const activeStudents = useMemo(
    () =>
      students
        .filter((s) => s.status === 'Ativo')
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [students]
  );

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !mensagem.trim()) return;

    if (targetRole === 'student' && !selectedStudentId) {
      toast.warning('Selecione o aluno destinatário.');
      return;
    }

    setSending(true);
    try {
      await onSendNotification({
        destinatario_role: targetRole,
        aluno_id: targetRole === 'student' ? Number(selectedStudentId) : null,
        professor_id:
          targetRole === 'teacher' && selectedTeacherId !== 'all'
            ? Number(selectedTeacherId)
            : null,
        admin_id: null,
        remetente_nome: loggedUser.nome,
        remetente_role: loggedUser.role,
        titulo: titulo.trim(),
        mensagem: mensagem.trim(),
        tipo: 'info',
      });
      toast.success('Notificação enviada com sucesso.');
      setTitulo('');
      setMensagem('');
      setActiveTab('recebidas');
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Não foi possível enviar a notificação.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Notificações & Avisos"
      subtitle="Comunicação direta entre alunos, professores e administração."
      badge={unreadCount > 0 ? `${unreadCount} não lida(s)` : 'Em dia'}
    >
      <Tabs
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as 'recebidas' | 'enviar' | 'mural')}
        tabs={[
          { id: 'recebidas', label: 'Recebidas', badge: unreadCount || undefined },
          { id: 'enviar', label: 'Enviar' },
          { id: 'mural', label: 'Mural', badge: announcements.length || undefined },
        ]}
      />

      {activeTab === 'recebidas' && (
        <div className="space-y-3">
          {unreadCount > 0 && (
            <div className="flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<CheckCheck className="w-3.5 h-3.5 text-[#D4AF37]" />}
                onClick={() => void onMarkAllAsRead()}
              >
                Marcar todas como lidas
              </Button>
            </div>
          )}

          {loading ? (
            <p className="text-xs text-[#B8B8B8] text-center py-8">Carregando notificações...</p>
          ) : notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="Nenhuma notificação recebida"
              description="Quando houver avisos ou mensagens direcionadas ao seu perfil, elas aparecerão aqui."
            />
          ) : (
            <div className="space-y-2.5">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border transition-colors ${
                    item.lida
                      ? 'bg-[#111111] border-[#777777]/20 opacity-80'
                      : 'bg-[#111111] border-[#D4AF37]/45'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {!item.lida && <Badge variant="gold">Nova</Badge>}
                        {item.remetente_nome && (
                          <span className="text-[11px] font-semibold text-[#D4AF37]">
                            De: {item.remetente_nome} ({getRoleBadgeLabel(item.remetente_role)})
                          </span>
                        )}
                        {item.created_at && (
                          <span className="text-[11px] font-mono text-[#B8B8B8]">
                            {formatDateBr(item.created_at)}
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs font-bold text-[#F5F5F5]">{item.titulo}</h3>
                    </div>

                    {!item.lida && (
                      <button
                        type="button"
                        onClick={() => void onMarkAsRead(item.id)}
                        aria-label={`Marcar notificação ${item.titulo} como lida`}
                        className="p-1.5 rounded-lg bg-[#181818] hover:bg-[#222222] border border-[#777777]/30 text-[#D4AF37] shrink-0 focus-ring"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#B8B8B8] mt-1.5 leading-relaxed">{item.mensagem}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'enviar' && (
        <form onSubmit={handleSendSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8]">
              Destinatário
            </p>
            <div className="flex flex-wrap gap-2">
              {allowedTargets.map((opt) => (
                <button
                  key={opt.role}
                  type="button"
                  onClick={() => setTargetRole(opt.role)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors focus-ring ${
                    targetRole === opt.role
                      ? 'bg-[#D4AF37] text-[#111111] border-[#D4AF37]'
                      : 'bg-[#111111] text-[#B8B8B8] border-[#777777]/30 hover:text-[#F5F5F5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {targetRole === 'student' && (
            <div>
              <label
                htmlFor="notif-student-select"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8] mb-1.5"
              >
                Selecionar Aluno *
              </label>
              <select
                id="notif-student-select"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="input-premium w-full text-sm"
                required
              >
                <option value="">Escolha um aluno...</option>
                {activeStudents.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.nome} ({st.turma})
                  </option>
                ))}
              </select>
            </div>
          )}

          {targetRole === 'teacher' && (
            <div>
              <label
                htmlFor="notif-teacher-select"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8] mb-1.5"
              >
                Selecionar Professor
              </label>
              <select
                id="notif-teacher-select"
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="input-premium w-full text-sm"
              >
                <option value="all">Todos os professores</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          {targetRole === 'admin' && (
            <p className="text-xs text-[#B8B8B8] p-3 rounded-lg bg-[#111111] border border-[#777777]/20">
              A notificação será entregue para a caixa da Administração.
            </p>
          )}

          <div>
            <label
              htmlFor="notif-title"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8] mb-1.5"
            >
              Assunto *
            </label>
            <input
              id="notif-title"
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex: Dúvida sobre treino / Aviso importante"
              className="input-premium w-full text-sm"
              required
            />
          </div>

          <div>
            <label
              htmlFor="notif-message"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8] mb-1.5"
            >
              Mensagem *
            </label>
            <textarea
              id="notif-message"
              rows={4}
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              placeholder="Escreva a mensagem..."
              className="input-premium w-full text-sm resize-y"
              required
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            isLoading={sending}
            leftIcon={<Send className="w-3.5 h-3.5" />}
            className="w-full"
          >
            Enviar Notificação
          </Button>
        </form>
      )}

      {activeTab === 'mural' && (
        announcements.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="Mural sem comunicados"
            description="Nenhum comunicado geral publicado no momento."
          />
        ) : (
          <div className="space-y-2.5">
            {announcements.map((ann) => (
              <article
                key={ann.id}
                className={`p-3.5 rounded-xl border ${
                  ann.fixado
                    ? 'bg-[#111111] border-[#D4AF37]/45'
                    : 'bg-[#111111] border-[#777777]/20'
                }`}
              >
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  {ann.fixado && (
                    <Badge variant="gold">
                      <Pin className="w-3 h-3" />
                      Fixado
                    </Badge>
                  )}
                  <span className="text-[11px] font-mono text-[#B8B8B8]">
                    {formatDateBr(ann.data)}
                  </span>
                </div>
                <h3 className="text-xs font-bold text-[#F5F5F5]">{ann.titulo}</h3>
                <p className="text-xs text-[#B8B8B8] whitespace-pre-line mt-1 leading-relaxed">
                  {ann.conteudo}
                </p>
              </article>
            ))}
          </div>
        )
      )}
    </Drawer>
  );
};

export default NotificationsDrawer;
