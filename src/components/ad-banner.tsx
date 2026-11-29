'use client';

import React from 'react';
import Link from 'next/link';
import { Crown } from 'lucide-react';
import { useIsPro } from '@/lib/stores/app-store';

interface AdBannerProps {
  placement?: 'dashboard-footer' | 'materias-footer';
}

export function AdBanner({ placement = 'dashboard-footer' }: AdBannerProps) {
  const isPro = useIsPro();
  const isHydrated = useIsProHydrated();

  if (!isHydrated || isPro) {
    return null;
  }

  return (
    <aside
      aria-label="Espacio publicitario"
      data-placement={placement}
      className="mx-auto flex min-h-[54px] w-full max-w-[460px] items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 px-3.5 py-2 text-xs text-[var(--color-text-muted)] transition-colors"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="rounded bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] border border-[var(--color-border)]">
          AD · 320×50
        </span>
        <span className="truncate text-[11px] text-[var(--color-text-secondary)]">
          Espacio publicitario — AdMob en la versión móvil
        </span>
      </div>

      <Link
        href="/pro"
        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-brand)] border border-[var(--color-border)] hover:border-[var(--color-brand)]/40 transition-colors"
      >
        <Crown size={11} />
        <span>Quitar</span>
      </Link>
    </aside>
  );
}

import { useAppStore } from '@/lib/stores/app-store';
function useIsProHydrated(): boolean {
  return useAppStore((s) => s.hydrated);
}
