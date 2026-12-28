import React, { useEffect } from 'react';
import { X, LogOut, Download } from 'lucide-react';
import type { LoggedUser } from '@/domain/models/auth';
import { usePWAInstall } from '@/application/hooks/usePWAInstall';
import { PWAInstallPrompt } from '../shared/PWAInstallPrompt';
import {
  getRoleLabel,
  getSecondaryMobileNavItems,
} from '@/presentation/navigation/navConfig';

interface MoreMenuSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab: string;
  setCurrentTab: (tabId: string) => void;
  loggedUser: LoggedUser;
  onLogout: () => void;
}

export const MoreMenuSheet: React.FC<MoreMenuSheetProps> = ({
  isOpen,
  onClose,
  currentTab,
  setCurrentTab,
  loggedUser,
  onLogout,
}) => {
  const { isInstallable, isInstalled, showIOSPrompt, handleInstallClick, closeIOSPrompt } = usePWAInstall();
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as Window & { MSStream?: unknown }).MSStream;
  const showInstallButton = isInstallable || (isIOS && !isInstalled);

  // Trancar scroll de fundo quando o bottom sheet estiver aberto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Itens secundários centralizados por perfil
  const secondaryItems = getSecondaryMobileNavItems(loggedUser.role);

  const handleSelectTab = (tabId: string) => {
    setCurrentTab(tabId);
    onClose();
  };

  const shortName = loggedUser.nome
    ? loggedUser.nome.split(' ').slice(0, 2).join(' ')
    : 'Usuário';

  return (
    <>
      {/* Backdrop */}
      <div
        className="md:hidden fixed inset-0 bg-black/80 backdrop-blur-sm z-50 transition-opacity duration-300 animate-fade-in-up"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sliding Bottom Sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu de opções secundárias"
        className="md:hidden fixed inset-x-0 bottom-0 z-50 bg-[#111111] border-t border-[#777777]/30 rounded-t-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-fade-in-up"
        style={{
          paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* Handle visual de drag & Fechar */}
        <div className="relative pt-3 pb-2 px-4 border-b border-[#777777]/20 flex items-center justify-between shrink-0 bg-[#111111]">
          <div className="w-12 h-1 bg-[#777777]/50 rounded-full mx-auto absolute left-1/2 -translate-x-1/2 top-2.5" />
          <div className="flex items-center gap-2 pt-2">
            <span className="font-extrabold text-xs tracking-wider uppercase text-[#F5F5F5]">
              Menu Principal
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#777777] hover:text-[#F5F5F5] transition-colors active:scale-95 touch-manipulation pt-2"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informações da Conta do Usuário Logado */}
        <div className="p-4 border-b border-[#777777]/20 bg-[#181818] flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-sm font-black text-[#D4AF37] shrink-0">
            {loggedUser.nome ? loggedUser.nome.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-black text-[#F5F5F5] truncate leading-tight">
              {shortName}
            </p>
            <p className="text-[10px] text-ink-muted font-bold uppercase tracking-widest mt-0.5">
              {getRoleLabel(loggedUser.role)}
            </p>
          </div>
        </div>

        {/* Lista de Opções Secundárias em Scroll */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          <div className="text-[10px] font-black uppercase tracking-widest text-[#777777] mb-2 px-2">
            Outras Funcionalidades
          </div>
          {secondaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectTab(item.id)}
                className={`
                  w-full flex items-center gap-3.5 px-4 py-3 rounded-r-lg border-l-2
                  transition-all duration-200 active:scale-[0.98] touch-manipulation min-h-[44px] focus-ring
                  ${
                    isActive
                      ? 'bg-[#D4AF37]/12 text-[#F5F5F5] border-[#D4AF37] font-bold'
                      : 'text-[#B8B8B8] hover:bg-[#1F1F1F] border-transparent hover:text-[#F5F5F5]'
                  }
                `}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#D4AF37]' : 'text-[#777777]'
                  }`}
                />
                <span className="text-xs uppercase tracking-wider font-bold truncate">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Rodapé com Ações de Instalação PWA & Encerramento de Sessão */}
        <div className="p-4 border-t border-[#777777]/20 bg-[#111111] space-y-2 shrink-0">
          {showInstallButton && (
            <button
              onClick={() => {
                handleInstallClick();
                onClose();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#181818] hover:bg-[#222222] border border-[#777777]/30 text-[#F5F5F5] text-xs font-bold uppercase tracking-wider transition-all duration-200 active:scale-[0.98] touch-manipulation min-h-[44px] rounded-lg"
            >
              <Download className="w-4 h-4 text-[#777777]" />
              <span>Instalar Aplicativo PWA</span>
            </button>
          )}

          <button
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#181818] hover:bg-[#222222] border border-[#777777]/35 hover:border-[#D4AF37]/50 text-[#F5F5F5] rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-200 active:scale-[0.98] touch-manipulation min-h-[44px] focus-ring"
          >
            <LogOut className="w-4 h-4 text-[#B8B8B8]" />
            <span>Sair da Conta</span>
          </button>
        </div>
      </div>

      <PWAInstallPrompt isOpen={showIOSPrompt} onClose={closeIOSPrompt} />
    </>
  );
};

export default MoreMenuSheet;
