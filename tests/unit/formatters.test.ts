import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCPF,
  formatPhone,
  formatDate,
  formatMonthYear,
  parseSafeDate,
  getDurationFriendly,
} from '../../src/utils/formatters.ts';

describe('formatters', () => {
  it('formata CPF corretamente removendo caracteres não numéricos', () => {
    assert.equal(formatCPF('12345678901'), '123.456.789-01');
    assert.equal(formatCPF('123.456.789-01'), '123.456.789-01');
  });

  it('formata telefone fixo (10 dígitos) e celular (11 dígitos)', () => {
    assert.equal(formatPhone('6133334444'), '(61) 3333-4444');
    assert.equal(formatPhone('61999998888'), '(61) 99999-8888');
  });

  it('converte data YYYY-MM-DD para DD/MM/YYYY e preserva datas já com barra', () => {
    assert.equal(formatDate('2026-05-10'), '10/05/2026');
    assert.equal(formatDate('10/05/2026'), '10/05/2026');
    assert.equal(formatDate(''), '-');
  });

  it('formata mês e ano corretamente', () => {
    assert.equal(formatMonthYear('2026-05-10'), '05/2026');
    assert.equal(formatMonthYear('10/05/2026'), '05/2026');
    assert.equal(formatMonthYear(''), '-');
  });

  it('faz parsing seguro de datas sem deslocamento de fuso', () => {
    const d = parseSafeDate('2026-03-18');
    assert.equal(d.getFullYear(), 2026);
    assert.equal(d.getMonth(), 2);
    assert.equal(d.getDate(), 18);
  });

  it('calcula duração amigável entre datas de graduação', () => {
    assert.equal(getDurationFriendly('2025-01-01', '2026-04-01'), '1 ano e 3 meses');
    assert.equal(getDurationFriendly('2026-05-01', '2026-05-10'), 'Menos de 1 mês');
  });
});
