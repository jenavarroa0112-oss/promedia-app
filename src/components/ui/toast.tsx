'use client';

import React, { useSyncExternalStore } from 'react';
import { CheckCircle2, AlertCircle, Undo2 } from 'lucide-react';

/**
 * Toast único de la app (S05 §3). Implementación propia y mínima en vez de Sonner/shadcn:
 * el proyecto no usa shadcn y no justifica la dependencia (decisión registrada en SEGUIMIENTO.md).
 */
type ToastItem = {
  id: number;
  message: string;
  tone: 'success' | 'error';
  action?: { label: string; onClick: () => void };
};

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function push(item: Omit<ToastItem, 'id'>, duration = 3200) {
  const id = nextId++;
  items = [...items.slice(-2), { ...item, id }];
  emit();
  setTimeout(() => dismiss(id), duration);
}

function dismiss(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  success: (message: string, action?: ToastItem['action']) => push({ message, tone: 'success', action }),
  info: (message: string) => push({ message, tone: 'success' }, 3600),
  error: (message: string) => push({ message, tone: 'error' }, 5000),
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getSnapshot = () => items;
const EMPTY: ToastItem[] = [];
const getServerSnapshot = () => EMPTY;

export function Toaster() {
  const list = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:pr-6"
    >
      {list.map((t) => (
        <div
          key={t.id}
          role="status"
          className="pointer-events-auto flex min-w-[240px] max-w-sm items-center gap-2.5 rounded-[var(--radius-button)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] px-4 py-2.5 text-sm text-[var(--color-text-primary)] shadow-[var(--shadow-overlay)] animate-[toast-in_150ms_ease-out]"
        >
          {t.tone === 'success' ? (
            <CheckCircle2 size={16} className="shrink-0 text-[var(--color-success)]" />
          ) : (
            <AlertCircle size={16} className="shrink-0 text-[var(--color-danger)]" />
          )}
          <span className="flex-1">{t.message}</span>
          {t.action && (
            <button
              type="button"
              onClick={() => {
                t.action!.onClick();
                dismiss(t.id);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand)] hover:underline"
            >
              <Undo2 size={12} />
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
