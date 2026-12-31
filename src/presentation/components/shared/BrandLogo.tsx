import React from 'react';
import logoDark from '@/assets/logo-d61-dark.png';
import logoLight from '@/assets/logo-d61-light.png';
import logoIcon from '@/assets/logo-d61-icon.png';

export type BrandLogoVariant = 'dark' | 'light' | 'mark';

interface BrandLogoProps {
  /**
   * 'dark': logo branca para fundos escuros (#111111)
   * 'light': logo preta para fundos claros (#F5F5F5)
   * 'mark': monograma compacto quadrado D61 para ícones/sidebar colapsada
   */
  variant?: BrandLogoVariant;
  alt?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}

const LOGO_SRC: Record<BrandLogoVariant, string> = {
  dark: logoDark,
  light: logoLight,
  mark: logoIcon,
};

const DEFAULT_ALT: Record<BrandLogoVariant, string> = {
  dark: 'Distrito61 BJJ — Lucas dos Anjos Team — Brazilian Jiu-Jitsu',
  light: 'Distrito61 BJJ — Lucas dos Anjos Team — Brazilian Jiu-Jitsu',
  mark: 'Distrito61 BJJ — Brazilian Jiu-Jitsu',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  alt,
  className = 'h-10 w-auto',
  loading = 'eager',
}) => {
  return (
    <img
      src={LOGO_SRC[variant]}
      alt={alt ?? DEFAULT_ALT[variant]}
      loading={loading}
      decoding="async"
      className={`object-contain select-none ${
        variant === 'dark'
          ? 'drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]'
          : variant === 'mark'
          ? 'drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]'
          : ''
      } ${className}`}
    />
  );
};

export default BrandLogo;
