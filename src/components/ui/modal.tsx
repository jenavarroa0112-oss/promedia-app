'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

/**
 * Diálogo accesible. En escritorio (≥ md) se centra; en móvil se ancla abajo como
 * hoja alcanzable con el pulgar (equivalente ligero al Drawer pedido en S05).
 * Se renderiza mediante Portal directamente en document.body para evitar que
 * transformaciones de página (CSS stacking contexts) atrapen el modal o lo
 * desplacen cuando aparece el teclado virtual en móviles.
 */
export function Modal({ isOpen, onClose, title, description, children, maxWidth = 'md:max-w-md' }: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    // Foco inicial: primer campo editable, o el panel
    const first = panelRef.current?.querySelector<HTMLElement>('input, select, textarea, [data-autofocus]');
    (first ?? panelRef.current)?.focus();
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs animate-[fade-in_120ms_ease-out] md:items-center md:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`max-h-[90dvh] w-full overflow-y-auto rounded-t-[var(--radius-panel)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-[var(--shadow-overlay)] outline-none animate-[sheet-in_160ms_ease-out] md:rounded-[var(--radius-panel)] md:p-6 ${maxWidth}`}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--color-border-strong)] md:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4 pb-4">
          <div>
            <h2 id={titleId} className="font-serif-heading text-xl text-[var(--color-text-primary)]">
              {title}
            </h2>
            {description && <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

/** Pie estándar de formularios en modal. */
export function ModalActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 flex items-center justify-end gap-3 border-t border-[var(--color-border)] pt-4">{children}</div>
  );
}

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  isDestructive?: boolean;
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Eliminar',
  isDestructive = true,
}: ConfirmModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="md:max-w-sm">
      <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">{description}</p>
      <ModalActions>
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          variant={isDestructive ? 'danger' : 'primary'}
          data-autofocus
          onClick={async () => {
            await onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </ModalActions>
    </Modal>
  );
}
