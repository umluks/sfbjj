import React, { useState } from 'react';
import { Layers, Plus, Trash2, Edit2, X, Check } from 'lucide-react';
import type { Turma } from '@/domain/models/class';
import { ConfirmDialog, useToast } from '@/presentation/components/ui';

interface ClassManagerProps {
  turmas: Turma[];
  setTurmas: React.Dispatch<React.SetStateAction<Turma[]>>;
  onCreate: (turma: Omit<Turma, 'id'>) => Promise<Turma>;
  onUpdate: (id: number, turma: Partial<Turma>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const CATEGORIES = ['Adulto', 'Kids', 'Open Match'] as const;

export const ClassManager: React.FC<ClassManagerProps> = ({ 
  turmas, 
  onCreate, 
  onUpdate, 
  onDelete 
}) => {
  const toast = useToast();
  const [turmaToDeleteId, setTurmaToDeleteId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<Turma['categoria']>('Adulto');
  const [submitting, setSubmitting] = useState(false);

  const openModal = (t?: Turma) => {
    if (t) {
      setEditingId(t.id);
      setNome(t.nome);
      setCategoria(t.categoria);
    } else {
      setEditingId(null);
      setNome('');
      setCategoria('Adulto');
    }
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;

    setSubmitting(true);
    try {
      if (editingId) {
        await onUpdate(editingId, { nome, categoria });
      } else {
        await onCreate({ nome, categoria });
      }
      setShowModal(false);
    } catch (err) {
      console.error('Erro ao salvar turma:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: number) => {
    setTurmaToDeleteId(id);
  };

  const confirmDelete = async () => {
    if (turmaToDeleteId === null) return;
    try {
      await onDelete(turmaToDeleteId);
      toast.success('Turma removida.');
      setTurmaToDeleteId(null);
    } catch (err) {
      console.error('Erro ao deletar turma:', err);
      toast.error('Não foi possível remover a turma.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-100 tracking-tight">
            Gerenciar Turmas
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Cadastre e edite as turmas da academia diretamente no Supabase.
          </p>
        </div>
        <button
          onClick={() => openModal()}
          className="btn-gold flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Nova Turma
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {turmas.map(t => (
          <div key={t.id} className="card-premium p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-[#777777]/20 pb-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#111111] border border-[#777777]/30 flex items-center justify-center">
                    <Layers className="w-5 h-5 text-[#F5F5F5]" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#F5F5F5]">{t.nome}</h3>
                    <span className="text-xs text-[#777777] block font-black uppercase tracking-wider">{t.categoria}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#777777]/20 pt-3">
              <button onClick={() => openModal(t)} className="p-2 bg-[#111111] hover:bg-[#222222] text-[#F5F5F5] hover:text-[#D4AF37] border border-[#777777]/30 rounded-lg transition-colors">
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => handleDelete(t.id)} className="p-2 bg-[#222222] hover:bg-[#222222] text-[#F5F5F5] border border-[#F5F5F5]/35 rounded-lg transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
        {turmas.length === 0 && (
          <div className="col-span-full text-center py-12 text-[#777777]">
            Nenhuma turma cadastrada ainda.
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-[#181818] text-[#F5F5F5] border border-[#777777]/30 rounded-2xl w-full max-w-md shadow-2xl animate-scale-up overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#777777]/20 bg-[#111111]">
              <h2 className="text-md font-bold text-[#F5F5F5] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#D4AF37]" />
                {editingId ? 'Editar Turma' : 'Nova Turma'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-[#777777] hover:text-[#F5F5F5] p-1 transition-colors" disabled={submitting}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-[#F5F5F5]/80 font-bold uppercase tracking-wider">Nome da Turma</label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Adulto Terça e Quinta"
                  className="input-premium w-full"
                  required
                  disabled={submitting}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-[#F5F5F5]/80 font-bold uppercase tracking-wider">Categoria</label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as Turma['categoria'])}
                  className="input-premium w-full"
                  disabled={submitting}
                >
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="mt-4 pt-4 border-t border-obsidian-750 flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-obsidian px-4 py-2 text-xs" disabled={submitting}>Cancelar</button>
                <button type="submit" className="btn-gold px-4 py-2 text-xs flex items-center gap-2" disabled={submitting}>
                  <Check className="w-3.5 h-3.5" />
                  {submitting ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={turmaToDeleteId !== null}
        title="Remover turma?"
        description="Tem certeza que deseja remover esta turma? Aulas associadas podem ser afetadas."
        confirmLabel="Remover Turma"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setTurmaToDeleteId(null)}
      />
    </div>
  );
};
export default ClassManager;
