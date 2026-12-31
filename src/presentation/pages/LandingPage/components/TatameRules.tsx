import React from 'react';
import { Shield, Clock, Heart, Activity } from 'lucide-react';

export const TatameRules: React.FC = () => {
  const rules = [
    {
      icon: <Shield className="w-5 h-5 text-[#F5F5F5] group-hover:text-[#D4AF37] transition-colors" />,
      title: 'Higiene e Uniforme',
      desc: 'Kimono e rashguard sempre limpos e secos. Mantenha as unhas cortadas e remova qualquer adorno metálico (anéis, brincos) antes de subir no tatame para a segurança de todos.'
    },
    {
      icon: <Clock className="w-5 h-5 text-[#F5F5F5] group-hover:text-[#D4AF37] transition-colors" />,
      title: 'Pontualidade',
      desc: 'Chegue pelo menos 10 minutos antes do início do treino. Caso se atrase, peça permissão ao professor na borda do tatame antes de entrar para a aula.'
    },
    {
      icon: <Heart className="w-5 h-5 text-[#F5F5F5] group-hover:text-[#D4AF37] transition-colors" />,
      title: 'Respeito e Irmandade',
      desc: 'Cumprimente o dojo ao entrar e sair. Apoie a evolução dos seus colegas mais novos e respeite a autoridade dos faixas mais graduadas e instrutores.'
    },
    {
      icon: <Activity className="w-5 h-5 text-[#F5F5F5] group-hover:text-[#D4AF37] transition-colors" />,
      title: 'Segurança e Controle',
      desc: 'Treine com intensidade controlada. O objetivo é a evolução mútua. Ao sentir qualquer desconforto ou encaixe de finalização, dê os tapinhas (bata) imediatamente.'
    }
  ];

  return (
    <section id="regras" className="py-24 px-4 max-w-7xl mx-auto scroll-mt-20 relative">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-center relative z-10">
        
        {/* Lado Esquerdo - Chamada institucional */}
        <div className="space-y-5">
          <div className="inline-block text-[9px] font-black uppercase tracking-widest text-[#777777] border border-[#777777]/30 px-3 py-1 bg-[#181818] rounded-full">
            Código de Conduta
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-[#F5F5F5] uppercase tracking-tight leading-tight">
            Etiqueta e Regras<br />
            <span className="text-[#D4AF37] font-black">
              Do Nosso Tatame
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-[#777777] leading-relaxed font-medium">
            O Jiu-Jitsu começa e termina no respeito mútuo. Nossas regras de conduta garantem um ambiente limpo, seguro e focado na evolução marcial, pessoal e espiritual de cada atleta.
          </p>
        </div>

        {/* Lado Direito - Grade de Regras */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {rules.map((rule, idx) => (
            <div
              key={idx}
              className="group card-premium p-6 space-y-4 transition-all duration-200"
            >
              <div className="w-10 h-10 rounded-lg bg-[#111111] flex items-center justify-center border border-[#777777]/30 group-hover:border-[#D4AF37]/50 group-hover:bg-[#D4AF37]/10 group-hover:scale-105 transition-all duration-200">
                {rule.icon}
              </div>
              <h3 className="font-black text-[#F5F5F5] text-xs uppercase tracking-wider">
                {rule.title}
              </h3>
              <p className="text-xs text-[#777777] leading-relaxed font-medium">
                {rule.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
export default TatameRules;
