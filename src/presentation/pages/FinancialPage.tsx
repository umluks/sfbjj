import React, { useState, useRef } from 'react';
import type { Aluno } from '@/domain/models/student';
import type { PaymentStatus } from '@/domain/models/payment';
import { useStudents } from '@/application/contexts/StudentsContext';
import { paymentService } from '@/application/services/paymentService';
import { emailService } from '@/application/services/emailService';
import { whatsappService } from '@/application/services/whatsappService';
import { DEFAULT_PIX_KEY } from '@/utils/pix';
import { buildWhatsAppUrl, resolveStudentWhatsAppTarget, WhatsAppMessageBuilders } from '@/utils/whatsapp';
import { FinancialSummary } from '@/presentation/components/financial/FinancialSummary';
import { PaymentHistoryModal } from '@/presentation/components/financial/PaymentHistoryModal';
import { CampaignsTab } from '@/presentation/components/financial/CampaignsTab';
import { PixChargeModal, type PixChargeModalData } from '@/presentation/components/financial/PixChargeModal';
import { useToast } from '@/presentation/components/ui/ToastProvider';
import { PageHeader } from '@/presentation/components/ui/PageHeader';
import { ConfirmDialog } from '@/presentation/components/ui/ConfirmDialog';
import { getErrorMessage } from '@/utils/errorMessage';

import {
  Search,
  History,
  Check,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ShoppingBag,
  Wallet,
  QrCode,
  Mail,
  ExternalLink
} from 'lucide-react';

export const FinancialPage: React.FC = () => {
  const { students, setStudents, loadStudents } = useStudents();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'mensalidades' | 'campanhas'>('mensalidades');
  const [pendingRemovePayment, setPendingRemovePayment] = useState<{ alunoId: number; paymentId: number } | null>(null);
  const [isRemovingPayment, setIsRemovingPayment] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showExempt, setShowExempt] = useState(false);

  // Modais e Estados de histórico
  const [selectedStudent, setSelectedStudent] = useState<Aluno | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [pixModalData, setPixModalData] = useState<PixChargeModalData | null>(null);
  const [bulkChargingChannel, setBulkChargingChannel] = useState<'email' | 'whatsapp' | null>(null);
  const [bulkFallbackLinks, setBulkFallbackLinks] = useState<Array<{ nome: string; url: string }>>([]);

  const ALL_MONTHS = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const currentYear = new Date().getFullYear().toString();
  const nextYear = (new Date().getFullYear() + 1).toString();

  // Anos de histórico disponíveis (inclui o próximo ano para planejamento/cobrança antecipada)
  const yearsFromRecords = students.flatMap(s => (s.pagamentos || []).map(p => p.mesRef ? p.mesRef.split('/')[1] : ''));
  const availableYears = Array.from(new Set([nextYear, currentYear, ...yearsFromRecords.filter(Boolean)])).sort((a, b) => Number(b) - Number(a));

  const [yearFilter, setYearFilter] = useState<string>(currentYear);
  const availableMonths = ALL_MONTHS.map(m => `${m}/${yearFilter}`);

  const getDefaultMonth = (year: string) => {
    if (year === currentYear) {
      return `${ALL_MONTHS[new Date().getMonth()]}/${year}`;
    }
    return `Janeiro/${year}`;
  };

  const [monthFilter, setMonthFilter] = useState<string>(getDefaultMonth(currentYear));
  const [selectedHistoryMonth, setSelectedHistoryMonth] = useState<string>(getDefaultMonth(currentYear));

  // Paginação
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const VALOR_MENSALIDADE = 100;

  // Totalizadores Financeiros
  const getFaturamento = (refFilter: string, targetYearVal: string, filterByMonth = true) => {
    return students.reduce((acc, student) => {
      const paid = (student.pagamentos || []).filter(p => {
        const isPaid = p.status === 'Pago';
        if (filterByMonth) {
          return p.mesRef === refFilter && isPaid;
        } else {
          return p.mesRef.endsWith(`/${targetYearVal}`) && isPaid;
        }
      });
      return acc + paid.length * VALOR_MENSALIDADE;
    }, 0);
  };

  const getFaturamentoPorTurma = (refFilter: string, targetYearVal: string, filterByMonth: boolean, targetTurma: 'Adulto' | 'Kids') => {
    return students.reduce((acc, student) => {
      if (student.turma !== targetTurma) return acc;
      const paid = (student.pagamentos || []).filter(p => {
        const isPaid = p.status === 'Pago';
        if (filterByMonth) {
          return p.mesRef === refFilter && isPaid;
        } else {
          return p.mesRef.endsWith(`/${targetYearVal}`) && isPaid;
        }
      });
      return acc + paid.length * VALOR_MENSALIDADE;
    }, 0);
  };

  const totalRecebidoMes = getFaturamento(monthFilter, yearFilter, true);
  const totalRecebidoMesAdulto = getFaturamentoPorTurma(monthFilter, yearFilter, true, 'Adulto');
  const totalRecebidoMesKids = getFaturamentoPorTurma(monthFilter, yearFilter, true, 'Kids');

  const totalAnoRecebido = getFaturamento(monthFilter, yearFilter, false);
  const totalAnoRecebidoAdulto = getFaturamentoPorTurma(monthFilter, yearFilter, false, 'Adulto');
  const totalAnoRecebidoKids = getFaturamentoPorTurma(monthFilter, yearFilter, false, 'Kids');

  // Alertas e Uploader
  const [paymentSuccessMsg, setPaymentSuccessMsg] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const MONTH_SLUGS = [
    'janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
  ];

  // Exportação CSV
  const handleExportCSV = () => {
    const header = [
      'id_aluno', 'nome_aluno', 'turma', 'ano_ref',
      ...MONTH_SLUGS.map(m => `mes_ref_${m}`)
    ];

    const rows: string[][] = filteredStudents.map(student => {
      const monthValues = ALL_MONTHS.map(monthName => {
        const mesRef = `${monthName}/${yearFilter}`;
        const hasFatura = (student.pagamentos || []).some(p => p.mesRef === mesRef);
        return hasFatura ? 'SIM' : 'NÃO';
      });

      return [
        String(student.id),
        student.nome,
        student.turma,
        yearFilter,
        ...monthValues
      ];
    });

    const csvContent = [
      header.join(';'),
      ...rows.map(r => r.map(cell => `"${cell.replace(/"/g, '""')}"`).join(';'))
    ].join('\n');

    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financeiro_${yearFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setPaymentSuccessMsg(`Exportação concluída: ${rows.length} aluno(s) exportado(s) — ano ${yearFilter}.`);
    setTimeout(() => setPaymentSuccessMsg(null), 4000);
  };

  // Importação CSV
  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (fileInputRef.current) fileInputRef.current.value = '';

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = (event.target?.result as string).replace(/^\uFEFF/, '');
        const lines = text.split(/\r?\n/).filter(l => l.trim() !== '');

        if (lines.length < 2) {
          setImportError('Arquivo CSV vazio ou sem dados.');
          return;
        }

        const headerLine = lines[0].split(';').map(h => h.replace(/"/g, '').trim());
        const requiredCols = ['id_aluno', 'ano_ref', ...MONTH_SLUGS.map(m => `mes_ref_${m}`)];
        const missingCols = requiredCols.filter(c => !headerLine.includes(c));
        if (missingCols.length > 0) {
          setImportError(`Colunas ausentes no CSV: ${missingCols.join(', ')}`);
          return;
        }

        const colIndex = (name: string) => headerLine.indexOf(name);
        const rowMap = new Map<number, string[]>();

        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(';').map(c => c.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
          const alunoId = Number(cols[colIndex('id_aluno')]);
          if (alunoId) rowMap.set(alunoId, cols);
        }

        let targetYear = yearFilter;
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(';').map(c => c.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
          const yearVal = cols[colIndex('ano_ref')];
          if (yearVal) {
            targetYear = yearVal;
            break;
          }
        }

        await paymentService.clearPaymentsByYear(targetYear);

        let updatedCount = 0;
        const paymentsToUpsert: any[] = [];
        const studentUpdates: { [alunoId: number]: any[] } = {};
        const todayStr = new Date().toISOString().split('T')[0];

        students.forEach(student => {
          const cols = rowMap.get(student.id);
          if (!cols) return;

          const anoRef = cols[colIndex('ano_ref')];
          const pagamentos = (student.pagamentos || []).filter(p => !p.mesRef.endsWith(`/${anoRef}`));
          let modified = false;

          MONTH_SLUGS.forEach((slug, idx) => {
            const rawVal = (cols[colIndex(`mes_ref_${slug}`)] ?? '').toUpperCase().trim();
            const temFatura = rawVal !== '' && rawVal !== 'NÃO' && rawVal !== 'NAO' && rawVal !== '0' && rawVal !== 'FALSE';
            if (!temFatura) return;

            const mesRef = `${ALL_MONTHS[idx]}/${anoRef}`;
            const newPay = {
              alunoId: student.id,
              mesRef,
              valor: VALOR_MENSALIDADE,
              status: 'Pago',
              dataVencimento: `${anoRef}-${String(idx + 1).padStart(2, '0')}-10`,
              dataPagamento: todayStr
            };
            paymentsToUpsert.push(newPay);
            pagamentos.push(newPay as any);
            modified = true;
          });

          if (modified) {
            updatedCount++;
            studentUpdates[student.id] = pagamentos;
          }
        });

        if (paymentsToUpsert.length > 0) {
          await paymentService.savePaymentsBatch(paymentsToUpsert);
        }

        // Recarrega os alunos via contexto
        try {
          await loadStudents();
        } catch (loadErr) {
          console.error('Falha ao recarregar alunos:', loadErr);
          setStudents(prev => prev.map(student => {
            if (studentUpdates[student.id]) {
              return { ...student, pagamentos: studentUpdates[student.id] };
            }
            return student;
          }));
        }

        setPaymentSuccessMsg(`Importação concluída: ${updatedCount} aluno(s) atualizado(s).`);
        setTimeout(() => setPaymentSuccessMsg(null), 5000);
      } catch (err) {
        setImportError('Erro ao processar o arquivo CSV. Verifique o formato.');
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleRegisterPaymentWithDate = async (alunoId: number, paymentId: number, dateStr: string) => {
    try {
      await paymentService.registerPaymentWithDate(paymentId, dateStr, VALOR_MENSALIDADE);

      setStudents(prev => prev.map(s => {
        if (s.id === alunoId) {
          const updated = (s.pagamentos || []).map(p => {
            if (p.id === paymentId) {
              return { ...p, valor: VALOR_MENSALIDADE, status: 'Pago' as PaymentStatus, dataPagamento: dateStr };
            }
            return p;
          });
          return { ...s, pagamentos: updated };
        }
        return s;
      }));

      setPaymentSuccessMsg(`Pagamento registrado com sucesso!`);
      setTimeout(() => setPaymentSuccessMsg(null), 4000);

      const targetStudent = students.find(s => s.id === alunoId);
      if (targetStudent) {
        const payRef = targetStudent.pagamentos?.find(p => p.id === paymentId)?.mesRef || monthFilter;
        await notifyPaymentConfirmation(
          targetStudent,
          payRef,
          `R$ ${VALOR_MENSALIDADE.toFixed(2).replace('.', ',')}`,
          dateStr
        );
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Não foi possível registrar o pagamento.'));
    }
  };

  const notifyPaymentConfirmation = async (
    targetStudent: Aluno,
    refLabel: string,
    valorFmt: string,
    dateStr: string
  ) => {
    const res = await whatsappService.sendPaymentConfirmation(
      targetStudent,
      refLabel,
      valorFmt,
      dateStr
    );

    if (res.success) {
      const okMsg = `Pagamento registrado e confirmação enviada via WhatsApp para ${targetStudent.nome}.`;
      setPaymentSuccessMsg(okMsg);
      toast.success(okMsg);
      setTimeout(() => setPaymentSuccessMsg(null), 4000);
      return;
    }

    const errMsg = `Pagamento registrado, mas falhou o envio via WhatsApp API para ${targetStudent.nome}: ${res.message || 'erro desconhecido.'}`;
    if (res.manualUrl && typeof window !== 'undefined') {
      if (window.confirm(`${errMsg}\n\nDeseja abrir o WhatsApp (wa.me) para enviar o comprovante manualmente?`)) {
        window.open(res.manualUrl, '_blank', 'noopener,noreferrer');
      }
    } else {
      toast.warning(errMsg);
    }
  };

  const handleRegisterPaidDirectly = async (alunoId: number) => {
    const todayStr = new Date().toISOString().split('T')[0];
    try {
      const inserted = await paymentService.registerPaidDirectly(alunoId, monthFilter, VALOR_MENSALIDADE, todayStr);

      if (inserted) {
        setStudents(prev => prev.map(s => {
          if (s.id === alunoId) {
            return {
              ...s,
              pagamentos: [...(s.pagamentos || []), inserted]
            };
          }
          return s;
        }));
      }

      setPaymentSuccessMsg(`Pagamento registrado com sucesso para o mês ${monthFilter}.`);
      setTimeout(() => setPaymentSuccessMsg(null), 3000);

      const targetStudent = students.find(s => s.id === alunoId);
      if (targetStudent) {
        await notifyPaymentConfirmation(
          targetStudent,
          monthFilter,
          `R$ ${VALOR_MENSALIDADE.toFixed(2).replace('.', ',')}`,
          todayStr
        );
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Não foi possível registrar o pagamento direto.'));
    }
  };

  const handleRemovePayment = (alunoId: number, paymentId: number) => {
    setPendingRemovePayment({ alunoId, paymentId });
  };

  const handleConfirmRemovePayment = async () => {
    if (!pendingRemovePayment) return;
    const { alunoId, paymentId } = pendingRemovePayment;
    setIsRemovingPayment(true);

    try {
      await paymentService.removePayment(paymentId);

      setStudents(prev => prev.map(s => {
        if (s.id === alunoId) {
          return {
            ...s,
            pagamentos: (s.pagamentos || []).filter(p => p.id !== paymentId)
          };
        }
        return s;
      }));

      setPaymentSuccessMsg("Pagamento removido com sucesso.");
      toast.success('Pagamento removido com sucesso.');
      setPendingRemovePayment(null);
      setTimeout(() => setPaymentSuccessMsg(null), 3000);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Não foi possível remover o pagamento.'));
    } finally {
      setIsRemovingPayment(false);
    }
  };

  const isStudentExempt = (student: Aluno) =>
    (student.modalidadePagamento || '').trim().toLowerCase() === 'isento';

  // Filtragem e paginação
  const filteredStudents = students
    .filter(student => student.status === 'Ativo')
    .filter(student => showExempt || !isStudentExempt(student))
    .filter(student => student.nome.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  const totalItems = filteredStudents.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedStudents = filteredStudents.slice(startIndex, startIndex + itemsPerPage);

  const handlePrevPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  const getCurrentPayment = (student: Aluno) => {
    return (student.pagamentos || []).find(p => p.mesRef === monthFilter);
  };

  const handleOpenHistory = (student: Aluno) => {
    setSelectedStudent(student);
    setShowHistoryModal(true);
  };

  const pendingStudentsForMonth = students.filter((s) => {
    if (s.status !== 'Ativo' || isStudentExempt(s)) return false;
    const pay = (s.pagamentos || []).find((p) => p.mesRef === monthFilter);
    return !pay || pay.status !== 'Pago';
  });

  const handleIndividualWhatsAppCharge = async (
    student: Aluno,
    refMes: string,
    valorNum: number,
    isOverdue: boolean
  ) => {
    setImportError(null);
    setPaymentSuccessMsg(null);
    const valorFmt = `R$ ${valorNum.toFixed(2).replace('.', ',')}`;

    const res = isOverdue
      ? await whatsappService.sendPaymentOverdueNotice(student, refMes, valorFmt)
      : await whatsappService.sendPaymentReminder(student, refMes, valorFmt);

    if (res.success) {
      const okMsg = `Mensagem enviada via WhatsApp para ${student.nome}.`;
      setPaymentSuccessMsg(okMsg);
      toast.success(okMsg);
      setTimeout(() => setPaymentSuccessMsg(null), 4000);
      return;
    }

    const errMsg = `Falha ao enviar WhatsApp para ${student.nome}: ${res.message || 'erro desconhecido.'}`;
    setImportError(errMsg);
    if (res.manualUrl && typeof window !== 'undefined') {
      if (window.confirm(`${errMsg}\n\nDeseja abrir o WhatsApp (wa.me) para enviar manualmente?`)) {
        window.open(res.manualUrl, '_blank', 'noopener,noreferrer');
      }
    } else {
      toast.error(errMsg);
    }
  };

  const handleBulkChargeMonth = async (channel: 'email' | 'whatsapp') => {
    if (pendingStudentsForMonth.length === 0) {
      setPaymentSuccessMsg(`Todos os alunos ativos já estão com ${monthFilter} pago!`);
      setTimeout(() => setPaymentSuccessMsg(null), 4000);
      return;
    }

    setBulkChargingChannel(channel);
    setBulkFallbackLinks([]);
    setImportError(null);
    setPaymentSuccessMsg(null);

    let okCount = 0;
    let failCount = 0;
    const fallbacks: Array<{ nome: string; url: string }> = [];

    for (const student of pendingStudentsForMonth) {
      const pay = (student.pagamentos || []).find((p) => p.mesRef === monthFilter);
      const valorNum = pay?.valor || VALOR_MENSALIDADE;
      const valorFmt = `R$ ${valorNum.toFixed(2).replace('.', ',')}`;

      if (channel === 'email') {
        const res = await emailService.sendCampaignChargeEmail(
          student,
          `Mensalidade ${monthFilter}`,
          valorFmt,
          { chavePix: DEFAULT_PIX_KEY }
        );
        if (res.success) okCount += 1;
        else failCount += 1;
      } else {
        const res = await whatsappService.sendPaymentReminder(student, monthFilter, valorFmt);
        if (res.success) {
          okCount += 1;
        } else {
          failCount += 1;
          const target = resolveStudentWhatsAppTarget(student);
          if (target.phone) {
            const msg =
              pay?.status === 'Atrasado'
                ? WhatsAppMessageBuilders.paymentOverdue(student.nome, monthFilter, valorFmt, target)
                : WhatsAppMessageBuilders.paymentReminder(student.nome, monthFilter, valorFmt, target);
            fallbacks.push({
              nome: student.nome,
              url: buildWhatsAppUrl(target.phone, msg),
            });
          }
        }
      }
    }

    setBulkFallbackLinks(fallbacks);
    setBulkChargingChannel(null);
    setPaymentSuccessMsg(
      channel === 'email'
        ? `Cobrança de ${monthFilter} por E-mail: ${okCount} enviado(s), ${failCount} falha(s)/sem e-mail.`
        : `Cobrança de ${monthFilter} por WhatsApp (API): ${okCount} enviado(s), ${failCount} pendente(s) para envio manual.`
    );
  };

  return (
    <div className="space-y-8 animate-fade-in text-left">
      {/* Header */}
      <PageHeader
        title="Financeiro e Mensalidades"
        subtitle="Acompanhe faturas, mensalidades e registre pagamentos dos alunos ativos."
        icon={Wallet}
        actions={
          activeTab === 'mensalidades' ? (
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={handleExportCSV}
                className="btn-obsidian text-xs uppercase font-bold tracking-wider px-4 py-2 focus-ring"
                title={`Exportar registros de ${monthFilter} para CSV`}
                type="button"
              >
                Exportar CSV
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleImportCSV}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="btn-gold text-xs uppercase font-bold tracking-wider px-4 py-2 focus-ring"
                title="Importar registros em lote de faturas"
                type="button"
              >
                Importar CSV
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Seletor de Abas */}
      <div className="flex items-center gap-2 border-b border-obsidian-850 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('mensalidades')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
            activeTab === 'mensalidades'
              ? 'bg-gold-500 text-obsidian-950 shadow-md'
              : 'bg-obsidian-900/60 text-slate-400 hover:text-slate-200 border border-obsidian-800'
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
          Mensalidades
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('campanhas')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
            activeTab === 'campanhas'
              ? 'bg-gold-500 text-obsidian-950 shadow-md'
              : 'bg-obsidian-900/60 text-slate-400 hover:text-slate-200 border border-obsidian-800'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          Campanhas & Vendas
        </button>
      </div>

      {activeTab === 'campanhas' ? (
        <CampaignsTab students={students} />
      ) : (
        <>

      {/* Barra de Cobrança em Lote do Mês */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-obsidian-900/50 border border-obsidian-850">
        <div className="text-xs">
          <span className="font-black uppercase tracking-wider text-slate-200">
            Cobrança em Lote ({monthFilter})
          </span>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {pendingStudentsForMonth.length} aluno(s) ativo(s) com pagamento pendente ou sem fatura neste mês.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleBulkChargeMonth('email')}
            disabled={bulkChargingChannel !== null || pendingStudentsForMonth.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 text-[10px] font-black uppercase tracking-wider disabled:opacity-50"
          >
            <Mail className="w-3.5 h-3.5" />
            {bulkChargingChannel === 'email' ? 'Enviando...' : 'Cobrar Pendentes (E-mail)'}
          </button>
          <button
            type="button"
            onClick={() => void handleBulkChargeMonth('whatsapp')}
            disabled={bulkChargingChannel !== null || pendingStudentsForMonth.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase tracking-wider disabled:opacity-50"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            {bulkChargingChannel === 'whatsapp' ? 'Enviando...' : 'Cobrar Pendentes (WPP)'}
          </button>
        </div>
      </div>

      {bulkFallbackLinks.length > 0 && (
        <div className="p-4 rounded-xl bg-obsidian-900/70 border border-amber-500/30 space-y-2">
          <p className="text-xs font-bold text-amber-400">
            Links manuais do WhatsApp para mensalidades pendentes ({bulkFallbackLinks.length}):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto">
            {bulkFallbackLinks.map((item, idx) => (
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

      {paymentSuccessMsg && (
        <div className="flex items-start gap-2.5 p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-emerald-450 text-xs animate-fade-in">
          <Check className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{paymentSuccessMsg}</span>
        </div>
      )}

      {importError && (
        <div className="flex items-start gap-2.5 p-3.5 bg-red-500/10 border border-red-500/25 rounded-xl text-red-400 text-xs animate-shake">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{importError}</span>
        </div>
      )}

      {/* Seletor de Referência de Mês/Ano */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-obsidian-900/40 border border-obsidian-850/60 rounded-2xl p-5 shadow-xl backdrop-blur-md">
        <div>
          <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
            Ano de Referência
          </label>
          <select
            value={yearFilter}
            onChange={(e) => {
              const y = e.target.value;
              setYearFilter(y);
              setMonthFilter(getDefaultMonth(y));
              setSelectedHistoryMonth(getDefaultMonth(y));
              setCurrentPage(1);
            }}
            className="input-premium w-full bg-obsidian-950/70 text-slate-205 cursor-pointer font-bold"
          >
            {availableYears.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
            Mês de Referência
          </label>
          <select
            value={monthFilter}
            onChange={(e) => {
              setMonthFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="input-premium w-full bg-obsidian-950/70 text-slate-205 cursor-pointer font-bold"
          >
            {availableMonths.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div className="bg-obsidian-950/50 border border-obsidian-850/60 p-4 rounded-xl flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold uppercase tracking-wider text-[10px] text-slate-500">Valor Mensalidade:</span>
          <strong className="text-gold-450 font-mono text-base">R$ {VALOR_MENSALIDADE.toFixed(2).replace('.', ',')}</strong>
        </div>
      </div>

      {/* Indicadores Consolidados */}
      <FinancialSummary
        monthFilter={monthFilter}
        yearFilter={yearFilter}
        totalRecebidoMes={totalRecebidoMes}
        totalRecebidoMesAdulto={totalRecebidoMesAdulto}
        totalRecebidoMesKids={totalRecebidoMesKids}
        totalAnoRecebido={totalAnoRecebido}
        totalAnoRecebidoAdulto={totalAnoRecebidoAdulto}
        totalAnoRecebidoKids={totalAnoRecebidoKids}
      />

      {/* Listagem de Alunos e Ações Financeiras */}
      <div className="bg-obsidian-900/30 border border-obsidian-850/60 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md">
        <div className="px-6 py-4 border-b border-obsidian-850/80 bg-obsidian-950/40 flex flex-wrap items-center justify-between gap-4">
          <div className="relative w-full sm:w-80 group">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-550 group-focus-within:text-slate-350 transition-colors">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Buscar aluno ativo..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="input-premium pl-10 w-full"
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-[11px] font-bold text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showExempt}
                onChange={(e) => {
                  setShowExempt(e.target.checked);
                  setCurrentPage(1);
                }}
                className="rounded border-obsidian-700 bg-obsidian-950 text-sky-500 focus:ring-0"
              />
              Exibir isentos
            </label>
            <span className="text-[10px] text-slate-550 font-bold uppercase tracking-wider">
              Mostrando {filteredStudents.length} aluno(s) ativo(s)
            </span>
          </div>
        </div>

        <div className="table-responsive-wrapper overflow-x-auto min-w-0 max-w-full border border-obsidian-850/60">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-obsidian-850/80 text-[10px] font-bold uppercase tracking-widest text-slate-450 bg-obsidian-950/40">
                <th className="px-6 py-4">Nome do Aluno</th>
                <th className="px-6 py-4">Turma</th>
                <th className="px-6 py-4 text-center">Fatura {monthFilter}</th>
                <th className="px-6 py-4 text-right">Ações Rápidas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian-900/40 text-xs text-slate-305">
              {paginatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-12 text-slate-500 font-semibold uppercase tracking-wider">
                    Nenhum aluno ativo encontrado.
                  </td>
                </tr>
              ) : (
                paginatedStudents.map(student => {
                  const pay = getCurrentPayment(student);
                  const exempt = isStudentExempt(student);
                  return (
                    <tr key={student.id} className="hover:bg-obsidian-800/15 transition-colors group">
                      <td className="px-6 py-4 font-bold text-slate-200 group-hover:text-slate-100 transition-colors">
                        {student.nome}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-0.5 rounded text-[9.5px] font-black uppercase tracking-wider bg-obsidian-800 text-slate-400">
                          {student.turma}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {exempt ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-500/10 text-sky-400 border border-sky-500/20">
                            ISENTO
                          </span>
                        ) : pay ? (
                          pay.status === 'Pago' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-450 border border-emerald-500/15">
                              PAGO
                            </span>
                          ) : pay.status === 'Atrasado' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-red-500/10 text-red-400 border border-red-500/15">
                              ATRASADO
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/10 text-amber-450 border border-amber-500/15">
                              PENDENTE
                            </span>
                          )
                        ) : (
                          <span className="text-[10px] text-slate-600 font-bold uppercase tracking-wider italic">
                            Sem Fatura
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenHistory(student)}
                            className="p-2 rounded bg-obsidian-950 hover:bg-obsidian-900 border border-obsidian-900 text-slate-400 hover:text-slate-200 transition-all flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-wider"
                            title="Ver histórico completo de faturas"
                          >
                            <History className="w-3.5 h-3.5" /> Histórico
                          </button>

                          {exempt ? (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400/80 px-2">
                              Sem cobrança
                            </span>
                          ) : pay ? (
                            pay.status !== 'Pago' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const target = resolveStudentWhatsAppTarget(student);
                                    const valorNum = pay.valor || VALOR_MENSALIDADE;
                                    const valorFmt = `R$ ${valorNum.toFixed(2).replace('.', ',')}`;
                                    const refMes = pay.mesRef || monthFilter;
                                    const msg = pay.status === 'Atrasado'
                                      ? WhatsAppMessageBuilders.paymentOverdue(student.nome, refMes, valorFmt, target)
                                      : WhatsAppMessageBuilders.paymentReminder(student.nome, refMes, valorFmt, target);
                                    setPixModalData({
                                      student,
                                      titulo: `Mensalidade ${refMes}`,
                                      valor: valorNum,
                                      valorFormatado: valorFmt,
                                      whatsappMessage: msg,
                                      whatsappEventType: pay.status === 'Atrasado' ? 'cobranca_atraso' : 'lembrete_mensalidade',
                                    });
                                  }}
                                  className="p-2 rounded bg-gold-500/10 hover:bg-gold-500/20 border border-gold-500/25 text-gold-400 transition-all"
                                  title="Gerar QR Code Pix e cobrar"
                                >
                                  <QrCode className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleIndividualWhatsAppCharge(
                                    student,
                                    pay.mesRef || monthFilter,
                                    pay.valor || VALOR_MENSALIDADE,
                                    pay.status === 'Atrasado'
                                  )}
                                  className="p-2 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-400 transition-all"
                                  title={student.turma === 'Kids' ? 'Cobrar responsável via WhatsApp' : 'Enviar cobrança via WhatsApp'}
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                </button>
                                <input
                                  type="date"
                                  className="bg-obsidian-950 border border-obsidian-800 rounded px-2.5 py-1 text-[11px] text-slate-200 font-semibold focus:border-gold-550/50 outline-none cursor-pointer"
                                  title="Selecionar data e marcar como Pago"
                                  onChange={(e) => {
                                    if (e.target.value) {
                                      handleRegisterPaymentWithDate(student.id, pay.id, e.target.value);
                                      e.target.value = '';
                                    }
                                  }}
                                />
                              </>
                            ) : (
                              <button
                                onClick={() => handleRemovePayment(student.id, pay.id)}
                                className="px-3.5 py-1.5 rounded bg-red-500/10 border border-red-500/15 text-red-450 hover:bg-red-500/20 transition-all font-bold text-[9px] uppercase tracking-wider"
                                title="Excluir/Retirar pagamento do banco"
                              >
                                Retirar Pago
                              </button>
                            )
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const valorFmt = `R$ ${VALOR_MENSALIDADE.toFixed(2).replace('.', ',')}`;
                                  setPixModalData({
                                    student,
                                    titulo: `Mensalidade ${monthFilter}`,
                                    valor: VALOR_MENSALIDADE,
                                    valorFormatado: valorFmt,
                                    whatsappMessage: WhatsAppMessageBuilders.paymentReminder(
                                      student.nome,
                                      monthFilter,
                                      valorFmt,
                                      resolveStudentWhatsAppTarget(student)
                                    ),
                                    whatsappEventType: 'lembrete_mensalidade',
                                  });
                                }}
                                className="p-2 rounded bg-gold-500/10 hover:bg-gold-500/20 border border-gold-500/25 text-gold-400 transition-all"
                                title="Gerar QR Code Pix e cobrar"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleIndividualWhatsAppCharge(
                                  student,
                                  monthFilter,
                                  VALOR_MENSALIDADE,
                                  false
                                )}
                                className="p-2 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-400 transition-all"
                                title={student.turma === 'Kids' ? 'Cobrar responsável via WhatsApp' : 'Enviar lembrete via WhatsApp'}
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleRegisterPaidDirectly(student.id)}
                                className="px-3.5 py-1.5 rounded bg-gold-500/10 border border-gold-500/20 text-gold-450 hover:bg-gold-500/20 transition-all font-bold text-[9px] uppercase tracking-wider"
                                title="Marcar diretamente como Pago no mês atual"
                              >
                                Registrar Pago
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-obsidian-850/80 bg-obsidian-950/20">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
              Página {currentPage} de {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className="btn-obsidian py-1.5 px-3 text-[10px] uppercase font-black tracking-widest disabled:opacity-50"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Ant
              </button>
              <button
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className="btn-obsidian py-1.5 px-3 text-[10px] uppercase font-black tracking-widest disabled:opacity-50"
              >
                Próx <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Histórico Completo de Faturas */}
      {showHistoryModal && selectedStudent && (
        <PaymentHistoryModal
          isOpen={showHistoryModal}
          onClose={() => {
            setShowHistoryModal(false);
            setSelectedStudent(null);
          }}
          student={selectedStudent}
          selectedHistoryMonth={selectedHistoryMonth}
          setSelectedHistoryMonth={setSelectedHistoryMonth}
          VALOR_MENSALIDADE={VALOR_MENSALIDADE}
        />
      )}
        </>
      )}

      <PixChargeModal data={pixModalData} onClose={() => setPixModalData(null)} />

      <ConfirmDialog
        isOpen={pendingRemovePayment !== null}
        title="Remover pagamento"
        description="Tem certeza de que deseja remover este registro de pagamento? A mensalidade voltará a constar como pendente."
        confirmLabel="Remover pagamento"
        cancelLabel="Cancelar"
        variant="danger"
        isLoading={isRemovingPayment}
        onConfirm={() => {
          void handleConfirmRemovePayment();
        }}
        onCancel={() => setPendingRemovePayment(null)}
      />
    </div>
  );
};
export default FinancialPage;
