import { buildWhatsAppUrl, WhatsAppMessageBuilders } from '@/utils/whatsapp';

export const SOCIAL_LINKS = {
  INSTAGRAM_HANDLE: '@sfbjj_oficial',
  INSTAGRAM_URL: 'https://www.instagram.com/sfbjj_oficial/',
  WHATSAPP_SUPPORT_PHONE: '5561981580353',
  WHATSAPP_PASSWORD_SUPPORT_PHONE: '5561981182026',
  WHATSAPP_URL: buildWhatsAppUrl('5561981580353', WhatsAppMessageBuilders.support()),
  HASHTAG: '#myfaithismyshield',
  BEHOLD_FEED_ID: 'bgsJsg1z2dLTknkjjYvz',
  BEHOLD_FEED_URL: 'https://feeds.behold.so/bgsJsg1z2dLTknkjjYvz'
} as const;
