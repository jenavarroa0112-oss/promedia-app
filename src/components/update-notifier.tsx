'use client';

import React, { useEffect, useState } from 'react';
import { Download, X, AlertTriangle } from 'lucide-react';
import { checkForAppUpdate, type VersionManifest } from '@/lib/updater';
import { Modal, ModalActions } from '@/components/ui/modal';
import { buttonClasses } from '@/components/ui/button';

const APP_CURRENT_VERSION = '1.0.0';
const DISMISS_STORAGE_KEY = 'promedia-update-dismissed-at';
const ONE_DAY_MS = 86_400_000;

export function UpdateNotifier() {
  const [updateState, setUpdateState] = useState<{
    type: 'optional' | 'critical';
    manifest: VersionManifest;
  } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;

    try {
      const lastDismissed = Number(
        localStorage.getItem(DISMISS_STORAGE_KEY) || 0
      );
      if (lastDismissed > 0 && Date.now() - lastDismissed < ONE_DAY_MS) {
        return;
      }
    } catch {
      // ignore storage errors
    }

    checkForAppUpdate(APP_CURRENT_VERSION).then((res) => {
      if (!active) return;
      if (res.status === 'critical-update') {
        setUpdateState({ type: 'critical', manifest: res.manifest });
      } else if (res.status === 'optional-update') {
        setUpdateState({ type: 'optional', manifest: res.manifest });
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  if (!updateState || dismissed) return null;

  if (updateState.type === 'critical') {
    return (
      <Modal
        isOpen
        onClose={() => {}}
        title={`Actualización crítica requerida (${updateState.manifest.latestVersion})`}
        maxWidth="md:max-w-sm"
      >
        <div className="space-y-3 text-sm text-[var(--color-text-secondary)]">
          <div className="flex items-center gap-2 text-[var(--color-warning)] font-bold">
            <AlertTriangle size={18} />
            <span>Importante para la exactitud de tus cálculos</span>
          </div>
          <p>
            {updateState.manifest.notes ||
              'Hay una actualización importante disponible. Descárgala para conservar tus notas al día.'}
          </p>
          <ModalActions>
            <a
              href={updateState.manifest.apkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: 'primary', size: 'md' })}
            >
              <Download size={15} />
              <span>Descargar versión {updateState.manifest.latestVersion}</span>
            </a>
          </ModalActions>
        </div>
      </Modal>
    );
  }

  return (
    <div className="mx-auto mt-3 flex w-full max-w-5xl items-center justify-between gap-3 px-4">
      <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--color-brand)]/40 bg-[var(--color-brand-soft)] px-4 py-2.5 text-xs text-[var(--color-text-primary)]">
        <div className="flex items-center gap-2">
          <Download size={15} className="shrink-0 text-[var(--color-brand)]" />
          <span>
            Hay una versión nueva (<strong>{updateState.manifest.latestVersion}</strong>) 📥 —{' '}
            {updateState.manifest.notes || 'Mejoras disponibles'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={updateState.manifest.apkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-[var(--color-brand-solid)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-on-brand)]"
          >
            Actualizar
          </a>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Cerrar aviso de actualización"
            className="rounded p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
