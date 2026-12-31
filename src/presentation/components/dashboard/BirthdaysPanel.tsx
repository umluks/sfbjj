import React from 'react';
import { Cake, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import type { Aluno } from '@/domain/models/student';
import { whatsappService } from '@/application/services/whatsappService';
import { useToast } from '@/presentation/components/ui/ToastProvider';

interface BirthdaysPanelProps {
  monthName: string;
  monthIndex: number;
  isCurrentMonth: boolean;
  currentDay: number;
  birthdays: Aluno[];
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

const getDay = (dateStr?: string): number => {
  if (!dateStr) return 0;
  const parts = dateStr.split('-');
  return parts.length === 3 ? parseInt(parts[2], 10) : 0;
};

export const BirthdaysPanel: React.FC<BirthdaysPanelProps> = ({
  monthName,
  isCurrentMonth,
  currentDay,
  birthdays,
  onPrevMonth,
  onNextMonth,
}) => {
  const toast = useToast();

  const sorted = [...birthdays].sort((a, b) => getDay(a.dataNascimento) - getDay(b.dataNascimento));

  const handleCongratulate = async (student: Aluno) => {
    try {
      const res = await whatsappService.sendBirthdayGreeting(student);
      if (res.success) {
        toast.success(`Felicitação enviada via WhatsApp para ${student.nome}.`);
      } else if (res.manualUrl) {
        window.open(res.manualUrl, '_blank', 'noopener,noreferrer');
        toast.info(`Abrindo WhatsApp Web para felicitar ${student.nome}.`);
      } else {
        toast.warning(res.message || 'Não foi possível enviar a felicitação.');
      }
    } catch {
      toast.error('Erro ao tentar enviar felicitação via WhatsApp.');
    }
  };

  return (
    <section className="card-premium space-y-4">
      <div className="flex flex-nowrap items-center justify-between gap-2 pb-3 border-b border-[#777777]/20">
        <div className="flex items-center gap-2 min-w-0">
          <Cake className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5F5F5] truncate">
            Aniversariantes
          </h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Mês anterior"
            className="inline-flex items-center justify-center shrink-0 p-1.5 rounded-lg bg-[#111111] border border-[#777777]/30 text-[#B8B8B8] hover:text-[#F5F5F5] focus-ring"
          >
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
          </button>
          <span className="px-1 text-xs font-bold text-[#F5F5F5] min-w-[64px] text-center whitespace-nowrap">
            {monthName}
          </span>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Próximo mês"
            className="inline-flex items-center justify-center shrink-0 p-1.5 rounded-lg bg-[#111111] border border-[#777777]/30 text-[#B8B8B8] hover:text-[#F5F5F5] focus-ring"
          >
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="text-xs text-[#B8B8B8] py-4 text-center">
          Nenhum aniversariante em {monthName}.
        </p>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {sorted.map((student) => {
            const day = getDay(student.dataNascimento);
            const isToday = isCurrentMonth && day === currentDay;
            return (
              <div
                key={student.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  isToday
                    ? 'bg-[#D4AF37]/10 border-[#D4AF37]/50'
                    : 'bg-[#111111] border-[#777777]/20'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-extrabold text-[#D4AF37]">
                      Dia {String(day).padStart(2, '0')}
                    </span>
                    {isToday && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#D4AF37] text-[#111111]">
                        Hoje
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-[#F5F5F5] line-clamp-2 leading-snug mt-0.5" title={student.nome}>
                    {student.nome}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCongratulate(student)}
                  aria-label={`Enviar parabéns via WhatsApp para ${student.nome}`}
                  className="p-2 rounded-lg bg-[#181818] hover:bg-[#222222] border border-[#777777]/30 hover:border-[#D4AF37] text-[#D4AF37] transition-colors focus-ring shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default BirthdaysPanel;
