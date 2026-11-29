import React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary:
    'bg-[var(--color-brand-solid)] text-[var(--color-on-brand)] hover:bg-[var(--color-brand-solid-hover)] shadow-[var(--shadow-low)] active:scale-[0.96] active:brightness-95 active:shadow-none',
  secondary:
    'border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-overlay-hover)] active:scale-[0.96] active:bg-[var(--color-overlay-pressed)]',
  ghost:
    'text-[var(--color-text-secondary)] hover:bg-[var(--color-overlay-hover)] hover:text-[var(--color-text-primary)] active:scale-[0.96] active:bg-[var(--color-overlay-pressed)]',
  danger: 'bg-[var(--color-danger)] text-white hover:brightness-110 shadow-[var(--shadow-low)] active:scale-[0.96] active:brightness-95 active:shadow-none',
};

// Astryx size tokens: sm=28px, md=36px, lg=42px
const sizes: Record<Size, string> = {
  sm: 'h-7 px-3 text-[var(--font-size-xs,0.625rem)] gap-1.5 rounded-full font-semibold',
  md: 'h-9 px-4 text-[var(--font-size-sm,0.75rem)] gap-2 rounded-full font-semibold',
  lg: 'h-[42px] px-5 text-[var(--font-size-base,0.875rem)] gap-2 rounded-full font-semibold',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
}

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  block = false,
  className = '',
}: { variant?: Variant; size?: Size; block?: boolean; className?: string } = {}) {
  return `inline-flex items-center justify-center font-semibold whitespace-nowrap select-none transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.93] active:duration-75 disabled:pointer-events-none disabled:opacity-40 ${variants[variant]} ${sizes[size]} ${block ? 'w-full' : ''} ${className}`;
}

export function Button({ variant, size, block, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, block, className })} {...props} />;
}

export function IconButton({
  label,
  tone = 'default',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: 'default' | 'danger' }) {
  const toneClass =
    tone === 'danger'
      ? 'hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] active:bg-[var(--color-danger-soft)]'
      : 'hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)] active:bg-[var(--color-overlay-pressed)]';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-muted)] select-none transition-all duration-180 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-90 ${toneClass} ${className}`}
      {...props}
    />
  );
}
