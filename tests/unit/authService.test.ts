import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

type QueryResult = { data: unknown; error: unknown };
const tableResults = new Map<string, QueryResult>();

const fromMock = mock.fn((table: string) => ({
  select: () => ({
    eq: () => ({
      maybeSingle: async () => tableResults.get(table) ?? { data: null, error: null },
    }),
    or: () => ({
      maybeSingle: async () => tableResults.get(table) ?? { data: null, error: null },
    }),
  }),
}));

mock.module('@/infrastructure/lib/supabaseClient', {
  exports: {
    supabase: {
      from: fromMock,
    },
  },
});

const { AuthService } = await import('../../src/application/services/authService.ts');

describe('AuthService', () => {
  let service: InstanceType<typeof AuthService>;

  beforeEach(() => {
    service = new AuthService();
    tableResults.clear();
    fromMock.mock.resetCalls();
  });

  it('autentica administrador por e-mail válido', async () => {
    tableResults.set('administradores', {
      data: { id: 1, nome: 'Admin SFBJJ', email: 'admin@sfbjj.com', senha: 'secret', foto_perfil: null },
      error: null,
    });

    const user = await service.login('admin@sfbjj.com', 'secret');
    assert.deepEqual(user, {
      role: 'admin',
      adminId: 1,
      nome: 'Admin SFBJJ',
      foto_perfil: null,
    });
    assert.equal(fromMock.mock.calls[0].arguments[0], 'administradores');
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
    assert.equal(user.role, 'teacher');
    assert.equal(user.professorId, 7);
  });

  it('bloqueia login de aluno com status Pendente', async () => {
    tableResults.set('alunos', {
      data: { id: 10, nome: 'Aluno Pendente', status: 'Pendente', senha: 'abc' },
      error: null,
    });

    await assert.rejects(
      () => service.login('123.456.789-00', 'abc'),
      /pendente de aprovação/i
    );
  });

  it('autentica aluno ativo por CPF usando senha padrão quando senha está vazia', async () => {
    tableResults.set('alunos', {
      data: { id: 11, nome: 'Aluno Ativo', status: 'Ativo', role: 'student', senha: '' },
      error: null,
    });

    const user = await service.login('12345678900', '#sfbjj2026');
    assert.deepEqual(user, {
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
    assert.equal(active, false);
  });
});
