import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, Check, Copy, Download, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/presentation/components/shared/BrandLogo';

interface PublicPixPageProps {
  pixCode: string;
  titulo?: string | null;
  valor?: string | null;
  chavePix?: string | null;
  onBackToSite: () => void;
}

export const PublicPixPage: React.FC<PublicPixPageProps> = ({
  pixCode,
  titulo,
  valor,
  chavePix,
  onBackToSite,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const isValidBrCode = pixCode.trim().startsWith('000201') && pixCode.trim().length >= 30;

  useEffect(() => {
    let active = true;
    if (!isValidBrCode) {
      setQrError(true);
      setQrDataUrl('');
      return;
    }

    setQrError(false);
    QRCode.toDataURL(pixCode.trim(), {
      width: 300,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) {
          setQrError(true);
          setQrDataUrl('');
        }
      });

    return () => {
      active = false;
    };
  }, [pixCode, isValidBrCode]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(pixCode.trim());
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // ignora erro de clipboard
    }
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'pix_qrcode_distrito61.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F5F5] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#181818] border border-[#777777]/30 rounded-2xl shadow-subtle-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[#777777]/20 bg-[#111111]/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-1.5 rounded-lg bg-[#F5F5F5] border border-[#777777]/30">
              <BrandLogo variant="mark" className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-sm font-black uppercase tracking-wider text-[#F5F5F5]">
                Pagamento Pix
              </h1>
              <p className="text-[11px] text-[#777777]">Distrito61 BJJ • Brazilian Jiu-Jitsu</p>
            </div>
          </div>
          <ShieldCheck className="w-5 h-5 text-[#D4AF37] shrink-0" />
        </div>

        <div className="p-6 space-y-5">
          {(titulo || valor || chavePix) && (
            <div className="p-3.5 rounded-xl bg-[#111111] border border-[#777777]/25 space-y-1.5 text-xs">
              {titulo && <p className="font-bold text-[#F5F5F5]">{titulo}</p>}
              <div className="flex items-center justify-between gap-2">
                {valor && <span className="text-[#D4AF37] font-mono font-black text-base">{valor}</span>}
                {chavePix && (
                  <span className="text-[#B8B8B8] font-mono text-[11px] truncate">
                    Chave: {chavePix}
                  </span>
                )}
              </div>
            </div>
          )}

          {qrError ? (
            <div className="p-6 rounded-xl bg-[#222222] border border-[#F5F5F5]/35 text-center space-y-2">
              <p className="text-sm font-bold text-[#F5F5F5]">Código Pix inválido</p>
              <p className="text-xs text-[#B8B8B8]">
                Não foi possível gerar o QR Code com os parâmetros recebidos. Solicite um novo link à academia.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center justify-center p-5 bg-[#F5F5F5] rounded-xl">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="QR Code Pix Distrito61 BJJ" className="w-60 h-60" />
                ) : (
                  <span className="text-xs text-[#777777] py-20">Gerando QR Code...</span>
                )}
              </div>

              <p className="text-[11px] text-center text-[#B8B8B8]">
                Abra o aplicativo do seu banco, escolha <strong>Pagar com Pix → Ler QR Code</strong> ou use o{' '}
                <strong>Pix Copia e Cola</strong> abaixo.
              </p>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#B8B8B8]">
                    Pix Copia e Cola
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyCode()}
                    className="text-xs font-bold text-[#D4AF37] hover:text-[#EAD695] flex items-center gap-1 focus-ring rounded"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCode ? 'Copiado!' : 'Copiar código'}
                  </button>
                </div>
                <textarea
                  readOnly
                  value={pixCode.trim()}
                  rows={3}
                  className="w-full bg-[#111111] border border-[#777777]/30 rounded-lg p-2.5 text-[10px] font-mono text-[#F5F5F5] resize-none focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="btn-gold py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider"
                >
                  {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedCode ? 'Copiado' : 'Copiar Pix'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!qrDataUrl}
                  className="btn-obsidian py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  Baixar PNG
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={onBackToSite}
            className="w-full py-2 rounded-xl bg-obsidian-950 hover:bg-obsidian-800 border border-obsidian-800 text-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Acessar Portal Distrito61 BJJ
          </button>
        </div>
      </div>
    </div>
  );
};

export default PublicPixPage;
