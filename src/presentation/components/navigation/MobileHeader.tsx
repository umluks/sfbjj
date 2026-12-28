import React from 'react';
import { Flame, User } from 'lucide-react';
import type { LoggedUser } from '@/domain/models/auth';

interface MobileHeaderProps {
  currentTabLabel: string;
  loggedUser: LoggedUser;
  onProfileClick: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  currentTabLabel,
  loggedUser,
  onProfileClick,
}) => {
  const initial = loggedUser.nome ? loggedUser.nome.charAt(0).toUpperCase() : 'U';

  return (
    <header className="md:hidden flex items-center justify-between bg-[#111111]/95 border-b border-[#777777]/20 px-4 py-3 sticky top-0 z-30 backdrop-blur-md">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="p-1 bg-[#D4AF37] text-[#111111] font-bold shrink-0">
          <Flame className="w-4 h-4 text-[#111111]" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-extrabold text-xs tracking-wider text-[#F5F5F5] uppercase truncate">
            SF<span className="text-[#D4AF37]">BJJ</span>
          </span>
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider truncate">
            {currentTabLabel}
          </span>
        </div>
      </div>

      <button
        onClick={onProfileClick}
        className="flex items-center gap-2 px-2.5 py-1.5 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-[#777777]/30 rounded-none transition-colors active:scale-95 touch-manipulation"
        aria-label="Ver meu perfil"
      >
        <div className="w-6 h-6 bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-black flex items-center justify-center shrink-0">
          {initial}
        </div>
        <User className="w-3.5 h-3.5 text-[#F5F5F5]" />
      </button>
    </header>
  );
};

export default MobileHeader;
