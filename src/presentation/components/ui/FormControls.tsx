import React, { useId } from 'react';

interface BaseFieldProps {
  label?: string;
  helper?: string;
  error?: string;
  containerClassName?: string;
}

type InputProps = BaseFieldProps & React.InputHTMLAttributes<HTMLInputElement>;
type SelectProps = BaseFieldProps & React.SelectHTMLAttributes<HTMLSelectElement>;
type CheckboxProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
  helper?: string;
};

export const Input: React.FC<InputProps> = ({
  label,
  helper,
  error,
  id,
  className = '',
  containerClassName = '',
  ...props
}) => {
  const autoId = useId();
  const fieldId = id ?? autoId;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8]"
        >
          {label}
        </label>
      )}
      <input
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`w-full bg-[#111111] border rounded-lg px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#777777] focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37]/30 transition-colors disabled:opacity-50 ${
          error ? 'border-[#D4AF37]' : 'border-[#777777]/35 hover:border-[#777777]/60'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-[#D4AF37] font-medium">{error}</p>
      ) : (
        helper && <p className="text-xs text-[#777777]">{helper}</p>
      )}
    </div>
  );
};

export const Select: React.FC<SelectProps> = ({
  label,
  helper,
  error,
  id,
  className = '',
  containerClassName = '',
  children,
  ...props
}) => {
  const autoId = useId();
  const fieldId = id ?? autoId;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-[11px] font-bold uppercase tracking-wider text-[#B8B8B8]"
        >
          {label}
        </label>
      )}
      <select
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`w-full bg-[#111111] border rounded-lg px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37]/30 transition-colors disabled:opacity-50 ${
          error ? 'border-[#D4AF37]' : 'border-[#777777]/35 hover:border-[#777777]/60'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="text-xs text-[#D4AF37] font-medium">{error}</p>
      ) : (
        helper && <p className="text-xs text-[#777777]">{helper}</p>
      )}
    </div>
  );
};

export const Checkbox: React.FC<CheckboxProps> = ({
  label,
  helper,
  id,
  className = '',
  ...props
}) => {
  const autoId = useId();
  const fieldId = id ?? autoId;

  return (
    <label htmlFor={fieldId} className="inline-flex items-start gap-2.5 cursor-pointer select-none">
      <input
        id={fieldId}
        type="checkbox"
        className={`mt-0.5 w-4 h-4 rounded border-[#777777]/50 bg-[#111111] text-[#D4AF37] focus:ring-[#D4AF37] focus:ring-offset-[#111111] accent-[#D4AF37] ${className}`}
        {...props}
      />
      <span className="flex flex-col">
        <span className="text-sm font-medium text-[#F5F5F5]">{label}</span>
        {helper && <span className="text-xs text-[#777777]">{helper}</span>}
      </span>
    </label>
  );
};
