import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SendWhatsAppRequest {
  to: string;
  type?: 'template' | 'text';
  templateName?: string;
  languageCode?: string;
  parameters?: string[];
  text?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as SendWhatsAppRequest;
    const rawTo = (body.to || '').replace(/\D/g, '');

    if (!rawTo || rawTo.length < 12) {
      return new Response(
        JSON.stringify({ success: false, error: 'Número de destino inválido. Informe DDI + DDD + número.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const accessToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN') || '';
    const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID') || '';
    const graphVersion = Deno.env.get('WHATSAPP_GRAPH_VERSION') || 'v21.0';

    if (!accessToken || !phoneNumberId) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Secrets WHATSAPP_ACCESS_TOKEN ou WHATSAPP_PHONE_NUMBER_ID não configurados na Edge Function.',
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const messageType = body.type || (body.templateName ? 'template' : 'text');
    let metaPayload: Record<string, unknown>;

    if (messageType === 'template') {
      if (!body.templateName) {
        return new Response(
          JSON.stringify({ success: false, error: 'Campo obrigatório ausente: templateName' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const params = (body.parameters || []).map((value) => {
        const sanitized = String(value ?? '')
          .replace(/[\r\n\t]+/g, ' • ')
          .replace(/\s{2,}/g, ' ')
          .trim()
          .slice(0, 1024);
        return {
          type: 'text',
          text: sanitized || '-',
        };
      });

      metaPayload = {
        messaging_product: 'whatsapp',
        to: rawTo,
        type: 'template',
        template: {
          name: body.templateName,
          language: { code: body.languageCode || 'pt_BR' },
          ...(params.length > 0
            ? {
                components: [
                  {
                    type: 'body',
                    parameters: params,
                  },
                ],
              }
            : {}),
        },
      };
    } else {
      if (!body.text?.trim()) {
        return new Response(
          JSON.stringify({ success: false, error: 'Campo obrigatório ausente: text' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      metaPayload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: rawTo,
        type: 'text',
        text: {
          preview_url: false,
          body: body.text.trim(),
        },
      };
    }

    const endpoint = `https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`;
    const metaResponse = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metaPayload),
    });

    const metaData = await metaResponse.json();

    if (!metaResponse.ok) {
      const apiError = metaData?.error?.message || `Erro HTTP ${metaResponse.status} na Meta Cloud API`;
      return new Response(
        JSON.stringify({ success: false, error: apiError, details: metaData?.error }),
        { status: metaResponse.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const messageId = metaData?.messages?.[0]?.id || null;

    return new Response(
      JSON.stringify({
        success: true,
        messageId,
        message: 'Mensagem WhatsApp enviada com sucesso via Meta Cloud API',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ success: false, error: errMessage || 'Erro interno ao enviar WhatsApp' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
