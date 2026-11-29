'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gauge, BookOpen, Calculator, Settings, Crown } from 'lucide-react';
import { ThemeQuickToggle } from '@/components/theme-selector';
import { useIsPro } from '@/lib/stores/app-store';

const navItems = [
  { name: 'Inicio', href: '/', icon: Gauge },
  { name: 'Materias', href: '/materias', icon: BookOpen },
  { name: 'Simulador', href: '/simulador', icon: Calculator },
  { name: 'Ajustes', href: '/ajustes', icon: Settings },
];

export function Navbar() {
  const pathname = usePathname();
  const isPro = useIsPro();

  return (
    <header className="sticky top-0 z-40 hidden w-full border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 backdrop-blur-xl transition-[background-color,border-color] duration-200 md:block">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-[var(--color-text-primary)] transition-opacity duration-150 hover:opacity-90 active:scale-[0.98]"
        >
          <Image
            src="/icons/icon-192.png"
            alt="Logo Promedia"
            width={36}
            height={36}
            priority
            className="h-9 w-9 rounded-xl shadow-xs"
          />
          <span className="font-sans text-xl font-bold tracking-tight">
            Promedia
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="flex items-center gap-1.5" aria-label="Navegación principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium nav-label select-none transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.93] active:duration-75 ${
                  isActive
                    ? 'text-[var(--color-brand)] bg-[var(--color-brand-soft)] font-semibold'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-overlay-hover)]'
                }`}
              >
                <Icon
                  size={18}
                  className={isActive ? 'text-[var(--color-brand)]' : 'text-[var(--color-text-muted)]'}
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
                <span>{item.name}</span>
                {isActive && (
                  <span
                    className="absolute -bottom-[17px] left-3 right-3 h-[2px] rounded-full bg-[var(--color-brand)]"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Action Tools: Quick Theme Toggle & Pro (only shown when !isPro) */}
        <div className="flex items-center gap-3">
          <ThemeQuickToggle />

          {!isPro && (
            <Link
              href="/pro"
              className="flex items-center gap-2 rounded-xl bg-[var(--color-brand-solid)] px-4 py-2 text-sm font-semibold text-[var(--color-on-brand)] shadow-xs transition-[filter,transform] duration-150 hover:brightness-105 active:scale-[0.97]"
            >
              <Crown size={16} strokeWidth={2.4} />
              <span>Pro</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
