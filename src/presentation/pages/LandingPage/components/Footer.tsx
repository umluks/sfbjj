import React from 'react';
import type { Aviso } from '@/domain/models/announcement';
import { PWAInstallSection } from '@/presentation/components/shared/PWAInstallSection';
import { InstagramIcon } from '@/presentation/components/shared/icons/InstagramIcon';
import { SOCIAL_LINKS } from '@/constants/social';

interface FooterProps {
  logoSFBJJ: string;
  logoLucas: string;
  announcements: Aviso[];
  setShowGraduationModal: (show: boolean) => void;
  onAccessLogin: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  logoSFBJJ,
  logoLucas,
  announcements,
  setShowGraduationModal,
  onAccessLogin
}) => {
  return (
    <footer className="bg-[#111111] border-t border-[#777777]/20">
      {/* Seção de Destaque da Instalação do PWA */}
      <PWAInstallSection />

      <div className="py-16 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
        {/* Descrição Institucional */}
        <div className="space-y-4">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-3 group text-left focus-ring rounded-lg p-1"
          >
            <img
              src={logoSFBJJ}
              alt="Distrito61 BJJ — Brazilian Jiu-Jitsu"
              className="h-12 w-auto object-contain group-hover:scale-[1.02] transition-transform duration-200"
              loading="lazy"
            />
          </button>
          <p className="text-xs text-[#B8B8B8] max-w-sm leading-relaxed font-medium">
            Distrito61 BJJ — Lucas dos Anjos Team. Academia focada em excelência técnica, disciplina marcial e formação de caráter dentro e fora do tatame.
          </p>
          <div className="pt-2">
            <a
              href={SOCIAL_LINKS.INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#181818] border border-[#777777]/30 hover:border-[#D4AF37] text-[#F5F5F5] hover:text-[#D4AF37] transition-all duration-200 text-xs font-bold uppercase tracking-wider group focus-ring"
            >
              <InstagramIcon className="w-4 h-4 text-[#D4AF37] group-hover:scale-110 transition-transform" />
              <span>{SOCIAL_LINKS.INSTAGRAM_HANDLE}</span>
            </a>
          </div>
        </div>

        {/* Links Rápidos */}
        <div>
          <h5 className="font-black text-xs text-[#F5F5F5] uppercase tracking-widest mb-5">
            Navegação
          </h5>
          <ul className="space-y-3 text-xs text-ink-secondary font-bold uppercase tracking-wider">
            {announcements && announcements.length > 0 && (
              <li>
                <a href="#avisos" className="hover:text-[#D4AF37] transition-colors">Avisos</a>
              </li>
            )}
            <li>
              <a href="#valores" className="hover:text-[#D4AF37] transition-colors">Nossos Pilares</a>
            </li>
            <li>
              <a href="#regras" className="hover:text-[#D4AF37] transition-colors">Regras do Tatame</a>
            </li>
            <li>
              <button
                onClick={() => setShowGraduationModal(true)}
                className="hover:text-[#D4AF37] transition-colors text-left uppercase font-bold"
              >
                Regras IBJJF
              </button>
            </li>
            <li>
              <a href="#horarios" className="hover:text-[#D4AF37] transition-colors">Horários</a>
            </li>
            <li>
              <a href="#instagram" className="hover:text-[#D4AF37] transition-colors">Instagram</a>
            </li>
            <li>
              <a href="#contato" className="hover:text-[#D4AF37] transition-colors">Contato</a>
            </li>
            <li>
              <button
                onClick={onAccessLogin}
                className="hover:text-[#D4AF37] transition-colors text-left font-bold"
              >
                Acessar Portal
              </button>
            </li>
          </ul>
        </div>

        {/* Assinatura / Desenvolvimento */}
        <div>
          <h5 className="font-black text-xs text-[#F5F5F5] uppercase tracking-widest mb-5">
            Plataforma
          </h5>
          <div className="flex items-start gap-3.5 bg-[#181818] border border-[#777777]/20 rounded-xl p-4">
            <img
              src={logoLucas}
              alt="Logo Lucas dos Anjos"
              className="w-10 h-10 rounded-lg border border-[#777777]/30 object-contain mt-0.5 bg-[#111111] p-0.5"
              loading="lazy"
              width={40}
              height={40}
            />
            <div className="space-y-2">
              <p className="text-xs text-[#B8B8B8] leading-relaxed font-medium">
                Plataforma exclusiva para membros e gestão interna da Distrito61 BJJ — Lucas dos Anjos Team.
              </p>
              <p className="text-[10px] text-[#777777] font-mono tracking-wider">
                VERSÃO {import.meta.env.VITE_APP_VERSION || '1.0.0'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Créditos no rodapé final */}
      <div className="max-w-7xl mx-auto border-t border-[#777777]/20 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] text-[#777777] tracking-wider font-bold uppercase">
        <span>
          © 2026 Distrito61 BJJ — Brazilian Jiu-Jitsu. Todos os direitos reservados.
        </span>
        <span className="tracking-widest">
          Brasília, DF • Lucas dos Anjos Team
        </span>
      </div>
      </div>
    </footer>
  );
};
export default Footer;
