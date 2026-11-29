'use client';

import React from 'react';
import { useTheme, Theme } from '@/components/theme-provider';
import { Sun, Moon, Check } from 'lucide-react';

export function ThemeQuickToggle() {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Durante SSR / antes de montar en cliente, mantener valor predeterminado para evitar mismatch de hidratación
  const currentTheme = mounted ? theme : 'editorial';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Cambiar tema (actual: ${currentTheme})`}
      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] transition-[border-color,color,background-color] duration-150 hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] active:scale-[0.95]"
      title={`Tema actual: ${currentTheme === 'editorial' ? 'Editorial (Claro)' : 'Intelligence (Oscuro)'}. Clic para cambiar.`}
    >
      {currentTheme === 'editorial' ? (
        <Sun size={18} className="text-[var(--color-warning)]" />
      ) : (
        <Moon size={18} className="text-[var(--color-brand)]" />
      )}
    </button>
  );
}

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();

  const themes: {
    id: Theme;
    name: string;
    description: string;
    badge: string;
    previewBg: string;
    previewSurface: string;
    previewBrand: string;
    previewText: string;
  }[] = [
    {
      id: 'editorial',
      name: 'iOS Claro (Apple HIG)',
      description: 'Limpio y refinado, con fondos agrupados iOS (#F2F2F7) y tarjetas blancas de curvatura continua.',
      badge: 'Apple iOS Light',
      previewBg: '#F2F2F7',
      previewSurface: '#FFFFFF',
      previewBrand: '#047857',
      previewText: '#000000',
    },
    {
      id: 'intelligence',
      name: 'iOS Oscuro (Apple Dark)',
      description: 'Negro OLED puro (#000000), superficies grafito y acentos esmeralda oscuro con alto contraste.',
      badge: 'Apple iOS Dark',
      previewBg: '#000000',
      previewSurface: '#1C1C1E',
      previewBrand: '#047857',
      previewText: '#FFFFFF',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {themes.map((t) => {
        const isSelected = theme === t.id;

        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setTheme(t.id)}
            className={`group relative flex flex-col rounded-2xl border text-left p-4 transition-[border-color,box-shadow,transform] duration-200 active:scale-[0.98] ${
              isSelected
                ? 'border-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/20 shadow-md bg-[var(--color-surface)]'
                : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border-strong)]'
            }`}
          >
            {/* Visual Mini Preview Container */}
            <div
              className="mb-4 h-28 w-full rounded-xl border p-3 flex flex-col justify-between overflow-hidden shadow-inner"
              style={{
                backgroundColor: t.previewBg,
                borderColor: t.id === 'editorial' ? '#E5E5EA' : '#2C2C2E',
              }}
            >
              {/* Mini Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: t.previewBrand }}
                  />
                  <div
                    className="h-2 w-14 rounded-full opacity-70"
                    style={{ backgroundColor: t.previewText }}
                  />
                </div>
                <div
                  className="h-2 w-8 rounded-full opacity-40"
                  style={{ backgroundColor: t.previewText }}
                />
              </div>

              {/* Mini Metric Card */}
              <div
                className="rounded-lg p-2 flex items-center justify-between border"
                style={{
                  backgroundColor: t.previewSurface,
                  borderColor: t.id === 'editorial' ? '#E5E5EA' : '#2C2C2E',
                }}
              >
                <div>
                  <div
                    className="h-1.5 w-10 rounded-full opacity-50 mb-1"
                    style={{ backgroundColor: t.previewText }}
                  />
                  <div
                    className="h-3.5 w-8 rounded font-bold"
                    style={{ backgroundColor: t.previewBrand }}
                  />
                </div>
                <div
                  className="h-4 w-12 rounded-full flex items-center justify-center text-[8px] font-bold"
                  style={{
                    backgroundColor: t.id === 'editorial' ? '#E4F4EC' : '#123F32',
                    color: t.previewBrand,
                  }}
                >
                  4.5 / 5.0
                </div>
              </div>

              {/* Mini Sparkline line */}
              <div className="flex items-end gap-1 h-3 pt-1">
                <div
                  className="h-1.5 w-full rounded-full"
                  style={{ backgroundColor: t.previewBrand, opacity: 0.8 }}
                />
              </div>
            </div>

            {/* Info and Check indicator */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-sans font-bold text-base text-[var(--color-text-primary)]">
                    {t.name}
                  </h3>
                  {isSelected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-brand)] text-white">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  )}
                </div>
                <span className="inline-block mt-0.5 text-xs font-medium text-[var(--color-brand)]">
                  {t.badge}
                </span>
                <p className="mt-1.5 text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  {t.description}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
