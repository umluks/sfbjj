import React, { useEffect, useState } from 'react';
import { Sidebar } from '@/presentation/components/Sidebar';
import { MobileHeader } from '@/presentation/components/navigation/MobileHeader';
import { BottomNavigation } from '@/presentation/components/navigation/BottomNavigation';
import { MoreMenuSheet } from '@/presentation/components/navigation/MoreMenuSheet';
import { QuickSearchModal } from '@/presentation/components/navigation/QuickSearchModal';
import { OfflineBanner } from '@/presentation/components/ui/OfflineBanner';
import { getNavItemsForRole, getTabLabel } from '@/presentation/navigation/navConfig';
import { useStudents } from '@/application/contexts/StudentsContext';
import type { LoggedUser } from '@/domain/models/auth';

interface MainLayoutProps {
  children: React.ReactNode;
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  loggedUser: LoggedUser;
  onLogout: () => void;
  isOffline: boolean;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  currentTab,
  setCurrentTab,
  loggedUser,
  onLogout,
  isOffline,
}) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const { students } = useStudents();

  const currentTabLabel = getTabLabel(currentTab);
  const allowedNavItems = getNavItemsForRole(loggedUser.role);
  const canSearchStudents = loggedUser.role === 'admin' || loggedUser.role === 'teacher';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleTabChange = (tabId: string) => {
    setCurrentTab(tabId);
    setIsMoreOpen(false);
  };

  return (
    <div className="flex flex-col min-h-screen max-w-full overflow-x-hidden bg-[#111111] text-[#F5F5F5] font-sans">
      {isOffline && <OfflineBanner />}

      {/* Topo Mobile */}
      <MobileHeader
        currentTabLabel={currentTabLabel}
        loggedUser={loggedUser}
        onProfileClick={() => handleTabChange('profile')}
        onOpenQuickSearch={() => setIsQuickSearchOpen(true)}
      />

      <div className="flex flex-col md:flex-row flex-1 min-h-0 min-w-0 w-full max-w-full">
        {/* Sidebar Navigation (Apenas Desktop) */}
        <Sidebar
          currentTab={currentTab}
          setCurrentTab={handleTabChange}
          loggedUser={loggedUser}
          onLogout={onLogout}
          onOpenQuickSearch={() => setIsQuickSearchOpen(true)}
        />

        {/* Main Workspace Container */}
        <main className="flex-1 md:h-screen md:overflow-y-auto relative bg-[#111111] min-w-0 w-full max-w-full overflow-x-hidden">
          <div className="max-w-[1600px] w-full mx-auto p-3 sm:p-6 md:p-8 pb-24 md:pb-8 max-w-full min-w-0 overflow-x-hidden">
            {children}
          </div>
        </main>
      </div>

      {/* Navegação Inferior Fixa Mobile (Bottom Navigation) */}
      <BottomNavigation
        currentTab={currentTab}
        setCurrentTab={handleTabChange}
        loggedUser={loggedUser}
        onOpenMore={() => setIsMoreOpen(true)}
        isMoreOpen={isMoreOpen}
      />

      {/* Drawer / Sheet de Opções Secundárias */}
      <MoreMenuSheet
        isOpen={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
        currentTab={currentTab}
        setCurrentTab={handleTabChange}
        loggedUser={loggedUser}
        onLogout={onLogout}
      />

      {/* Busca Rápida (Ctrl+K) */}
      <QuickSearchModal
        isOpen={isQuickSearchOpen}
        onClose={() => setIsQuickSearchOpen(false)}
        navItems={allowedNavItems}
        students={canSearchStudents ? students : []}
        onSelectTab={handleTabChange}
        onSelectStudent={
          canSearchStudents
            ? () => {
                handleTabChange('students');
              }
            : undefined
        }
      />
    </div>
  );
};

export default MainLayout;
