import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink, Mail, MessageCircle, Pin } from 'lucide-react';
import type { Aviso } from '@/domain/models/announcement';
import type { Aluno } from '@/domain/models/student';
import { Modal } from '@/presentation/components/ui';
import { emailService } from '@/application/services/emailService';
import { whatsappService } from '@/application/services/whatsappService';
import { DEFAULT_PIX_KEY } from '@/utils/pix';

interface NoticeComposerModalProps {
  isOpen: boolean;
  editingNotice: Aviso | null;
  students: Aluno[];
  senderName?: string;
  onClose: () => void;
  onSaveNotice: (payload: { titulo: string; conteudo: string; data: string; fixado: boolean }, editingId?: number) => Promise<void>;
}

const TEMPLATES = [
  {
    label: 'Mensalidade',
    titulo: 'Lembrete de Mensalidade — Distrito61 BJJ',
    conteudo: `Oss, família! 🥋\n\nPassando para lembrar que a mensalidade deste mês na Distrito61 BJJ já está disponível para pagamento.\n\nChave Pix: ${DEFAULT_PIX_KEY}\n\nCaso já tenha realizado o pagamento, desconsidere esta mensagem ou envie o comprovante pelo WhatsApp da academia para atualização do seu cadastro.\n\nContamos com você no tatame!`,
  },
  {
    label: 'Graduação',
    titulo: 'Cerimônia de Graduação — Distrito61 BJJ',
    conteudo: 'Oss, equipe! 🥋\n\nEstamos nos preparando para a nossa próxima Cerimônia de Graduação na Distrito61 BJJ.\n\nMantenha sua frequência em dia e acompanhe seu progresso e elegibilidade diretamente no Portal Distrito61 BJJ.\n\nNos vemos no tatame!',
  },
  {
    label: 'Treino Geral',
    titulo: 'Treino Geral / Open Mat de Sábado — Distrito61 BJJ',
    conteudo: 'Oss, equipe! 🥋\n\nNeste sábado teremos nosso Treino Geral reunindo toda a equipe Distrito61 BJJ no tatame.\n\nHorário: 09h30\nLocal: Tatame Distrito61 BJJ\n\nTraga seu kimono limpo e venha compartilhar esse momento com o time. Esperamos por você!',
  },
  {
    label: 'Feriado / Horário',
    titulo: 'Aviso de Feriado e Grade de Treinos — Distrito61 BJJ',
    conteudo: 'Oss, pessoal! 🗓️\n\nInformamos que, em razão do feriado, não haverá aulas regulares na data informada.\n\nRetomaremos a grade normal de treinos no próximo dia útil. Confira os horários atualizados no Portal Distrito61 BJJ.\n\nBom descanso a todos e nos vemos no próximo treino!',
  },
  {
    label: 'Campanha / Produto',
    titulo: 'Nova Campanha Oficial — Distrito61 BJJ',
    conteudo: `Oss, família! 🥋\n\nEstá aberta a encomenda do novo material oficial da Distrito61 BJJ.\n\nChave Pix para reserva: ${DEFAULT_PIX_KEY}\n\nGaranta o seu diretamente na recepção ou enviando o comprovante pelo WhatsApp da academia.`,
  },
];

export const NoticeComposerModal: React.FC<NoticeComposerModalProps> = ({
  isOpen,
  editingNotice,
  students,
  senderName,
  onClose,
  onSaveNotice,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [date, setDate] = useState('');
  const [pinned, setPinned] = useState(false);
  const [sendToMural, setSendToMural] = useState(true);
  const [sendToEmail, setSendToEmail] = useState(false);
  const [sendToWhatsApp, setSendToWhatsApp] = useState(false);
  const [audience, setAudience] = useState<'Individual' | 'Todos' | 'Adulto' | 'Kids'>('Todos');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [recipientSearch, setRecipientSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDispatching, setIsDispatching] = useState(false);
  const [summary, setSummary] = useState<{
    muralSaved: boolean;
    emailSent: number;
    emailFailed: number;
    wppSent: number;
    wppFailed: number;
    wppFallbackLinks: { nome: string; url: string }[];
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(editingNotice?.titulo ?? '');
    setContent(editingNotice?.conteudo ?? '');
    setDate(editingNotice?.data ?? new Date().toISOString().split('T')[0]);
    setPinned(editingNotice?.fixado ?? false);
    setSendToMural(true);
    setSendToEmail(false);
    setSendToWhatsApp(false);
    setAudience('Todos');
    setSelectedIds([]);
    setRecipientSearch('');
    setError(null);
    setSummary(null);
  }, [isOpen, editingNotice]);

  const activeStudentsSorted = students
    .filter((s) => s.status === 'Ativo')
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  const filteredRecipients = activeStudentsSorted.filter((s) => {
    const q = recipientSearch.trim().toLowerCase();
    if (!q) return true;
    return s.nome.toLowerCase().includes(q) || (s.turma || '').toLowerCase().includes(q);
  });

  const toggleRecipient = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    if (!sendToMural && !sendToEmail && !sendToWhatsApp) {
      setError('Selecione pelo menos um canal de envio (Mural, E-mail ou WhatsApp).');
      return;
    }
    if ((sendToEmail || sendToWhatsApp) && audience === 'Individual' && selectedIds.length === 0) {
      setError('Selecione ao menos um aluno destinatário para o envio individual.');
      return;
    }

    setError(null);
    setSummary(null);
    setIsDispatching(true);

    try {
      const payload = {
        titulo: title.trim(),
        conteudo: content.trim(),
        data: date || new Date().toISOString().split('T')[0],
        fixado: pinned,
      };

      if (sendToMural) {
        await onSaveNotice(payload, editingNotice?.id);
      }

      const targets = students.filter((s) => {
        if (s.status !== 'Ativo') return false;
        if (audience === 'Individual') return selectedIds.includes(s.id);
        if (audience !== 'Todos' && s.turma !== audience) return false;
        return true;
      });

      let emailSent = 0;
      let emailFailed = 0;
      let wppSent = 0;
      let wppFailed = 0;
      const wppFallbackLinks: { nome: string; url: string }[] = [];

      if (sendToEmail) {
        const results = await Promise.all(
          targets.map((st) => emailService.sendAnnouncementEmail(st, payload.titulo, payload.conteudo, senderName))
        );
        results.forEach((r) => (r.success ? (emailSent += 1) : (emailFailed += 1)));
      }

      if (sendToWhatsApp) {
        const results = await Promise.all(
          targets.map(async (st) => ({
            st,
            res: await whatsappService.sendAnnouncement(st, payload.titulo, payload.conteudo, senderName),
          }))
        );
        results.forEach(({ st, res }) => {
          if (res.success) wppSent += 1;
          else {
            wppFailed += 1;
            if (res.manualUrl) wppFallbackLinks.push({ nome: st.nome, url: res.manualUrl });
          }
        });
      }

      if (sendToEmail || sendToWhatsApp) {
        setSummary({
          muralSaved: sendToMural,
          emailSent,
          emailFailed,
          wppSent,
          wppFailed,
          wppFallbackLinks,
        });
      } else {
        onClose();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar ou encaminhar comunicado.');
    } finally {
      setIsDispatching(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingNotice ? 'Editar Comunicado' : 'Novo Comunicado'}
      subtitle="Publique no mural e/ou dispare por e-mail e WhatsApp."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-[#222222] border border-[#F5F5F5]/40 text-[#F5F5F5] text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!editingNotice && (
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8] mb-2">
              Modelos Prontos
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => {
                    setTitle(tpl.titulo);
                    setContent(tpl.conteudo);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#111111] hover:bg-[#222222] border border-[#777777]/30 text-xs font-semibold text-[#F5F5F5] transition-colors focus-ring"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label htmlFor="notice-title" className="block text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8] mb-1.5">
              Título *
            </label>
            <input
              id="notice-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Treinão de Sábado"
              className="input-premium w-full text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="notice-date" className="block text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8] mb-1.5">
              Data
            </label>
            <input
              id="notice-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-premium w-full text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="notice-content" className="block text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8] mb-1.5">
            Mensagem *
          </label>
          <textarea
            id="notice-content"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Escreva o comunicado para os alunos..."
            className="input-premium w-full text-sm resize-y"
            required
          />
        </div>

        {/* Canais de envio */}
        <div className="p-3.5 rounded-xl bg-[#111111] border border-[#777777]/25 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8]">
            Canais e Destaque
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSendToMural((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors focus-ring ${
                sendToMural
                  ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#D4AF37]'
                  : 'bg-[#181818] border-[#777777]/30 text-[#B8B8B8]'
              }`}
            >
              Mural do Portal
            </button>
            <button
              type="button"
              onClick={() => setSendToEmail((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors focus-ring ${
                sendToEmail
                  ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#D4AF37]'
                  : 'bg-[#181818] border-[#777777]/30 text-[#B8B8B8]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              E-mail
            </button>
            <button
              type="button"
              onClick={() => setSendToWhatsApp((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors focus-ring ${
                sendToWhatsApp
                  ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#D4AF37]'
                  : 'bg-[#181818] border-[#777777]/30 text-[#B8B8B8]'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </button>
            {sendToMural && (
              <button
                type="button"
                onClick={() => setPinned((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors focus-ring ${
                  pinned
                    ? 'bg-[#F5F5F5] border-[#F5F5F5] text-[#111111]'
                    : 'bg-[#181818] border-[#777777]/30 text-[#B8B8B8]'
                }`}
              >
                <Pin className="w-3.5 h-3.5" />
                Fixar no topo
              </button>
            )}
          </div>

          {(sendToEmail || sendToWhatsApp) && (
            <div className="pt-3 border-t border-[#777777]/20 space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {(['Todos', 'Adulto', 'Kids', 'Individual'] as const).map((aud) => (
                  <button
                    key={aud}
                    type="button"
                    onClick={() => setAudience(aud)}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                      audience === aud
                        ? 'bg-[#F5F5F5] text-[#111111]'
                        : 'bg-[#181818] text-[#B8B8B8] border border-[#777777]/25'
                    }`}
                  >
                    {aud}
                  </button>
                ))}
              </div>

              {audience === 'Individual' && (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={recipientSearch}
                    onChange={(e) => setRecipientSearch(e.target.value)}
                    placeholder="Filtrar aluno por nome..."
                    className="input-premium w-full text-xs py-2"
                  />
                  <div className="max-h-36 overflow-y-auto space-y-1 border border-[#777777]/20 rounded-lg p-2 bg-[#181818]">
                    {filteredRecipients.map((st) => (
                      <label
                        key={st.id}
                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded hover:bg-[#222222] cursor-pointer text-xs"
                      >
                        <span className="flex items-center gap-2 text-[#F5F5F5]">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(st.id)}
                            onChange={() => toggleRecipient(st.id)}
                            className="accent-[#D4AF37]"
                          />
                          {st.nome}
                        </span>
                        <span className="text-[11px] text-[#B8B8B8]">{st.turma}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {summary && (
          <div className="p-3.5 rounded-xl bg-[#111111] border border-[#D4AF37]/40 space-y-2 text-xs">
            <p className="font-bold text-[#D4AF37] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Resumo do Disparo
            </p>
            <p className="text-[#F5F5F5]">
              {summary.muralSaved ? 'Mural salvo • ' : ''}
              E-mails: {summary.emailSent} enviados ({summary.emailFailed} falhas) • WhatsApp: {summary.wppSent} enviados ({summary.wppFailed} falhas)
            </p>
            {summary.wppFallbackLinks.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {summary.wppFallbackLinks.map((lnk) => (
                  <a
                    key={lnk.nome}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#222222] border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#2A2A2A]"
                  >
                    <span>{lnk.nome}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className="btn-obsidian text-xs px-4 py-2.5">
            {summary ? 'Fechar' : 'Cancelar'}
          </button>
          <button type="submit" disabled={isDispatching} className="btn-gold text-xs px-5 py-2.5">
            {isDispatching ? 'Processando...' : editingNotice ? 'Salvar Alterações' : 'Publicar Comunicado'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default NoticeComposerModal;
