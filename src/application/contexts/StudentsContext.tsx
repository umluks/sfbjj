import React, { createContext, useContext, useState, useCallback } from 'react';
import type { Aluno, Belt, Degree } from '@/domain/models/student';
import type { LoggedUser } from '@/domain/models/auth';
import { studentService } from '@/application/services/studentService';
import { emailService } from '@/application/services/emailService';
import { whatsappService } from '@/application/services/whatsappService';
import { sortGraduacoesAsc } from '@/constants';

const isPendingStatus = (statusStr?: string): boolean => {
  if (!statusStr) return false;
  const norm = statusStr.toLowerCase().trim();
  return norm === 'pendente' || norm === 'aguardando' || norm.includes('aguardando');
};

interface StudentsContextType {
  students: Aluno[];
  isLoading: boolean;
  error: string | null;
  loadStudents: () => Promise<void>;
  clearStudents: () => void;
  createStudent: (
    studentData: Omit<Aluno, 'id' | 'historicoGraduacoes' | 'pagamentos'>,
    loggedUser: LoggedUser | null
  ) => Promise<Aluno>;
  updateStudent: (id: number, studentData: Partial<Aluno>) => Promise<void>;
  deleteStudent: (id: number) => Promise<void>;
  batchUpdateStatus: (ids: number[], status: 'Ativo' | 'Inativo' | 'Pendente') => Promise<void>;
  batchDeleteStudents: (ids: number[]) => Promise<void>;
  importStudents: (
    rows: any[],
    loggedUser: LoggedUser | null
  ) => Promise<void>;
  setStudents: React.Dispatch<React.SetStateAction<Aluno[]>>;
}

const StudentsContext = createContext<StudentsContextType | undefined>(undefined);

export const StudentsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [students, setStudents] = useState<Aluno[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStudents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await studentService.getStudents();
      setStudents(data);
    } catch (err: any) {
      setError(err.message || 'Falha ao buscar alunos.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearStudents = useCallback(() => {
    setStudents([]);
    setError(null);
  }, []);

  const createStudent = useCallback(
    async (
      studentData: Omit<Aluno, 'id' | 'historicoGraduacoes' | 'pagamentos'>,
      loggedUser: LoggedUser | null
    ): Promise<Aluno> => {
      setIsLoading(true);
      try {
        const newStudentData = await studentService.createStudent(studentData);
        let initialHistory: any[] = [];

        if (newStudentData) {
          const dbUltimaGrad = studentData.dataUltimaGraduacao || new Date().toISOString().split('T')[0];
          const newGradDataDb = await studentService.insertGraduationHistory(
            newStudentData.id,
            studentData.faixa,
            studentData.graus,
            dbUltimaGrad,
            loggedUser?.nome || 'Professor'
          );

          if (newGradDataDb) {
            initialHistory = [{
              id: newGradDataDb.id,
              faixa: newGradDataDb.faixa,
              graus: newGradDataDb.graus,
              data: newGradDataDb.data_graduacao,
              avaliador: newGradDataDb.avaliador
            }];
          }
        }

        const newStudent: Aluno = {
          ...newStudentData,
          historicoGraduacoes: initialHistory,
          pagamentos: []
        };

        setStudents(prev => [newStudent, ...prev].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
        return newStudent;
      } catch (err: any) {
        console.error(err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const updateStudent = useCallback(async (id: number, studentData: Partial<Aluno>): Promise<void> => {
    let previousStudents: Aluno[] = [];
    let targetStudent: Aluno | undefined;

    setStudents(prev => {
      previousStudents = prev;
      targetStudent = prev.find(s => s.id === id);
      return prev.map(s => {
        if (s.id === id) {
          return {
            ...s,
            ...studentData
          };
        }
        return s;
      }).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    });

    try {
      await studentService.updateStudent(id, studentData);

      // Disparar e-mail de aprovação se o status transicionar de Pendente -> Ativo
      if (targetStudent && isPendingStatus(targetStudent.status) && studentData.status === 'Ativo') {
        const studentToNotify = {
          id,
          nome: studentData.nome || targetStudent.nome,
          email: studentData.email || targetStudent.email
        };
        emailService.sendApprovalEmail(studentToNotify).catch(err => {
          console.error('[StudentsContext] Falha ao enviar e-mail de aprovação:', err);
        });
        whatsappService.sendApprovalNotification({
          id,
          nome: studentData.nome || targetStudent.nome,
          turma: studentData.turma || targetStudent.turma,
          telefone: studentData.telefone ?? targetStudent.telefone,
          contatoEmergenciaNome: studentData.contatoEmergenciaNome ?? targetStudent.contatoEmergenciaNome,
          contatoEmergenciaTel: studentData.contatoEmergenciaTel ?? targetStudent.contatoEmergenciaTel,
          whatsappOptIn: studentData.whatsappOptIn ?? targetStudent.whatsappOptIn,
        }).catch(err => {
          console.error('[StudentsContext] Falha ao enviar WhatsApp de aprovação:', err);
        });
      }
    } catch (err: any) {
      if (previousStudents.length > 0) {
        setStudents(previousStudents);
      }
      console.error(err);
      throw err;
    }
  }, []);

  const deleteStudent = useCallback(async (id: number): Promise<void> => {
    setIsLoading(true);
    try {
      await studentService.deleteStudent(id);
      setStudents(prev => prev.filter(s => s.id !== id));
    } catch (err: any) {
      console.error(err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const batchUpdateStatus = useCallback(async (ids: number[], status: 'Ativo' | 'Inativo' | 'Pendente'): Promise<void> => {
    setIsLoading(true);

    // Identificar alunos pendentes que serão ativados nesta ação em lote
    const pendingStudentsToApprove = status === 'Ativo'
      ? students.filter(s => ids.includes(s.id) && isPendingStatus(s.status))
      : [];

    try {
      await studentService.batchUpdateStatus(ids, status);
      setStudents(prev =>
        prev.map(s => (ids.includes(s.id) ? { ...s, status } : s))
      );

      // Disparar e-mails de aprovação em lote para alunos ativados
      if (pendingStudentsToApprove.length > 0) {
        for (const student of pendingStudentsToApprove) {
          emailService.sendApprovalEmail({
            id: student.id,
            nome: student.nome,
            email: student.email
          }).catch(err => {
            console.error(`[StudentsContext] Falha no e-mail em lote (ID ${student.id}):`, err);
          });
          whatsappService.sendApprovalNotification({
            id: student.id,
            nome: student.nome,
            turma: student.turma,
            telefone: student.telefone,
            contatoEmergenciaNome: student.contatoEmergenciaNome,
            contatoEmergenciaTel: student.contatoEmergenciaTel,
            whatsappOptIn: student.whatsappOptIn,
          }).catch(err => {
            console.error(`[StudentsContext] Falha no WhatsApp em lote (ID ${student.id}):`, err);
          });
        }
      }
    } catch (err: any) {
      console.error(err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [students]);

  const batchDeleteStudents = useCallback(async (ids: number[]): Promise<void> => {
    setIsLoading(true);
    try {
      await studentService.batchDeleteStudents(ids);
      setStudents(prev => prev.filter(s => !ids.includes(s.id)));
    } catch (err: any) {
      console.error(err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const importStudents = useCallback(
    async (rows: any[], loggedUser: LoggedUser | null): Promise<void> => {
      setIsLoading(true);
      try {
        const avaliador = loggedUser?.nome || 'Professor';
        const { insertedStudents, insertedHistory } = await studentService.importStudents(rows, avaliador);

        const newStudentsWithHistory: Aluno[] = insertedStudents.map(aluno => {
          const studentGrads = insertedHistory.filter(g => g.aluno_id === aluno.id);
          return {
            ...aluno,
            historicoGraduacoes: studentGrads
              .map(g => ({
                id: g.id,
                data: g.data_graduacao,
                faixa: g.faixa as Belt,
                graus: g.graus as Degree,
                avaliador: g.avaliador
              }))
              .sort(sortGraduacoesAsc),
            pagamentos: []
          };
        });

        setStudents(prev => {
          const merged = [...newStudentsWithHistory, ...prev];
          return merged.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
        });
      } catch (err: any) {
        console.error(err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return (
    <StudentsContext.Provider
      value={{
        students,
        isLoading,
        error,
        loadStudents,
        clearStudents,
        createStudent,
        updateStudent,
        deleteStudent,
        batchUpdateStatus,
        batchDeleteStudents,
        importStudents,
        setStudents
      }}
    >
      {children}
    </StudentsContext.Provider>
  );
};

export const useStudents = () => {
  const context = useContext(StudentsContext);
  if (context === undefined) {
    throw new Error('useStudents deve ser usado dentro de um StudentsProvider');
  }
  return context;
};
export default StudentsContext;
