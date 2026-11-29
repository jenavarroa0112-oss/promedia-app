import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  isClickable?: boolean;
  variant?: 'surface' | 'muted' | 'raised';
}

export function Card({
  children,
  className = '',
  isClickable = false,
  variant = 'surface',
  ...props
}: CardProps) {
  const bgClass =
    variant === 'muted'
      ? 'bg-[var(--color-surface-muted)]'
      : variant === 'raised'
      ? 'bg-[var(--color-surface-raised)] shadow-[var(--shadow-high)]'
      : 'bg-[var(--color-surface-card,var(--color-surface))] shadow-[var(--shadow-low)]';

  // Astryx: --radius-card 16px, border via --color-border
  const baseClasses = `rounded-[var(--radius-card,16px)] border border-[var(--color-border)] p-4 md:p-5 text-[var(--color-text-primary)] transition-[background-color,border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${bgClass}`;
  const clickableClasses = isClickable
    ? 'cursor-pointer select-none hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-med)] active:scale-[0.98]'
    : '';

  return (
    <div className={`${baseClasses} ${clickableClasses} ${className}`} {...props}>
      {children}
    </div>
  );
}
