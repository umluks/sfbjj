import React, { useState } from 'react';
import { Bell, ChevronLeft, ChevronRight, Download, LogOut, Search } from 'lucide-react';
import type { LoggedUser } from '@/domain/models/auth';
import { BrandLogo } from '@/presentation/components/shared/BrandLogo';
import { usePWAInstall } from '@/application/hooks/usePWAInstall';
import { PWAInstallPrompt } from './shared/PWAInstallPrompt';
import {
  getDefaultTabForRole,
  getGroupedNavItemsForRole,
  getRoleLabel,
} from '@/presentation/navigation/navConfig';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  loggedUser: LoggedUser;
  onLogout: () => void;
  onOpenQuickSearch?: () => void;
  onOpenNotifications?: () => void;
  unreadNotificationsCount?: number;
}

const getShortName = (fullName: string) => {
  if (!fullName) return '';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length > 2) {
    return `${parts[0]} ${parts[parts.length - 1]}`;
  }
  return fullName;
};

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  loggedUser,
  onLogout,
  onOpenQuickSearch,
  onOpenNotifications,
  unreadNotificationsCount = 0,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem('sfbjj_sidebar_collapsed');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev: boolean) => {
      const next = !prev;
      try {
        localStorage.setItem('sfbjj_sidebar_collapsed', JSON.stringify(next));
      } catch (e) {
        console.warn('Erro ao salvar estado da barra lateral:', e);
      }
      return next;
    });
  };

  // Hook do PWA
  const { isInstallable, isInstalled, showIOSPrompt, handleInstallClick, closeIOSPrompt } = usePWAInstall();
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as Window & { MSStream?: unknown }).MSStream;
  const showInstallButton = isInstallable || (isIOS && !isInstalled);

  // Itens de menu agrupados dinamicamente pelo perfil do usuário
  const groupedMenu = getGroupedNavItemsForRole(loggedUser.role);

  const handleTabChange = (tabId: string) => {
    setCurrentTab(tabId);
  };

  const shortName = getShortName(loggedUser.nome);

  return (
    <>
      {/* Sidebar Container (Apenas Desktop: md:flex) */}
      <aside className={`
        hidden md:flex inset-y-0 left-0 z-50 bg-[#111111] border-r border-[#949494]/20
        flex-col transform transition-all duration-300 ease-in-out h-screen sticky top-0
        ${isCollapsed ? 'w-20' : 'w-64'}
      `}>
        {/* Botão de colapsar (apenas desktop) */}
        <button
          onClick={toggleCollapse}
          className="hidden md:flex absolute top-6 -right-3 w-6 h-6 bg-[#111111] border border-[#949494]/40 hover:bg-[#1F1F1F] hover:border-[#D4AF37] text-[#F5F5F5] hover:text-[#D4AF37] rounded-full items-center justify-center cursor-pointer shadow-md z-[60] transition-colors focus-ring"
          aria-label={isCollapsed ? "Expandir menu" : "Minimizar menu"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Brand/Logo Section */}
        <button
          onClick={() => handleTabChange(getDefaultTabForRole(loggedUser.role))}
          className={`flex flex-col items-center justify-center text-center border-b border-[#777777]/20 w-full shrink-0 focus-ring group transition-all duration-300 ${isCollapsed ? 'p-3 py-4' : 'px-4 py-5'}`}
        >
          {isCollapsed ? (
            <div className="p-1.5 bg-[#181818] rounded-xl border border-[#D4AF37]/35 group-hover:border-[#D4AF37] transition-colors shadow-sm">
              <BrandLogo variant="mark" className="w-8 h-8" />
            </div>
          ) : (
            <div className="w-full flex items-center justify-center py-0.5">
              <BrandLogo variant="dark" className="w-full max-w-[208px] h-auto transition-transform duration-200 group-hover:scale-[1.02]" />
            </div>
          )}
        </button>

        {/* Busca Rápida & Notificações */}
        {(onOpenQuickSearch || onOpenNotifications) && (
          <div className={isCollapsed ? 'px-2 pt-3 space-y-2' : 'px-3 pt-3 space-y-2'}>
            {onOpenQuickSearch && (
              <button
                type="button"
                onClick={onOpenQuickSearch}
                title={isCollapsed ? 'Busca rápida (Ctrl+K)' : undefined}
                aria-label="Abrir busca rápida"
                className={`w-full flex items-center justify-between bg-[#181818] hover:bg-[#222222] border border-[#777777]/25 hover:border-[#D4AF37]/50 rounded-lg text-xs text-[#B8B8B8] hover:text-[#F5F5F5] transition-colors focus-ring ${
                  isCollapsed ? 'justify-center p-2.5' : 'px-3 py-2'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Search className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  {!isCollapsed && <span className="truncate font-medium">Busca rápida</span>}
                </span>
                {!isCollapsed && (
                  <kbd className="px-1.5 py-0.5 rounded bg-[#111111] border border-[#777777]/30 text-[10px] text-[#B8B8B8]">
                    Ctrl+K
                  </kbd>
                )}
              </button>
            )}
            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                title={isCollapsed ? 'Notificações e avisos' : undefined}
                aria-label={`Abrir notificações${unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount} não lidas)` : ''}`}
                className={`w-full flex items-center justify-between bg-[#181818] hover:bg-[#222222] border border-[#777777]/25 hover:border-[#D4AF37]/50 rounded-lg text-xs text-[#B8B8B8] hover:text-[#F5F5F5] transition-colors focus-ring relative ${
                  isCollapsed ? 'justify-center p-2.5' : 'px-3 py-2'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Bell className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  {!isCollapsed && <span className="truncate font-medium">Notificações</span>}
                </span>
                {unreadNotificationsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#D4AF37] text-[#111111] text-[10px] font-extrabold leading-none">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
            )}
          </div>
        )}

        {/* Navigation Items */}
        <nav aria-label="Menu principal" className={`flex-1 space-y-3 overflow-y-auto transition-all duration-300 ${isCollapsed ? 'px-2 py-3' : 'px-3 py-3'}`}>
          {groupedMenu.map((section) => (
            <div key={section.group} className="space-y-1">
              {!isCollapsed && (
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-ink-muted">
                  {section.label}
                </p>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleTabChange(item.id)}
                    title={isCollapsed ? item.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={`
                      w-full flex items-center transition-all duration-200 border-l-2 rounded-r-lg focus-ring
                      ${isCollapsed
                        ? 'justify-center px-2 py-2.5'
                        : 'gap-3 px-3.5 py-2.5'
                      }
                      ${isActive
                        ? 'bg-[#D4AF37]/12 text-[#F5F5F5] border-[#D4AF37]'
                        : 'text-ink-secondary hover:text-[#F5F5F5] hover:bg-[#1F1F1F] border-transparent'
                      }
                    `}
                  >
                    <Icon className={`
                      w-4 h-4 transition-transform duration-200 shrink-0
                      ${isActive ? 'text-[#D4AF37]' : 'text-ink-muted'}
                    `} />
                    <span className={`font-semibold text-xs tracking-wide transition-all duration-300 whitespace-nowrap ${isCollapsed ? 'opacity-0 w-0 overflow-hidden hidden' : 'opacity-100'}`}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User Session Info & Logout */}
        <div className={`border-t border-[#949494]/20 flex flex-col shrink-0 bg-[#111111] transition-all duration-300 ${isCollapsed ? 'px-2 py-3 gap-2' : 'px-3 py-3 gap-2'}`}>
          <div className={`flex items-center transition-all duration-300 ${isCollapsed ? 'justify-center px-0 py-0.5' : 'gap-2.5 px-1.5 py-0.5'}`}>
            <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/35 flex items-center justify-center text-xs font-black text-[#D4AF37] shrink-0">
              {loggedUser.nome.charAt(0).toUpperCase()}
            </div>
            <div className={`flex-1 min-w-0 transition-all duration-300 ${isCollapsed ? 'opacity-0 w-0 overflow-hidden hidden' : 'opacity-100'}`}>
              <p className="text-xs font-bold text-[#F5F5F5] truncate leading-tight" title={loggedUser.nome}>
                {shortName}
              </p>
              <p className="text-[10px] text-ink-muted uppercase font-bold tracking-wider mt-0.5">
                {getRoleLabel(loggedUser.role)}
              </p>
            </div>
          </div>

          {/* Botão de Instalação PWA */}
          {showInstallButton && (
            <button
              onClick={handleInstallClick}
              title={isCollapsed ? "Instalar Aplicativo" : undefined}
              className={`flex items-center justify-center text-[#F5F5F5] bg-[#181818] hover:bg-[#222222] transition-all duration-200 font-bold uppercase border border-[#949494]/30 hover:border-[#F5F5F5]/40 focus-ring ${isCollapsed ? 'p-2 rounded-lg' : 'w-full gap-2 px-3 py-2 rounded-lg text-[10px] tracking-wider'}`}
              aria-label="Instalar aplicativo PWA"
            >
              <Download className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span className={`transition-all duration-300 ${isCollapsed ? 'opacity-0 w-0 overflow-hidden hidden' : 'opacity-100'}`}>Instalar Aplicativo</span>
            </button>
          )}

          <button
            onClick={onLogout}
            title={isCollapsed ? "Sair da Conta" : undefined}
            className={`flex items-center justify-center text-[#B8B8B8] hover:text-[#F5F5F5] hover:bg-[#222222] transition-all duration-200 font-bold uppercase border border-[#777777]/25 hover:border-[#D4AF37]/50 rounded-lg focus-ring ${isCollapsed ? 'p-2' : 'w-full gap-2 px-3 py-2 text-[10px] tracking-wider'}`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className={`transition-all duration-300 ${isCollapsed ? 'opacity-0 w-0 overflow-hidden hidden' : 'opacity-100'}`}>Sair da Conta</span>
          </button>
        </div>

        {/* Footer Brand Info */}
        <div className="py-2 px-3 border-t border-[#777777]/20 text-center bg-[#111111] shrink-0">
          <span className="text-[9px] text-[#777777] tracking-wider block font-medium">
            {isCollapsed ? "D61" : "© 2026 Distrito61 BJJ"}
          </span>
        </div>
      </aside >

      {/* Modal PWA para iOS */}
      <PWAInstallPrompt isOpen={showIOSPrompt} onClose={closeIOSPrompt} />
    </>
  );
};
export default Sidebar;
