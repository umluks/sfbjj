import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Aluno } from '@/domain/models/student';
import type { GraduationHistoryEvent } from '@/domain/models/graduation';
import { GraduationRulesEngine } from '@/domain/services/GraduationRulesEngine';
import { graduationRepository } from '@/infrastructure/repositories/graduationRepository';
import { studentService } from '@/application/services/studentService';
import { auditRepository } from '@/infrastructure/repositories/auditRepository';
import { PromoteStudentUseCase } from './PromoteStudentUseCase';

vi.mock('@/infrastructure/repositories/graduationRepository', () => ({
  graduationRepository: {
    getGraduationHistory: vi.fn(),
    addGraduationEvent: vi.fn(),
  },
}));

vi.mock('@/application/services/studentService', () => ({
  studentService: {
    updateStudent: vi.fn(),
  },
}));

vi.mock('@/infrastructure/repositories/auditRepository', () => ({
  auditRepository: {
    log: vi.fn(),
  },
}));

const mockStudent: Aluno = {
  id: 42,
  nome: 'Atleta Teste',
  cpf: '12345678900',
  dataNascimento: '1995-05-10',
  faixa: 'Branca',
  graus: 4,
  status: 'Ativo',
  dataUltimaGraduacao: '2024-01-15',
  turma: 'Adulto',
  telefone: '61999999999',
  email: 'atleta@distrito61.com.br',
  genero: 'Masculino',
  dataMatricula: '2024-01-10',
  bairro: 'Asa Sul',
  contatoEmergenciaNome: 'Responsável Teste',
  contatoEmergenciaTel: '61988888888',
  pagamentos: [],
};

describe('PromoteStudentUseCase', () => {
  let useCase: PromoteStudentUseCase;

  beforeEach(() => {
    vi.clearAllMocks();
    useCase = new PromoteStudentUseCase();
  });

  it('rejeita promoção quando a linha do tempo é inválida', async () => {
    vi.mocked(graduationRepository.getGraduationHistory).mockResolvedValue([]);
    const spyValidate = vi
      .spyOn(GraduationRulesEngine, 'validateGraduationTimeline')
      .mockReturnValue({ isValid: false, error: 'Tempo mínimo na faixa não atingido.' });

    await expect(
      useCase.execute({
        student: mockStudent,
        novaFaixa: 'Azul',
        novoGrau: 0,
        dataGraduacao: '2026-12-31',
        professorNome: 'Prof. Lucas',
        usuarioLancamento: 'admin@distrito61.com.br',
      })
    ).rejects.toThrow('Tempo mínimo na faixa não atingido.');

    expect(graduationRepository.addGraduationEvent).not.toHaveBeenCalled();
    expect(studentService.updateStudent).not.toHaveBeenCalled();
    spyValidate.mockRestore();
  });

  it('promove aluno válido, atualiza ficha e registra auditoria', async () => {
    const createdEvent: GraduationHistoryEvent = {
      id: 101,
      alunoId: 42,
      faixa: 'Azul',
      graus: 0,
      dataGraduacao: '2026-12-31',
      professorNome: 'Prof. Lucas',
      usuarioLancamento: 'admin@distrito61.com.br',
    };

    vi.mocked(graduationRepository.getGraduationHistory)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([createdEvent]);
    vi.mocked(graduationRepository.addGraduationEvent).mockResolvedValue(createdEvent);
    vi.mocked(studentService.updateStudent).mockResolvedValue();
    vi.mocked(auditRepository.log).mockResolvedValue();

    const spyValidate = vi
      .spyOn(GraduationRulesEngine, 'validateGraduationTimeline')
      .mockReturnValue({ isValid: true });

    const result = await useCase.execute({
      student: mockStudent,
      novaFaixa: 'Azul',
      novoGrau: 0,
      dataGraduacao: '2026-12-31',
      professorId: 7,
      professorNome: 'Prof. Lucas',
      observacoes: 'Exame anual',
      usuarioLancamento: 'admin@distrito61.com.br',
    });

    expect(result).toEqual(createdEvent);
    expect(graduationRepository.addGraduationEvent).toHaveBeenCalledWith(42, {
      faixa: 'Azul',
      graus: 0,
      dataGraduacao: '2026-12-31',
      professorId: 7,
      professorNome: 'Prof. Lucas',
      observacoes: 'Exame anual',
      usuarioLancamento: 'admin@distrito61.com.br',
    });
    expect(studentService.updateStudent).toHaveBeenCalledWith(42, {
      faixa: 'Azul',
      graus: 0,
      dataUltimaGraduacao: '2026-12-31',
    });
    expect(auditRepository.log).toHaveBeenCalledWith(
      expect.objectContaining({
        entidade: 'alunos_graduacao',
        entidadeId: 42,
        acao: 'PROMOTE',
        usuario: 'admin@distrito61.com.br',
      })
    );
    spyValidate.mockRestore();
  });

  it('ignora validação de linha do tempo quando bypassValidation é true', async () => {
    const createdEvent: GraduationHistoryEvent = {
      id: 102,
      alunoId: 42,
      faixa: 'Roxa',
      graus: 0,
      dataGraduacao: '2026-12-31',
      professorNome: 'Prof. Lucas',
      usuarioLancamento: 'admin@distrito61.com.br',
    };

    vi.mocked(graduationRepository.addGraduationEvent).mockResolvedValue(createdEvent);
    vi.mocked(graduationRepository.getGraduationHistory).mockResolvedValue([createdEvent]);
    vi.mocked(studentService.updateStudent).mockResolvedValue();
    vi.mocked(auditRepository.log).mockResolvedValue();

    const spyValidate = vi.spyOn(GraduationRulesEngine, 'validateGraduationTimeline');

    await useCase.execute({
      student: mockStudent,
      novaFaixa: 'Roxa',
      novoGrau: 0,
      dataGraduacao: '2026-12-31',
      professorNome: 'Prof. Lucas',
      usuarioLancamento: 'admin@distrito61.com.br',
      bypassValidation: true,
    });

    expect(spyValidate).not.toHaveBeenCalled();
    expect(graduationRepository.addGraduationEvent).toHaveBeenCalledTimes(1);
    spyValidate.mockRestore();
  });
});
