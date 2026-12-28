import { describe, it, expect } from 'vitest';
import {
  normalizeWhatsAppPhone,
  resolveStudentWhatsAppTarget,
  buildWhatsAppUrl,
  formatWhatsAppMonthRef,
  formatWhatsAppDate,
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
        contactName: 'Carlos Souza',
      });
    });
  });

  describe('formatadores e buildWhatsAppUrl', () => {
    it('formata mês de referência YYYY-MM para Mês/AAAA com fallback seguro', () => {
      expect(formatWhatsAppMonthRef('2026-12')).toBe('Dezembro/2026');
      expect(formatWhatsAppMonthRef('2026-01')).toBe('Janeiro/2026');
      expect(formatWhatsAppMonthRef('Dezembro/2026')).toBe('Dezembro/2026');
    });

    it('formata data YYYY-MM-DD para DD/MM/AAAA com fallback seguro', () => {
      expect(formatWhatsAppDate('2026-12-28')).toBe('28/12/2026');
      expect(formatWhatsAppDate('28/12/2026')).toBe('28/12/2026');
    });

    it('gera URL wa.me com texto codificado', () => {
      const url = buildWhatsAppUrl('(61) 98158-0353', 'Olá SFBJJ');
      expect(url).toBe('https://wa.me/5561981580353?text=Ol%C3%A1%20SFBJJ');
    });

    it('gera mensagens informais com nome e sobrenome para alunos adultos e financeiro', () => {
      expect(WhatsAppMessageBuilders.approval('Lucas Santiago')).toContain('Oss, *Lucas Santiago*!');
      expect(WhatsAppMessageBuilders.studentContact('Lucas Santiago')).toContain('Oss, *Lucas Santiago*!');

      const reminder = WhatsAppMessageBuilders.paymentReminder('Lucas Santiago', '2026-12', 'R$ 200,00');
      expect(reminder).toContain('Referente a *Dezembro/2026*');
      expect(reminder).toContain('R$ 200,00');
      expect(reminder).toContain('61981580353');
      expect(reminder).toContain('QR Code Pix:');
      expect(reminder).toContain('?pix=000201');
      expect(reminder).toContain('000201');

      const overdue = WhatsAppMessageBuilders.paymentOverdue('Lucas Santiago', '2026-12', 'R$ 200,00');
      expect(overdue).toContain('Dezembro/2026');
      expect(overdue).toContain('ainda está em aberto');
      expect(overdue).toContain('61981580353');
      expect(overdue).toContain('QR Code Pix:');
      expect(overdue).toContain('?pix=000201');
      expect(overdue).toContain('000201');

      const confirmed = WhatsAppMessageBuilders.paymentConfirmed('Lucas Santiago', '2026-12', 'R$ 200,00', '2026-12-28');
      expect(confirmed).toContain('Dezembro/2026');
      expect(confirmed).toContain('28/12/2026');

      const grad = WhatsAppMessageBuilders.graduation('Lucas Santiago da Silva', 'Azul', 2);
      expect(grad).toContain('Parabéns, *Lucas Silva*!');
      expect(grad).toContain('Faixa Azul (2º grau)');
      expect(WhatsAppMessageBuilders.absenceAlert('Lucas Santiago', 10)).toContain('10 dias');
      expect(WhatsAppMessageBuilders.birthday('Lucas Santiago')).toContain('Parabéns, *Lucas Santiago*!');
    });

    it('adapta saudação e texto para responsável quando turma é Kids sem usar (a)', () => {
      const guardianMale = { isGuardian: true, contactName: 'Maria Silva', genero: 'Masculino' as const };
      const reminderMale = WhatsAppMessageBuilders.paymentReminder('Enzo Kids', '2026-12', 'R$ 180,00', guardianMale);
      expect(reminderMale).toContain('Olá, *Maria Silva*!');
      expect(reminderMale).toContain('mensalidade do *Enzo Kids*');
      expect(reminderMale).not.toContain('(a)');

      const guardianFemale = { isGuardian: true, contactName: 'Carlos Silva', genero: 'Feminino' as const };
      const reminderFemale = WhatsAppMessageBuilders.paymentReminder('Ana Kids', '2026-12', 'R$ 180,00', guardianFemale);
      expect(reminderFemale).toContain('mensalidade da *Ana Kids*');
      expect(reminderFemale).not.toContain('(a)');

      const contactFemale = WhatsAppMessageBuilders.studentContact('Ana Kids', guardianFemale);
      expect(contactFemale).toContain('sobre a aluna *Ana Kids*');
      expect(contactFemale).not.toContain('(a)');

      const birthdayFemale = WhatsAppMessageBuilders.birthday('Ana Kids', guardianFemale);
      expect(birthdayFemale).toBe(
        'Parabéns, *Ana Kids*!\nA família *Distrito 61 BJJ* te deseja muita saúde, paz e muitos anos de tatame com a gente. Aproveita muito o seu dia! Oss!'
      );
      expect(birthdayFemale).not.toContain('Carlos Silva');
      expect(birthdayFemale).not.toContain('(a)');

      expect(WhatsAppMessageBuilders.approval('Ana Silva', { genero: 'Feminino' })).toContain('bem-vinda');
    });

    it('gera mensagens de cobrança e confirmação de campanha/produto', () => {
      const chargeAdult = WhatsAppMessageBuilders.campaignCharge(
        'Lucas Santiago',
        'Rash Guard SFBJJ',
        'R$ 76,00',
        { detalhe: 'Tam. G', chavePix: 'pix@sfbjj.com.br', dataLimite: '2026-12-30' }
      );
      expect(chargeAdult).toContain('Oss, *Lucas Santiago*!');
      expect(chargeAdult).toContain('*Rash Guard SFBJJ*');
      expect(chargeAdult).toContain('*R$ 76,00*');
      expect(chargeAdult).toContain('Tam. G');
      expect(chargeAdult).toContain('30/12/2026');
      expect(chargeAdult).toContain('pix@sfbjj.com.br');
      expect(chargeAdult).toContain('QR Code Pix:');
      expect(chargeAdult).toContain('?pix=000201');

      const chargeKids = WhatsAppMessageBuilders.campaignCharge(
        'Enzo Kids',
        'Rash Guard SFBJJ',
        'R$ 76,00',
        { recipient: { isGuardian: true, contactName: 'Maria Silva' } }
      );
      expect(chargeKids).toContain('Olá, *Maria Silva*!');
      expect(chargeKids).toContain('*Enzo Kids*');

      const paid = WhatsAppMessageBuilders.campaignPaymentConfirmed(
        'Lucas Santiago',
        'Rash Guard SFBJJ',
        'R$ 76,00',
        '2026-12-28'
      );
      expect(paid).toContain('Confirmamos o pagamento de *Rash Guard SFBJJ*');
      expect(paid).toContain('28/12/2026');
    });
  });
});
