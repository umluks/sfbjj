import React from 'react';
import { WifiOff } from 'lucide-react';

interface OfflineBannerProps {
  message?: string;
  fixed?: boolean;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  message = 'Você está sem conexão. Algumas ações ficam indisponíveis até a internet voltar.',
  fixed = false,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${
        fixed ? 'fixed top-0 left-0 right-0' : 'sticky top-0'
      } z-[9999] w-full shrink-0 bg-amber-950/95 text-amber-100 border-b border-amber-500/40 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 backdrop-blur-md`}
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span className="text-center">{message}</span>
    </div>
  );
};

export default OfflineBanner;
