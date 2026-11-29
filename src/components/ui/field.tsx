import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';

const controlBase =
  'w-full rounded-[var(--radius-element,8px)] border bg-[var(--color-surface)] px-3.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--color-brand)] focus:shadow-[0_0_0_2px_var(--color-brand-soft)]';

export function controlClasses(invalid = false, className = '') {
  return `${controlBase} ${invalid ? 'border-[var(--color-danger)] focus:border-[var(--color-danger)]' : 'border-[var(--color-border)]'} ${className}`;
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(function Input({ invalid, className = '', ...props }, ref) {
  return <input ref={ref} aria-invalid={invalid || undefined} className={controlClasses(invalid, `h-9 ${className}`)} {...props} />;
});

export function Select({
  invalid,
  className = '',
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return <select className={controlClasses(invalid, `h-9 px-3 ${className}`)} {...props} />;
}

/** Etiqueta + control + ayuda. El control recibe el id generado vía render-prop. */
export function Field({
  label,
  hint,
  children,
  className = '',
}: {
  label: string;
  hint?: React.ReactNode;
  children: (id: string) => React.ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-[var(--color-text-primary)]">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1 text-[11px] leading-snug text-[var(--color-text-muted)]">{hint}</p>}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-[var(--radius-control)] border border-[var(--color-danger)]/40 bg-[var(--color-danger-soft)] p-3 text-xs text-[var(--color-danger)]"
    >
      <AlertCircle size={14} className="mt-px shrink-0" />
      <span>{message}</span>
    </div>
  );
}

/** Interruptor accesible (role="switch"). */
export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-start justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3 text-left"
    >
      <span>
        <span className="block text-xs font-semibold text-[var(--color-text-primary)]">{label}</span>
        {description && <span className="mt-0.5 block text-[11px] text-[var(--color-text-muted)]">{description}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors duration-150 ${
          checked ? 'bg-[var(--color-brand)]' : 'bg-[var(--color-border-strong)]'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-150 ${
            checked ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}
