import React from 'react';
import { Bell, Search, User } from 'lucide-react';
import type { LoggedUser } from '@/domain/models/auth';
import { BrandLogo } from '@/presentation/components/shared/BrandLogo';

interface MobileHeaderProps {
  currentTabLabel: string;
  loggedUser: LoggedUser;
  onProfileClick: () => void;
  onOpenQuickSearch?: () => void;
  onOpenNotifications?: () => void;
  unreadNotificationsCount?: number;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  currentTabLabel,
  loggedUser,
  onProfileClick,
  onOpenQuickSearch,
  onOpenNotifications,
  unreadNotificationsCount = 0,
}) => {
  const initial = loggedUser.nome ? loggedUser.nome.charAt(0).toUpperCase() : 'U';

  return (
    <header className="md:hidden flex items-center justify-between bg-[#111111]/95 border-b border-[#777777]/20 px-4 py-3 sticky top-0 z-30 backdrop-blur-md">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="p-1 bg-[#181818] rounded-lg border border-[#D4AF37]/35 shrink-0">
          <BrandLogo variant="mark" className="w-6 h-6" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-extrabold text-xs tracking-wider text-[#F5F5F5] uppercase truncate">
            Distrito <span className="text-[#D4AF37]">61</span>
          </span>
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider truncate">
            {currentTabLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {onOpenNotifications && (
          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative p-2 bg-[#181818] hover:bg-[#222222] border border-[#777777]/30 rounded-lg text-[#F5F5F5] transition-colors focus-ring touch-target flex items-center justify-center"
            aria-label={`Abrir notificações${unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount} não lidas)` : ''}`}
          >
            <Bell className="w-4 h-4 text-[#D4AF37]" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D4AF37] text-[#111111] text-[10px] font-extrabold flex items-center justify-center">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
        )}
        {onOpenQuickSearch && (
          <button
            type="button"
            onClick={onOpenQuickSearch}
            className="p-2 bg-[#181818] hover:bg-[#222222] border border-[#777777]/30 rounded-lg text-[#F5F5F5] transition-colors focus-ring touch-target flex items-center justify-center"
            aria-label="Abrir busca rápida"
          >
            <Search className="w-4 h-4 text-[#D4AF37]" />
          </button>
        )}
        <button
          onClick={onProfileClick}
          className="flex items-center gap-2 px-2.5 py-1.5 bg-[#181818] hover:bg-[#222222] border border-[#777777]/30 rounded-lg transition-colors active:scale-95 touch-manipulation focus-ring"
          aria-label="Ver meu perfil"
        >
          <div className="w-6 h-6 rounded-md bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-black flex items-center justify-center shrink-0">
            {initial}
          </div>
          <User className="w-3.5 h-3.5 text-[#F5F5F5]" />
        </button>
      </div>
    </header>
  );
};

export default MobileHeader;
