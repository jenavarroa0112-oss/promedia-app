'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Smartphone, Share, MoreVertical, Download, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const STORAGE_KEY = 'promedia-pwa-tip-dismissed';

type PlatformType = 'ios' | 'android' | 'desktop';

function detectPlatform(): PlatformType {
  if (typeof navigator === 'undefined') return 'android';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

function subscribeClient(): () => void {
  return () => {};
}

function getClientInitialVisibility(): boolean {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return false;
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  if (isStandalone) return false;
  try {
    if (localStorage.getItem(STORAGE_KEY) === '1') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

export function PwaInstallBanner() {
  const initialVisible = useSyncExternalStore(
    subscribeClient,
    getClientInitialVisibility,
    () => false
  );
  const detectedPlatform = useSyncExternalStore<PlatformType>(
    subscribeClient,
    detectPlatform,
    () => 'android'
  );

  const [dismissed, setDismissed] = useState(false);
  const [overridePlatform, setOverridePlatform] = useState<PlatformType | null>(null);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const platform = overridePlatform ?? detectedPlatform;

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () =>
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      dismiss();
    }
    setDeferredPrompt(null);
  };

  if (!initialVisible || dismissed || Capacitor.isNativePlatform()) return null;

  return (
    <div className="relative rounded-2xl border border-[var(--color-brand)]/35 bg-[var(--color-brand-soft)]/60 p-4 transition-colors">
      <button
        type="button"
        onClick={dismiss}
        aria-label="Descartar aviso de instalación"
        className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
      >
        <X size={15} />
      </button>

      <div className="flex flex-col gap-3 pr-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-brand)]/15 text-[var(--color-brand)] border border-[var(--color-brand)]/30">
            <Smartphone size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-[var(--color-text-primary)]">
                Instala Promedia en tu celular
              </p>
              <span className="rounded-md bg-[var(--color-surface)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--color-brand)] border border-[var(--color-border)]">
                100% Offline
              </span>
            </div>

            {platform === 'ios' ? (
              <p className="mt-1 text-xs text-[var(--color-text-secondary)] flex flex-wrap items-center gap-1">
                <span>En Safari: toca</span>
                <span className="inline-flex items-center gap-1 rounded bg-[var(--color-surface)] px-1.5 py-0.5 font-semibold text-[var(--color-text-primary)] border border-[var(--color-border)]">
                  <Share size={12} /> Compartir
                </span>
                <span>→</span>
                <strong className="text-[var(--color-text-primary)]">
                  &ldquo;Añadir a inicio&rdquo;
                </strong>
                <span>para abrirla sin internet como app nativa.</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-[var(--color-text-secondary)] flex flex-wrap items-center gap-1">
                <span>En Chrome (Android): abre el menú</span>
                <span className="inline-flex items-center gap-0.5 rounded bg-[var(--color-surface)] px-1.5 py-0.5 font-semibold text-[var(--color-text-primary)] border border-[var(--color-border)]">
                  <MoreVertical size={12} />
                </span>
                <span>→</span>
                <strong className="text-[var(--color-text-primary)]">
                  &ldquo;Instalar aplicación&rdquo;
                </strong>
                <span>(o Añadir a pantalla de inicio) para usarla sin internet.</span>
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-text-muted)]">
              <button
                type="button"
                onClick={() =>
                  setOverridePlatform(platform === 'ios' ? 'android' : 'ios')
                }
                className="underline hover:text-[var(--color-text-primary)]"
              >
                {platform === 'ios'
                  ? 'Ver pasos para Android'
                  : '¿Tienes iPhone (iOS)? Ver pasos para Safari'}
              </button>
            </div>
          </div>
        </div>

        {deferredPrompt && (
          <div className="shrink-0">
            <Button size="sm" onClick={handleInstallClick}>
              <Download size={14} /> Instalar ahora
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
