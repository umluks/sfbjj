import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { AuthProvider, useAuthContext } from '@/application/contexts/AuthContext';
import { StudentsProvider, useStudents } from '@/application/contexts/StudentsContext';
import { MainLayout } from '@/presentation/layouts/MainLayout';
import { ToastProvider } from '@/presentation/components/ui/ToastProvider';
import { OfflineBanner } from '@/presentation/components/ui/OfflineBanner';
import {
  getDefaultTabForRole,
  isTabAllowedForRole,
} from '@/presentation/navigation/navConfig';
import { useHashRouter } from '@/presentation/navigation/useHashRouter';

// Componente de fallback durante o carregamento de cada chunk
const PageFallback = () => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8 text-center">
    <div className="w-10 h-10 border-4 border-[#777777]/25 border-t-[#D4AF37] rounded-full animate-spin" />
    <span className="text-xs text-[#777777] font-bold uppercase tracking-widest animate-pulse">
      Carregando Distrito61 BJJ...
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
const MaintenancePage = lazy(() => import('@/presentation/pages/MaintenancePage'));

import type { Aviso } from '@/domain/models/announcement';
import { announcementService } from '@/application/services/announcementService';
import { DEFAULT_SYSTEM_CONFIG, type SystemConfig } from '@/domain/models/systemConfig';
import { systemConfigService } from '@/application/services/systemConfigService';

function AppContent() {
  const { loggedUser, logout, isInitializing } = useAuthContext();
  const [showLogin, setShowLogin] = useState(() => {
    try {
      return window.location.hash.replace(/^#\/?/, '').trim() === 'login';
    } catch {
      return false;
    }
  });
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(DEFAULT_SYSTEM_CONFIG);
  const { currentTab, setCurrentTab, TAB_STORAGE_KEY } = useHashRouter('dashboard');
  const [prevUserKey, setPrevUserKey] = useState<string>('anon');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [announcements, setAnnouncements] = useState<Aviso[]>([]);
  const { loadStudents, clearStudents } = useStudents();

  // Ajusta a aba inicial quando a sessão de usuário muda (preserva aba salva após F5 ou hash URL)
  const userKey = loggedUser
    ? `${loggedUser.role}:${loggedUser.adminId ?? loggedUser.professorId ?? loggedUser.alunoId ?? loggedUser.nome}`
    : 'anon';

  if (userKey !== prevUserKey) {
    const isSessionRestore = prevUserKey === 'anon' && loggedUser !== null;
    let savedTab: string | null;
    try {
      savedTab = window.location.hash.replace(/^#\/?/, '').trim() || sessionStorage.getItem(TAB_STORAGE_KEY);
    } catch {
      savedTab = null;
    }
    setPrevUserKey(userKey);
    if (loggedUser) {
      if (!(isSessionRestore && savedTab)) {
        setCurrentTab(getDefaultTabForRole(loggedUser.role));
      }
    } else {
      setCurrentTab('dashboard');
    }
  }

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

  // Carrega estado global de manutenção (inicialização e foco da janela)
  useEffect(() => {
    let isMounted = true;
    const loadSystemConfig = async () => {
      const config = await systemConfigService.getConfig();
      if (isMounted) {
        setSystemConfig(config);
      }
    };

    loadSystemConfig();
    window.addEventListener('focus', loadSystemConfig);

    return () => {
      isMounted = false;
      window.removeEventListener('focus', loadSystemConfig);
    };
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
        new Notification('Novo Comunicado — Distrito61 BJJ', {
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
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#111111] gap-4 p-8 text-center">
        <div className="w-12 h-12 border-4 border-[#777777]/25 border-t-[#D4AF37] rounded-full animate-spin" />
        <span className="text-xs text-[#D4AF37] font-bold uppercase tracking-widest animate-pulse">
          Restaurando Sessão Distrito61 BJJ...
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
          <DashboardPage
            onNavigate={setCurrentTab}
            systemConfig={systemConfig}
            onSystemConfigChange={setSystemConfig}
          />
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
    if (systemConfig.emManutencao && loggedUser.role !== 'admin') {
      return (
        <Suspense fallback={<PageFallback />}>
          <MaintenancePage
            message={systemConfig.mensagemManutencao}
            isAuthenticatedUser
            userName={loggedUser.nome}
            onLogout={handleLogout}
          />
        </Suspense>
      );
    }

    const returnTab = getDefaultTabForRole(loggedUser.role);
    return (
      <div className="min-h-screen flex flex-col bg-obsidian-950">
        {isOffline && (
          <OfflineBanner
            fixed
            message="Você está sem conexão. Algumas informações podem estar desatualizadas."
          />
        )}
        <Suspense fallback={<PageFallback />}>
          <LandingPage
            announcements={announcements}
            onAccessLogin={() => setCurrentTab(returnTab)}
          />
        </Suspense>
      </div>
    );
  }

  // Renderização de login / site público se o usuário não estiver logado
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

    if (systemConfig.emManutencao) {
      return (
        <Suspense fallback={<PageFallback />}>
          <MaintenancePage
            message={systemConfig.mensagemManutencao}
            onAccessAdminLogin={() => setShowLogin(true)}
          />
        </Suspense>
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

  if (systemConfig.emManutencao && loggedUser.role !== 'admin') {
    return (
      <Suspense fallback={<PageFallback />}>
        <MaintenancePage
          message={systemConfig.mensagemManutencao}
          isAuthenticatedUser
          userName={loggedUser.nome}
          onLogout={handleLogout}
        />
      </Suspense>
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
      {systemConfig.emManutencao && loggedUser.role === 'admin' && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs font-semibold flex items-center justify-between gap-3">
          <span>
            Modo manutenção ativo — visitantes, alunos e professores estão vendo a tela de manutenção.
          </span>
          <button
            type="button"
            onClick={() => setCurrentTab('dashboard')}
            className="underline font-bold text-amber-300 hover:text-amber-100 shrink-0"
          >
            Gerenciar
          </button>
        </div>
      )}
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
