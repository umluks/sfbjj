import { describe, expect, it, vi } from 'vitest';

vi.mock('@/infrastructure/lib/supabaseClient', () => ({
  supabase: {},
}));

import { StudentService } from './studentService';
import type { Aluno } from '@/domain/models/student';

describe('StudentService', () => {
  it('importa alunos e gera histórico inicial de graduação com dataUltimaGraduacao ou dataMatricula', async () => {
    const service = new StudentService();

    const mockInserted: Aluno[] = [
      {
        id: 10,
        nome: 'Aluno Um',
        email: 'um@sfbjj.test',
        cpf: '11111111111',
        telefone: '61999990001',
        dataNascimento: '2000-01-01',
        genero: 'Masculino',
        faixa: 'Azul',
        graus: 2,
        dataUltimaGraduacao: '2025-06-01',
        dataMatricula: '2024-01-10',
        status: 'Ativo',
        bairro: 'Asa Sul',
        contatoEmergenciaNome: 'Responsável Um',
        contatoEmergenciaTel: '61999990011',
        turma: 'Adulto',
        historicoGraduacoes: [],
        pagamentos: [],
      },
      {
        id: 11,
        nome: 'Aluno Dois',
        email: 'dois@sfbjj.test',
        cpf: '22222222222',
        telefone: '61999990002',
        dataNascimento: '2012-03-15',
        genero: 'Feminino',
        faixa: 'Branca',
        graus: 0,
        dataUltimaGraduacao: '',
        dataMatricula: '2026-02-01',
        status: 'Ativo',
        bairro: 'Asa Norte',
        contatoEmergenciaNome: 'Responsável Dois',
        contatoEmergenciaTel: '61999990022',
        turma: 'Kids',
        historicoGraduacoes: [],
        pagamentos: [],
      },
    ];

    const insertBatchMock = vi.fn().mockResolvedValue(mockInserted);
    const insertHistoriesMock = vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]);

    // Injeta mocks no repositório interno sem depender de rede/Supabase
    (service as unknown as { studentRepo: Record<string, unknown> }).studentRepo = {
      insertStudentsBatch: insertBatchMock,
      insertGraduationHistories: insertHistoriesMock,
    };

    const result = await service.importStudents([], 'Mestre Teste');

    expect(insertBatchMock).toHaveBeenCalledOnce();
    expect(insertHistoriesMock).toHaveBeenCalledWith([
      {
        aluno_id: 10,
        faixa: 'Azul',
        graus: 2,
        data_graduacao: '2025-06-01',
        avaliador: 'Mestre Teste',
      },
      {
        aluno_id: 11,
        faixa: 'Branca',
        graus: 0,
        data_graduacao: '2026-02-01',
        avaliador: 'Mestre Teste',
      },
    ]);
    expect(result.insertedStudents).toHaveLength(2);
    expect(result.insertedHistory).toHaveLength(2);
  });

  it('não tenta inserir históricos quando nenhum aluno é inserido', async () => {
    const service = new StudentService();
    const insertBatchMock = vi.fn().mockResolvedValue([]);
    const insertHistoriesMock = vi.fn();

    (service as unknown as { studentRepo: Record<string, unknown> }).studentRepo = {
      insertStudentsBatch: insertBatchMock,
      insertGraduationHistories: insertHistoriesMock,
    };

    const result = await service.importStudents([], 'Mestre Teste');

    expect(insertHistoriesMock).not.toHaveBeenCalled();
    expect(result.insertedStudents).toEqual([]);
    expect(result.insertedHistory).toEqual([]);
  });
});
