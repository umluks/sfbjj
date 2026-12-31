import React from 'react';
import { LogOut, ShieldCheck, Wrench } from 'lucide-react';
import { BrandLogo } from '@/presentation/components/shared/BrandLogo';
import { Button } from '@/presentation/components/ui';
import { DEFAULT_MAINTENANCE_MESSAGE } from '@/domain/models/systemConfig';

interface MaintenancePageProps {
  message?: string;
  isAuthenticatedUser?: boolean;
  userName?: string;
  onAccessAdminLogin?: () => void;
  onLogout?: () => void;
}

export const MaintenancePage: React.FC<MaintenancePageProps> = ({
  message,
  isAuthenticatedUser = false,
  userName,
  onAccessAdminLogin,
  onLogout,
}) => {
  const displayMessage = message?.trim() || DEFAULT_MAINTENANCE_MESSAGE;

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F5F5] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl bg-[#181818] border border-[#777777]/25 p-8 sm:p-10 text-center space-y-6 shadow-2xl">
        <div className="flex justify-center">
          <BrandLogo variant="dark" className="h-14 w-auto" />
        </div>

        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37]">
          <Wrench className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-[#D4AF37]">
            Aviso de Manutenção
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F5F5]">
            Sistema em Manutenção
          </h1>
          <p className="text-sm sm:text-base text-[#B8B8B8] leading-relaxed pt-1">
            {displayMessage}
          </p>
        </div>

        {isAuthenticatedUser ? (
          <div className="pt-2 space-y-3 border-t border-[#777777]/20">
            <p className="text-xs text-[#B8B8B8]">
              {userName ? `Olá, ${userName}. ` : ''}
              O acesso para alunos e professores está temporariamente suspenso durante a manutenção.
            </p>
            {onLogout && (
              <Button variant="secondary" size="sm" onClick={onLogout}>
                <LogOut className="w-4 h-4 mr-1.5" />
                Sair da Conta
              </Button>
            )}
          </div>
        ) : (
          onAccessAdminLogin && (
            <div className="pt-3 border-t border-[#777777]/20 flex justify-center">
              <button
                type="button"
                onClick={onAccessAdminLogin}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#888888] hover:text-[#D4AF37] transition-colors focus-ring rounded-md px-2 py-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Acesso Administrativo
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default MaintenancePage;
