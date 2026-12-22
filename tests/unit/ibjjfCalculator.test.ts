import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateIbjjfCategory } from '../../src/utils/ibjjfCalculator.ts';

describe('calculateIbjjfCategory', () => {
  it('classifica corretamente categoria Pré-Mirim I (4 anos) com 02 minutos', (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-06-15T12:00:00Z') });

    const res = calculateIbjjfCategory({
      dataNascimento: '2022-03-10',
      gender: 'Masculino',
      modality: 'gi',
      weightKg: 18,
      beltColor: 'Branca',
    });

    assert.equal(res.calculatedAge, 4);
    assert.equal(res.category, 'PRÉ-MIRIM I');
    assert.equal(res.fightTime, '02 minutos');
  });

  it('classifica corretamente Adulto faixa roxa com 07 minutos e divisão de peso Gi masculino', (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-06-15T12:00:00Z') });

    const res = calculateIbjjfCategory({
      birthYear: 2001,
      gender: 'Masculino',
      modality: 'gi',
      weightKg: 76,
      beltColor: 'Roxa',
    });

    assert.equal(res.calculatedAge, 25);
    assert.equal(res.category, 'ADULTO');
    assert.equal(res.fightTime, '07 minutos');
    assert.equal(res.weightClass.name, 'Leve');
    assert.equal(res.weightClass.limit, 'Até 76.00 kg');
  });

  it('classifica corretamente Master 1 faixa preta (06 minutos) e No-Gi feminino', (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-06-15T12:00:00Z') });

    const res = calculateIbjjfCategory({
      dataNascimento: '1994-05-01',
      gender: 'Feminino',
      modality: 'nogi',
      weightKg: 61,
      beltColor: 'Preta',
    });

    assert.equal(res.calculatedAge, 32);
    assert.equal(res.category, 'MASTER 1');
    assert.equal(res.fightTime, '06 minutos');
    assert.equal(res.weightClass.name, 'Leve');
  });

  it('retorna não elegível para idade inferior a 4 anos', (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-06-15T12:00:00Z') });

    const res = calculateIbjjfCategory({
      dataNascimento: '2024-01-10',
      gender: 'Masculino',
      modality: 'gi',
      weightKg: 14,
      beltColor: 'Branca',
    });

    assert.equal(res.calculatedAge, 2);
    assert.match(res.category, /Não elegível/);
    assert.equal(res.fightTime, '0 minutos');
  });
});
