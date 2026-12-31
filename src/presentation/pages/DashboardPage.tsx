import React, { useMemo, useState } from 'react';
import {
  Award,
  Cake,
  Calendar,
  ClipboardCheck,
  Clock,
  DollarSign,
  Edit,
  LayoutDashboard,
  Megaphone,
  Pin,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import type { Aviso } from '@/domain/models/announcement';
import type { Aluno } from '@/domain/models/student';
import { DEFAULT_SYSTEM_CONFIG, type SystemConfig } from '@/domain/models/systemConfig';
import { useAuth } from '@/application/hooks/useAuth';
import { useStudents } from '@/application/contexts/StudentsContext';
import { useAnnouncements } from '@/application/hooks/useAnnouncements';
import { getErrorMessage } from '@/utils/errorMessage';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  StatCard,
  useToast,
} from '@/presentation/components/ui';
import { PendingStudentsModal } from '@/presentation/components/dashboard/PendingStudentsModal';
import { NoticeComposerModal } from '@/presentation/components/dashboard/NoticeComposerModal';
import { BirthdaysPanel } from '@/presentation/components/dashboard/BirthdaysPanel';
import { MaintenanceControlModal } from '@/presentation/components/dashboard/MaintenanceControlModal';

type PeriodFilter = 'Hoje' | '7 dias' | 'Mês atual' | 'Ano';

interface DashboardPageProps {
  onNavigate?: (tabId: string) => void;
  systemConfig?: SystemConfig;
  onSystemConfigChange?: (config: SystemConfig) => void;
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

function getPeriodCutoffDate(period: PeriodFilter): Date {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'Hoje') return d;
  if (period === '7 dias') {
    d.setDate(d.getDate() - 7);
    return d;
  }
  if (period === 'Mês atual') {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  return new Date(now.getFullYear(), 0, 1);
}

function formatDateBr(dateStr: string): string {
  if (!dateStr) return '';
  if (dateStr.includes('-')) {
    const p = dateStr.split('-');
    if (p.length === 3) return `${p[2]}/${p[1]}/${p[0]}`;
  }
  return dateStr;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigate,
  systemConfig = DEFAULT_SYSTEM_CONFIG,
  onSystemConfigChange,
}) => {
  const { loggedUser } = useAuth();
  const { students, updateStudent } = useStudents();
  const toast = useToast();
  const { announcements, createAnnouncement, updateAnnouncement, deleteAnnouncement } =
    useAnnouncements();

  const [period, setPeriod] = useState<PeriodFilter>('Mês atual');
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [editingNotice, setEditingNotice] = useState<Aviso | null>(null);
  const [noticeToDeleteId, setNoticeToDeleteId] = useState<number | null>(null);
  const [isDeletingNotice, setIsDeletingNotice] = useState(false);
  const [noticeSearch, setNoticeSearch] = useState('');

  const todayDate = new Date();
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(todayDate.getMonth());

  const isAdmin = loggedUser?.role === 'admin';
  const isTeacher = loggedUser?.role === 'teacher';

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'Ativo'),
    [students]
  );

  const pendingStudents = useMemo(
    () =>
      students.filter((s) => {
        const st = s.status as string;
        return st === 'Pendente' || st === 'Aguardando' || st === 'Aguardando Aprovação';
      }),
    [students]
  );

  const newInPeriodCount = useMemo(() => {
    const cutoff = getPeriodCutoffDate(period).getTime();
    return students.filter((s) => {
      if (!s.dataMatricula) return false;
      const t = new Date(s.dataMatricula).getTime();
      return !Number.isNaN(t) && t >= cutoff;
    }).length;
  }, [students, period]);

  const kidsActiveCount = useMemo(
    () => activeStudents.filter((s) => s.turma === 'Kids').length,
    [activeStudents]
  );
  const adultoActiveCount = useMemo(
    () => activeStudents.filter((s) => s.turma === 'Adulto').length,
    [activeStudents]
  );

  const kidsPct = activeStudents.length > 0 ? Math.round((kidsActiveCount / activeStudents.length) * 100) : 0;
  const adultoPct = activeStudents.length > 0 ? 100 - kidsPct : 0;

  const currentMonthNum = String(todayDate.getMonth() + 1).padStart(2, '0');
  const selectedMonthNum = String(selectedMonthIndex + 1).padStart(2, '0');
  const monthBirthdays = useMemo(
    () =>
      students.filter((s) => {
        if (!s.dataNascimento) return false;
        const parts = s.dataNascimento.split('-');
        return parts.length === 3 && parts[1] === selectedMonthNum;
      }),
    [students, selectedMonthNum]
  );

  const filteredAnnouncements = useMemo(() => {
    const q = noticeSearch.toLowerCase().trim();
    const list = q
      ? announcements.filter(
          (a) => a.titulo.toLowerCase().includes(q) || a.conteudo.toLowerCase().includes(q)
        )
      : announcements;
    return [...list].sort((a, b) => {
      if (a.fixado && !b.fixado) return -1;
      if (!a.fixado && b.fixado) return 1;
      return b.data.localeCompare(a.data);
    });
  }, [announcements, noticeSearch]);

  const handleApproveStudent = async (student: Aluno) => {
    try {
      await updateStudent(student.id, { status: 'Ativo' });
      toast.success(`${student.nome} foi aprovado(a) e já pode acessar o portal.`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Não foi possível aprovar o cadastro do aluno.'));
    }
  };

  const handleRejectStudent = async (student: Aluno) => {
    try {
      await updateStudent(student.id, { status: 'Inativo' });
      toast.info(`Cadastro de ${student.nome} marcado como Inativo.`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Não foi possível atualizar o status do aluno.'));
    }
  };

  const handleSaveNotice = async (
    payload: { titulo: string; conteudo: string; data: string; fixado: boolean },
    editingId?: number
  ) => {
    if (editingId) {
      await updateAnnouncement(editingId, payload);
      toast.success('Comunicado atualizado no mural.');
    } else {
      await createAnnouncement(payload);
      toast.success('Comunicado publicado no mural.');
    }
  };

  const handleConfirmDeleteNotice = async () => {
    if (noticeToDeleteId === null) return;
    setIsDeletingNotice(true);
    try {
      await deleteAnnouncement(noticeToDeleteId);
      toast.success('Comunicado removido do mural.');
      setNoticeToDeleteId(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Não foi possível remover o comunicado.'));
    } finally {
      setIsDeletingNotice(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={isTeacher ? 'Central do Tatame' : 'Central Operacional'}
        subtitle={`Olá, ${loggedUser?.nome || 'Professor'}. Acompanhe indicadores, pendências e atalhos da Distrito61 BJJ.`}
        icon={LayoutDashboard}
        badge={isAdmin ? 'Administração' : 'Corpo Docente'}
        actions={
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtro de período">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowMaintenanceModal(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors focus-ring mr-1 ${
                  systemConfig.emManutencao
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 hover:bg-amber-500/30'
                    : 'bg-[#181818] text-[#B8B8B8] border-[#777777]/30 hover:text-[#F5F5F5]'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                {systemConfig.emManutencao ? 'Manutenção: ATIVA' : 'Modo Manutenção'}
              </button>
            )}
            {(['Hoje', '7 dias', 'Mês atual', 'Ano'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors focus-ring ${
                  period === p
                    ? 'bg-[#F5F5F5] text-[#111111] border-[#F5F5F5]'
                    : 'bg-[#181818] text-[#B8B8B8] border-[#777777]/30 hover:text-[#F5F5F5]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        }
      />

      {/* Faixa de Atenção Imediata */}
      {pendingStudents.length > 0 && (
        <div className="p-4 rounded-xl bg-[#181818] border border-[#D4AF37]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[#D4AF37]/15 text-[#D4AF37] shrink-0 mt-0.5">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                Atenção Imediata
              </p>
              <p className="text-sm font-semibold text-[#F5F5F5] mt-0.5">
                {pendingStudents.length}{' '}
                {pendingStudents.length === 1
                  ? 'novo cadastro aguarda aprovação.'
                  : 'novos cadastros aguardam aprovação.'}
              </p>
            </div>
          </div>
          <Button variant="primary" size="sm" onClick={() => setShowPendingModal(true)}>
            Revisar Pendentes ({pendingStudents.length})
          </Button>
        </div>
      )}

      {/* Grid de KPIs Prioritários */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Alunos Ativos"
          value={activeStudents.length}
          helper={`+${newInPeriodCount} matrículas (${period})`}
          icon={UserCheck}
          tone="gold"
          onClick={onNavigate ? () => onNavigate('students') : undefined}
          actionLabel="Gerenciar"
        />
        <StatCard
          label="Cadastros Pendentes"
          value={pendingStudents.length}
          helper={pendingStudents.length > 0 ? 'Requer revisão' : 'Tudo em dia'}
          icon={Clock}
          tone={pendingStudents.length > 0 ? 'warning' : 'default'}
          onClick={() => setShowPendingModal(true)}
          actionLabel="Abrir"
        />
        <StatCard
          label={`Aniversariantes (${MONTH_NAMES[selectedMonthIndex]})`}
          value={monthBirthdays.length}
          helper="Alunos celebrando no mês"
          icon={Cake}
          tone="default"
        />
        <StatCard
          label="Mural de Avisos"
          value={announcements.length}
          helper={`${announcements.filter((a) => a.fixado).length} fixado(s) no topo`}
          icon={Megaphone}
          tone="default"
        />
      </div>

      {/* Atalhos Operacionais Rápidos */}
      {onNavigate && (
        <section className="card-premium space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#B8B8B8]">
            Atalhos Operacionais
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="p-3 rounded-xl bg-[#111111] hover:bg-[#222222] border border-[#777777]/25 hover:border-[#D4AF37]/50 text-left transition-colors focus-ring"
            >
              <Users className="w-4 h-4 text-[#D4AF37] mb-1.5" />
              <p className="text-xs font-bold text-[#F5F5F5]">Alunos & Turmas</p>
              <p className="text-[11px] text-[#B8B8B8]">Cadastros e fichas</p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('attendance-report')}
              className="p-3 rounded-xl bg-[#111111] hover:bg-[#222222] border border-[#777777]/25 hover:border-[#D4AF37]/50 text-left transition-colors focus-ring"
            >
              <ClipboardCheck className="w-4 h-4 text-[#D4AF37] mb-1.5" />
              <p className="text-xs font-bold text-[#F5F5F5]">Chamada & Frequência</p>
              <p className="text-[11px] text-[#B8B8B8]">Relatórios do tatame</p>
            </button>
            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('financial')}
                  className="p-3 rounded-xl bg-[#111111] hover:bg-[#222222] border border-[#777777]/25 hover:border-[#D4AF37]/50 text-left transition-colors focus-ring"
                >
                  <DollarSign className="w-4 h-4 text-[#D4AF37] mb-1.5" />
                  <p className="text-xs font-bold text-[#F5F5F5]">Mensalidades & Pix</p>
                  <p className="text-[11px] text-[#B8B8B8]">Baixas e cobranças</p>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('batch-graduation')}
                  className="p-3 rounded-xl bg-[#111111] hover:bg-[#222222] border border-[#777777]/25 hover:border-[#D4AF37]/50 text-left transition-colors focus-ring"
                >
                  <Award className="w-4 h-4 text-[#D4AF37] mb-1.5" />
                  <p className="text-xs font-bold text-[#F5F5F5]">Graduações & Diplomas</p>
                  <p className="text-[11px] text-[#B8B8B8]">Outorga e certificados</p>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('schedule')}
                  className="p-3 rounded-xl bg-[#111111] hover:bg-[#222222] border border-[#777777]/25 hover:border-[#D4AF37]/50 text-left transition-colors focus-ring"
                >
                  <Calendar className="w-4 h-4 text-[#D4AF37] mb-1.5" />
                  <p className="text-xs font-bold text-[#F5F5F5]">Horários & Unidades</p>
                  <p className="text-[11px] text-[#B8B8B8]">Grade de treinos</p>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('techniques')}
                  className="p-3 rounded-xl bg-[#111111] hover:bg-[#222222] border border-[#777777]/25 hover:border-[#D4AF37]/50 text-left transition-colors focus-ring"
                >
                  <Award className="w-4 h-4 text-[#D4AF37] mb-1.5" />
                  <p className="text-xs font-bold text-[#F5F5F5]">Currículo de Técnicas</p>
                  <p className="text-[11px] text-[#B8B8B8]">Posições e ensino</p>
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {/* Grid Principal: Mural (2/3) + Lateral (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 card-premium space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#777777]/20">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#D4AF37]" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5F5F5]">
                Mural de Comunicados
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={noticeSearch}
                  onChange={(e) => setNoticeSearch(e.target.value)}
                  placeholder="Filtrar avisos..."
                  aria-label="Filtrar avisos do mural"
                  className="input-premium w-full pl-8 py-1.5 text-xs"
                />
              </div>
              {isAdmin && (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setEditingNotice(null);
                    setShowNoticeModal(true);
                  }}
                >
                  Novo Aviso
                </Button>
              )}
            </div>
          </div>

          {filteredAnnouncements.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="Nenhum comunicado encontrado"
              description={
                noticeSearch
                  ? 'Tente limpar o filtro de busca para visualizar todos os avisos.'
                  : 'Publique um comunicado para manter alunos e professores informados.'
              }
              actionLabel={isAdmin && !noticeSearch ? 'Publicar Primeiro Aviso' : undefined}
              onAction={
                isAdmin && !noticeSearch
                  ? () => {
                      setEditingNotice(null);
                      setShowNoticeModal(true);
                    }
                  : undefined
              }
            />
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {filteredAnnouncements.map((ann) => (
                <article
                  key={ann.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    ann.fixado
                      ? 'bg-[#111111] border-[#D4AF37]/45'
                      : 'bg-[#111111] border-[#777777]/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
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
                      <h3 className="text-sm font-bold text-[#F5F5F5]">{ann.titulo}</h3>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNotice(ann);
                            setShowNoticeModal(true);
                          }}
                          aria-label={`Editar comunicado ${ann.titulo}`}
                          className="p-1.5 rounded-lg bg-[#181818] hover:bg-[#222222] border border-[#777777]/25 text-[#B8B8B8] hover:text-[#D4AF37] focus-ring"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setNoticeToDeleteId(ann.id)}
                          aria-label={`Excluir comunicado ${ann.titulo}`}
                          className="p-1.5 rounded-lg bg-[#181818] hover:bg-[#222222] border border-[#777777]/25 text-[#B8B8B8] hover:text-[#F5F5F5] focus-ring"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-[#B8B8B8] whitespace-pre-line mt-2 leading-relaxed">
                    {ann.conteudo}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-6">
          {/* Distribuição de Turmas */}
          <section className="card-premium space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5F5F5]">
              Distribuição de Turmas (Ativos)
            </h2>
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-[#F5F5F5]">Adulto ({adultoActiveCount})</span>
                <span className="text-[#D4AF37]">{adultoPct}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#111111] overflow-hidden flex border border-[#777777]/20">
                <div className="bg-[#D4AF37] h-full" style={{ width: `${adultoPct}%` }} />
                <div className="bg-[#F5F5F5] h-full" style={{ width: `${kidsPct}%` }} />
              </div>
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-[#B8B8B8]">Kids ({kidsActiveCount})</span>
                <span className="text-[#F5F5F5]">{kidsPct}%</span>
              </div>
            </div>
          </section>

          <BirthdaysPanel
            monthName={MONTH_NAMES[selectedMonthIndex]}
            monthIndex={selectedMonthIndex}
            isCurrentMonth={selectedMonthNum === currentMonthNum}
            currentDay={todayDate.getDate()}
            birthdays={monthBirthdays}
            onPrevMonth={() => setSelectedMonthIndex((p) => (p === 0 ? 11 : p - 1))}
            onNextMonth={() => setSelectedMonthIndex((p) => (p === 11 ? 0 : p + 1))}
          />
        </div>
      </div>

      <PendingStudentsModal
        isOpen={showPendingModal}
        onClose={() => setShowPendingModal(false)}
        pendingStudents={pendingStudents}
        onApprove={handleApproveStudent}
        onReject={handleRejectStudent}
      />

      <NoticeComposerModal
        isOpen={showNoticeModal}
        editingNotice={editingNotice}
        students={students}
        senderName={loggedUser?.nome}
        onClose={() => {
          setShowNoticeModal(false);
          setEditingNotice(null);
        }}
        onSaveNotice={handleSaveNotice}
      />

      <ConfirmDialog
        isOpen={noticeToDeleteId !== null}
        title="Excluir comunicado?"
        description="Esta ação remove o comunicado do mural para todos os usuários."
        confirmLabel="Excluir Aviso"
        variant="danger"
        isLoading={isDeletingNotice}
        onConfirm={handleConfirmDeleteNotice}
        onCancel={() => setNoticeToDeleteId(null)}
      />

      {isAdmin && (
        <MaintenanceControlModal
          isOpen={showMaintenanceModal}
          onClose={() => setShowMaintenanceModal(false)}
          config={systemConfig}
          adminName={loggedUser?.nome}
          onUpdated={(updated) => onSystemConfigChange?.(updated)}
        />
      )}
    </div>
  );
};

export default DashboardPage;
