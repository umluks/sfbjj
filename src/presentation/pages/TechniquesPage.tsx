import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '@/application/hooks/useAuth';
import { techniqueService } from '@/application/services/techniqueService';
import { studentService } from '@/application/services/studentService';
import { notificationService } from '@/application/services/notificationService';
import type { Technique } from '@/domain/models/technique';
import type { Aluno } from '@/domain/models/student';
import type { AppNotification } from '@/domain/models/notification';
import { useToast } from '@/presentation/components/ui/ToastProvider';
import { ConfirmDialog } from '@/presentation/components/ui/ConfirmDialog';
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Loader2,
  AlertCircle,
  Video,
  X,
  Check,
  Filter,
  Clock,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Bell,
  Send
} from 'lucide-react';

export const TechniquesPage: React.FC = () => {
  const { loggedUser } = useAuth();
  const toast = useToast();
  const [techToDeleteId, setTechToDeleteId] = useState<number | null>(null);
  const [techToApprove, setTechToApprove] = useState<Technique | null>(null);
  const [techniques, setTechniques] = useState<Technique[]>([]);
  const [studentInfo, setStudentInfo] = useState<Aluno | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados dos Filtros
  const [selectedClassificacao, setSelectedClassificacao] = useState<string>('Todas');
  const [selectedStatusTab, setSelectedStatusTab] = useState<'aprovado' | 'pendente' | 'minhas'>('aprovado');

  // Estados do Modal de Cadastro/Edição/Sugestão
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTechnique, setEditingTechnique] = useState<Technique | null>(null);
  const [formData, setFormData] = useState({
    titulo: '',
    descricao: '',
    categoria: 'Geral' as 'Kids' | 'Adulto' | 'Geral',
    classificacao: 'Outros' as 'Guarda' | 'Passagem' | 'Raspagem' | 'Finalização' | 'Queda' | 'Defesa' | 'Outros',
    video_url: ''
  });
  const [submitting, setSubmitting] = useState(false);

  // Estado do Modal de Rejeição (para Admins)
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [techniqueToReject, setTechniqueToReject] = useState<Technique | null>(null);
  const [rejectionFeedback, setRejectionFeedback] = useState('');
  const [validating, setValidating] = useState(false);

  const isEditor = loggedUser?.role === 'admin' || loggedUser?.role === 'teacher';

  const filterOptions = ['Todas', 'Guarda', 'Passagem', 'Raspagem', 'Finalização', 'Queda', 'Defesa', 'Outros'];

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // 1. Carrega todas as técnicas do banco
      const list = await techniqueService.getTechniques('todos');
      setTechniques(list);

      // 2. Se for aluno, carrega informações da turma e notificações
      if (loggedUser?.role === 'student' && loggedUser.alunoId) {
        const stud = await studentService.getStudentById(loggedUser.alunoId);
        setStudentInfo(stud);

        try {
          const notifs = await notificationService.getNotificationsByStudent(loggedUser.alunoId);
          setNotifications(notifs);
        } catch (notifErr) {
          console.warn('Erro ao carregar notificações do aluno:', notifErr);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao carregar dados da página.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [loggedUser]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  // Contadores para abas
  const pendingCount = useMemo(() => {
    return techniques.filter(t => t.status === 'pendente').length;
  }, [techniques]);

  const mySuggestionsCount = useMemo(() => {
    if (!loggedUser?.alunoId) return 0;
    return techniques.filter(t => t.aluno_id === loggedUser.alunoId).length;
  }, [techniques, loggedUser]);

  // Notificações não lidas do aluno
  const unreadNotifications = useMemo(() => {
    return notifications.filter(n => !n.lida);
  }, [notifications]);

  const handleMarkNotificationRead = async (id: number) => {
    if (!loggedUser?.alunoId) return;
    try {
      await notificationService.markAsRead(id, loggedUser.alunoId);
      setNotifications(prev => prev.map(n => (n.id === id ? { ...n, lida: true } : n)));
    } catch (err) {
      console.error('Erro ao marcar notificação como lida:', err);
    }
  };

  // Filtra as técnicas com base na aba, perfil do aluno e classificação selecionada
  const filteredTechniques = useMemo(() => {
    let list = techniques;

    // 1. Filtragem por Aba principal (Aprovadas, Pendentes ou Minhas Sugestões)
    if (selectedStatusTab === 'aprovado') {
      list = list.filter(t => t.status === 'aprovado' || !t.status);
      
      // Filtro por turma do aluno se não for editor
      if (!isEditor) {
        if (studentInfo) {
          const turma = studentInfo.turma; // 'Kids' | 'Adulto'
          list = list.filter(t => t.categoria === 'Geral' || t.categoria === turma);
        } else {
          list = list.filter(t => t.categoria === 'Geral');
        }
      }
    } else if (selectedStatusTab === 'pendente') {
      // Admins e professores visualizam todas as pendentes
      list = list.filter(t => t.status === 'pendente');
    } else if (selectedStatusTab === 'minhas') {
      // Aluno visualiza todas as suas sugestões (pendentes, aprovadas e rejeitadas)
      if (loggedUser?.alunoId) {
        list = list.filter(t => t.aluno_id === loggedUser.alunoId);
      } else {
        list = [];
      }
    }

    // 2. Filtro por tipo de posição selecionado (Guarda, Passagem, etc)
    if (selectedClassificacao !== 'Todas') {
      list = list.filter(t => t.classificacao === selectedClassificacao);
    }

    return list;
  }, [techniques, studentInfo, isEditor, selectedClassificacao, selectedStatusTab, loggedUser]);

  // Utilitário para embed de YouTube
  const getYoutubeEmbedUrl = (url?: string) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    if (match && match[2].length === 11) {
      return `https://www.youtube.com/embed/${match[2]}`;
    }
    return null;
  };

  const handleOpenCreateModal = () => {
    setEditingTechnique(null);
    setFormData({
      titulo: '',
      descricao: '',
      categoria: isEditor ? 'Geral' : (studentInfo?.turma || 'Adulto'),
      classificacao: 'Outros',
      video_url: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (tech: Technique) => {
    setEditingTechnique(tech);
    setFormData({
      titulo: tech.titulo,
      descricao: tech.descricao || '',
      categoria: tech.categoria,
      classificacao: tech.classificacao || 'Outros',
      video_url: tech.video_url || ''
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: number) => {
    setTechToDeleteId(id);
  };

  const confirmDeleteTechnique = async () => {
    if (techToDeleteId === null) return;
    try {
      setLoading(true);
      await techniqueService.deleteTechnique(techToDeleteId);
      setTechniques(prev => prev.filter(t => t.id !== techToDeleteId));
      toast.success('Técnica removida.');
      setTechToDeleteId(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível excluir a técnica.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.titulo.trim()) {
      toast.warning('Informe o título da posição antes de salvar.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingTechnique) {
        // Atualização
        const isStudentEdit = !isEditor && loggedUser?.role === 'student';
        const updatedPayload: Partial<Technique> = {
          ...formData,
          ...(isStudentEdit ? { status: 'pendente' as const } : {})
        };
        await techniqueService.updateTechnique(editingTechnique.id, updatedPayload);
        setTechniques(prev =>
          prev.map(t => (t.id === editingTechnique.id ? { ...t, ...updatedPayload } : t))
        );
        if (isStudentEdit) {
          toast.success('Posição atualizada e reenviada para análise da administração.');
        }
      } else {
        // Criação ou Sugestão
        const isStudentSubmit = !isEditor && loggedUser?.role === 'student';
        const payload: Omit<Technique, 'id' | 'created_at'> = {
          ...formData,
          status: isStudentSubmit ? 'pendente' : 'aprovado',
          aluno_id: isStudentSubmit ? loggedUser.alunoId : undefined,
          aluno_nome: isStudentSubmit ? (studentInfo?.nome || loggedUser.nome) : undefined
        };

        const newTech = await techniqueService.createTechnique(payload);
        setTechniques(prev => [newTech, ...prev]);

        if (isStudentSubmit) {
          toast.success('Sugestão enviada com sucesso! Ela passará pela validação de um professor.');
          setSelectedStatusTab('minhas');
        }
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível salvar a técnica.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Lógica de Validação pelo ADM (Aprovar / Rejeitar)
  const handleApproveTechnique = (tech: Technique) => {
    setTechToApprove(tech);
  };

  const confirmApproveTechnique = async () => {
    if (!techToApprove) return;
    try {
      setValidating(true);
      const updated = await techniqueService.validateTechnique(
        techToApprove.id,
        'aprovado',
        '',
        loggedUser?.nome || 'Administrador'
      );

      setTechniques(prev => prev.map(t => (t.id === techToApprove.id ? updated : t)));
      toast.success(`Posição "${techToApprove.titulo}" aprovada e publicada.`);
      setTechToApprove(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível aprovar a posição.';
      toast.error(msg);
    } finally {
      setValidating(false);
    }
  };

  const handleOpenRejectModal = (tech: Technique) => {
    setTechniqueToReject(tech);
    setRejectionFeedback('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!techniqueToReject) return;

    try {
      setValidating(true);
      const updated = await techniqueService.validateTechnique(
        techniqueToReject.id,
        'rejeitado',
        rejectionFeedback.trim(),
        loggedUser?.nome || 'Administrador'
      );

      setTechniques(prev => prev.map(t => (t.id === techniqueToReject.id ? updated : t)));
      setRejectModalOpen(false);
      setTechniqueToReject(null);
      toast.info('Sugestão devolvida com feedback ao aluno.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível rejeitar a posição.';
      toast.error(msg);
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl w-full max-w-full min-w-0 mx-auto p-3 sm:p-4 md:p-6 animate-fade-in text-left overflow-x-hidden">
      {/* Header Principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-obsidian-850 pb-5">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-100 uppercase tracking-widest flex items-center gap-3">
            <BookOpen className="w-6 h-6 text-zinc-400" />
            Biblioteca de Posições
          </h1>
          <p className="text-xs text-slate-450 font-medium mt-1.5">
            {isEditor
              ? 'Gerencie o acervo de posições da academia e valide as sugestões enviadas pelos alunos.'
              : `Acervo de posições e técnicas de treino recomendadas para a categoria ${studentInfo?.turma || 'Geral'}.`}
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-100 hover:bg-white text-obsidian-950 text-xs font-black uppercase tracking-wider rounded-none transition-all shrink-0 shadow-md"
        >
          {isEditor ? <Plus className="w-4 h-4" /> : <Send className="w-4 h-4 text-emerald-700" />}
          {isEditor ? 'Nova Posição' : 'Sugerir Posição'}
        </button>
      </div>

      {/* Banner de Notificação para Alunos */}
      {!isEditor && unreadNotifications.length > 0 && (
        <div className="space-y-2">
          {unreadNotifications.map(n => (
            <div
              key={n.id}
              className={`p-4 border rounded-none flex items-start justify-between gap-4 animate-scale-up ${
                n.tipo === 'posicao_aprovada'
                  ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                  : 'bg-[#222222] border-[#F5F5F5]/35 text-[#F5F5F5]'
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell className="w-5 h-5 shrink-0 mt-0.5 text-zinc-400" />
                <div className="space-y-1 text-xs">
                  <span className="font-black uppercase tracking-wider block text-slate-100">{n.titulo}</span>
                  <p className="leading-relaxed opacity-90">{n.mensagem}</p>
                </div>
              </div>
              <button
                onClick={() => handleMarkNotificationRead(n.id)}
                className="text-[10px] uppercase font-bold text-zinc-400 hover:text-white underline shrink-0"
              >
                Ciente
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Abas Principais (Publicadas vs Pendentes vs Minhas Sugestões) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-obsidian-850 pb-3">
        <button
          onClick={() => setSelectedStatusTab('aprovado')}
          className={`px-4 py-2 text-xs font-black uppercase tracking-wider transition-all border-b-2 ${
            selectedStatusTab === 'aprovado'
              ? 'border-zinc-200 text-slate-100 bg-obsidian-900/60'
              : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-obsidian-950'
          }`}
        >
          Posições Publicadas
        </button>

        {isEditor && (
          <button
            onClick={() => setSelectedStatusTab('pendente')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-black uppercase tracking-wider transition-all border-b-2 ${
              selectedStatusTab === 'pendente'
                ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-obsidian-950'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Pendentes de Validação
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 text-[9px] font-black bg-amber-500 text-obsidian-950 rounded-full">
                {pendingCount}
              </span>
            )}
          </button>
        )}

        {!isEditor && loggedUser?.role === 'student' && (
          <button
            onClick={() => setSelectedStatusTab('minhas')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-black uppercase tracking-wider transition-all border-b-2 ${
              selectedStatusTab === 'minhas'
                ? 'border-sky-400 text-sky-300 bg-sky-500/10'
                : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-obsidian-950'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            Minhas Sugestões
            {mySuggestionsCount > 0 && (
              <span className="px-1.5 py-0.5 text-[9px] font-black bg-sky-500 text-obsidian-950 rounded-full">
                {mySuggestionsCount}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Barra de Filtros de Classificação (Guarda, Passagem, etc) */}
      <div className="flex flex-col gap-3.5 bg-obsidian-950 p-4 border border-obsidian-850/80">
        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5" />
          Filtrar Tipo de Posição
        </span>
        <div className="flex flex-wrap gap-2">
          {filterOptions.map(opt => (
            <button
              key={opt}
              onClick={() => setSelectedClassificacao(opt)}
              className={`px-3 py-1.5 text-[9.5px] font-black uppercase tracking-wider border rounded-none transition-all ${
                selectedClassificacao === opt
                  ? 'bg-zinc-100 border-zinc-100 text-obsidian-950'
                  : 'bg-obsidian-900 border-obsidian-800 text-zinc-400 hover:text-slate-200 hover:border-obsidian-700'
              }`}
            >
              {opt === 'Todas' ? 'Todas as Posições' : opt === 'Passagem' ? 'Passagem de Guarda' : opt}
            </button>
          ))}
        </div>
      </div>

      {/* Alerta de erro */}
      {error && (
        <div className="flex items-start gap-3 p-4 bg-[#222222] border border-[#F5F5F5]/35 text-[#F5F5F5] rounded-none text-xs">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <div>
            <p className="font-bold">Ocorreu um erro</p>
            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading && techniques.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
          <span className="text-xs font-bold uppercase tracking-wider">Carregando biblioteca de posições...</span>
        </div>
      ) : filteredTechniques.length === 0 ? (
        <div className="card-premium p-12 text-center text-[#777777] text-xs italic">
          {selectedStatusTab === 'pendente'
            ? 'Nenhuma posição pendente de validação no momento.'
            : selectedStatusTab === 'minhas'
            ? 'Você ainda não enviou sugestões de posições.'
            : 'Nenhuma técnica cadastrada correspondente aos filtros selecionados.'}
        </div>
      ) : (
        /* Lista de Posições */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredTechniques.map(tech => {
            const embedUrl = getYoutubeEmbedUrl(tech.video_url);

            return (
              <div key={tech.id} className="card-premium flex flex-col justify-between overflow-hidden relative p-0">
                {/* Badges de Status de Validação */}
                {tech.status === 'pendente' && (
                  <div className="bg-[#D4AF37]/15 border-b border-[#D4AF37]/30 px-4 py-2 flex items-center justify-between text-[#D4AF37] text-[10px] font-black uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Pendente de Validação pelo ADM
                    </span>
                    {tech.aluno_nome && <span>Enviado por: {tech.aluno_nome}</span>}
                  </div>
                )}

                {tech.status === 'rejeitado' && (
                  <div className="bg-[#222222] border-b border-[#F5F5F5]/35 px-4 py-2 flex flex-col gap-1 text-[#F5F5F5] text-[10px]">
                    <div className="flex items-center justify-between font-black uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <XCircle className="w-3.5 h-3.5" />
                        Não Aprovada
                      </span>
                      {tech.validado_por && <span>Avaliado por: {tech.validado_por}</span>}
                    </div>
                    {tech.feedback_admin && (
                      <p className="normal-case text-[11px] text-[#F5F5F5] font-medium italic mt-0.5">
                        "{tech.feedback_admin}"
                      </p>
                    )}
                  </div>
                )}

                <div className="p-6 space-y-4">
                  {/* Topo do card: título + tags + ações */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-block text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          tech.categoria === 'Kids'
                            ? 'bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30'
                            : tech.categoria === 'Adulto'
                            ? 'bg-[#111111] text-[#F5F5F5] border border-[#777777]/30'
                            : 'bg-[#777777]/15 text-[#F5F5F5] border border-[#777777]/30'
                        }`}>
                          {tech.categoria}
                        </span>
                        <span className="inline-block text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#111111] text-[#777777] border border-[#777777]/25">
                          {tech.classificacao === 'Passagem' ? 'Passagem de Guarda' : tech.classificacao}
                        </span>
                      </div>
                      <h3 className="text-base font-black text-[#F5F5F5] uppercase tracking-wide">
                        {tech.titulo}
                      </h3>
                    </div>

                    {(isEditor || (loggedUser?.role === 'student' && loggedUser?.alunoId && tech.aluno_id === loggedUser.alunoId)) && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleOpenEditModal(tech)}
                          title="Editar posição"
                          className="p-1.5 rounded bg-[#111111] hover:bg-[#222222] border border-[#777777]/30 text-[#F5F5F5] hover:text-[#D4AF37] transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(tech.id)}
                          title="Excluir posição"
                          className="p-1.5 rounded bg-[#222222] hover:bg-[#222222] border border-[#F5F5F5]/35 text-[#F5F5F5] hover:text-[#F5F5F5] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Player de Vídeo ou Link */}
                  {tech.video_url && (
                    <div className="pt-2">
                      {embedUrl ? (
                        <div className="relative aspect-video w-full rounded border border-[#777777]/30 overflow-hidden bg-[#111111]">
                          <iframe
                            src={embedUrl}
                            title={`Vídeo demonstrativo: ${tech.titulo}`}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="absolute inset-0 w-full h-full border-0"
                          />
                        </div>
                      ) : (
                        <a
                          href={tech.video_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between p-3.5 bg-[#111111] hover:bg-[#222222] border border-[#777777]/30 rounded text-xs font-semibold text-[#F5F5F5] hover:text-[#D4AF37] transition-all group"
                        >
                          <span className="flex items-center gap-2">
                            <Video className="w-4 h-4 text-[#D4AF37]" />
                            Assistir demonstração da técnica
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 text-[#777777] group-hover:text-[#D4AF37]" />
                        </a>
                      )}
                    </div>
                  )}

                  {/* Ações de Validação pelo Administrador */}
                  {isEditor && tech.status === 'pendente' && (
                    <div className="pt-4 border-t border-[#777777]/20 flex items-center justify-end gap-3">
                      <button
                        onClick={() => handleOpenRejectModal(tech)}
                        disabled={validating}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#222222] hover:bg-[#222222] border border-[#F5F5F5]/35 text-[#F5F5F5] text-xs font-bold uppercase rounded-lg transition-all"
                      >
                        <XCircle className="w-4 h-4 text-[#F5F5F5]" />
                        Rejeitar Posição
                      </button>
                      <button
                        onClick={() => handleApproveTechnique(tech)}
                        disabled={validating}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase rounded-lg transition-all shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Aprovar & Publicar
                      </button>
                    </div>
                  )}
                </div>

                {tech.created_at && (
                  <div className="px-6 py-3 border-t border-[#777777]/20 bg-[#111111] flex items-center justify-between text-[10px] text-[#777777] font-mono">
                    <span>{tech.aluno_nome ? `Sugerido por ${tech.aluno_nome}` : 'Lançado em'}</span>
                    <span>{new Date(tech.created_at).toLocaleDateString('pt-BR')}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Cadastro / Edição / Sugestão */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="card-premium w-full max-w-lg overflow-hidden animate-scale-up text-left p-0">
            {/* Header Modal */}
            <div className="flex items-center justify-between p-5 border-b border-[#777777]/20 bg-[#111111]">
              <h2 className="text-sm font-black text-[#F5F5F5] uppercase tracking-widest flex items-center gap-2">
                <BookOpen className="w-4.5 h-4.5 text-[#D4AF37]" />
                {editingTechnique ? 'Editar Posição' : isEditor ? 'Cadastrar Posição' : 'Sugerir Nova Posição'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#777777] hover:text-[#F5F5F5] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!isEditor && !editingTechnique && (
              <div className="bg-[#D4AF37]/10 border-b border-[#D4AF37]/25 p-4 text-[#F5F5F5] text-xs flex items-start gap-2.5">
                <MessageSquare className="w-4 h-4 shrink-0 mt-0.5 text-[#D4AF37]" />
                <p className="leading-relaxed">
                  Sua sugestão de posição será enviada para validação da equipe de instrução. Após a análise, você receberá uma notificação sobre a publicação.
                </p>
              </div>
            )}

            {/* Form Modal */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#F5F5F5]/80 uppercase tracking-wider">
                  Título da Posição *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Passagem de Guarda Emborrachando"
                  className="input-premium w-full text-xs"
                  value={formData.titulo}
                  onChange={e => setFormData(prev => ({ ...prev, titulo: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#F5F5F5]/80 uppercase tracking-wider">
                    Categoria/Turma *
                  </label>
                  <select
                    className="input-premium w-full text-xs"
                    value={formData.categoria}
                    onChange={e =>
                      setFormData(prev => ({
                        ...prev,
                        categoria: e.target.value as 'Kids' | 'Adulto' | 'Geral'
                      }))
                    }
                  >
                    <option value="Geral">Geral (Todos)</option>
                    <option value="Kids">Kids (Infantil)</option>
                    <option value="Adulto">Adulto</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#F5F5F5]/80 uppercase tracking-wider">
                    Classificação da Posição *
                  </label>
                  <select
                    className="input-premium w-full text-xs"
                    value={formData.classificacao}
                    onChange={e =>
                      setFormData(prev => ({
                        ...prev,
                        classificacao: e.target.value as 'Guarda' | 'Passagem' | 'Raspagem' | 'Finalização' | 'Queda' | 'Defesa' | 'Outros'
                      }))
                    }
                  >
                    <option value="Guarda">Guarda</option>
                    <option value="Passagem">Passagem de Guarda</option>
                    <option value="Raspagem">Raspagem</option>
                    <option value="Finalização">Finalização</option>
                    <option value="Queda">Queda</option>
                    <option value="Defesa">Defesa</option>
                    <option value="Outros">Outros</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#F5F5F5]/80 uppercase tracking-wider">
                  URL do Vídeo (YouTube/Outro)
                </label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="input-premium w-full text-xs"
                  value={formData.video_url}
                  onChange={e => setFormData(prev => ({ ...prev, video_url: e.target.value }))}
                />
              </div>

              {/* Botões do Modal */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#777777]/20 mt-5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-obsidian px-4 py-2 text-xs font-bold uppercase"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gold flex items-center gap-2 px-5 py-2.5 text-xs font-black uppercase"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      {isEditor ? 'Confirmar' : 'Enviar Sugestão'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Rejeição de Posição (para ADM) */}
      {rejectModalOpen && techniqueToReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="card-premium w-full max-w-md overflow-hidden animate-scale-up text-left p-0">
            <div className="flex items-center justify-between p-5 border-b border-[#777777]/20 bg-[#111111]">
              <h2 className="text-sm font-black text-[#F5F5F5] uppercase tracking-widest flex items-center gap-2">
                <XCircle className="w-4.5 h-4.5" />
                Rejeitar Sugestão de Posição
              </h2>
              <button
                onClick={() => setRejectModalOpen(false)}
                className="text-[#777777] hover:text-[#F5F5F5] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="p-5 space-y-4">
              <div className="p-3 bg-[#111111] border border-[#777777]/25 rounded text-xs space-y-1">
                <span className="text-[10px] text-[#777777] uppercase font-black">Posição Avaliada:</span>
                <p className="font-bold text-[#F5F5F5]">{techniqueToReject.titulo}</p>
                {techniqueToReject.aluno_nome && (
                  <p className="text-[10px] text-[#777777]">Enviada por: {techniqueToReject.aluno_nome}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#F5F5F5]/80 uppercase tracking-wider">
                  Motivo da Não Aprovação (Feedback ao Aluno)
                </label>
                <textarea
                  rows={3}
                  placeholder="Ex: O vídeo enviado possui baixa resolução ou a técnica já foi cadastrada previamente."
                  className="input-premium w-full text-xs"
                  value={rejectionFeedback}
                  onChange={e => setRejectionFeedback(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#777777]/20">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="btn-obsidian px-4 py-2 text-xs font-bold uppercase"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={validating}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[#222222] hover:bg-[#2A2A2A] text-white text-xs font-black uppercase rounded-lg transition-all disabled:opacity-50"
                >
                  {validating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  Confirmar Rejeição
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={techToDeleteId !== null}
        title="Excluir técnica?"
        description="Esta posição será removida permanentemente do currículo."
        confirmLabel="Excluir Técnica"
        variant="danger"
        onConfirm={confirmDeleteTechnique}
        onCancel={() => setTechToDeleteId(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(techToApprove)}
        title="Aprovar e publicar posição?"
        description={techToApprove ? `A posição "${techToApprove.titulo}" ficará visível para toda a academia.` : ''}
        confirmLabel="Aprovar Posição"
        variant="primary"
        isLoading={validating}
        onConfirm={confirmApproveTechnique}
        onCancel={() => setTechToApprove(null)}
      />
    </div>
  );
};

export default TechniquesPage;
