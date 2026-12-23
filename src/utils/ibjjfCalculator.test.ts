import { describe, expect, it } from 'vitest';
import { calculateIbjjfCategory } from './ibjjfCalculator';

describe('calculateIbjjfCategory', () => {
  const currentYear = new Date().getFullYear();

  it('classifica categoria Adulto e tempo de luta por faixa (Gi Masculino)', () => {
    const result = calculateIbjjfCategory({
      birthYear: currentYear - 25,
      gender: 'masculino',
      modality: 'gi',
      weightKg: 75.5,
      beltColor: 'Roxa',
    });

    expect(result.category).toBe('ADULTO');
    expect(result.fightTime).toBe('07 minutos');
    expect(result.weightClass.name).toBe('Leve');
    expect(result.weightClass.limit).toBe('Até 76.00 kg');
  });

  it('classifica Juvenil I usando limite juvenil de peso', () => {
    const result = calculateIbjjfCategory({
      birthYear: currentYear - 16,
      gender: 'Masculino',
      modality: 'gi',
      weightKg: 68.5,
      beltColor: 'Azul',
    });

    expect(result.category).toBe('JUVENIL I');
    expect(result.fightTime).toBe('05 minutos');
    expect(result.weightClass.name).toBe('Leve');
    expect(result.weightClass.limit).toBe('Até 69.00 kg');
  });

  it('classifica Master 1 e Feminino No-Gi corretamente', () => {
    const result = calculateIbjjfCategory({
      dataNascimento: `${currentYear - 32}-05-10`,
      gender: 'feminino',
      modality: 'nogi',
      weightKg: 56,
      beltColor: 'Preta',
    });

    expect(result.category).toBe('MASTER 1');
    expect(result.fightTime).toBe('06 minutos');
    expect(result.weightClass.name).toBe('Pena');
    expect(result.weightClass.limit).toBe('Até 56.50 kg');
  });

  it('retorna não elegível para idade inferior a 4 anos', () => {
    const result = calculateIbjjfCategory({
      birthYear: currentYear - 3,
      gender: 'masculino',
      modality: 'gi',
      weightKg: 18,
      beltColor: 'Branca',
    });

    expect(result.category).toBe('Não elegível (Idade inferior a 4 anos)');
    expect(result.fightTime).toBe('0 minutos');
  });
});
