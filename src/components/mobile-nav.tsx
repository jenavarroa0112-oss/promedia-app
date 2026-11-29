'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gauge, BookOpen, Calculator, Settings, Crown } from 'lucide-react';
import { ThemeQuickToggle } from '@/components/theme-selector';
import { useIsPro } from '@/lib/stores/app-store';

const baseMobileTabs = [
  { name: 'Inicio', href: '/', icon: Gauge },
  { name: 'Materias', href: '/materias', icon: BookOpen },
  { name: 'Simulador', href: '/simulador', icon: Calculator },
  { name: 'Ajustes', href: '/ajustes', icon: Settings },
];

const proTab = { name: 'Pro', href: '/pro', icon: Crown };

export function MobileHeader() {
  const pathname = usePathname();
  const isPro = useIsPro();
  const isProActive = pathname === '/pro';

  return (
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 backdrop-blur-xl px-4 transition-[background-color,border-color] duration-200 md:hidden">
      <Link href="/" className="flex items-center gap-2">
        <Image
          src="/icons/icon-192.png"
          alt="Logo Promedia"
          width={32}
          height={32}
          priority
          className="h-8 w-8 rounded-lg shadow-xs"
        />
        <span className="font-sans font-bold text-lg tracking-tight text-[var(--color-text-primary)]">
          Promedia
        </span>
      </Link>

      <div className="flex items-center gap-2">
        <ThemeQuickToggle />

        {!isPro && (
          <Link
            href="/pro"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-[filter,transform] duration-150 active:scale-[0.97] ${
              isProActive
                ? 'bg-[var(--color-brand-solid)] text-[var(--color-on-brand)]'
                : 'bg-[var(--color-surface-muted)] border border-[var(--color-border)] text-[var(--color-brand)]'
            }`}
          >
            <Crown size={14} strokeWidth={2.4} />
            <span>Pro</span>
          </Link>
        )}
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();
  const isPro = useIsPro();

  const visibleTabs = isPro ? baseMobileTabs : [...baseMobileTabs, proTab];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-bg)]/90 backdrop-blur-xl transition-[background-color,border-color] duration-200 md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="Navegación móvil"
    >
      <div className="flex h-16 items-center justify-around px-2">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            tab.href === '/'
              ? pathname === '/'
              : pathname.startsWith(tab.href);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className="relative flex flex-col items-center justify-center gap-1 select-none transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.86] active:duration-75"
            >
              <div
                className={`flex items-center justify-center px-4 py-1 rounded-full transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isActive
                    ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] scale-105'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-overlay-hover)]'
                }`}
              >
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2.4 : 1.8}
                  className="transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                />
              </div>
              <span
                className={`nav-label text-[10px] leading-none transition-colors duration-200 ${
                  isActive
                    ? 'font-bold text-[var(--color-brand)]'
                    : 'font-medium text-[var(--color-text-muted)]'
                }`}
              >
                {tab.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
