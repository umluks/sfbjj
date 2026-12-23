import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getErrorMessage } from '../../src/utils/errorMessage.ts';

describe('getErrorMessage', () => {
  it('retorna mensagem de instâncias Error', () => {
    assert.equal(getErrorMessage(new Error('Falha de rede'), 'Fallback'), 'Falha de rede');
  });

  it('retorna propriedade message de objetos de erro tipo Supabase', () => {
    assert.equal(getErrorMessage({ message: 'Permissão negada' }, 'Fallback'), 'Permissão negada');
  });

  it('retorna string não vazia diretamente ou fallback caso contrário', () => {
    assert.equal(getErrorMessage('Erro textual', 'Fallback'), 'Erro textual');
    assert.equal(getErrorMessage(null, 'Fallback'), 'Fallback');
    assert.equal(getErrorMessage({}, 'Fallback'), 'Fallback');
  });
});
