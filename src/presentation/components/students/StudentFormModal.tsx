import React, { useState } from 'react';
import type { Aluno, Belt, Degree, Gender, GraduacaoHistorico } from '@/domain/models/student';
import { BAIRROS_DF, BELT_RANKS, sortGraduacoesDesc } from '@/constants';
import { getBeltsByAge, getBjjAge, getTurmaByAge } from '@/application/services/diplomaService';
import { formatCPF, formatPhone, formatMonthYear } from '@/utils/formatters';
import { getErrorMessage } from '@/utils/errorMessage';
import { compressImage } from '@/utils/imageCompressor';
import { BeltBadge } from '@/presentation/components/shared/BeltBadge';
import { Shield, X, Heart, User, AlertCircle } from 'lucide-react';

const parseSafeDate = (dateStr: string): Date => {
  if (!dateStr) return new Date();
  
  if (/^\d{4}-\d{2}$/.test(dateStr)) {
    const [year, month] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, 15);
  }
  
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split('/').map(Number);
    return new Date(year, month - 1, day);
  }
  
  return new Date(dateStr);
};

const getDurationFriendly = (startDateStr: string, endDateStr: string): string => {
  const start = parseSafeDate(startDateStr);
  const end = parseSafeDate(endDateStr);
  
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  const days = end.getDate() - start.getDate();
  
  if (days < 0) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  
  if (years < 0 || (years === 0 && months === 0)) {
    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return '0 meses';
    if (diffDays < 30) return 'Menos de 1 mês';
    return '1 mês';
  }
  
  const parts: string[] = [];
  if (years > 0) {
    parts.push(years === 1 ? '1 ano' : `${years} anos`);
  }
  if (months > 0) {
    parts.push(months === 1 ? '1 mês' : `${months} meses`);
  }
  
  return parts.join(' e ');
};

const getLocalTodayStr = (): string => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isValidCPF = (value: string): boolean => {
  const cleanCPF = value.replace(/\D/g, '');
  if (cleanCPF.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cleanCPF)) return false;
  
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(cleanCPF.charAt(9))) return false;
  
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleanCPF.charAt(i)) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(cleanCPF.charAt(10))) return false;
  
  return true;
};


interface StudentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingStudent: Aluno | null;
  onSave: (studentData: Partial<Aluno>) => Promise<void>;
  isTeacher: boolean;
  isReadOnly?: boolean;
}

const getInitialUltimaGraduacaoMonth = (ug?: string): string => {
  if (!ug) return '';
  if (ug.includes('/')) {
    const p = ug.split('/');
    if (p.length === 3) return `${p[2]}-${p[1].padStart(2, '0')}`;
  } else if (ug.includes('-')) {
    return ug.substring(0, 7);
  }
  return '';
};

export const StudentFormModal: React.FC<StudentFormModalProps> = (props) => {
  if (!props.isOpen) return null;
  return (
    <StudentFormModalContent
      key={props.editingStudent?.id ?? 'new'}
      onClose={props.onClose}
      editingStudent={props.editingStudent}
      onSave={props.onSave}
      isTeacher={props.isTeacher}
      isReadOnly={props.isReadOnly}
    />
  );
};

const StudentFormModalContent: React.FC<Omit<StudentFormModalProps, 'isOpen'>> = ({
  onClose,
  editingStudent,
  onSave,
  isTeacher,
  isReadOnly = false
}) => {
  const todayDefault = new Date().toISOString().split('T')[0];

  // Estados do formulário
  const [nome, setNome] = useState(editingStudent?.nome ?? '');
  const [cpf, setCpf] = useState(editingStudent?.cpf || '');
  const [dataNascimento, setDataNascimento] = useState(editingStudent?.dataNascimento || '');
  const [telefone, setTelefone] = useState(editingStudent ? formatPhone(editingStudent.telefone || '') : '');
  const [email, setEmail] = useState(editingStudent?.email || '');
  const [genero, setGenero] = useState<Gender>(editingStudent?.genero || 'Masculino');
  const [dataMatricula] = useState(editingStudent?.dataMatricula || todayDefault);
  const [bairro, setBairro] = useState(editingStudent?.bairro || '');
  const [faixa, setFaixa] = useState<Belt>(editingStudent?.faixa || 'Branca');
  const [graus, setGraus] = useState<Degree>(editingStudent?.graus || 0);
  const [role] = useState<'admin' | 'student' | 'teacher'>(editingStudent?.role || 'student');
  const [dataUltimaGraduacao, setDataUltimaGraduacao] = useState(
    getInitialUltimaGraduacaoMonth(editingStudent?.dataUltimaGraduacao)
  );
  const [contatoEmergenciaNome, setContatoEmergenciaNome] = useState(editingStudent?.contatoEmergenciaNome || '');
  const [contatoEmergenciaTel, setContatoEmergenciaTel] = useState(
    editingStudent ? formatPhone(editingStudent.contatoEmergenciaTel || '') : ''
  );
  const [status, setStatus] = useState<Aluno['status']>(editingStudent?.status || 'Ativo');
  const [modalidadePagamento, setModalidadePagamento] = useState<string>(
    editingStudent?.modalidadePagamento || 'Mensal'
  );
  const [turma, setTurma] = useState<'Kids' | 'Adulto'>(editingStudent?.turma || 'Adulto');
  const [fotoPerfil, setFotoPerfil] = useState(editingStudent?.fotoPerfil || '');
  const [peso, setPeso] = useState<string | number>(
    editingStudent && editingStudent.peso !== undefined && editingStudent.peso !== null ? editingStudent.peso : ''
  );
  const [historicoGraduacoes] = useState<GraduacaoHistorico[]>(editingStudent?.historicoGraduacoes || []);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const isDisabled = isReadOnly || isTeacher;
  const isStatusDisabled = isReadOnly;
  const canSave = !isReadOnly;

  const handleClose = () => {
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!nome || !dataNascimento) return;

    const cleanedCpf = cpf.replace(/\D/g, '');
    if (!cleanedCpf) {
      setErrorMsg('O CPF é obrigatório.');
      return;
    }
    if (!isValidCPF(cleanedCpf)) {
      setErrorMsg('CPF inválido. Por favor, digite um CPF válido.');
      return;
    }

    const age = getBjjAge(dataNascimento);

    if (age < 18) {
      if (!contatoEmergenciaNome.trim() || !contatoEmergenciaTel.trim()) {
        setErrorMsg('Para menores de idade, o Contato de Emergência (Nome e Telefone) é obrigatório.');
        return;
      }
    }

    const allowed = getBeltsByAge(dataNascimento);
    if (!allowed.includes(faixa)) {
      setErrorMsg(`A faixa "${faixa}" não é permitida para a idade de ${age} anos.`);
      return;
    }

    const dbUltimaGrad = dataUltimaGraduacao
      ? `${dataUltimaGraduacao}-01`
      : new Date().toISOString().split('T')[0];

    if (editingStudent) {
      const oldFaixa = editingStudent.faixa;
      const oldGraus = editingStudent.graus;

      if (BELT_RANKS[faixa] < BELT_RANKS[oldFaixa]) {
        setErrorMsg(`Não é permitido rebaixar a faixa do aluno de ${oldFaixa} para ${faixa}.`);
        return;
      }
      if (faixa === oldFaixa && graus < oldGraus) {
        setErrorMsg('Não é permitido diminuir a quantidade de graus do aluno.');
        return;
      }
    }

    try {
      await onSave({
        nome,
        cpf,
        dataNascimento,
        telefone,
        email,
        genero,
        dataMatricula,
        bairro,
        faixa,
        graus,
        role,
        dataUltimaGraduacao: dbUltimaGrad,
        contatoEmergenciaNome,
        contatoEmergenciaTel,
        status,
        modalidadePagamento,
        turma,
        fotoPerfil,
        peso: peso !== '' ? parseFloat(String(peso)) : undefined,
        historicoGraduacoes
      });
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, 'Erro ao salvar os dados do aluno.'));
    }
  };

  // Prepara histórico para exibição no modal
  const hasCurrentInHistory = (historicoGraduacoes || []).some(
    g => g.faixa === faixa && g.graus === graus
  );
  const displayHistory = [...(historicoGraduacoes || [])];
  if (!hasCurrentInHistory && faixa) {
    const resolvedData = dataUltimaGraduacao 
      ? (dataUltimaGraduacao.includes('-') && dataUltimaGraduacao.length === 7 ? `${dataUltimaGraduacao}-01` : dataUltimaGraduacao)
      : (dataMatricula || new Date().toISOString().substring(0, 10));
      
    displayHistory.push({
      id: -999,
      data: resolvedData,
      faixa: faixa,
      graus: graus
    });
  }

  const sortedHistory = [...displayHistory].sort(sortGraduacoesDesc);
  const todayStr = getLocalTodayStr();

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50 text-left">
      <div className="bg-obsidian-850 border border-obsidian-700/80 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl animate-scale-up">
        {/* Header do Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-obsidian-750 shrink-0 bg-obsidian-850 z-10 rounded-t-2xl">
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Shield className="w-5 h-5 text-gold-500" />
            {isReadOnly ? 'Visualizar Cadastro de Membro' : editingStudent ? (isTeacher ? 'Gestão de Status do Aluno' : 'Editar Cadastro de Membro') : 'Cadastrar Novo Membro'}
          </h2>
          <button
            onClick={handleClose}
            className="text-slate-400 hover:text-gold-550 p-1 transition-colors"
            type="button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs font-semibold flex items-center gap-2 animate-shake">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden">
          <div className="p-6 space-y-5 overflow-y-auto flex-1">
            {/* Seção 1: Dados Pessoais */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-gold-450 uppercase tracking-widest border-b border-obsidian-750 pb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Dados Pessoais
              </h3>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Nome Completo *</label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Nome e Sobrenome"
                  className="input-premium"
                  required
                  disabled={isDisabled}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Data de Nascimento *</label>
                  <input
                    type="date"
                    value={dataNascimento}
                    onChange={(e) => {
                      const newDate = e.target.value;
                      setDataNascimento(newDate);
                      const allowed = getBeltsByAge(newDate);
                      if (!allowed.includes(faixa)) {
                        setFaixa(allowed[0]);
                      }
                      if (newDate) {
                        setTurma(getTurmaByAge(newDate));
                      }
                    }}
                    className="input-premium"
                    required
                    disabled={isDisabled}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Bairro</label>
                  <select
                    value={bairro}
                    onChange={(e) => setBairro(e.target.value)}
                    className="input-premium bg-obsidian-950 text-slate-200"
                    disabled={isDisabled}
                  >
                    <option value="">Selecione o bairro...</option>
                    {bairro && !BAIRROS_DF.includes(bairro) && (
                      <option value={bairro}>{bairro}</option>
                    )}
                    {BAIRROS_DF.map((b: string) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Telefone (Contato) *</label>
                  <input
                    type="text"
                    value={telefone}
                    onChange={(e) => setTelefone(formatPhone(e.target.value))}
                    placeholder="(61) 99999-9999"
                    className="input-premium font-mono"
                    required
                    disabled={isDisabled}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">E-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@dominio.com"
                    className="input-premium"
                    disabled={isDisabled}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">CPF *</label>
                  <input
                    type="text"
                    value={cpf}
                    onChange={(e) => setCpf(formatCPF(e.target.value))}
                    placeholder="000.000.000-00"
                    className="input-premium font-mono"
                    disabled={isDisabled}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Gênero</label>
                  <select
                    value={genero}
                    onChange={(e) => setGenero(e.target.value as Gender)}
                    className="input-premium bg-obsidian-950 text-slate-200"
                    disabled={isDisabled}
                  >
                    <option value="Masculino">Masculino</option>
                    <option value="Feminino">Feminino</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Peso Atual (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="10"
                    max="250"
                    value={peso}
                    onChange={(e) => setPeso(e.target.value)}
                    placeholder="Ex: 75.5"
                    className="input-premium font-mono"
                    disabled={isDisabled}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Turma (Automática)</label>
                  <select
                    value={turma}
                    onChange={(e) => setTurma(e.target.value as 'Kids' | 'Adulto')}
                    className="input-premium bg-obsidian-950 text-slate-200 font-semibold opacity-75 cursor-not-allowed"
                    required
                    disabled={true}
                  >
                    <option value="Adulto">Adulto</option>
                    <option value="Kids">Kids</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Foto de Perfil */}
            <div className="border-t border-obsidian-750 pt-4 mt-4">
              <h3 className="text-xs font-bold text-gold-450 uppercase tracking-widest mb-3">Foto de Perfil</h3>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                {/* Preview */}
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-gold-500/25 bg-obsidian-950 flex items-center justify-center text-3xl shadow-inner select-none shrink-0">
                  {fotoPerfil ? (
                    fotoPerfil.length <= 2 ? (
                      <span>{fotoPerfil}</span>
                    ) : (
                      <img src={fotoPerfil} alt="Preview" className="w-full h-full object-cover" />
                    )
                  ) : (
                    <span className="text-slate-600">🥋</span>
                  )}
                </div>
                {/* Options */}
                {!isDisabled && (
                  <div className="flex-1 space-y-3 w-full">
                    <div className="flex flex-wrap gap-2 items-center">
                      <span className="text-xs text-slate-500 mr-1">Avatares padrão:</span>
                      <button type="button" onClick={() => setFotoPerfil('👦')} className={`p-1.5 rounded-lg border text-lg hover:bg-obsidian-700 transition-colors ${fotoPerfil === '👦' ? 'border-gold-500 bg-gold-500/10' : 'border-obsidian-700'}`}>👦</button>
                      <button type="button" onClick={() => setFotoPerfil('👨')} className={`p-1.5 rounded-lg border text-lg hover:bg-obsidian-700 transition-colors ${fotoPerfil === '👨' ? 'border-gold-500 bg-gold-500/10' : 'border-obsidian-700'}`}>👨</button>
                      <button type="button" onClick={() => setFotoPerfil('🧑')} className={`p-1.5 rounded-lg border text-lg hover:bg-obsidian-700 transition-colors ${fotoPerfil === '🧑' ? 'border-gold-500 bg-gold-500/10' : 'border-obsidian-700'}`}>🧑</button>
                      <button type="button" onClick={() => setFotoPerfil('👧')} className={`p-1.5 rounded-lg border text-lg hover:bg-obsidian-700 transition-colors ${fotoPerfil === '👧' ? 'border-gold-500 bg-gold-500/10' : 'border-obsidian-700'}`}>👧</button>
                      <button type="button" onClick={() => setFotoPerfil('👩')} className={`p-1.5 rounded-lg border text-lg hover:bg-obsidian-700 transition-colors ${fotoPerfil === '👩' ? 'border-gold-500 bg-gold-500/10' : 'border-obsidian-700'}`}>👩</button>
                      <button type="button" onClick={() => setFotoPerfil('👩‍🦰')} className={`p-1.5 rounded-lg border text-lg hover:bg-obsidian-700 transition-colors ${fotoPerfil === '👩‍🦰' ? 'border-gold-500 bg-gold-500/10' : 'border-obsidian-700'}`}>👩‍🦰</button>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-slate-500">Ou envie sua foto:</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              const compressed = await compressImage(file);
                              setFotoPerfil(compressed);
                            } catch (err) {
                              console.error('Erro ao comprimir imagem:', err);
                              // Fallback se falhar
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                if (event.target?.result) {
                                  setFotoPerfil(event.target.result as string);
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }
                        }}
                        className="text-xs text-slate-400 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-obsidian-800 file:text-slate-200 hover:file:bg-obsidian-750 file:cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Seção 2: Graduação Jiu-Jitsu */}
            <div className="space-y-4 pt-2">
              <h3 className="text-xs font-bold text-gold-450 uppercase tracking-widest border-b border-obsidian-750 pb-1.5 flex items-center gap-1.5">
                🥋 Graduação (BJJ)
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Graduação (Faixa Atual)</label>
                  <select
                    value={faixa}
                    onChange={(e) => setFaixa(e.target.value as Belt)}
                    className="input-premium bg-obsidian-950 text-slate-200"
                    disabled={isDisabled}
                  >
                    {getBeltsByAge(dataNascimento).map((b: Belt) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Graus (0 a 4)</label>
                  <select
                    value={graus}
                    onChange={(e) => setGraus(Number(e.target.value) as Degree)}
                    className="input-premium bg-obsidian-950 text-slate-200"
                    disabled={isDisabled}
                  >
                    <option value={0}>0 Grau</option>
                    <option value={1}>1 Grau</option>
                    <option value={2}>2 Graus</option>
                    <option value={3}>3 Graus</option>
                    <option value={4}>4 Graus</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Última Graduação</label>
                  <input
                    type="month"
                    value={dataUltimaGraduacao}
                    onChange={(e) => setDataUltimaGraduacao(e.target.value)}
                    className="input-premium"
                    disabled={isDisabled}
                  />
                </div>
              </div>
            </div>

            {/* Histórico de Graduações */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between border-b border-obsidian-750 pb-1.5">
                <h3 className="text-xs font-bold text-gold-450 uppercase tracking-widest flex items-center gap-1.5">
                  📜 Histórico de Graduações
                </h3>
              </div>
              <div className="border border-obsidian-750 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-obsidian-900 text-[10px] uppercase text-slate-400 border-b border-obsidian-750 font-bold">
                    <tr>
                      <th className="px-4 py-2.5">Data</th>
                      <th className="px-4 py-2.5">Faixa & Grau</th>
                      <th className="px-4 py-2.5">Tempo na Faixa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-obsidian-750/50 bg-obsidian-900/40">
                    {sortedHistory.length > 0 ? (
                      sortedHistory.map((grad, idx) => {
                        const nextGradData = idx === 0 ? todayStr : sortedHistory[idx - 1].data;
                        const tempoNaFaixa = getDurationFriendly(grad.data, nextGradData);
                        return (
                          <tr key={idx} className="hover:bg-obsidian-800/30 transition-colors">
                            <td className="px-4 py-3 whitespace-nowrap font-mono">
                              {formatMonthYear(grad.data)}
                            </td>
                            <td className="px-4 py-3">
                              <BeltBadge faixa={grad.faixa} graus={grad.graus} />
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-400">
                              {tempoNaFaixa}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={3} className="px-4 py-6 text-center text-slate-500 italic">
                          Nenhum histórico de graduação registrado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Seção 3: Emergência */}
            <div className="space-y-4 pt-2">
              <h3 className="text-xs font-bold text-gold-450 uppercase tracking-widest border-b border-obsidian-750 pb-1.5 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-red-500" /> Contato de Emergência {getBjjAge(dataNascimento) < 18 && <span className="text-xs text-red-400 normal-case font-normal">(Obrigatório para menores)</span>}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                    Nome de Emergência {getBjjAge(dataNascimento) < 18 && <span className="text-red-500 font-bold">*</span>}
                  </label>
                  <input
                    type="text"
                    value={contatoEmergenciaNome}
                    onChange={(e) => setContatoEmergenciaNome(e.target.value)}
                    placeholder="Nome do responsável / contato"
                    className="input-premium"
                    disabled={isDisabled}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                    Telefone de Emergência {getBjjAge(dataNascimento) < 18 && <span className="text-red-500 font-bold">*</span>}
                  </label>
                  <input
                    type="text"
                    value={contatoEmergenciaTel}
                    onChange={(e) => setContatoEmergenciaTel(formatPhone(e.target.value))}
                    placeholder="(61) 99999-9999"
                    className="input-premium font-mono"
                    disabled={isDisabled}
                  />
                </div>
              </div>
            </div>

            {/* Status Acadêmico e Modalidade Financeira */}
            <div className="flex flex-wrap items-center gap-4 pt-3">
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Status Acadêmico:</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Aluno['status'])}
                  disabled={isStatusDisabled}
                  className={`bg-obsidian-950 border rounded-xl px-3 py-1.5 text-xs font-bold transition-all focus:outline-none cursor-pointer ${
                    status === 'Ativo'
                      ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10'
                      : status === 'Pendente' || status === 'Aguardando'
                      ? 'border-orange-500/50 text-orange-400 bg-orange-500/10'
                      : 'border-red-500/50 text-red-400 bg-red-500/10'
                  }`}
                >
                  <option value="Ativo" className="bg-obsidian-900 text-emerald-400">Ativo</option>
                  <option value="Pendente" className="bg-obsidian-900 text-orange-400">Pendente (Aguardando Aprovação)</option>
                  <option value="Inativo" className="bg-obsidian-900 text-red-400">Inativo</option>
                </select>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Cobrança:</span>
                <select
                  value={modalidadePagamento}
                  onChange={(e) => setModalidadePagamento(e.target.value)}
                  disabled={isDisabled}
                  className={`bg-obsidian-950 border rounded-xl px-3 py-1.5 text-xs font-bold transition-all focus:outline-none cursor-pointer ${
                    modalidadePagamento === 'Isento'
                      ? 'border-sky-500/50 text-sky-400 bg-sky-500/10'
                      : 'border-gold-500/40 text-gold-400 bg-gold-500/10'
                  }`}
                >
                  <option value="Mensal" className="bg-obsidian-900 text-gold-400">Mensal (Cobrança normal)</option>
                  <option value="Isento" className="bg-obsidian-900 text-sky-400">Isento (Sem cobrança)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Footer do Modal */}
          <div className="flex justify-end gap-3 p-6 border-t border-obsidian-750 shrink-0 bg-obsidian-850 rounded-b-2xl">
            <button
              type="button"
              onClick={handleClose}
              className="btn-obsidian"
            >
              {!canSave ? 'Fechar' : 'Cancelar'}
            </button>
            {canSave && (
              <button
                type="submit"
                className="btn-gold px-6"
              >
                {editingStudent ? 'Salvar Alterações' : 'Confirmar Cadastro'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
export default StudentFormModal;
