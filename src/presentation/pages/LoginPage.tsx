import React, { useState } from 'react';
import { useAuth } from '@/application/hooks/useAuth';
import type { LoggedUser } from '@/domain/models/auth';
import logoSFBJJ from '@/assets/logo-sfbjj.png';
import { 
  Flame, 
  ArrowLeft, 
  User, 
  UserPlus,
  Lock, 
  Eye, 
  EyeOff, 
  Loader2, 
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { formatCPF } from '@/utils/formatters';
import { StudentRegisterModal } from '@/presentation/components/auth/StudentRegisterModal';
import { ForgotPasswordModal } from '@/presentation/components/auth/ForgotPasswordModal';

interface LoginPageProps {
  onLoginSuccess: (user: LoggedUser) => void;
  onBackToLanding: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onBackToLanding }) => {
  const { login } = useAuth();
  const [cpfInput, setCpfInput] = useState('');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleIdentifierChange = (value: string) => {
    const onlyNumbers = value.replace(/[.-]/g, '');
    const hasLettersOrAt = /[a-zA-Z@]/.test(value);

    if (hasLettersOrAt) {
      setCpfInput(value);
    } else if (/^\d+$/.test(onlyNumbers)) {
      setCpfInput(formatCPF(value));
    } else {
      setCpfInput(value);
    }
  };

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const user = await login(cpfInput, password);
      onLoginSuccess(user);
    } catch (err: unknown) {
      console.error('Login error:', err);
      const message = err instanceof Error ? err.message : 'Não foi possível entrar. Verifique seus dados e tente novamente.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#111111] px-4 py-12 relative overflow-hidden">
      {/* Backgrounds */}
      <div className="absolute top-[-25%] left-[-15%] w-[600px] h-[600px] rounded-full bg-[#D4AF37]/5 blur-[160px] pointer-events-none" />
      <div className="absolute bottom-[-25%] right-[-15%] w-[650px] h-[650px] rounded-full bg-[#777777]/5 blur-[160px] pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-md z-10">
        {/* Brand Logo & Title */}
        <button
          onClick={() => {
            onBackToLanding();
            window.scrollTo({ top: 0 });
          }}
          className="flex flex-col items-center mb-10 text-center w-full focus:outline-none group"
          type="button"
        >
          <div className="relative mb-4">
            <div className="absolute -inset-1.5 bg-gradient-to-r from-[#D4AF37]/25 to-[#D4AF37]/10 rounded-full blur opacity-45 group-hover:opacity-80 transition duration-500" />
            <div className="relative p-1.5 bg-[#111111] border border-[#D4AF37]/40 rounded-full flex items-center justify-center shadow-xl group-hover:scale-105 transition-transform duration-300">
              <img
                src={logoSFBJJ}
                alt="Sagrada Família BJJ Logo"
                className="w-20 h-20 rounded-full object-cover animate-float"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fb = e.currentTarget.parentElement?.querySelector('.fallback-icon');
                  if (fb) fb.classList.remove('hidden');
                }}
              />
              <Flame className="w-10 h-10 text-[#D4AF37] fallback-icon hidden" />
            </div>
          </div>
          <h1 className="text-xl font-black tracking-wider text-[#F5F5F5] uppercase leading-none group-hover:text-white transition-colors">
            Sagrada Família <span className="text-[#D4AF37] font-black">BJJ</span>
          </h1>
          <p className="text-[11px] text-ink-muted font-bold tracking-widest uppercase mt-2 group-hover:text-[#F5F5F5]/80 transition-colors">
            Portal de Alunos, Professores e Gestão
          </p>
        </button>

        {/* Card de Login (Dark Carbono Unificado #181818) */}
        <div className="bg-[#181818] text-[#F5F5F5] border border-[#949494]/25 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
          <h2 className="text-base font-bold text-[#F5F5F5] mb-6 text-center tracking-wide">
            Acesse sua conta
          </h2>

          {infoMsg && (
            <div className="mb-6 flex items-start gap-2.5 p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-emerald-400 text-xs animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {error && (
            <div className="mb-6 flex items-start gap-2.5 p-3.5 bg-red-500/10 border border-red-500/25 rounded-xl text-red-400 text-xs animate-shake">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* CPF / E-mail Input */}
            <div>
              <label htmlFor="identifier" className="block text-[11px] font-bold uppercase tracking-wider text-ink-secondary mb-2">
                CPF ou E-mail
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted group-focus-within:text-[#D4AF37] transition-colors">
                  <User className="w-4.5 h-4.5" />
                </div>
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="000.000.000-00 ou seu@email.com"
                  className="w-full bg-[#111111] border border-[#949494]/30 hover:border-[#949494]/60 focus:border-[#D4AF37] rounded-xl pl-11 pr-4 py-3.5 text-sm text-[#F5F5F5] placeholder:text-ink-muted focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/30 transition-all"
                  value={cpfInput}
                  onChange={(e) => handleIdentifierChange(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
              <p className="text-[11px] text-ink-muted mt-1.5 font-medium leading-relaxed">
                Alunos entram com CPF. Professores e administradores entram com e-mail.
              </p>
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="password" className="block text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                  Senha
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotPasswordModal(true)}
                  className="text-xs font-semibold text-ink-secondary hover:text-[#D4AF37] hover:underline transition-colors focus-ring rounded"
                  disabled={loading}
                >
                  Esqueci minha senha
                </button>
              </div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted group-focus-within:text-[#D4AF37] transition-colors">
                  <Lock className="w-4.5 h-4.5" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  className="w-full bg-[#111111] border border-[#949494]/30 hover:border-[#949494]/60 focus:border-[#D4AF37] rounded-xl pl-11 pr-11 py-3.5 text-sm text-[#F5F5F5] placeholder:text-ink-muted focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/30 transition-all"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-ink-muted hover:text-[#F5F5F5] focus-ring rounded-r-xl transition-colors"
                  disabled={loading}
                >
                  {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-[#D4AF37] hover:bg-[#C29B27] text-[#111111] font-bold py-3.5 px-4 rounded-xl text-sm transition-all duration-200 shadow-lg shadow-black/25 active:scale-[0.98] disabled:opacity-50 disabled:scale-100 focus-ring"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#111111]" />
                  <span>Entrando...</span>
                </>
              ) : (
                <span>Entrar</span>
              )}
            </button>
          </form>

          {/* Divider e Cadastro de Aluno */}
          <div className="mt-6 pt-5 border-t border-[#949494]/20 text-center">
            <p className="text-xs text-ink-secondary font-medium mb-3">
              Ainda não tem acesso ao portal?
            </p>
            <button
              type="button"
              onClick={() => setShowRegisterModal(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#111111] hover:bg-[#222222] border border-[#949494]/30 hover:border-[#F5F5F5]/40 text-[#F5F5F5] font-bold text-xs uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 shadow-md focus-ring"
              disabled={loading}
            >
              <UserPlus className="w-4 h-4 text-ink-muted" />
              <span>Solicitar Cadastro de Aluno</span>
            </button>
          </div>
        </div>

        {/* Back Button */}
        <button
          onClick={() => {
            onBackToLanding();
            window.scrollTo({ top: 0 });
          }}
          className="mt-6 flex items-center justify-center gap-2 text-xs font-bold text-ink-secondary hover:text-[#D4AF37] transition-colors w-full focus-ring rounded-lg py-1"
          disabled={loading}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Voltar para o site da academia</span>
        </button>
      </div>

      {/* Modal de Auto-Cadastro de Aluno */}
      <StudentRegisterModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onSuccess={(credentials) => {
          setShowRegisterModal(false);
          setCpfInput(credentials.identifier);
          setPassword('');
          setError(null);
          setInfoMsg('Cadastro realizado com sucesso! Sua conta foi enviada para validação e aguarda a aprovação de um professor ou administrador para ser ativada.');
        }}
      />

      {/* Modal de Esqueceu a Senha */}
      <ForgotPasswordModal
        isOpen={showForgotPasswordModal}
        onClose={() => setShowForgotPasswordModal(false)}
        onSuccess={(identifier) => {
          setShowForgotPasswordModal(false);
          setCpfInput(identifier);
          setPassword('');
          setError(null);
          setInfoMsg('Senha redefinida com sucesso! Agora você já pode entrar no sistema utilizando a sua nova senha.');
        }}
      />
    </div>
  );
};
export default LoginPage;
