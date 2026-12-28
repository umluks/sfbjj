export const DEFAULT_PIX_KEY = '61981580353';
export const DEFAULT_PIX_RECEIVER = 'SAGRADA FAMILIA BJJ';
export const DEFAULT_PIX_CITY = 'BRASILIA';

function formatEmvField(id: string, value: string): string {
  const length = String(value.length).padStart(2, '0');
  return `${id}${length}${value}`;
}

function sanitizeAsciiUpper(text: string, maxLength: number): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, maxLength);
}

/**
 * Normaliza chave Pix para o padrão BR Code:
 * - Telefone brasileiro de 10 ou 11 dígitos recebe "+55"
 * - Demais chaves (e-mail, EVP/aleatória, CNPJ/CPF ou já com +55) são preservadas.
 */
export function normalizePixKeyForBrCode(rawKey: string): string {
  const trimmed = (rawKey || '').trim();
  if (!trimmed) return `+55${DEFAULT_PIX_KEY}`;

  if (trimmed.includes('@') || trimmed.includes('-') || trimmed.startsWith('+')) {
    return trimmed;
  }

  const digits = trimmed.replace(/\D/g, '');
  // Telefone celular (11 dígitos com 9 na posição 2) ou fixo (10 dígitos)
  if ((digits.length === 11 && digits[2] === '9') || digits.length === 10) {
    return `+55${digits}`;
  }

  return trimmed;
}

/**
 * Calcula CRC16-CCITT (polinômio 0x1021, inicial 0xFFFF) exigido pelo padrão Pix EMVCo.
 */
export function computePixCrc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export interface GeneratePixBrCodeParams {
  chavePix?: string | null;
  valor?: number | null;
  nomeRecebedor?: string;
  cidade?: string;
  txId?: string;
}

/**
 * Gera string oficial Pix Copia e Cola (BR Code) compatível com leitura por QR Code bancário.
 */
export function generatePixBrCode(params: GeneratePixBrCodeParams = {}): string {
  const chave = normalizePixKeyForBrCode(params.chavePix || DEFAULT_PIX_KEY);
  const nome = sanitizeAsciiUpper(params.nomeRecebedor || DEFAULT_PIX_RECEIVER, 25) || 'SFBJJ';
  const cidade = sanitizeAsciiUpper(params.cidade || DEFAULT_PIX_CITY, 15) || 'BRASILIA';
  const txIdClean = (params.txId || 'SFBJJ')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 25) || '***';

  const merchantAccountInfo =
    formatEmvField('00', 'br.gov.bcb.pix') + formatEmvField('01', chave);

  let payload = '';
  payload += formatEmvField('00', '01');
  payload += formatEmvField('26', merchantAccountInfo);
  payload += formatEmvField('52', '0000');
  payload += formatEmvField('53', '986');

  if (typeof params.valor === 'number' && !Number.isNaN(params.valor) && params.valor > 0) {
    payload += formatEmvField('54', params.valor.toFixed(2));
  }

  payload += formatEmvField('58', 'BR');
  payload += formatEmvField('59', nome);
  payload += formatEmvField('60', cidade);
  payload += formatEmvField('62', formatEmvField('05', txIdClean));
  payload += '6304';

  const crc = computePixCrc16(payload);
  return `${payload}${crc}`;
}

/**
 * Extrai valor numérico de strings como "R$ 100,00" ou "76,00".
 */
export function parseCurrencyValue(formatted: string): number | null {
  const cleaned = (formatted || '').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const num = Number(cleaned);
  return !Number.isNaN(num) && num > 0 ? num : null;
}

export const DEFAULT_PUBLIC_APP_URL = 'https://sfbjj.com.br';

/**
 * Resolve a URL base pública do aplicativo para links compartilháveis (WhatsApp/E-mail).
 */
export function getPublicAppBaseUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_URL
      ? String(import.meta.env.VITE_APP_URL).trim()
      : '';

  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }

  return DEFAULT_PUBLIC_APP_URL;
}

export interface BuildPixQrPageUrlParams {
  pixCode: string;
  titulo?: string;
  valor?: string;
  chavePix?: string;
  baseUrl?: string;
}

/**
 * Constrói link público no SFBJJ para o aluno abrir o QR Code Pix e copiar o código.
 */
export function buildPixQrPageUrl(params: BuildPixQrPageUrlParams): string {
  const base = (params.baseUrl || getPublicAppBaseUrl()).replace(/\/+$/, '');
  const query = new URLSearchParams();
  query.set('pix', params.pixCode);
  if (params.titulo?.trim()) query.set('titulo', params.titulo.trim());
  if (params.valor?.trim()) query.set('valor', params.valor.trim());
  if (params.chavePix?.trim()) query.set('chave', params.chavePix.trim());
  return `${base}/?${query.toString()}`;
}
