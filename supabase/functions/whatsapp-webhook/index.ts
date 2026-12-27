import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const OPT_OUT_KEYWORDS = ['PARAR', 'SAIR', 'CANCELAR', 'STOP'];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // Verificação inicial do Webhook pela Meta
  if (req.method === 'GET') {
    const url = new URL(req.url);
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');
    const expectedToken = Deno.env.get('WHATSAPP_VERIFY_TOKEN') || '';

    if (mode === 'subscribe' && expectedToken && token === expectedToken) {
      return new Response(challenge || '', { status: 200 });
    }

    return new Response('Forbidden', { status: 403 });
  }

  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: corsHeaders });
  }

  try {
    const payload = await req.json();
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ success: false, error: 'SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY ausentes' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const entries = payload?.entry || [];

    for (const entry of entries) {
      for (const change of entry?.changes || []) {
        const value = change?.value || {};

        // Atualização de status de entrega/leitura
        for (const statusItem of value?.statuses || []) {
          const messageId = statusItem?.id;
          const rawStatus = statusItem?.status;
          console.log('[whatsapp-webhook] status:', JSON.stringify({
            id: messageId,
            status: rawStatus,
            errors: statusItem?.errors || null,
          }));
          if (!messageId) continue;

          const mappedStatus =
            rawStatus === 'read'
              ? 'Lido'
              : rawStatus === 'delivered'
              ? 'Entregue'
              : rawStatus === 'failed'
              ? 'Falha'
              : null;

          if (mappedStatus) {
            const errorDetail = statusItem?.errors?.[0]?.title || null;
            await supabaseAdmin
              .from('logs_envio_whatsapp')
              .update({
                status: mappedStatus,
                ...(errorDetail ? { erro: errorDetail } : {}),
              })
              .eq('message_id', messageId);
          }
        }

        // Tratamento de opt-out via resposta do usuário
        for (const message of value?.messages || []) {
          const from = String(message?.from || '').replace(/\D/g, '');
          const textBody = String(message?.text?.body || '').trim().toUpperCase();
          if (from && OPT_OUT_KEYWORDS.includes(textBody)) {
            const localPhone = from.startsWith('55') ? from.slice(2) : from;
            await supabaseAdmin
              .from('alunos')
              .update({ whatsapp_opt_in: false })
              .or(`telefone.ilike.%${localPhone}%,contato_emergencia_tel.ilike.%${localPhone}%`);
          }
        }
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ success: false, error: errMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
