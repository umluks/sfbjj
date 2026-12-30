import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, MessageCircle, QrCode, X } from 'lucide-react';
import type { Aluno } from '@/domain/models/student';
import { DEFAULT_PIX_KEY, generatePixBrCode } from '@/utils/pix';
import { whatsappService, type WhatsAppEventType } from '@/application/services/whatsappService';
import { useToast } from '@/presentation/components/ui/ToastProvider';

export interface PixChargeModalData {
  student: Aluno;
  titulo: string;
  valor: number;
  valorFormatado: string;
  chavePix?: string | null;
  whatsappMessage: string;
  whatsappEventType: WhatsAppEventType;
}

interface PixChargeModalProps {
  data: PixChargeModalData | null;
  onClose: () => void;
}

export const PixChargeModal: React.FC<PixChargeModalProps> = ({ data, onClose }) => {
  const toast = useToast();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedImageMsg, setCopiedImageMsg] = useState<string | null>(null);

  const effectivePixKey = data?.chavePix?.trim() || DEFAULT_PIX_KEY;

  const brCode = useMemo(() => {
    if (!data) return '';
    return generatePixBrCode({
      chavePix: effectivePixKey,
      valor: data.valor,
      txId: 'SFBJJ',
    });
  }, [data, effectivePixKey]);

  useEffect(() => {
    let active = true;
    if (!brCode) return;

    QRCode.toDataURL(brCode, {
      width: 260,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [brCode]);

  if (!data) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(brCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignora erro de clipboard
    }
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `pix_${data.student.nome.replace(/\s+/g, '_').toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyImage = async () => {
    if (!qrDataUrl) return;
    setCopiedImageMsg(null);
    try {
      const response = await fetch(qrDataUrl);
      const blob = await response.blob();
      if (navigator.clipboard && 'write' in navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedImageMsg('Imagem copiada! Cole (Ctrl+V) direto no WhatsApp Web.');
      } else {
        setCopiedImageMsg('Seu navegador não permite copiar imagem; use o botão Baixar PNG.');
      }
    } catch {
      setCopiedImageMsg('Não foi possível copiar a imagem; use o botão Baixar PNG.');
    }
  };

  const handleSendWhatsApp = async () => {
    const res =
      data.whatsappEventType === 'cobranca_atraso'
        ? await whatsappService.sendPaymentOverdueNotice(
            data.student,
            data.titulo,
            data.valorFormatado,
            undefined,
            effectivePixKey
          )
        : await whatsappService.sendPaymentReminder(
            data.student,
            data.titulo,
            data.valorFormatado,
            undefined,
            effectivePixKey
          );

    if (res.success) {
      toast.success(`Mensagem enviada via WhatsApp para ${data.student.nome}.`);
    } else {
      const errMsg = `Falha ao enviar WhatsApp para ${data.student.nome}: ${res.message || 'erro desconhecido.'}`;
      if (res.manualUrl && typeof window !== 'undefined') {
        window.open(res.manualUrl, '_blank', 'noopener,noreferrer');
        toast.info('Abrindo WhatsApp Web para envio manual.');
      } else {
        toast.error(errMsg);
      }
    }
  };

  const handleOpenManualWhatsApp = async () => {
    const res = await whatsappService.openManualWhatsApp(
      data.student,
      data.whatsappMessage,
      data.whatsappEventType
    );
    if (!res.success && res.message) {
      toast.warning(res.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-obsidian-850 border border-obsidian-750 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-obsidian-750">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-gold-500" />
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-100">
              Cobrança Pix + QR Code
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-obsidian-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3 rounded-xl bg-obsidian-950 border border-obsidian-800 text-xs space-y-1">
            <p className="font-bold text-slate-100">{data.student.nome}</p>
            <p className="text-slate-400">{data.titulo}</p>
            <div className="flex items-center justify-between pt-1">
              <span className="text-emerald-400 font-mono font-black text-sm">{data.valorFormatado}</span>
              <span className="text-slate-400 font-mono text-[11px]">Chave: {effectivePixKey}</span>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="QR Code Pix Distrito61 BJJ" className="w-52 h-52" />
            ) : (
              <span className="text-xs text-slate-500 py-16">Gerando QR Code...</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleCopyImage()}
              className="btn-obsidian px-3 py-2 text-[11px] font-bold flex items-center justify-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              Copiar QR Code
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="btn-obsidian px-3 py-2 text-[11px] font-bold flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar PNG
            </button>
          </div>

          {copiedImageMsg && (
            <p className="text-[11px] text-emerald-400 font-semibold text-center">{copiedImageMsg}</p>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Pix Copia e Cola
              </span>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="text-[11px] font-bold text-gold-400 hover:text-gold-300 flex items-center gap-1"
              >
                {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedCode ? 'Copiado!' : 'Copiar código'}
              </button>
            </div>
            <textarea
              readOnly
              value={brCode}
              rows={2}
              className="w-full bg-obsidian-950 border border-obsidian-800 rounded-lg p-2 text-[10px] font-mono text-slate-300 resize-none focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => void handleSendWhatsApp()}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              Enviar Direto pela API (WhatsApp)
            </button>
            <button
              type="button"
              onClick={() => void handleOpenManualWhatsApp()}
              className="w-full py-2 rounded-xl bg-obsidian-950 hover:bg-obsidian-800 border border-obsidian-800 text-slate-300 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Abrir manualmente (wa.me)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
