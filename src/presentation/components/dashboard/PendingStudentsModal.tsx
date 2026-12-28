import React, { useState } from 'react';
import { Clock, UserCheck, UserX } from 'lucide-react';
import type { Aluno } from '@/domain/models/student';
import { Modal, ConfirmDialog, EmptyState } from '@/presentation/components/ui';
import { BeltBadge } from '@/presentation/components/shared/BeltBadge';

interface PendingStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pendingStudents: Aluno[];
  onApprove: (student: Aluno) => Promise<void>;
  onReject: (student: Aluno) => Promise<void>;
}

export const PendingStudentsModal: React.FC<PendingStudentsModalProps> = ({
  isOpen,
  onClose,
  pendingStudents,
  onApprove,
  onReject,
}) => {
  const [studentToReject, setStudentToReject] = useState<Aluno | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConfirmReject = async () => {
    if (!studentToReject) return;
    setIsProcessing(true);
    try {
      await onReject(studentToReject);
      setStudentToReject(null);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Cadastros Aguardando Aprovação"
        subtitle={`${pendingStudents.length} ${pendingStudents.length === 1 ? 'solicitação pendente' : 'solicitações pendentes'}`}
        size="lg"
      >
        {pendingStudents.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="Nenhum cadastro pendente"
            description="Todos os cadastros de alunos foram revisados."
          />
        ) : (
          <div className="space-y-3">
            {pendingStudents.map((student) => (
              <div
                key={student.id}
                className="p-4 rounded-xl bg-[#111111] border border-[#777777]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#F5F5F5] truncate">{student.nome}</p>
                    <BeltBadge faixa={student.faixa} graus={student.graus} />
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#222222] text-[#B8B8B8] border border-[#777777]/30">
                      {student.turma}
                    </span>
                  </div>
                  <p className="text-xs text-[#B8B8B8]">
                    CPF: {student.cpf || 'Não informado'} • E-mail: {student.email || 'Não informado'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setStudentToReject(student)}
                    className="btn-obsidian px-3 py-2 text-xs font-bold"
                    aria-label={`Inativar cadastro de ${student.nome}`}
                  >
                    <UserX className="w-3.5 h-3.5" />
                    <span>Inativar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onApprove(student)}
                    className="btn-gold px-3.5 py-2 text-xs font-bold"
                    aria-label={`Aprovar cadastro de ${student.nome}`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Aprovar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(studentToReject)}
        title="Inativar cadastro pendente?"
        description={
          studentToReject
            ? `O cadastro de "${studentToReject.nome}" será marcado como Inativo e o aluno não terá acesso ao portal.`
            : ''
        }
        confirmLabel="Inativar Cadastro"
        variant="danger"
        isLoading={isProcessing}
        onConfirm={handleConfirmReject}
        onCancel={() => setStudentToReject(null)}
      />
    </>
  );
};

export default PendingStudentsModal;
