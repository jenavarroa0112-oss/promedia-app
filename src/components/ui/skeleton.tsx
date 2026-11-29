import React from 'react';

export function Skeleton({
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`animate-shimmer rounded-[var(--radius-element)] ${className}`}
      {...props}
    />
  );
}

/**
 * High-fidelity Skeleton Pre-render for Promedia.
 * Faithfully mirrors the header, hero average metric, stat chips,
 * and subject cards with fluid Astryx shimmer effect.
 */
export function AppSkeletonPreRender() {
  return (
    <div className="w-full space-y-6 animate-fade-in" aria-busy="true" aria-label="Cargando contenido">
      {/* Header skeleton */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44 sm:w-56" />
          <Skeleton className="h-3.5 w-32 sm:w-40" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-24 rounded-[var(--radius-element)]" />
          <Skeleton className="h-9 w-28 rounded-[var(--radius-element)]" />
        </div>
      </div>

      {/* Hero Metric Card Skeleton */}
      <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-low)] sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <div className="flex items-baseline gap-3">
              <Skeleton className="h-12 w-28 rounded-[var(--radius-element)] sm:h-14 sm:w-32" />
              <Skeleton className="h-4 w-36" />
            </div>
            <Skeleton className="h-3.5 w-52" />
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
            <Skeleton className="h-7 w-28 rounded-full" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>

        {/* Progress bar shimmer */}
        <div className="mt-5 pt-4 border-t border-[var(--color-border)]">
          <div className="flex items-center justify-between mb-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-12" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
      </div>

      {/* Secondary Metric Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-[var(--radius-container)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 space-y-2"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-4 rounded-full" />
            </div>
            <Skeleton className="h-6 w-20" />
          </div>
        ))}
      </div>

      {/* Section Header */}
      <div className="flex items-center justify-between pt-2">
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-3 w-48" />
        </div>
        <Skeleton className="h-8 w-24 rounded-[var(--radius-element)]" />
      </div>

      {/* Subject Cards Pre-render Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[1, 2, 3, 4].map((card) => (
          <div
            key={card}
            className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-4 shadow-[var(--shadow-low)]"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-[var(--radius-element)]" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32 sm:w-40" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="h-6 w-14 rounded-full" />
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-10" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border)]">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-4 w-16 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      {/* Subtle bottom indicator */}
      <div className="flex items-center justify-center gap-2 pt-2 text-xs text-[var(--color-text-muted)]">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--color-brand)] animate-ping" />
        <span>Sincronizando tus materias y notas...</span>
      </div>
    </div>
  );
}
