import { describe, it, expect } from 'vitest';
import { getErrorMessage } from './errorMessage';

describe('getErrorMessage', () => {
  it('retorna mensagem de instâncias Error', () => {
    expect(getErrorMessage(new Error('Falha de rede'), 'Fallback')).toBe('Falha de rede');
  });

  it('retorna propriedade message de objetos de erro tipo Supabase', () => {
    expect(getErrorMessage({ message: 'Permissão negada' }, 'Fallback')).toBe('Permissão negada');
  });

  it('retorna string não vazia diretamente ou fallback caso contrário', () => {
    expect(getErrorMessage('Erro textual', 'Fallback')).toBe('Erro textual');
    expect(getErrorMessage(null, 'Fallback')).toBe('Fallback');
    expect(getErrorMessage({}, 'Fallback')).toBe('Fallback');
  });
});
