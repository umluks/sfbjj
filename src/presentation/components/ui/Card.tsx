import React from 'react';

export type CardTone = 'dark' | 'elevated' | 'light';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const TONE_CLASSES: Record<CardTone, string> = {
  dark: 'bg-[#181818] text-[#F5F5F5] border-[#777777]/20',
  elevated: 'bg-[#222222] text-[#F5F5F5] border-[#777777]/30',
  light: 'bg-[#F5F5F5] text-[#111111] border-[#777777]/25',
};

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: 'p-0',
  sm: 'p-3 sm:p-4',
  md: 'p-4 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export const Card: React.FC<CardProps> = ({
  tone = 'dark',
  padding = 'md',
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      className={`rounded-xl border transition-colors duration-200 max-w-full min-w-0 ${TONE_CLASSES[tone]} ${PADDING_CLASSES[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
