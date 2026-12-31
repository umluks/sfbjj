import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Wrench } from 'lucide-react';
import {
  DEFAULT_MAINTENANCE_MESSAGE,
  type SystemConfig,
} from '@/domain/models/systemConfig';
import { systemConfigService } from '@/application/services/systemConfigService';
import { getErrorMessage } from '@/utils/errorMessage';
import { Button, Modal, useToast } from '@/presentation/components/ui';

interface MaintenanceControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SystemConfig;
  adminName?: string;
  onUpdated: (config: SystemConfig) => void;
}

export const MaintenanceControlModal: React.FC<MaintenanceControlModalProps> = ({
  isOpen,
  onClose,
  config,
  adminName,
  onUpdated,
}) => {
  const toast = useToast();
  const [message, setMessage] = useState(config.mensagemManutencao);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMessage(config.mensagemManutencao || DEFAULT_MAINTENANCE_MESSAGE);
    }
  }, [isOpen, config.mensagemManutencao]);

  const handleSave = async (nextState: boolean) => {
    setIsSaving(true);
    try {
      const updated = await systemConfigService.setMaintenanceMode(
        nextState,
        message,
        adminName,
      );
      onUpdated(updated);
      toast.success(
        nextState
          ? 'Modo manutenção ativado. Apenas administradores têm acesso.'
          : 'Modo manutenção desativado. Site e sistema liberados.',
      );
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Erro ao atualizar modo manutenção.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Modo Manutenção"
      subtitle="Controle o acesso público e de alunos/professores em tempo real."
    >
      <div className="space-y-4">
        <div
          className={`p-3.5 rounded-xl border flex items-start gap-3 ${
            config.emManutencao
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
              : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
          }`}
        >
          {config.emManutencao ? (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="text-xs space-y-1">
            <p className="font-bold uppercase tracking-wider">
              Status atual: {config.emManutencao ? 'EM MANUTENÇÃO' : 'ONLINE'}
            </p>
            <p className="opacity-90">
              {config.emManutencao
                ? 'O site público, alunos e professores estão vendo a tela de manutenção. Administradores continuam com acesso completo.'
                : 'O site público e todos os perfis autenticados estão operando normalmente.'}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="maintenance-message"
            className="block text-xs font-bold uppercase tracking-wider text-[#B8B8B8]"
          >
            Mensagem exibida na tela de manutenção
          </label>
          <textarea
            id="maintenance-message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={DEFAULT_MAINTENANCE_MESSAGE}
            className="w-full rounded-xl bg-[#111111] border border-[#777777]/30 px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          {config.emManutencao ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleSave(true)}
                disabled={isSaving}
              >
                Atualizar Mensagem
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleSave(false)}
                disabled={isSaving}
              >
                Desativar Manutenção
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleSave(true)}
              disabled={isSaving}
            >
              <Wrench className="w-4 h-4 mr-1.5" />
              Ativar Manutenção
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default MaintenanceControlModal;
