import React from 'react';

export type BadgeVariant = 'default' | 'gold' | 'light' | 'muted';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-[#222222] text-[#F5F5F5] border-[#777777]/30',
  gold: 'bg-[#D4AF37]/15 text-[#D4AF37] border-[#D4AF37]/40',
  light: 'bg-[#F5F5F5] text-[#111111] border-[#F5F5F5]',
  muted: 'bg-[#181818] text-[#B8B8B8] border-[#777777]/25',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  children,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;
