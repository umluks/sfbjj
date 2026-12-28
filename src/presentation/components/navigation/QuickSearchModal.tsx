import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ArrowRight, User, X } from 'lucide-react';
import type { NavItemConfig } from '@/presentation/navigation/navConfig';
import type { Aluno } from '@/domain/models/student';

interface QuickSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: NavItemConfig[];
  students?: Aluno[];
  onSelectTab: (tabId: string) => void;
  onSelectStudent?: (student: Aluno) => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  isOpen,
  onClose,
  navItems,
  students = [],
  onSelectTab,
  onSelectStudent,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return navItems.slice(0, 6);
    return navItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.shortLabel.toLowerCase().includes(q)
    );
  }, [navItems, query]);

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !onSelectStudent) return [];
    return students
      .filter(
        (s) =>
          s.nome.toLowerCase().includes(q) ||
          (s.cpf && s.cpf.includes(q))
      )
      .slice(0, 5);
  }, [students, query, onSelectStudent]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Busca rápida de módulos e alunos"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-lg bg-[#181818] border border-[#777777]/35 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#777777]/20">
          <Search className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar módulo ou aluno (nome/CPF)..."
            className="flex-1 bg-transparent text-sm text-[#F5F5F5] placeholder:text-[#777777] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar busca rápida"
            className="p-1 rounded-lg text-[#B8B8B8] hover:text-[#F5F5F5] hover:bg-[#222222] focus-ring"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {filteredStudents.length > 0 && (
            <div className="space-y-1">
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#B8B8B8]">
                Alunos
              </p>
              {filteredStudents.map((student) => (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => {
                    onSelectStudent?.(student);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-[#222222] text-left transition-colors focus-ring"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <User className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#F5F5F5] truncate">{student.nome}</p>
                      <p className="text-[11px] text-[#B8B8B8]">
                        Faixa {student.faixa} • {student.turma}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#777777] shrink-0" />
                </button>
              ))}
            </div>
          )}

          {filteredModules.length > 0 && (
            <div className="space-y-1">
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#B8B8B8]">
                Módulos
              </p>
              {filteredModules.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-[#222222] text-left transition-colors focus-ring"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-[#D4AF37] shrink-0" />
                      <span className="text-xs font-semibold text-[#F5F5F5] truncate">
                        {item.label}
                      </span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#777777] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}

          {filteredModules.length === 0 && filteredStudents.length === 0 && (
            <p className="py-8 text-center text-xs text-[#B8B8B8]">
              Nenhum módulo ou aluno encontrado para "{query}".
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuickSearchModal;
