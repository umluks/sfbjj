import { describe, expect, it } from 'vitest';
import { GraduationRulesEngine } from '@/domain/services/GraduationRulesEngine';
import type { Belt, Degree } from '@/domain/models/student';

describe('GraduationRulesEngine', () => {
  it('permite promoção válida para faixa azul', () => {
    const res = GraduationRulesEngine.validatePromotion(
      '2000-01-01',
      'Branca' as Belt,
      4 as Degree,
      'Azul' as Belt,
      0 as Degree
    );
    expect(res.isValid).toBe(true);
  });

  it('rejeita promoção por idade mínima insuficiente na faixa azul', () => {
    const res = GraduationRulesEngine.validatePromotion(
      '2015-01-01',
      'Branca' as Belt,
      4 as Degree,
      'Azul' as Belt,
      0 as Degree
    );
    expect(res.isValid).toBe(false);
  });

  it('proíbe rebaixamento de faixa', () => {
    const res = GraduationRulesEngine.validatePromotion(
      '2000-01-01',
      'Azul' as Belt,
      2 as Degree,
      'Branca' as Belt,
      0 as Degree
    );
    expect(res.isValid).toBe(false);
  });

  it('impede graduação com data no futuro', () => {
    const res = GraduationRulesEngine.validateGraduationTimeline(
      '2000-01-01',
      { faixa: 'Azul' as Belt, graus: 1 as Degree, dataGraduacao: '2099-01-01' },
      []
    );
    expect(res.isValid).toBe(false);
  });

  it('impede graduação duplicada no mesmo mês', () => {
    const res = GraduationRulesEngine.validateGraduationTimeline(
      '2000-01-01',
      { faixa: 'Azul' as Belt, graus: 1 as Degree, dataGraduacao: '2024-05-15' },
      [{ id: 1, faixa: 'Azul' as Belt, graus: 0 as Degree, dataGraduacao: '2024-05-01' }]
    );
    expect(res.isValid).toBe(false);
  });

  it('impede regressão de graus na linha do tempo', () => {
    const existing = [
      { id: 1, faixa: 'Branca' as Belt, graus: 0 as Degree, dataGraduacao: '2010-01-01' },
      { id: 2, faixa: 'Preta' as Belt, graus: 2 as Degree, dataGraduacao: '2024-12-01' },
    ];
    const res = GraduationRulesEngine.validateGraduationTimeline(
      '1990-01-01',
      { faixa: 'Preta' as Belt, graus: 1 as Degree, dataGraduacao: '2026-01-01' },
      existing
    );
    expect(res.isValid).toBe(false);
  });

  it('valida carências oficiais IBJJF e descontos de faixa', () => {
    const minRoxa = GraduationRulesEngine.getMinPermanenceMonths('Roxa', 4, 'Marrom', 0);
    expect(minRoxa).toBe(12);

    const minAzulComDesconto = GraduationRulesEngine.getMinPermanenceMonths('Branca', 4, 'Azul', 0, ['Cinza']);
    expect(minAzulComDesconto).toBe(12);

    const minPretaGrau1 = GraduationRulesEngine.getMinPermanenceMonths('Preta', 0, 'Preta', 1);
    expect(minPretaGrau1).toBe(36);
  });
});
