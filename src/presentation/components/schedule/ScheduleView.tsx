import React, { useState } from 'react';
import { Calendar, Clock, User, Info, Layers } from 'lucide-react';
import type { Aula, Turma } from '@/domain/models/class';
import type { Professor } from '@/domain/models/teacher';

interface ScheduleViewProps {
  schedule: Aula[];
  turmas: Turma[];
  professores: Professor[];
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({ schedule, turmas, professores }) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('Todos');

  const daysOfWeek = [
    { id: 1, name: 'Segunda-feira' },
    { id: 2, name: 'Terça-feira' },
    { id: 3, name: 'Quarta-feira' },
    { id: 4, name: 'Quinta-feira' },
    { id: 5, name: 'Sexta-feira' },
    { id: 6, name: 'Sábado' }
  ];

  const getCategoryStyles = (category: string) => {
    switch (category) {
      case 'Kids':
        return 'bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30';
      case 'Adulto':
        return 'bg-[#F5F5F5]/10 text-[#F5F5F5] border border-[#F5F5F5]/20';
      case 'Open Match':
        return 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
      default:
        return 'bg-[#777777]/15 text-[#777777] border border-[#777777]/30';
    }
  };

  const getClassesForDay = (dayId: number) => {
    return schedule.filter(c => {
      const matchesDay = Array.isArray(c.diasSemana) && c.diasSemana.includes(dayId);
      
      let classCategory = c.categoria;
      if (c.turmaId) {
        const turma = turmas.find(t => t.id === c.turmaId);
        if (turma) classCategory = turma.categoria;
      }
      
      const matchesCategory = categoryFilter === 'Todos' || classCategory === categoryFilter;
      return matchesDay && matchesCategory;
    }).sort((a, b) => a.hora.localeCompare(b.hora));
  };

  const resolveProfessorName = (aula: Aula) => {
    if (aula.professorId) {
      const prof = professores.find(p => p.id === aula.professorId);
      if (prof) return prof.nome;
    }
    return aula.professor || 'Não definido';
  };

  const resolveCategoria = (aula: Aula) => {
    if (aula.turmaId) {
      const turma = turmas.find(t => t.id === aula.turmaId);
      if (turma) return turma.categoria;
    }
    return aula.categoria;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#F5F5F5] tracking-tight">
            Grade de Horários
          </h1>
          <p className="text-[#777777] text-sm mt-1">
            Grade completa de treinos e turmas da Sagrada Família BJJ.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#181818] p-2 rounded-xl border border-[#777777]/30 self-start sm:self-auto">
          <Layers className="w-4 h-4 text-[#D4AF37] ml-1.5" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-transparent text-xs text-[#F5F5F5] font-semibold focus:outline-none pr-6 cursor-pointer"
          >
            <option value="Todos" className="bg-[#111111]">Todas as Categorias</option>
            <option value="Kids" className="bg-[#111111]">Kids</option>
            <option value="Adulto" className="bg-[#111111]">Adulto</option>
            <option value="Open Match" className="bg-[#111111]">Open Match</option>
          </select>
        </div>
      </div>

      <div className="bg-[#181818] border border-[#777777]/25 p-4 rounded-xl flex gap-3 text-[#777777] text-xs leading-relaxed max-w-2xl">
        <Info className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-[#F5F5F5] block mb-0.5">Observações da Grade:</span>
          Aulas de Kimono tradicional acontecem na maioria das turmas.
          As turmas de No-Gi exigem bermuda de Lycra/Boardshorts e Rashguard oficial.
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {daysOfWeek.map((day) => {
          const dayClasses = getClassesForDay(day.id);

          return (
            <div
              key={day.id}
              className="card-premium flex flex-col transition-all shadow-xl"
            >
              <div className="flex items-center gap-2 border-b border-[#777777]/20 pb-3 mb-4">
                <Calendar className="w-4 h-4 text-[#D4AF37]" />
                <span className="font-extrabold text-sm uppercase tracking-wider text-[#F5F5F5]">
                  {day.name}
                </span>
                <span className="text-[10px] text-[#777777] font-medium ml-auto">
                  {dayClasses.length} aula(s)
                </span>
              </div>

              <div className="flex-1 space-y-3.5">
                {dayClasses.length === 0 ? (
                  <div className="text-center py-8 text-[#777777] text-xs italic">
                    Sem aulas agendadas
                  </div>
                ) : (
                  dayClasses.map((c) => (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-xl bg-[#111111] border border-[#777777]/25 flex flex-col gap-2 hover:border-[#777777]/50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${getCategoryStyles(resolveCategoria(c))}`}>
                          {resolveCategoria(c)}
                        </span>

                        <span className="text-[10px] font-bold text-[#F5F5F5] flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3 text-[#777777]" />
                          {c.hora}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1 text-xs text-[#777777]">
                        <User className="w-3.5 h-3.5 text-[#777777]" />
                        <span>Prof: {resolveProfessorName(c)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default ScheduleView;
