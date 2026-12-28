import React from 'react';
import { Megaphone } from 'lucide-react';
import type { Aviso } from '@/domain/models/announcement';

interface AnnouncementsProps {
  announcements: Aviso[];
}

export const Announcements: React.FC<AnnouncementsProps> = ({ announcements }) => {
  if (!announcements || announcements.length === 0) return null;

  return (
    <section id="avisos" className="py-24 px-4 bg-[#111111] border-t border-b border-[#777777]/20 scroll-mt-20 relative">
      {/* Background glow sutil */}
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[350px] h-[350px] rounded-full bg-[#D4AF37]/5 blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-12 relative z-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#181818] border border-[#D4AF37]/40 flex items-center justify-center mx-auto shadow-lg">
            <Megaphone className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-[#F5F5F5] uppercase tracking-wider">
            Mural de Comunicados
          </h2>
          <p className="text-xs text-[#777777] max-w-md mx-auto">
            Acompanhe os avisos oficiais, eventos futuros e informativos importantes do nosso tatame.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {announcements.slice(0, 6).map((ann) => {
            const isPinned = ann.fixado;
            return (
              <div
                key={ann.id}
                className={`group relative overflow-hidden p-6 rounded-xl border transition-all duration-200 bg-[#181818] text-[#F5F5F5] shadow-xl ${
                  isPinned
                    ? 'border-[#D4AF37]/50 hover:border-[#D4AF37]'
                    : 'border-[#777777]/20 hover:border-[#777777]/45'
                }`}
              >
                {isPinned && (
                  <div className="absolute top-0 right-0 px-3 py-1 bg-[#D4AF37] text-[#111111] text-[8px] font-black uppercase tracking-widest rounded-bl-lg">
                    Fixado
                  </div>
                )}

                <span className="text-[9px] font-mono text-[#777777] block mb-3 uppercase tracking-wider font-semibold">
                  {ann.data}
                </span>
                
                <h3 className="text-sm font-black text-[#F5F5F5] uppercase tracking-wide mb-3 leading-snug">
                  {ann.titulo}
                </h3>
                
                <p className="text-xs text-[#777777] leading-relaxed whitespace-pre-wrap font-medium">
                  {ann.conteudo}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
export default Announcements;
