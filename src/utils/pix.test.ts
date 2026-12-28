import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PIX_KEY,
  computePixCrc16,
  generatePixBrCode,
  normalizePixKeyForBrCode,
  parseCurrencyValue,
} from './pix';

describe('pix utils', () => {
  it('normaliza telefone brasileiro de 11 dígitos com +55 para BR Code', () => {
    expect(normalizePixKeyForBrCode(DEFAULT_PIX_KEY)).toBe('+5561981580353');
    expect(normalizePixKeyForBrCode('pix@sfbjj.com.br')).toBe('pix@sfbjj.com.br');
  });

  it('gera BR Code válido com valor, chave e CRC16 de 4 caracteres hex', () => {
    const code = generatePixBrCode({
      chavePix: DEFAULT_PIX_KEY,
      valor: 100,
      txId: 'SFBJJ122026',
    });

    expect(code.startsWith('000201')).toBe(true);
    expect(code).toContain('br.gov.bcb.pix');
    expect(code).toContain('+5561981580353');
    expect(code).toContain('5406100.00');
    expect(code).toContain('6304');

    const bodyWithoutCrc = code.slice(0, -4);
    const crc = code.slice(-4);
    expect(crc).toBe(computePixCrc16(bodyWithoutCrc));
  });

  it('converte string monetária em número para geração de Pix', () => {
    expect(parseCurrencyValue('R$ 100,00')).toBe(100);
    expect(parseCurrencyValue('R$ 76,00')).toBe(76);
    expect(parseCurrencyValue('invalido')).toBeNull();
  });
});
