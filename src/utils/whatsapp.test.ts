import { describe, it, expect } from 'vitest';
import {
  normalizeWhatsAppPhone,
  resolveStudentWhatsAppTarget,
  buildWhatsAppUrl,
  WhatsAppMessageBuilders,
} from './whatsapp';

describe('whatsapp utils', () => {
  describe('normalizeWhatsAppPhone', () => {
    it('adiciona DDI 55 em números brasileiros com 10 ou 11 dígitos', () => {
      expect(normalizeWhatsAppPhone('(61) 98158-0353')).toBe('5561981580353');
      expect(normalizeWhatsAppPhone('6133334444')).toBe('556133334444');
    });

    it('remove zero à esquerda do DDD antes de prefixar 55', () => {
      expect(normalizeWhatsAppPhone('061981580353')).toBe('5561981580353');
    });

    it('mantém número que já possui DDI 55', () => {
      expect(normalizeWhatsAppPhone('+55 61 98158-0353')).toBe('5561981580353');
    });

    it('retorna null para entradas vazias ou inválidas', () => {
      expect(normalizeWhatsAppPhone('')).toBeNull();
      expect(normalizeWhatsAppPhone(null)).toBeNull();
      expect(normalizeWhatsAppPhone('12345')).toBeNull();
    });
  });

  describe('resolveStudentWhatsAppTarget', () => {
    it('prioriza telefone do responsável quando turma é Kids', () => {
      const target = resolveStudentWhatsAppTarget({
        nome: 'Pedro Silva',
        turma: 'Kids',
        telefone: '61999991111',
        contatoEmergenciaNome: 'Maria Silva',
        contatoEmergenciaTel: '61988882222',
      });

      expect(target).toEqual({
        phone: '5561988882222',
        isGuardian: true,
        contactName: 'Maria Silva',
      });
    });

    it('prioriza telefone do próprio aluno quando turma é Adulto', () => {
      const target = resolveStudentWhatsAppTarget({
        nome: 'Carlos Souza',
        turma: 'Adulto',
        telefone: '61999991111',
        contatoEmergenciaNome: 'Ana Souza',
        contatoEmergenciaTel: '61988882222',
      });

      expect(target).toEqual({
        phone: '5561999991111',
        isGuardian: false,
        contactName: 'Carlos',
      });
    });
  });

  describe('buildWhatsAppUrl e builders', () => {
    it('gera URL wa.me com texto codificado', () => {
      const url = buildWhatsAppUrl('(61) 98158-0353', 'Olá SFBJJ');
      expect(url).toBe('https://wa.me/5561981580353?text=Ol%C3%A1%20SFBJJ');
    });

    it('gera mensagens para todos os casos de uso principais', () => {
      expect(WhatsAppMessageBuilders.approval('Lucas')).toContain('Lucas');
      expect(WhatsAppMessageBuilders.paymentOverdue('Lucas', '2026-12', 'R$ 200,00')).toContain('2026-12');
      expect(WhatsAppMessageBuilders.graduation('Lucas', 'Azul', 2)).toContain('Faixa Azul (2º grau)');
      expect(WhatsAppMessageBuilders.absenceAlert('Lucas', 10)).toContain('10 dias');
      expect(WhatsAppMessageBuilders.birthday('Lucas')).toContain('Parabéns, Lucas');
    });
  });
});
