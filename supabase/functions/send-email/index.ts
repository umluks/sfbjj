import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import nodemailer from 'npm:nodemailer@6.9.16';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { to, subject, html } = await req.json();

    if (!to || !subject || !html) {
      return new Response(
        JSON.stringify({ success: false, error: 'Campos obrigatórios ausentes: to, subject, html' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const hostname = Deno.env.get('SMTP_HOST') || Deno.env.get('VITE_SMTP_HOST') || 'smtp.titan.email';
    const port = parseInt(Deno.env.get('SMTP_PORT') || Deno.env.get('VITE_SMTP_PORT') || '465', 10);
    const username = Deno.env.get('SMTP_USER') || Deno.env.get('VITE_SMTP_USER') || 'admin@distrito61.com.br';
    const password = Deno.env.get('SMTP_PASS') || Deno.env.get('VITE_SMTP_PASS') || '';

    if (!password) {
      return new Response(
        JSON.stringify({ success: false, error: 'Secret SMTP_PASS não configurado na Edge Function.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const transporter = nodemailer.createTransport({
      host: hostname,
      port,
      secure: port === 465,
      auth: {
        user: username,
        pass: password,
      },
    });

    const info = await transporter.sendMail({
      from: `Distrito61 BJJ <${username}>`,
      to,
      subject,
      html,
    });

    console.log('[send-email] SMTP response:', JSON.stringify({
      host: hostname,
      port,
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
      response: info.response,
    }));

    return new Response(
      JSON.stringify({
        success: true,
        message: 'E-mail enviado com sucesso via Supabase Edge Function',
        messageId: info.messageId,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ success: false, error: errMessage || 'Erro ao enviar e-mail via Edge Function' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
