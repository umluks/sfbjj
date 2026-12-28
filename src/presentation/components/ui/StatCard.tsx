import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: LucideIcon;
  tone?: 'default' | 'gold' | 'success' | 'warning' | 'danger';
  onClick?: () => void;
  actionLabel?: string;
}

const TONE_MAP: Record<NonNullable<StatCardProps['tone']>, { iconBox: string; value: string; border: string }> = {
  default: {
    iconBox: 'bg-[#222222] border-[#949494]/25 text-ink-secondary',
    value: 'text-[#F5F5F5]',
    border: 'border-[#949494]/20 hover:border-[#949494]/40',
  },
  gold: {
    iconBox: 'bg-[#D4AF37]/15 border-[#D4AF37]/35 text-[#D4AF37]',
    value: 'text-[#D4AF37]',
    border: 'border-[#D4AF37]/30 hover:border-[#D4AF37]/60',
  },
  success: {
    iconBox: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
    value: 'text-emerald-400',
    border: 'border-emerald-500/25 hover:border-emerald-500/50',
  },
  warning: {
    iconBox: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
    value: 'text-amber-400',
    border: 'border-amber-500/25 hover:border-amber-500/50',
  },
  danger: {
    iconBox: 'bg-red-500/15 border-red-500/30 text-red-400',
    value: 'text-red-400',
    border: 'border-red-500/25 hover:border-red-500/50',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  helper,
  icon: Icon,
  tone = 'default',
  onClick,
  actionLabel,
}) => {
  const styles = TONE_MAP[tone];
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left bg-[#181818] border rounded-xl p-4 sm:p-5 shadow-lg transition-all duration-200 ${styles.border} ${
        onClick ? 'cursor-pointer hover:bg-[#1F1F1F] active:scale-[0.99] focus-ring' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted truncate">
            {label}
          </p>
          <p className={`text-2xl sm:text-3xl font-extrabold mt-1.5 tracking-tight ${styles.value}`}>
            {value}
          </p>
        </div>
        <div className={`p-2.5 rounded-xl border shrink-0 ${styles.iconBox}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {(helper || actionLabel) && (
        <div className="mt-3 pt-2.5 border-t border-[#949494]/15 flex items-center justify-between gap-2 text-xs">
          <span className="text-ink-secondary truncate">{helper}</span>
          {actionLabel && (
            <span className="text-[#D4AF37] font-bold shrink-0">{actionLabel}</span>
          )}
        </div>
      )}
    </Wrapper>
  );
};

export default StatCard;
