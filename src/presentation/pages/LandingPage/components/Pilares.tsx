import React from 'react';
import { Flame, Award, Users, ShieldAlert } from 'lucide-react';

export const Pilares: React.FC = () => {
  const items = [
    {
      icon: <Flame className="w-5 h-5 text-[#F5F5F5] group-hover:text-[#D4AF37] transition-colors" />,
      title: 'Fé e Tradição',
      desc: 'Nossos treinos integram força mental, resiliência espiritual e disciplina física, honrando as origens e a filosofia tradicional do Jiu-Jitsu.'
    },
    {
      icon: <Award className="w-5 h-5 text-[#F5F5F5] group-hover:text-[#D4AF37] transition-colors" />,
      title: 'Excelência Técnica',
      desc: 'Instrução de alta qualidade com foco nos detalhes de defesa pessoal, jiu-jitsu esportivo e refino técnico contínuo para todos os níveis.'
    },
    {
      icon: <Users className="w-5 h-5 text-[#F5F5F5] group-hover:text-[#D4AF37] transition-colors" />,
      title: 'Ambiente Familiar',
      desc: 'Acolhemos homens, mulheres e crianças em uma comunidade focada no respeito mútuo, apoio coletivo e amizade duradoura.'
    },
    {
      icon: <ShieldAlert className="w-5 h-5 text-[#F5F5F5] group-hover:text-[#D4AF37] transition-colors" />,
      title: 'Segurança Total',
      desc: 'Metodologia de ensino que prioriza a integridade física dos alunos através de treinos supervisionados e regras de conduta rígidas.'
    }
  ];

  return (
    <section id="valores" className="py-24 px-4 max-w-7xl mx-auto scroll-mt-20 relative">
      <div className="space-y-16 relative z-10">
        
        {/* Cabeçalho */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-block text-[9px] font-black uppercase tracking-widest text-[#777777] border border-[#777777]/30 px-3 py-1 bg-[#181818] rounded-full">
            Nossos Valores
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-[#F5F5F5] uppercase tracking-wider">
            Os Pilares da Distrito61 BJJ
          </h2>
          <p className="text-xs text-[#777777]">
            Muito mais do que técnicas de luta, formamos cidadãos exemplares fundamentados no caráter, disciplina e respeito.
          </p>
        </div>

        {/* Grade de 4 Colunas (Dark Carbono #181818) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((pilar, idx) => (
            <div
              key={idx}
              className="group p-6 bg-[#181818] text-[#F5F5F5] rounded-xl border border-[#777777]/20 hover:border-[#777777]/45 transition-all duration-200 flex flex-col items-center text-center justify-between gap-4 shadow-xl"
            >
              <div className="w-12 h-12 rounded-full bg-[#111111] border border-[#777777]/30 flex items-center justify-center shadow-inner group-hover:border-[#D4AF37]/50 group-hover:bg-[#D4AF37]/10 group-hover:scale-105 transition-all duration-200">
                {pilar.icon}
              </div>
              <h3 className="font-black text-[#F5F5F5] text-xs uppercase tracking-wider">
                {pilar.title}
              </h3>
              <p className="text-xs text-[#777777] leading-relaxed font-medium">
                {pilar.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
export default Pilares;
