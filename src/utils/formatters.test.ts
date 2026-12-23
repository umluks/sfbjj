import { describe, expect, it } from 'vitest';
import {
  formatCPF,
  formatDate,
  formatMonthYear,
  formatPhone,
  getDurationFriendly,
  parseSafeDate,
} from './formatters';

describe('formatters', () => {
  it('formata CPF corretamente removendo caracteres não numéricos', () => {
    expect(formatCPF('12345678901')).toBe('123.456.789-01');
    expect(formatCPF('123.456.789-01')).toBe('123.456.789-01');
    expect(formatCPF('123456789019999')).toBe('123.456.789-01');
  });

  it('formata telefone fixo (10 dígitos) e celular (11 dígitos)', () => {
    expect(formatPhone('6133334444')).toBe('(61) 3333-4444');
    expect(formatPhone('61999998888')).toBe('(61) 99999-8888');
  });

  it('formata data YYYY-MM-DD para DD/MM/YYYY e preserva formato já convertido', () => {
    expect(formatDate('2026-12-22')).toBe('22/12/2026');
    expect(formatDate('22/12/2026')).toBe('22/12/2026');
    expect(formatDate('')).toBe('-');
  });

  it('formata mês/ano corretamente', () => {
    expect(formatMonthYear('2026-05-10')).toBe('05/2026');
    expect(formatMonthYear('2026-05')).toBe('05/2026');
    expect(formatMonthYear('')).toBe('-');
  });

  it('faz parsing seguro de datas sem deslocamento de fuso horário', () => {
    const d1 = parseSafeDate('2025-03-10');
    expect(d1.getFullYear()).toBe(2025);
    expect(d1.getMonth()).toBe(2);
    expect(d1.getDate()).toBe(10);

    const d2 = parseSafeDate('10/03/2025');
    expect(d2.getFullYear()).toBe(2025);
    expect(d2.getMonth()).toBe(2);
    expect(d2.getDate()).toBe(10);
  });

  it('calcula duração amigável entre datas de graduação', () => {
    expect(getDurationFriendly('2024-01-10', '2025-04-10')).toBe('1 ano e 3 meses');
    expect(getDurationFriendly('2025-01-10', '2025-09-10')).toBe('8 meses');
    expect(getDurationFriendly('2026-12-01', '2026-12-20')).toBe('Menos de 1 mês');
  });
});
