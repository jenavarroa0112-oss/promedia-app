import React from 'react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="w-full border-t border-[var(--color-border)] py-6 text-center text-xs text-[var(--color-text-muted)] pb-24 md:pb-8 transition-[background-color,border-color] duration-200">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 sm:flex-row">
        <p className="flex items-center justify-center gap-1.5">
          <span className="font-serif-heading font-bold text-[var(--color-text-secondary)]">
            Promedia
          </span>
          <span aria-hidden="true">·</span>
          <span>Seguimiento y proyección académica para estudiantes</span>
        </p>
        <div className="flex items-center gap-3 text-[11px]">
          <Link href="/descargar" className="hover:text-[var(--color-brand)] underline">
            Descargar APK (Android)
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/privacidad" className="hover:text-[var(--color-brand)] underline">
            Privacidad
          </Link>
        </div>
      </div>
    </footer>
  );
}
