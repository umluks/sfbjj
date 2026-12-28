import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'light' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#D4AF37] hover:bg-[#B89428] text-[#111111] border border-[#D4AF37] hover:border-[#B89428] font-bold',
  secondary:
    'bg-[#181818] hover:bg-[#222222] text-[#F5F5F5] border border-[#777777]/35 hover:border-[#F5F5F5]/50 font-semibold',
  light:
    'bg-[#F5F5F5] hover:bg-[#E8E8E8] text-[#111111] border border-[#F5F5F5] font-bold',
  ghost:
    'bg-transparent hover:bg-[#222222] text-[#B8B8B8] hover:text-[#F5F5F5] border border-transparent font-medium',
  danger:
    'bg-[#222222] hover:bg-[#2A2A2A] text-[#F5F5F5] border border-[#F5F5F5]/40 hover:border-[#D4AF37] font-bold',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-xs sm:text-sm rounded-lg gap-2',
  lg: 'px-6 py-3.5 text-xs sm:text-sm rounded-xl gap-2.5',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus-ring ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {isLoading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : leftIcon}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
};

export default Button;
