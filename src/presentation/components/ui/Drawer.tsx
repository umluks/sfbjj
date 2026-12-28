import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  badge,
  children,
  footer,
}) => {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-md bg-[#181818] border-l border-[#777777]/30 h-full flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-[#777777]/20 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {badge && (
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/35 mb-2">
                {badge}
              </span>
            )}
            <h2 id={titleId} className="text-lg font-extrabold text-[#F5F5F5] truncate">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-[#B8B8B8] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel lateral"
            className="p-2 rounded-lg text-[#B8B8B8] hover:text-[#F5F5F5] hover:bg-[#222222] transition-colors focus-ring shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">{children}</div>

        {footer && (
          <div className="px-6 py-4 border-t border-[#777777]/20 bg-[#111111]/60">{footer}</div>
        )}
      </div>
    </div>
  );
};

export default Drawer;
