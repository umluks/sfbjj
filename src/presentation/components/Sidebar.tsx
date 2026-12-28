import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  DollarSign,
  Calendar,
  User,
  LogOut,
  Shield,
  Award,
  BookOpen,
  Mail,
  ClipboardCheck,
  Trophy,
  ChevronLeft,
  ChevronRight,
  Globe,
  Download
} from 'lucide-react';
import type { LoggedUser } from '@/domain/models/auth';
import logoSFBJJ from '@/assets/logo-sfbjj.png';
import { usePWAInstall } from '@/application/hooks/usePWAInstall';
import { PWAInstallPrompt } from './shared/PWAInstallPrompt';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  loggedUser: LoggedUser;
  onLogout: () => void;
}

const getShortName = (fullName: string) => {
  if (!fullName) return '';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length > 2) {
    return `${parts[0]} ${parts[parts.length - 1]}`;
  }
  return fullName;
};

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab, loggedUser, onLogout }) => {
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

  // Itens de menu de navegação baseados em função (role)
  let menuItems: { id: string; label: string; icon: React.ElementType }[];
  if (loggedUser.role === 'admin') {
    menuItems = [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'profile', label: 'Meu Perfil', icon: User },
      { id: 'students', label: 'Gestão de Alunos', icon: Users },
      { id: 'attendance-report', label: 'Frequência Alunos', icon: ClipboardCheck },
      { id: 'batch-graduation', label: 'Graduação & Diplomas', icon: Award },
      { id: 'teachers', label: 'Gestão de Equipe', icon: Shield },
      { id: 'financial', label: 'Controle Financeiro', icon: DollarSign },
      { id: 'schedule', label: 'Horários & Localização', icon: Calendar },
      { id: 'techniques', label: 'Biblioteca de Posições', icon: BookOpen },
      { id: 'graduation-system', label: 'Regras IBJJF', icon: BookOpen },
      { id: 'contact', label: 'Contato', icon: Mail },
      { id: 'landing', label: 'Site Principal', icon: Globe },
    ];
  } else if (loggedUser.role === 'teacher') {
    menuItems = [
      { id: 'profile', label: 'Meu Perfil', icon: User },
      { id: 'schedule', label: 'Horários & Localização', icon: Calendar },
      { id: 'students', label: 'Consultar Alunos', icon: Users },
      { id: 'attendance-report', label: 'Frequência Alunos', icon: ClipboardCheck },
      { id: 'teachers', label: 'Gestão de Equipe', icon: Shield },
      { id: 'techniques', label: 'Biblioteca de Posições', icon: BookOpen },
      { id: 'graduation-system', label: 'Regras IBJJF', icon: BookOpen },
      { id: 'contact', label: 'Contato', icon: Mail },
      { id: 'landing', label: 'Site Principal', icon: Globe },
    ];
  } else {
    menuItems = [
      { id: 'profile', label: 'Meu Perfil', icon: User },
      { id: 'my-journey', label: 'Minha Jornada', icon: Trophy },
      { id: 'my-attendance', label: 'Minha Frequência', icon: ClipboardCheck },
      { id: 'my-graduations', label: 'Histórico de Graduações', icon: Award },
      { id: 'techniques', label: 'Biblioteca de Posições', icon: BookOpen },
      { id: 'schedule', label: 'Horários & Localização', icon: Calendar },
      { id: 'graduation-system', label: 'Regras IBJJF', icon: BookOpen },
      { id: 'contact', label: 'Contato', icon: Mail },
      { id: 'landing', label: 'Site Principal', icon: Globe },
    ];
  }

  const handleTabChange = (tabId: string) => {
    setCurrentTab(tabId);
  };

  const shortName = getShortName(loggedUser.nome);

  return (
    <>
      {/* Sidebar Container (Apenas Desktop: md:flex) */}
      <aside className={`
        hidden md:flex inset-y-0 left-0 z-50 bg-[#111111] border-r border-[#777777]/20
        flex-col transform transition-all duration-300 ease-in-out h-screen sticky top-0
        ${isCollapsed ? 'w-20' : 'w-64'}
      `}>
        {/* Botão de colapsar (apenas desktop) */}
        <button
          onClick={toggleCollapse}
          className="hidden md:flex absolute top-6 -right-3 w-6 h-6 bg-[#111111] border border-[#777777]/40 hover:bg-[#1F1F1F] hover:border-[#D4AF37] text-[#F5F5F5] hover:text-[#D4AF37] rounded-full items-center justify-center cursor-pointer shadow-md z-[60] transition-colors"
          aria-label={isCollapsed ? "Expandir menu" : "Minimizar menu"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Brand/Logo Section */}
        <button
          onClick={() => handleTabChange(loggedUser.role === 'admin' ? 'dashboard' : 'profile')}
          className={`flex flex-col items-center justify-center text-center border-b border-[#777777]/20 w-full focus:outline-none group transition-all duration-300 ${isCollapsed ? 'p-4 py-6' : 'p-8'}`}
        >
          <div className="relative mb-4">
            <div className="absolute -inset-2 bg-gradient-to-r from-[#D4AF37]/15 to-[#D4AF37]/5 blur-md opacity-25 group-hover:opacity-60 transition-opacity duration-300" />
            <div className="relative p-0.5 bg-[#111111] border border-[#777777]/30 group-hover:border-[#D4AF37]/60 rounded-none shadow-lg group-hover:scale-105 transition-all duration-300">
              <img
                src={logoSFBJJ}
                alt="Logo SFBJJ"
                className={`rounded-none object-cover transition-all duration-300 ${isCollapsed ? 'w-10 h-10' : 'w-28 h-28'}`}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
          </div>
          <div className={`flex flex-col items-center transition-all duration-300 ${isCollapsed ? 'opacity-0 h-0 overflow-hidden mt-0' : 'opacity-100 mt-2.5'}`}>
            <span className="font-black tracking-widest text-[13px] text-[#F5F5F5] uppercase leading-none group-hover:text-[#D4AF37] transition-colors duration-300">
              Sagrada Família
            </span>
            <span className="text-[#777777] font-bold tracking-widest text-[8px] uppercase mt-2.5 group-hover:text-[#F5F5F5]/80 transition-colors duration-300">
              Brasília - Jiu-Jitsu
            </span>
          </div>
        </button>

        {/* Navigation Items */}
        <nav className={`flex-1 space-y-1 overflow-y-auto transition-all duration-300 ${isCollapsed ? 'px-2 py-6' : 'px-3 py-6'}`}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={`
                  w-full flex items-center transition-all duration-200 border-l-2
                  ${isCollapsed
                    ? 'justify-center px-2 py-3 rounded-none'
                    : 'gap-3.5 px-4 py-3 rounded-none'
                  }
                  ${isActive
                    ? 'bg-[#D4AF37]/10 text-[#F5F5F5] border-[#D4AF37]'
                    : 'text-[#777777] hover:text-[#F5F5F5] hover:bg-[#1F1F1F] border-transparent'
                  }
                `}
              >
                <Icon className={`
                  w-4 h-4 transition-transform duration-200 shrink-0
                  ${isActive ? 'text-[#D4AF37]' : 'text-[#777777]'}
                `} />
                <span className={`font-bold text-[10px] uppercase tracking-wider transition-all duration-300 whitespace-nowrap ${isCollapsed ? 'opacity-0 w-0 overflow-hidden hidden' : 'opacity-100'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* User Session Info & Logout */}
        <div className={`border-t border-[#777777]/20 flex flex-col bg-[#111111] transition-all duration-300 ${isCollapsed ? 'px-2 py-5 gap-3' : 'px-4 py-5 gap-3'}`}>
          <div className={`flex items-center transition-all duration-300 ${isCollapsed ? 'justify-center px-0 py-1' : 'gap-3 px-1.5 py-1'}`}>
            <div className="w-8.5 h-8.5 rounded-none bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-center justify-center text-xs font-black text-[#D4AF37] shrink-0">
              {loggedUser.nome.charAt(0).toUpperCase()}
            </div>
            <div className={`flex-1 min-w-0 transition-all duration-300 ${isCollapsed ? 'opacity-0 w-0 overflow-hidden hidden' : 'opacity-100'}`}>
              <p className="text-xs font-black text-[#F5F5F5] truncate leading-tight" title={loggedUser.nome}>
                {shortName}
              </p>
              <p className="text-[9px] text-[#777777] uppercase font-black tracking-widest mt-1">
                {loggedUser.role === 'admin' ? 'Administrador' : loggedUser.role === 'teacher' ? 'Professor' : 'Aluno'}
              </p>
            </div>
          </div>

          {/* Botão de Instalação PWA */}
          {showInstallButton && (
            <button
              onClick={handleInstallClick}
              title={isCollapsed ? "Instalar Aplicativo" : undefined}
              className={`flex items-center justify-center text-[#F5F5F5] bg-[#181818] hover:bg-[#222222] transition-all duration-200 font-bold uppercase border border-[#777777]/30 hover:border-[#F5F5F5]/40 ${isCollapsed ? 'p-2.5 rounded-lg' : 'w-full gap-2 px-4 py-2.5 rounded-lg text-[9px] tracking-widest'}`}
              aria-label="Instalar aplicativo PWA"
            >
              <Download className="w-3.5 h-3.5 text-[#777777] shrink-0" />
              <span className={`transition-all duration-300 ${isCollapsed ? 'opacity-0 w-0 overflow-hidden hidden' : 'opacity-100'}`}>Instalar Aplicativo</span>
            </button>
          )}

          <button
            onClick={onLogout}
            title={isCollapsed ? "Sair da Conta" : undefined}
            className={`flex items-center justify-center text-[#777777] hover:text-red-400 hover:bg-red-950/10 transition-all duration-200 font-bold uppercase border border-[#777777]/20 hover:border-red-950/30 ${isCollapsed ? 'p-2.5 rounded-none' : 'w-full gap-2 px-4 py-2.5 rounded-none text-[9px] tracking-widest'}`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className={`transition-all duration-300 ${isCollapsed ? 'opacity-0 w-0 overflow-hidden hidden' : 'opacity-100'}`}>Sair da Conta</span>
          </button>
        </div>

        {/* Footer Brand Info */}
        <div className="p-3 border-t border-[#777777]/20 text-center bg-[#111111]">
          <span className="text-[9px] text-[#777777] tracking-wider block font-medium">
            {isCollapsed ? "SFBJJ" : "© 2026 Sagrada Família BJJ"}
          </span>
        </div>
      </aside >

      {/* Modal PWA para iOS */}
      <PWAInstallPrompt isOpen={showIOSPrompt} onClose={closeIOSPrompt} />
    </>
  );
};
export default Sidebar;
