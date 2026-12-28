import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { AuthProvider, useAuthContext } from '@/application/contexts/AuthContext';
import { StudentsProvider, useStudents } from '@/application/contexts/StudentsContext';
import { MainLayout } from '@/presentation/layouts/MainLayout';
import { ToastProvider } from '@/presentation/components/ui/ToastProvider';
import { OfflineBanner } from '@/presentation/components/ui/OfflineBanner';
import {
  getDefaultTabForRole,
  getRoleLabel,
  isTabAllowedForRole,
} from '@/presentation/navigation/navConfig';

// Componente de fallback durante o carregamento de cada chunk
const PageFallback = () => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8 text-center">
    <div className="w-10 h-10 border-4 border-obsidian-800 border-t-zinc-200 rounded-full animate-spin" />
    <span className="text-xs text-slate-400 font-bold uppercase tracking-widest animate-pulse">
      Carregando SFBJJ...
    </span>
  </div>
);

// Páginas carregadas dinamicamente via Code Splitting (React.lazy)
const LoginPage = lazy(() => import('@/presentation/pages/LoginPage'));
const LandingPage = lazy(() => import('@/presentation/pages/LandingPage'));
const DashboardPage = lazy(() => import('@/presentation/pages/DashboardPage'));
const StudentsPage = lazy(() => import('@/presentation/pages/StudentsPage'));
const BatchGraduationPage = lazy(() => import('@/presentation/pages/BatchGraduationPage'));
const StaffPage = lazy(() => import('@/presentation/pages/StaffPage'));
const FinancialPage = lazy(() => import('@/presentation/pages/FinancialPage'));
const GraduationSystemPage = lazy(() => import('@/presentation/pages/GraduationSystemPage'));
const ContactPage = lazy(() => import('@/presentation/pages/ContactPage'));
const SchedulePage = lazy(() => import('@/presentation/pages/SchedulePage'));
const StudentProfilePage = lazy(() => import('@/presentation/pages/StudentProfilePage'));
const MyAttendancePage = lazy(() => import('@/presentation/pages/MyAttendancePage'));
const AttendanceReportPage = lazy(() => import('@/presentation/pages/AttendanceReportPage'));
const MyJourneyPage = lazy(() => import('@/presentation/pages/MyJourneyPage'));
const TechniquesPage = lazy(() => import('@/presentation/pages/TechniquesPage'));

import type { Aviso } from '@/domain/models/announcement';
import { announcementService } from '@/application/services/announcementService';

const TAB_STORAGE_KEY = 'sfbjj_current_tab';

const getSavedTab = (): string | null => {
  try {
    return sessionStorage.getItem(TAB_STORAGE_KEY);
  } catch {
    return null;
  }
};

function AppContent() {
  const { loggedUser, logout, isInitializing } = useAuthContext();
  const [showLogin, setShowLogin] = useState(false);
  const [currentTab, setCurrentTab] = useState<string>(() => getSavedTab() || 'dashboard');
  const [prevUserKey, setPrevUserKey] = useState<string>('anon');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [announcements, setAnnouncements] = useState<Aviso[]>([]);
  const { loadStudents, clearStudents } = useStudents();

  // Ajusta a aba inicial quando a sessão de usuário muda (preserva aba salva após F5)
  const userKey = loggedUser
    ? `${loggedUser.role}:${loggedUser.adminId ?? loggedUser.professorId ?? loggedUser.alunoId ?? loggedUser.nome}`
    : 'anon';

  if (userKey !== prevUserKey) {
    const isSessionRestore = prevUserKey === 'anon' && loggedUser !== null;
    const savedTab = getSavedTab();
    setPrevUserKey(userKey);
    if (loggedUser) {
      if (!(isSessionRestore && savedTab)) {
        setCurrentTab(getDefaultTabForRole(loggedUser.role));
      }
    } else {
      setCurrentTab('dashboard');
    }
  }

  useEffect(() => {
    if (!loggedUser) return;
    try {
      sessionStorage.setItem(TAB_STORAGE_KEY, currentTab);
    } catch {
      // Ignora erro de storage em modo privado restrito
    }
  }, [currentTab, loggedUser]);

  // Monitora o estado da rede (online/offline)
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Carrega a listagem global de alunos apenas para perfis autorizados pós-login
  useEffect(() => {
    if (loggedUser && (loggedUser.role === 'admin' || loggedUser.role === 'teacher')) {
      loadStudents();
    } else {
      clearStudents();
    }
  }, [loggedUser, loadStudents, clearStudents]);

  // Carrega avisos públicos da Landing Page
  useEffect(() => {
    async function fetchAnnouncements() {
      try {
        const data = await announcementService.getAnnouncements();
        if (data && data.length > 0) {
          setAnnouncements(data);
        }
      } catch (err) {
        console.error('Erro ao carregar comunicados:', err);
      }
    }
    fetchAnnouncements();
  }, []);

  // Solicita permissão para notificações do navegador
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Dispara notificação in-app/sistema operacional ao receber novos comunicados
  const prevAnnouncementsLength = useRef(announcements.length);
  useEffect(() => {
    if (
      announcements.length > prevAnnouncementsLength.current &&
      prevAnnouncementsLength.current > 0
    ) {
      const novoAviso = announcements[0];
      if (Notification.permission === 'granted') {
        new Notification('Novo Comunicado SFBJJ', {
          body: novoAviso.titulo || 'Há um novo comunicado importante no mural da academia.',
          icon: '/pwa-192x192.png'
        });
      }
    }
    prevAnnouncementsLength.current = announcements.length;
  }, [announcements]);

  // Garante que a aba exibida respeita as permissões da role atual
  const effectiveTab = (() => {
    if (!loggedUser) return currentTab;
    if (isTabAllowedForRole(currentTab, loggedUser.role)) {
      return currentTab;
    }
    return getDefaultTabForRole(loggedUser.role);
  })();

  const handleLogout = () => {
    try {
      sessionStorage.removeItem(TAB_STORAGE_KEY);
    } catch {
      // Ignora erro de storage
    }
    logout();
    setShowLogin(false);
  };

  // Se estiver restaurando a sessão inicial (Refresh Token), exibe a tela de carregamento suave
  if (isInitializing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-obsidian-950 gap-4 p-8 text-center">
        <div className="w-12 h-12 border-4 border-obsidian-800 border-t-amber-500 rounded-full animate-spin" />
        <span className="text-xs text-amber-500 font-bold uppercase tracking-widest animate-pulse">
          Restaurando Sessão SFBJJ...
        </span>
      </div>
    );
  }

  // Renderização baseada na aba ativa
  const renderContent = () => {
    switch (effectiveTab) {
      case 'landing':
        return (
          <LandingPage 
            announcements={announcements} 
            onAccessLogin={() => setCurrentTab(loggedUser?.role === 'admin' ? 'dashboard' : 'profile')} 
          />
        );
      case 'dashboard':
        return (
          <DashboardPage />
        );
      case 'students':
        return (
          <StudentsPage />
        );
      case 'batch-graduation':
        return (
          <BatchGraduationPage />
        );
      case 'teachers':
        return (
          <StaffPage />
        );
      case 'financial':
        return (
          <FinancialPage />
        );
      case 'graduation-system':
        return (
          <GraduationSystemPage />
        );
      case 'techniques':
        return (
          <TechniquesPage />
        );
      case 'contact':
        return (
          <ContactPage />
        );
      case 'schedule':
        return (
          <SchedulePage loggedUser={loggedUser} />
        );
      case 'profile':
        return (
          <StudentProfilePage 
            alunoId={loggedUser?.role === 'student' ? loggedUser.alunoId : undefined}
          />
        );
      case 'my-graduations':
        return (
          <StudentProfilePage 
            alunoId={loggedUser?.role === 'student' ? loggedUser.alunoId : undefined}
            initialSubTab="graduacoes"
            hideSidebarMenu={true}
          />
        );
      case 'my-attendance':
        return (
          <MyAttendancePage 
            alunoId={loggedUser?.role === 'student' ? loggedUser.alunoId : undefined}
          />
        );
      case 'my-journey':
        return (
          <MyJourneyPage 
            alunoId={loggedUser?.role === 'student' ? loggedUser.alunoId : undefined}
          />
        );
      case 'attendance-report':
        return (
          <AttendanceReportPage />
        );
      default:
        return (
          <div className="text-center py-20 text-slate-500 font-bold uppercase tracking-wider text-xs">
            Página em desenvolvimento.
          </div>
        );
    }
  };

  // Renderização quando o usuário está logado mas decide visualizar o Site Principal (Landing Page)
  if (loggedUser && effectiveTab === 'landing') {
    const returnTab = getDefaultTabForRole(loggedUser.role);
    return (
      <div className="min-h-screen flex flex-col bg-obsidian-950">
        {isOffline && (
          <OfflineBanner
            fixed
            message="Você está sem conexão. Algumas informações podem estar desatualizadas."
          />
        )}
        {/* Banner no topo informando sobre a sessão e facilitando o retorno ao portal */}
        <div className="bg-obsidian-900 border-b border-obsidian-800 text-slate-300 py-2 px-4 text-xs flex items-center justify-between fixed top-0 left-0 right-0 z-[60] backdrop-blur-md bg-obsidian-900/90 shadow-lg">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="text-[11px] font-medium hidden sm:inline">
              Sessão ativa: <strong className="text-white font-bold">{loggedUser.nome}</strong> ({getRoleLabel(loggedUser.role)})
            </span>
            <span className="text-[11px] font-bold text-white sm:hidden">
              {loggedUser.nome.split(' ')[0]}
            </span>
          </div>
          <button
            onClick={() => setCurrentTab(returnTab)}
            className="btn-gold text-[10px] font-black uppercase tracking-wider px-4 py-1 hover:scale-105 transition-all shadow-md"
          >
            Voltar ao Portal
          </button>
        </div>
        <div className="pt-8">
          <Suspense fallback={<PageFallback />}>
            <LandingPage
              announcements={announcements}
              onAccessLogin={() => setCurrentTab(returnTab)}
            />
          </Suspense>
        </div>
      </div>
    );
  }

  // Renderização de login se o usuário não estiver logado
  if (!loggedUser) {
    if (showLogin) {
      return (
        <div className="min-h-screen flex flex-col bg-obsidian-950">
          {isOffline && (
            <OfflineBanner message="Você está sem conexão. O login requer acesso à internet." />
          )}
          <div className="flex-1 flex flex-col justify-center">
            <Suspense fallback={<PageFallback />}>
              <LoginPage 
                onLoginSuccess={() => setShowLogin(false)}
                onBackToLanding={() => setShowLogin(false)} 
              />
            </Suspense>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen flex flex-col bg-obsidian-950">
        {isOffline && (
          <OfflineBanner
            fixed
            message="Você está sem conexão. Algumas informações podem estar desatualizadas."
          />
        )}
        <div className={isOffline ? 'pt-8' : ''}>
          <Suspense fallback={<PageFallback />}>
            <LandingPage announcements={announcements} onAccessLogin={() => setShowLogin(true)} />
          </Suspense>
        </div>
      </div>
    );
  }

  return (
    <MainLayout
      currentTab={effectiveTab}
      setCurrentTab={setCurrentTab}
      loggedUser={loggedUser}
      onLogout={handleLogout}
      isOffline={isOffline}
    >
      <Suspense fallback={<PageFallback />}>
        {renderContent()}
      </Suspense>
    </MainLayout>
  );
}

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <StudentsProvider>
          <AppContent />
        </StudentsProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
