import { describe, it, expect, vi, beforeEach } from 'vitest';

type QueryResult = { data: unknown; error: unknown };

const { tableResults, fromMock } = vi.hoisted(() => {
  const results = new Map<string, QueryResult>();
  const mockFn = vi.fn((table: string) => ({
    select: () => ({
      eq: () => ({
        maybeSingle: async () => results.get(table) ?? { data: null, error: null },
      }),
      or: () => ({
        maybeSingle: async () => results.get(table) ?? { data: null, error: null },
      }),
    }),
  }));
  return { tableResults: results, fromMock: mockFn };
});

vi.mock('@/infrastructure/lib/supabaseClient', () => ({
  supabase: {
    from: fromMock,
  },
}));

import { AuthService } from './authService';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    service = new AuthService();
    tableResults.clear();
    fromMock.mockClear();
  });

  it('autentica administrador por e-mail válido', async () => {
    tableResults.set('administradores', {
      data: { id: 1, nome: 'Admin SFBJJ', email: 'admin@sfbjj.com', senha: 'secret', foto_perfil: null },
      error: null,
    });

    const user = await service.login('admin@sfbjj.com', 'secret');
    expect(user).toEqual({
      role: 'admin',
      adminId: 1,
      nome: 'Admin SFBJJ',
      foto_perfil: null,
    });
    expect(fromMock).toHaveBeenCalledWith('administradores');
  });

  it('autentica professor quando não encontrado em administradores', async () => {
    tableResults.set('administradores', { data: null, error: null });
    tableResults.set('professores', {
      data: {
        id: 7,
        nome: 'Prof. Teste',
        email: 'prof@sfbjj.com',
        senha: '123',
        telefone: '61999999999',
        foto_perfil: null,
        assinatura: null,
      },
      error: null,
    });

    const user = await service.login('prof@sfbjj.com', '123');
    expect(user.role).toBe('teacher');
    expect(user.professorId).toBe(7);
  });

  it('bloqueia login de aluno com status Pendente', async () => {
    tableResults.set('alunos', {
      data: { id: 10, nome: 'Aluno Pendente', status: 'Pendente', senha: 'abc' },
      error: null,
    });

    await expect(service.login('123.456.789-00', 'abc')).rejects.toThrow(/pendente de aprovação/i);
  });

  it('autentica aluno ativo por CPF usando senha padrão quando senha está vazia', async () => {
    tableResults.set('alunos', {
      data: { id: 11, nome: 'Aluno Ativo', status: 'Ativo', role: 'student', senha: '' },
      error: null,
    });

    const user = await service.login('12345678900', '#sfbjj2026');
    expect(user).toEqual({
      role: 'student',
      alunoId: 11,
      nome: 'Aluno Ativo',
      foto_perfil: undefined,
    });
  });

  it('retorna false em checkStudentActive quando aluno não está Ativo', async () => {
    tableResults.set('alunos', {
      data: { status: 'Inativo' },
      error: null,
    });

    const active = await service.checkStudentActive(99);
    expect(active).toBe(false);
  });
});
