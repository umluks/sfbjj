import React from 'react';
import type { Aluno } from '@/domain/models/student';
import { BeltBadge } from '@/presentation/components/shared/BeltBadge';
import { useToast } from '@/presentation/components/ui/ToastProvider';
import { formatDate, formatPhone, formatMonthYear } from '@/utils/formatters';
import { whatsappService } from '@/application/services/whatsappService';
import { resolveStudentWhatsAppTarget, WhatsAppMessageBuilders } from '@/utils/whatsapp';
import {
  Calendar,
  Phone,
  Eye,
  Edit,
  Trash2,
  Square,
  CheckSquare,
  KeyRound,
  MessageCircle,
  Mail
} from 'lucide-react';

export type StudentViewMode = 'table' | 'grid';

interface StudentTableProps {
  students: Aluno[];
  selectedIds: number[];
  onToggleSelect: (id: number) => void;
  onSelectAll: (checked: boolean) => void;
  onView: (student: Aluno) => void;
  onEdit: (student: Aluno) => void;
  onDelete: (student: Aluno) => void;
  onResetPassword?: (student: Aluno) => void;
  isLoading?: boolean;
  isTeacher: boolean;
  isAdmin?: boolean;
  viewMode?: StudentViewMode;
}

const isPendingStatus = (status?: string): boolean => {
  const norm = (status || '').toLowerCase().trim();
  return norm === 'pendente' || norm === 'aguardando' || norm === 'aguardando aprovação';
};

const calculateAgeLabel = (dataNascimento?: string): string => {
  if (!dataNascimento) return '—';
  const birthDate = new Date(dataNascimento);
  if (Number.isNaN(birthDate.getTime())) return '—';
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return `${age} anos`;
};

const getStatusBadgeConfig = (status?: string): { label: string; badgeClass: string; dotClass: string } => {
  if (status === 'Ativo') {
    return {
      label: 'Ativo',
      badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
      dotClass: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]',
    };
  }
  if (isPendingStatus(status)) {
    return {
      label: 'Pendente',
      badgeClass: 'bg-orange-500/15 text-orange-400 border border-orange-500/30',
      dotClass: 'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)] animate-pulse',
    };
  }
  return {
    label: status || 'Inativo',
    badgeClass: 'bg-obsidian-800/80 text-slate-400 border border-obsidian-700',
    dotClass: 'bg-[#777777]',
  };
};

const renderAvatar = (student: Aluno, sizeClass: string) => (
  <div className={`${sizeClass} rounded-full overflow-hidden border border-obsidian-750/80 bg-obsidian-950 flex items-center justify-center text-xl shadow-inner shrink-0 select-none`}>
    {student.fotoPerfil ? (
      student.fotoPerfil.length <= 2 ? (
        <span>{student.fotoPerfil}</span>
      ) : (
        <img src={student.fotoPerfil} alt={student.nome} className="w-full h-full object-cover" />
      )
    ) : (
      <span className="text-slate-500 text-sm">🥋</span>
    )}
  </div>
);

export const StudentTable: React.FC<StudentTableProps> = ({
  students,
  selectedIds,
  onToggleSelect,
  onSelectAll,
  onView,
  onEdit,
  onDelete,
  onResetPassword,
  isLoading = false,
  isTeacher,
  isAdmin,
  viewMode = 'table',
}) => {
  const toast = useToast();
  const isAllSelected = students.length > 0 && students.every(s => selectedIds.includes(s.id));

  const handleOpenWhatsApp = async (student: Aluno) => {
    const target = resolveStudentWhatsAppTarget(student);
    const res = await whatsappService.sendTextNotification(
      student,
      WhatsAppMessageBuilders.studentContact(student.nome, target),
      'contato_manual'
    );
    if (res.success) {
      toast.success(`Mensagem enviada via WhatsApp para ${student.nome}.`);
      return;
    }

    const errMsg = `Falha ao enviar WhatsApp para ${student.nome}: ${res.message || 'erro desconhecido.'}`;
    if (res.manualUrl && typeof window !== 'undefined') {
      window.open(res.manualUrl, '_blank', 'noopener,noreferrer');
      toast.info('Abrindo WhatsApp Web para envio manual.');
    } else {
      toast.error(errMsg);
    }
  };

  const renderGridCards = () => {
    if (isLoading) {
      return (
        <div className="text-center py-12 text-slate-500 font-bold uppercase tracking-wider text-xs bg-obsidian-950/20 rounded-xl border border-obsidian-850/50">
          Carregando membros...
        </div>
      );
    }

    if (students.length === 0) {
      return (
        <div className="text-center py-12 text-slate-550 font-semibold uppercase tracking-wider bg-obsidian-950/20 rounded-xl border border-obsidian-850/50">
          Nenhum aluno encontrado correspondente aos filtros.
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {students.map((student) => {
          const isSelected = selectedIds.includes(student.id);
          const statusCfg = getStatusBadgeConfig(student.status);

          return (
            <div
              key={student.id}
              onClick={() => onToggleSelect(student.id)}
              className={`bg-obsidian-950/45 border rounded-2xl p-4 transition-all relative cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'border-gold-500 bg-obsidian-850/40 shadow-[0_0_0_1px_rgba(212,175,55,0.25)]'
                  : 'border-obsidian-800/80 hover:border-obsidian-700 hover:bg-obsidian-900/40'
              }`}
            >
              <div>
                {/* Cabeçalho do Card: Seleção, Avatar, Nome, CPF e Status */}
                <div className="flex items-start gap-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSelect(student.id);
                    }}
                    className="text-slate-400 hover:text-slate-200 mt-1 shrink-0"
                    type="button"
                    aria-label={`Selecionar ${student.nome}`}
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4.5 h-4.5 text-gold-500" />
                    ) : (
                      <Square className="w-4.5 h-4.5" />
                    )}
                  </button>

                  {renderAvatar(student, 'w-11 h-11')}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-slate-100 leading-snug line-clamp-2" title={student.nome}>
                        {student.nome}
                      </h4>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${statusCfg.badgeClass}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dotClass}`} />
                        {statusCfg.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono mt-1 whitespace-nowrap">
                      CPF: {student.cpf || '—'}
                    </p>
                  </div>
                </div>

                {/* Faixa, Turma e Datas */}
                <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-obsidian-850/50 text-xs">
                  <div>
                    <p className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Faixa Atual</p>
                    <div className="mt-1.5 flex">
                      <BeltBadge faixa={student.faixa} graus={student.graus} />
                    </div>
                  </div>
                  <div>
                    <p className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Turma</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                          student.turma === 'Kids'
                            ? 'bg-sky-500/10 text-sky-400 border border-sky-500/15'
                            : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/15'
                        }`}
                      >
                        {student.turma}
                      </span>
                      {student.modalidadePagamento === 'Isento' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-sky-500/15 text-sky-400 border border-sky-500/25">
                          Isento
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Nascimento / Idade</p>
                    <p className="text-slate-300 font-medium mt-1 whitespace-nowrap">
                      {formatDate(student.dataNascimento)}{' '}
                      <span className="text-slate-500">({calculateAgeLabel(student.dataNascimento)})</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Última Graduação</p>
                    <p className="text-slate-300 font-semibold mt-1 whitespace-nowrap">
                      {formatMonthYear(student.dataUltimaGraduacao || student.dataMatricula)}
                    </p>
                  </div>
                </div>

                {/* Contato */}
                <div className="mt-3 pt-2.5 border-t border-obsidian-850/50 text-xs space-y-1">
                  <p className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Contato</p>
                  <div className="flex flex-col gap-1 text-slate-300">
                    <span className="font-mono flex items-center gap-1.5 whitespace-nowrap">
                      <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      {student.telefone ? formatPhone(student.telefone) : '—'}
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px] text-slate-400 min-w-0" title={student.email || ''}>
                      <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{student.email || '—'}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Ações */}
              <div
                className="flex items-center justify-end gap-1.5 mt-4 pt-3 border-t border-obsidian-850/50"
                onClick={e => e.stopPropagation()}
              >
                <button
                  onClick={() => onView(student)}
                  className="p-2 rounded-lg bg-obsidian-900/90 hover:bg-obsidian-850 border border-obsidian-800 hover:border-slate-600 text-slate-400 hover:text-slate-100 flex items-center justify-center transition-colors"
                  title="Visualizar Ficha"
                  aria-label={`Visualizar ficha de ${student.nome}`}
                  type="button"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onEdit(student)}
                  className="p-2 rounded-lg bg-obsidian-900/90 hover:bg-obsidian-850 border border-obsidian-800 hover:border-slate-600 text-slate-400 hover:text-slate-100 flex items-center justify-center transition-colors"
                  title={isTeacher ? 'Alterar Status' : 'Editar Aluno'}
                  aria-label={`${isTeacher ? 'Alterar status de' : 'Editar'} ${student.nome}`}
                  type="button"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => void handleOpenWhatsApp(student)}
                  className="p-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-400 flex items-center justify-center transition-colors"
                  title={student.turma === 'Kids' ? 'WhatsApp do Responsável' : 'Abrir WhatsApp'}
                  aria-label={`Enviar WhatsApp para ${student.nome}`}
                  type="button"
                >
                  <MessageCircle className="w-4 h-4" />
                </button>
                {onResetPassword && (isAdmin || !isTeacher) && (
                  <button
                    onClick={() => onResetPassword(student)}
                    className="p-2 rounded-lg bg-obsidian-900/90 hover:bg-amber-500/10 border border-obsidian-800 hover:border-amber-500/20 text-slate-400 hover:text-amber-400 flex items-center justify-center transition-colors"
                    title="Redefinir Senha"
                    aria-label={`Redefinir senha de ${student.nome}`}
                    type="button"
                  >
                    <KeyRound className="w-4 h-4" />
                  </button>
                )}
                {!isTeacher && (
                  <button
                    onClick={() => onDelete(student)}
                    className="p-2 rounded-lg bg-obsidian-900/90 hover:bg-red-500/10 border border-obsidian-800 hover:border-red-500/30 text-slate-400 hover:text-red-400 flex items-center justify-center transition-colors"
                    title="Excluir Aluno"
                    aria-label={`Excluir ${student.nome}`}
                    type="button"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* Mobile sempre em Grade de Cards; Desktop alterna entre Tabela e Grade */}
      <div className={viewMode === 'grid' ? 'block' : 'md:hidden'}>
        {renderGridCards()}
      </div>

      {/* Desktop Table View */}
      {viewMode === 'table' && (
        <div className="hidden md:block overflow-x-auto rounded-xl border border-obsidian-850/60">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-obsidian-850/80 text-[10px] font-bold uppercase tracking-widest text-slate-455 bg-obsidian-950/60">
                <th className="px-2.5 py-3.5 w-9 text-center">
                  <button
                    onClick={() => onSelectAll(!isAllSelected)}
                    className="text-slate-455 hover:text-slate-200 transition-colors"
                    type="button"
                    aria-label="Selecionar todos os alunos desta página"
                  >
                    {isAllSelected ? (
                      <CheckSquare className="w-4 h-4 text-gold-500" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="px-2.5 py-3.5">Membro</th>
                <th className="px-2.5 py-3.5 whitespace-nowrap">Nasc. / Idade</th>
                <th className="px-2.5 py-3.5 whitespace-nowrap">Faixa / Turma</th>
                <th className="px-2.5 py-3.5">Contato</th>
                <th className="px-2.5 py-3.5 text-right whitespace-nowrap">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian-900/50 text-xs text-slate-305">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-500 font-bold uppercase tracking-wider text-xs">
                    Carregando membros...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-550 font-semibold uppercase tracking-wider">
                    Nenhum aluno encontrado correspondente aos filtros.
                  </td>
                </tr>
              ) : (
                students.map((student) => {
                  const statusCfg = getStatusBadgeConfig(student.status);
                  const isSelected = selectedIds.includes(student.id);

                  return (
                    <tr
                      key={student.id}
                      className={`transition-colors group cursor-pointer ${
                        isSelected ? 'bg-gold-500/5 hover:bg-gold-500/10' : 'hover:bg-obsidian-800/20'
                      }`}
                      onClick={() => onToggleSelect(student.id)}
                    >
                      <td className="px-2.5 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => onToggleSelect(student.id)}
                          className="text-slate-400 hover:text-slate-200 transition-colors"
                          type="button"
                          aria-label={`Selecionar ${student.nome}`}
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-gold-500" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      <td className="px-2.5 py-3">
                        <div className="flex items-center gap-2.5">
                          {renderAvatar(student, 'w-9 h-9')}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-100 group-hover:text-white transition-colors leading-snug">
                                {student.nome}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider shrink-0 ${statusCfg.badgeClass}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dotClass}`} />
                                {statusCfg.label}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5 whitespace-nowrap">
                              CPF: {student.cpf || '—'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-2.5 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <Calendar className="w-3 h-3 text-slate-500 shrink-0" />
                          {formatDate(student.dataNascimento)}
                        </div>
                        <div className="text-[11px] text-slate-500 font-semibold mt-0.5 pl-4.5">
                          {calculateAgeLabel(student.dataNascimento)}
                        </div>
                      </td>

                      <td className="px-2.5 py-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1.5">
                          <BeltBadge faixa={student.faixa} graus={student.graus} />
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9.5px] font-black uppercase tracking-wider ${
                                student.turma === 'Kids'
                                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/15'
                                  : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/15'
                              }`}
                            >
                              {student.turma}
                            </span>
                            {student.modalidadePagamento === 'Isento' && (
                              <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black uppercase tracking-wider bg-sky-500/15 text-sky-400 border border-sky-500/25">
                                Isento
                              </span>
                            )}
                            <span className="text-[10px] text-slate-500 font-medium">
                              • Grad. {formatMonthYear(student.dataUltimaGraduacao || student.dataMatricula)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-2.5 py-3">
                        {student.telefone ? (
                          <div className="flex items-center gap-1.5 text-slate-300 font-mono whitespace-nowrap">
                            <Phone className="w-3 h-3 text-slate-500 shrink-0" />
                            {formatPhone(student.telefone)}
                          </div>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                        <div
                          className="text-[11px] text-slate-500 font-medium mt-0.5 max-w-[175px] truncate"
                          title={student.email || ''}
                        >
                          {student.email || '—'}
                        </div>
                      </td>

                      <td className="px-2.5 py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            onClick={() => onView(student)}
                            className="inline-flex items-center justify-center shrink-0 p-1.5 rounded-lg bg-obsidian-950/80 hover:bg-obsidian-850 border border-obsidian-800 hover:border-slate-600 text-slate-400 hover:text-slate-100 transition-all"
                            title="Visualizar Ficha"
                            type="button"
                          >
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                          </button>
                          <button
                            onClick={() => onEdit(student)}
                            className="inline-flex items-center justify-center shrink-0 p-1.5 rounded-lg bg-obsidian-950/80 hover:bg-obsidian-850 border border-obsidian-800 hover:border-slate-600 text-slate-400 hover:text-slate-100 transition-all"
                            title={isTeacher ? 'Alterar Status' : 'Editar Aluno'}
                            type="button"
                          >
                            <Edit className="w-3.5 h-3.5 shrink-0" />
                          </button>
                          <button
                            onClick={() => void handleOpenWhatsApp(student)}
                            className="inline-flex items-center justify-center shrink-0 p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-400 transition-all"
                            title={student.turma === 'Kids' ? 'WhatsApp do Responsável' : 'Conversar no WhatsApp'}
                            type="button"
                          >
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          </button>
                          {onResetPassword && (isAdmin || !isTeacher) && (
                            <button
                              onClick={() => onResetPassword(student)}
                              className="inline-flex items-center justify-center shrink-0 p-1.5 rounded-lg bg-obsidian-950/80 hover:bg-amber-500/10 border border-obsidian-800 hover:border-amber-500/30 text-slate-400 hover:text-amber-400 transition-all"
                              title="Redefinir Senha do Aluno"
                              type="button"
                            >
                              <KeyRound className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          )}
                          {!isTeacher && (
                            <button
                              onClick={() => onDelete(student)}
                              className="inline-flex items-center justify-center shrink-0 p-1.5 rounded-lg bg-obsidian-950/80 hover:bg-red-500/10 border border-obsidian-800 hover:border-red-500/30 text-slate-400 hover:text-red-400 transition-all"
                              title="Excluir Aluno"
                              type="button"
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};
export default StudentTable;
