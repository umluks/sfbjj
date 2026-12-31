import React, { useState, useMemo } from 'react';
import { Calendar, Clock, User, SlidersHorizontal } from 'lucide-react';

interface ClassItem {
  hora: string;
  categoria: string;
  dias: string;
  professor: string;
}

interface TrainingScheduleProps {
  schedule: ClassItem[];
}

const getTurno = (horaStr: string): 'Manhã' | 'Tarde' | 'Noite' => {
  const horaNum = parseInt(horaStr.split(':')[0], 10);
  if (isNaN(horaNum)) return 'Manhã';
  if (horaNum < 12) return 'Manhã';
  if (horaNum < 18) return 'Tarde';
  return 'Noite';
};

export const TrainingSchedule: React.FC<TrainingScheduleProps> = ({ schedule }) => {
  const [selectedTurno, setSelectedTurno] = useState<string>('Todos');
  const [selectedCategoria, setSelectedCategoria] = useState<string>('Todos');

  // Extrair categorias exclusivas presentes na grade
  const categoriasDisponiveis = useMemo(() => {
    const cats = new Set<string>();
    schedule.forEach(item => {
      if (item.categoria) {
        cats.add(item.categoria);
      }
    });
    return ['Todos', ...Array.from(cats)];
  }, [schedule]);

  // Filtragem dos horários
  const filteredSchedule = useMemo(() => {
    return schedule.filter(item => {
      const matchTurno = selectedTurno === 'Todos' || getTurno(item.hora) === selectedTurno;
      const matchCategoria = selectedCategoria === 'Todos' || item.categoria === selectedCategoria;
      return matchTurno && matchCategoria;
    });
  }, [schedule, selectedTurno, selectedCategoria]);

  return (
    <section id="horarios" className="py-24 px-4 bg-[#111111] border-t border-b border-[#777777]/20 scroll-mt-20 relative">
      {/* Glow de fundo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#D4AF37]/5 blur-[130px] pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-12 relative z-10">
        
        {/* Cabeçalho de Seção */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-block text-[9px] font-black uppercase tracking-widest text-[#D4AF37] border border-[#D4AF37]/30 px-3 py-1 bg-[#181818] rounded-full">
            Cronograma Semanal
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-[#F5F5F5] uppercase tracking-wider">
            Grade de Treinos
          </h2>
          <p className="text-xs text-[#777777]">
            Filtre por turno ou modalidade para planejar a sua rotina de treinos de forma rápida e prática.
          </p>
        </div>

        {/* Filtros de Horários */}
        <div className="bg-[#181818] border border-[#777777]/25 rounded-xl p-6 flex flex-col md:flex-row gap-6 items-center justify-between shadow-lg">
          <div className="flex items-center gap-2.5 text-xs font-black uppercase tracking-wider text-[#F5F5F5]">
            <SlidersHorizontal className="w-4 h-4 text-[#D4AF37]" />
            Filtros Disponíveis:
          </div>

          <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
            {/* Filtro de Categoria */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-[10px] uppercase font-bold text-[#777777] tracking-wider">Modalidade:</span>
              <select
                value={selectedCategoria}
                onChange={(e) => setSelectedCategoria(e.target.value)}
                className="bg-[#111111] border border-[#777777]/40 text-xs px-3 py-2 text-[#F5F5F5] outline-none focus:border-[#D4AF37] transition-colors w-full sm:w-auto rounded-lg"
              >
                {categoriasDisponiveis.map((cat, idx) => (
                  <option key={idx} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Filtro de Turno */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-[10px] uppercase font-bold text-[#777777] tracking-wider">Turno:</span>
              <div className="flex border border-[#777777]/30 p-0.5 bg-[#111111] w-full sm:w-auto">
                {['Todos', 'Manhã', 'Tarde', 'Noite'].map((turno) => (
                  <button
                    key={turno}
                    onClick={() => setSelectedTurno(turno)}
                    className={`text-[9px] font-black uppercase tracking-wider px-3 py-1.5 transition-all ${
                      selectedTurno === turno
                        ? 'bg-[#D4AF37] text-[#111111]'
                        : 'text-[#777777] hover:text-[#F5F5F5]'
                    }`}
                  >
                    {turno}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Grade de Cards de Horários */}
        {filteredSchedule.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-[#777777]/30">
            <p className="text-xs text-[#777777] uppercase tracking-widest font-black">Nenhum treino encontrado para estes filtros.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSchedule.map((aula, idx) => (
              <div
                key={idx}
                className="group card-premium p-6 flex flex-col justify-between gap-5 transition-all duration-200"
              >
                {/* Linha superior */}
                <div className="flex items-center justify-between border-b border-[#777777]/20 pb-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#F5F5F5] bg-[#111111] border border-[#777777]/30 px-3 py-1 rounded">
                    {aula.categoria}
                  </span>
                  
                  {/* Badge de Horário */}
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span className="text-xs font-mono font-bold text-[#F5F5F5]">{aula.hora}</span>
                  </div>
                </div>

                {/* Detalhes do Treino */}
                <div className="space-y-3 text-xs text-[#777777] font-medium">
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-[#777777]" />
                    <span className="tracking-wide text-[#F5F5F5] font-semibold">{aula.dias}</span>
                  </div>
                  
                  {aula.professor && (
                    <div className="flex items-center gap-2.5 pt-1">
                      <User className="w-4 h-4 text-[#777777]" />
                      <span className="tracking-wide">Prof. {aula.professor}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
export default TrainingSchedule;
