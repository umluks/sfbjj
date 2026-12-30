import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  Mail,
  MessageCircle,
  Package,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { DEFAULT_PIX_KEY } from '@/utils/pix';
import { PixChargeModal, type PixChargeModalData } from '@/presentation/components/financial/PixChargeModal';
import { ConfirmDialog, useToast } from '@/presentation/components/ui';
import type { Aluno } from '@/domain/models/student';
import type { CampanhaPedido, CampanhaTipo, CampanhaVenda } from '@/domain/models/campaign';
import { campaignService } from '@/application/services/campaignService';
import { emailService } from '@/application/services/emailService';
import { whatsappService } from '@/application/services/whatsappService';
import { getErrorMessage } from '@/utils/errorMessage';
import {
  buildWhatsAppUrl,
  formatWhatsAppDate,
  resolveStudentWhatsAppTarget,
  WhatsAppMessageBuilders,
} from '@/utils/whatsapp';

interface CampaignsTabProps {
  students: Aluno[];
}

function formatBRL(value: number): string {
  return `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`;
}

export const CampaignsTab: React.FC<CampaignsTabProps> = ({ students }) => {
  const toast = useToast();
  const [campaignToDelete, setCampaignToDelete] = useState<CampanhaVenda | null>(null);
  const [orderToDeleteId, setOrderToDeleteId] = useState<number | null>(null);
  const [campaigns, setCampaigns] = useState<CampanhaVenda[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<number | null>(null);
  const [orders, setOrders] = useState<CampanhaPedido[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [wppFallbackLinks, setWppFallbackLinks] = useState<Array<{ nome: string; url: string }>>([]);

  // Formulário de nova campanha
  const [showNewForm, setShowNewForm] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState<CampanhaTipo>('produto');
  const [valorInput, setValorInput] = useState('76,00');
  const [chavePix, setChavePix] = useState(DEFAULT_PIX_KEY);
  const [dataLimite, setDataLimite] = useState('');
  const [descricao, setDescricao] = useState('');
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [pixModalData, setPixModalData] = useState<PixChargeModalData | null>(null);

  // Lançamento de pedidos para alunos
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [orderQty, setOrderQty] = useState(1);
  const [orderDetail, setOrderDetail] = useState('');
  const [creatingOrders, setCreatingOrders] = useState(false);
  const [dispatchingBulk, setDispatchingBulk] = useState<'email' | 'whatsapp' | null>(null);

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'Ativo'),
    [students]
  );

  const filteredStudentsForOrder = useMemo(() => {
    const q = studentSearch.toLowerCase().trim();
    if (!q) return activeStudents;
    return activeStudents.filter(
      (s) => s.nome.toLowerCase().includes(q) || (s.cpf || '').includes(q)
    );
  }, [activeStudents, studentSearch]);

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) || null,
    [campaigns, selectedCampaignId]
  );

  const loadCampaigns = useCallback(async () => {
    setLoadingCampaigns(true);
    try {
      const list = await campaignService.listCampaigns();
      setCampaigns(list);
      setSelectedCampaignId((prev) => {
        if (prev && list.some((c) => c.id === prev)) return prev;
        return list.length > 0 ? list[0].id : null;
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: getErrorMessage(err, 'Erro ao carregar campanhas (verifique se a migration 21 foi aplicada).'),
      });
    } finally {
      setLoadingCampaigns(false);
    }
  }, []);

  const loadOrders = useCallback(async (campanhaId: number) => {
    setLoadingOrders(true);
    try {
      const list = await campaignService.listOrdersByCampaign(campanhaId);
      setOrders(list);
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: getErrorMessage(err, 'Erro ao carregar pedidos da campanha.') });
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  useEffect(() => {
    if (selectedCampaignId) {
      void loadOrders(selectedCampaignId);
    } else {
      setOrders([]);
    }
  }, [selectedCampaignId, loadOrders]);

  const campaignMetrics = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let paidCount = 0;
    let pendingCount = 0;

    orders.forEach((o) => {
      if (o.status === 'Pago') {
        paid += o.valorTotal;
        paidCount += 1;
      } else if (o.status === 'Pendente') {
        pending += o.valorTotal;
        pendingCount += 1;
      }
    });

    return { paid, pending, paidCount, pendingCount };
  }, [orders]);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const parsedValor = Number(valorInput.replace(/\./g, '').replace(',', '.'));
    if (Number.isNaN(parsedValor) || parsedValor < 0) {
      setFeedback({ type: 'error', text: 'Informe um valor numérico válido (ex.: 76,00).' });
      return;
    }

    setCreatingCampaign(true);
    try {
      const created = await campaignService.createCampaign({
        titulo,
        tipo,
        valor: parsedValor,
        chavePix: chavePix || null,
        dataLimite: dataLimite || null,
        descricao: descricao || null,
        ativa: true,
      });

      setCampaigns((prev) => [created, ...prev]);
      setSelectedCampaignId(created.id);
      setTitulo('');
      setDescricao('');
      setDataLimite('');
      setShowNewForm(false);
      setFeedback({ type: 'success', text: `Campanha "${created.titulo}" criada com sucesso!` });
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: getErrorMessage(err, 'Erro ao criar campanha.') });
    } finally {
      setCreatingCampaign(false);
    }
  };

  const handleDeleteCampaign = (campanha: CampanhaVenda) => {
    setCampaignToDelete(campanha);
  };

  const confirmDeleteCampaign = async () => {
    if (!campaignToDelete) return;
    setFeedback(null);
    try {
      await campaignService.deleteCampaign(campaignToDelete.id);
      const remaining = campaigns.filter((c) => c.id !== campaignToDelete.id);
      setCampaigns(remaining);
      setSelectedCampaignId(remaining.length > 0 ? remaining[0].id : null);
      const msg = `Campanha "${campaignToDelete.titulo}" removida.`;
      setFeedback({ type: 'success', text: msg });
      toast.success(msg);
      setCampaignToDelete(null);
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: getErrorMessage(err, 'Erro ao remover campanha.') });
    }
  };

  const toggleStudentSelection = (studentId: number) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const handleCreateOrders = async () => {
    if (!selectedCampaign) return;
    setFeedback(null);
    setCreatingOrders(true);
    try {
      const created = await campaignService.createOrdersForStudents({
        campanha: selectedCampaign,
        alunoIds: selectedStudentIds,
        quantidade: orderQty,
        detalhe: orderDetail,
      });
      setOrders((prev) => [...created, ...prev]);
      setSelectedStudentIds([]);
      setOrderDetail('');
      setOrderQty(1);
      setFeedback({
        type: 'success',
        text: `${created.length} cobrança(s) lançada(s) para "${selectedCampaign.titulo}".`,
      });
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: getErrorMessage(err, 'Erro ao gerar cobranças.') });
    } finally {
      setCreatingOrders(false);
    }
  };

  const handleTogglePaid = async (order: CampanhaPedido) => {
    if (!selectedCampaign) return;
    setFeedback(null);
    const nextStatus = order.status === 'Pago' ? 'Pendente' : 'Pago';
    const dateStr = nextStatus === 'Pago' ? new Date().toISOString().split('T')[0] : null;
    try {
      await campaignService.markOrderStatus(order.id, nextStatus, dateStr);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus, dataPagamento: dateStr } : o))
      );

      if (nextStatus === 'Pago' && dateStr) {
        const student = students.find((s) => s.id === order.alunoId);
        if (student) {
          const valorFmt = formatBRL(order.valorTotal);
          const res = await whatsappService.sendPaymentConfirmation(
            student,
            selectedCampaign.titulo,
            valorFmt,
            dateStr
          );
          if (res.success) {
            const okMsg = `Pagamento registrado e confirmação enviada via WhatsApp para ${student.nome}.`;
            setFeedback({ type: 'success', text: okMsg });
            toast.success(okMsg);
          } else {
            const errMsg = `Pagamento registrado, mas falhou o envio via WhatsApp API para ${student.nome}: ${res.message || 'erro desconhecido.'}`;
            setFeedback({ type: 'error', text: errMsg });
            const target = resolveStudentWhatsAppTarget(student);
            if (target.phone && typeof window !== 'undefined') {
              const msg = WhatsAppMessageBuilders.campaignPaymentConfirmed(
                student.nome,
                selectedCampaign.titulo,
                valorFmt,
                dateStr,
                target
              );
              window.open(buildWhatsAppUrl(target.phone, msg), '_blank', 'noopener,noreferrer');
              toast.info(`Abrindo WhatsApp Web para envio manual para ${student.nome}.`);
            } else {
              toast.warning(errMsg);
            }
          }
        }
      }
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: getErrorMessage(err, 'Erro ao atualizar status do pedido.') });
    }
  };

  const handleDeleteOrder = (orderId: number) => {
    setOrderToDeleteId(orderId);
  };

  const confirmDeleteOrder = async () => {
    if (orderToDeleteId === null) return;
    try {
      await campaignService.deleteOrder(orderToDeleteId);
      setOrders((prev) => prev.filter((o) => o.id !== orderToDeleteId));
      toast.success('Pedido removido da campanha.');
      setOrderToDeleteId(null);
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: getErrorMessage(err, 'Erro ao remover pedido.') });
    }
  };

  const handleChargeSingleWhatsApp = async (order: CampanhaPedido) => {
    if (!selectedCampaign) return;
    setFeedback(null);
    const student = students.find((s) => s.id === order.alunoId);
    if (!student) {
      const msg = 'Aluno não encontrado.';
      setFeedback({ type: 'error', text: msg });
      toast.error(msg);
      return;
    }

    const res = await whatsappService.sendPaymentReminder(
      student,
      selectedCampaign.titulo,
      formatBRL(order.valorTotal),
      undefined,
      selectedCampaign.chavePix || undefined
    );
    if (res.success) {
      const okMsg = `Mensagem enviada via WhatsApp para ${student.nome}.`;
      setFeedback({ type: 'success', text: okMsg });
      toast.success(okMsg);
    } else {
      const errMsg = `Falha ao enviar WhatsApp para ${student.nome}: ${res.message || 'erro desconhecido.'}`;
      setFeedback({ type: 'error', text: errMsg });
      if (res.manualUrl && typeof window !== 'undefined') {
        window.open(res.manualUrl, '_blank', 'noopener,noreferrer');
        toast.info(`Abrindo WhatsApp Web para envio manual para ${student.nome}.`);
      } else {
        toast.error(errMsg);
      }
    }
  };

  const handleChargeSingleEmail = async (order: CampanhaPedido) => {
    if (!selectedCampaign) return;
    setFeedback(null);
    const student = students.find((s) => s.id === order.alunoId);
    if (!student) return;

    const res = await emailService.sendCampaignChargeEmail(
      student,
      selectedCampaign.titulo,
      formatBRL(order.valorTotal),
      {
        detalhe: order.detalhe,
        chavePix: selectedCampaign.chavePix,
        dataLimite: selectedCampaign.dataLimite ? formatWhatsAppDate(selectedCampaign.dataLimite) : null,
      }
    );

    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.success
        ? `Cobrança por e-mail enviada para ${student.nome}.`
        : res.message || `Falha ao enviar e-mail para ${student.nome}.`,
    });
  };

  const handleBulkChargePending = async (channel: 'email' | 'whatsapp') => {
    if (!selectedCampaign) return;
    const pendingOrders = orders.filter((o) => o.status === 'Pendente');
    if (pendingOrders.length === 0) {
      setFeedback({ type: 'error', text: 'Não há pedidos pendentes nesta campanha.' });
      return;
    }

    setDispatchingBulk(channel);
    setFeedback(null);
    setWppFallbackLinks([]);

    let okCount = 0;
    let failCount = 0;
    const fallbacks: Array<{ nome: string; url: string }> = [];

    for (const order of pendingOrders) {
      const student = students.find((s) => s.id === order.alunoId);
      if (!student) {
        failCount += 1;
        continue;
      }

      if (channel === 'email') {
        const res = await emailService.sendCampaignChargeEmail(
          student,
          selectedCampaign.titulo,
          formatBRL(order.valorTotal),
          {
            detalhe: order.detalhe,
            chavePix: selectedCampaign.chavePix,
            dataLimite: selectedCampaign.dataLimite ? formatWhatsAppDate(selectedCampaign.dataLimite) : null,
          }
        );
        if (res.success) okCount += 1;
        else failCount += 1;
      } else {
        const res = await whatsappService.sendPaymentReminder(
          student,
          selectedCampaign.titulo,
          formatBRL(order.valorTotal),
          undefined,
          selectedCampaign.chavePix || undefined
        );
        if (res.success) {
          okCount += 1;
        } else {
          failCount += 1;
          const target = resolveStudentWhatsAppTarget(student);
          if (target.phone) {
            const msg = WhatsAppMessageBuilders.campaignCharge(
              student.nome,
              selectedCampaign.titulo,
              formatBRL(order.valorTotal),
              {
                detalhe: order.detalhe,
                chavePix: selectedCampaign.chavePix,
                dataLimite: selectedCampaign.dataLimite,
                recipient: target,
              }
            );
            fallbacks.push({
              nome: student.nome,
              url: `https://wa.me/${target.phone}?text=${encodeURIComponent(msg)}`,
            });
          }
        }
      }
    }

    setWppFallbackLinks(fallbacks);
    setDispatchingBulk(null);
    setFeedback({
      type: okCount > 0 ? 'success' : 'error',
      text:
        channel === 'email'
          ? `E-mail: ${okCount} enviado(s), ${failCount} falha(s)/sem e-mail.`
          : `WhatsApp API: ${okCount} enviado(s), ${failCount} pendente(s) para envio manual abaixo.`,
    });
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
              : 'bg-[#222222] border-[#F5F5F5]/35 text-[#F5F5F5]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {wppFallbackLinks.length > 0 && (
        <div className="p-4 rounded-xl bg-obsidian-900/70 border border-amber-500/30 space-y-2">
          <p className="text-xs font-bold text-amber-400">
            Links manuais do WhatsApp para pedidos pendentes ({wppFallbackLinks.length}):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
            {wppFallbackLinks.map((item, idx) => (
              <a
                key={`${item.nome}-${idx}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 text-xs font-semibold"
              >
                <span className="truncate">{item.nome}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-2" />
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Campanhas */}
        <div className="card-premium p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-obsidian-800 pb-3">
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-200 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-gold-500" />
              Campanhas & Produtos
            </h2>
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="btn-gold px-3 py-1.5 text-[10px] font-black uppercase tracking-wider flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 text-obsidian-950" />
              Nova
            </button>
          </div>

          {showNewForm && (
            <form onSubmit={handleCreateCampaign} className="p-3.5 rounded-xl bg-obsidian-950 border border-obsidian-800 space-y-3">
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex: Rash Guard Distrito61 BJJ"
                className="input-premium w-full text-xs"
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as CampanhaTipo)}
                  className="input-premium w-full text-xs"
                >
                  <option value="produto">Produto</option>
                  <option value="evento">Evento / Seminário</option>
                  <option value="graduacao">Graduação</option>
                  <option value="outro">Outro</option>
                </select>
                <input
                  type="text"
                  value={valorInput}
                  onChange={(e) => setValorInput(e.target.value)}
                  placeholder="76,00"
                  className="input-premium w-full text-xs font-mono"
                  required
                />
              </div>
              <input
                type="text"
                value={chavePix}
                onChange={(e) => setChavePix(e.target.value)}
                placeholder="Chave Pix para pagamento (opcional)"
                className="input-premium w-full text-xs"
              />
              <input
                type="date"
                value={dataLimite}
                onChange={(e) => setDataLimite(e.target.value)}
                className="input-premium w-full text-xs font-mono"
              />
              <textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Descrição opcional"
                className="input-premium w-full h-16 text-xs resize-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="btn-obsidian px-3 py-1.5 text-[11px] font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creatingCampaign}
                  className="btn-gold px-3 py-1.5 text-[11px] font-black uppercase"
                >
                  {creatingCampaign ? 'Salvando...' : 'Criar'}
                </button>
              </div>
            </form>
          )}

          {loadingCampaigns ? (
            <p className="text-xs text-slate-500 py-6 text-center">Carregando campanhas...</p>
          ) : campaigns.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs space-y-2">
              <Package className="w-8 h-8 mx-auto text-slate-650" />
              <p>Nenhuma campanha criada ainda.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {campaigns.map((c) => {
                const isSelected = c.id === selectedCampaignId;
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCampaignId(c.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-gold-500/50 bg-gold-500/10'
                        : 'border-obsidian-800 bg-obsidian-950/60 hover:border-obsidian-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-100 truncate">{c.titulo}</p>
                        <p className="text-[11px] font-mono text-emerald-400 font-bold mt-0.5">
                          {formatBRL(c.valor)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteCampaign(c);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#F5F5F5] hover:bg-[#222222] transition-colors"
                        title="Excluir campanha"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Detalhes, Lançamento e Cobrança */}
        <div className="lg:col-span-2 space-y-6">
          {!selectedCampaign ? (
            <div className="card-premium p-12 text-center text-slate-500 text-xs">
              Selecione ou crie uma campanha ao lado para gerenciar pedidos e cobranças.
            </div>
          ) : (
            <>
              {/* Resumo */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="card-premium p-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block">
                    Total Recebido
                  </span>
                  <span className="text-xl font-black text-emerald-400 font-mono mt-1 block">
                    {formatBRL(campaignMetrics.paid)}
                  </span>
                  <span className="text-[10px] text-slate-500">{campaignMetrics.paidCount} pago(s)</span>
                </div>
                <div className="card-premium p-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block">
                    Total Pendente
                  </span>
                  <span className="text-xl font-black text-amber-400 font-mono mt-1 block">
                    {formatBRL(campaignMetrics.pending)}
                  </span>
                  <span className="text-[10px] text-slate-500">{campaignMetrics.pendingCount} pendente(s)</span>
                </div>
                <div className="card-premium p-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block">
                    Valor Unitário
                  </span>
                  <span className="text-xl font-black text-slate-100 font-mono mt-1 block">
                    {formatBRL(selectedCampaign.valor)}
                  </span>
                  <span className="text-[10px] text-slate-500 truncate block">
                    {selectedCampaign.chavePix ? `Pix: ${selectedCampaign.chavePix}` : 'Sem Pix cadastrado'}
                  </span>
                </div>
              </div>

              {/* Lançar cobrança para alunos */}
              <div className="card-premium p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-obsidian-800 pb-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-200 flex items-center gap-2">
                    <Users className="w-4 h-4 text-gold-500" />
                    Lançar Cobrança em "{selectedCampaign.titulo}"
                  </h3>
                  <span className="text-[11px] font-bold text-gold-400">
                    {selectedStudentIds.length} aluno(s) selecionado(s)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="relative sm:col-span-2">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Buscar aluno ativo..."
                      className="input-premium w-full pl-9 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      value={orderQty}
                      onChange={(e) => setOrderQty(Math.max(1, Number(e.target.value) || 1))}
                      className="input-premium w-full text-xs font-mono"
                      title="Quantidade"
                    />
                    <input
                      type="text"
                      value={orderDetail}
                      onChange={(e) => setOrderDetail(e.target.value)}
                      placeholder="Detalhe (ex: G)"
                      className="input-premium w-full text-xs"
                    />
                  </div>
                </div>

                <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
                  {filteredStudentsForOrder.map((s) => {
                    const checked = selectedStudentIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleStudentSelection(s.id)}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg border text-left text-xs transition-all ${
                          checked
                            ? 'bg-gold-500/15 border-gold-500/40 text-gold-300 font-bold'
                            : 'bg-obsidian-950/60 border-obsidian-800 text-slate-300 hover:border-obsidian-700'
                        }`}
                      >
                        <span className="truncate">{s.nome}</span>
                        {checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-obsidian-800">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedStudentIds(filteredStudentsForOrder.map((s) => s.id))
                    }
                    className="btn-obsidian px-3 py-1.5 text-[10px] font-bold uppercase"
                  >
                    Selecionar Todos ({filteredStudentsForOrder.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCreateOrders()}
                    disabled={creatingOrders || selectedStudentIds.length === 0}
                    className="btn-gold px-4 py-2 text-[11px] font-black uppercase tracking-wider disabled:opacity-50"
                  >
                    {creatingOrders ? 'Gerando...' : 'Gerar Cobrança(s)'}
                  </button>
                </div>
              </div>

              {/* Pedidos e Disparo */}
              <div className="card-premium p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-obsidian-800 pb-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-200">
                    Pedidos da Campanha ({orders.length})
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleBulkChargePending('email')}
                      disabled={dispatchingBulk !== null}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 text-[10px] font-black uppercase tracking-wider disabled:opacity-50"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {dispatchingBulk === 'email' ? 'Enviando...' : 'Cobrar Pendentes (E-mail)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleBulkChargePending('whatsapp')}
                      disabled={dispatchingBulk !== null}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase tracking-wider disabled:opacity-50"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      {dispatchingBulk === 'whatsapp' ? 'Enviando...' : 'Cobrar Pendentes (WPP)'}
                    </button>
                  </div>
                </div>

                {loadingOrders ? (
                  <p className="text-xs text-slate-500 py-6 text-center">Carregando pedidos...</p>
                ) : orders.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    Nenhum pedido lançado nesta campanha ainda.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[540px]">
                      <thead>
                        <tr className="border-b border-obsidian-800 text-[10px] uppercase tracking-wider text-zinc-500">
                          <th className="py-2.5 px-3">Aluno</th>
                          <th className="py-2.5 px-3">Detalhe / Qtd</th>
                          <th className="py-2.5 px-3">Valor</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-obsidian-900 text-xs">
                        {orders.map((order) => {
                          const student = students.find((s) => s.id === order.alunoId);
                          return (
                            <tr key={order.id} className="hover:bg-obsidian-900/40">
                              <td className="py-3 px-3 font-bold text-slate-200">
                                {student?.nome || `Aluno #${order.alunoId}`}
                              </td>
                              <td className="py-3 px-3 text-slate-400">
                                {order.quantidade}x {order.detalhe ? `(${order.detalhe})` : ''}
                              </td>
                              <td className="py-3 px-3 font-mono font-bold text-slate-200">
                                {formatBRL(order.valorTotal)}
                              </td>
                              <td className="py-3 px-3">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                    order.status === 'Pago'
                                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                                      : 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                                  }`}
                                >
                                  {order.status}
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!student) return;
                                      const target = resolveStudentWhatsAppTarget(student);
                                      const valorFmt = formatBRL(order.valorTotal);
                                      setPixModalData({
                                        student,
                                        titulo: selectedCampaign.titulo,
                                        valor: order.valorTotal,
                                        valorFormatado: valorFmt,
                                        chavePix: selectedCampaign.chavePix || DEFAULT_PIX_KEY,
                                        whatsappMessage: WhatsAppMessageBuilders.campaignCharge(
                                          student.nome,
                                          selectedCampaign.titulo,
                                          valorFmt,
                                          {
                                            detalhe: order.detalhe,
                                            chavePix: selectedCampaign.chavePix,
                                            dataLimite: selectedCampaign.dataLimite,
                                            recipient: target,
                                          }
                                        ),
                                        whatsappEventType: 'lembrete_mensalidade',
                                      });
                                    }}
                                    className="p-1.5 rounded-lg bg-gold-500/10 hover:bg-gold-500/20 border border-gold-500/25 text-gold-400"
                                    title="Gerar QR Code Pix"
                                  >
                                    <QrCode className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleChargeSingleWhatsApp(order)}
                                    className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-400"
                                    title="Cobrar via WhatsApp"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleChargeSingleEmail(order)}
                                    className="p-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 text-blue-400"
                                    title="Cobrar via E-mail"
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleTogglePaid(order)}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border ${
                                      order.status === 'Pago'
                                        ? 'bg-obsidian-950 border-obsidian-800 text-slate-400 hover:text-slate-200'
                                        : 'bg-gold-500/15 border-gold-500/30 text-gold-400 hover:bg-gold-500/25'
                                    }`}
                                  >
                                    {order.status === 'Pago' ? 'Reabrir' : 'Marcar Pago'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteOrder(order.id)}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-[#F5F5F5] hover:bg-[#222222]"
                                    title="Remover pedido"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <PixChargeModal data={pixModalData} onClose={() => setPixModalData(null)} />

      <ConfirmDialog
        isOpen={Boolean(campaignToDelete)}
        title="Excluir campanha?"
        description={campaignToDelete ? `A campanha "${campaignToDelete.titulo}" e seus pedidos serão removidos.` : ''}
        confirmLabel="Excluir Campanha"
        variant="danger"
        onConfirm={confirmDeleteCampaign}
        onCancel={() => setCampaignToDelete(null)}
      />

      <ConfirmDialog
        isOpen={orderToDeleteId !== null}
        title="Remover pedido?"
        description="Este pedido será removido da campanha."
        confirmLabel="Remover Pedido"
        variant="danger"
        onConfirm={confirmDeleteOrder}
        onCancel={() => setOrderToDeleteId(null)}
      />
    </div>
  );
};
