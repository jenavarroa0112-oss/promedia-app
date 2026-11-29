'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Modal, ModalActions } from '@/components/ui/modal';
import {
  Crown,
  ShieldOff,
  Zap,
  Heart,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import { toast } from '@/components/ui/toast';
import { trackEvent } from '@/lib/analytics/events';
import { formatShortDate } from '@/lib/utils/date';

const VALUE_PROPS = [
  {
    icon: ShieldOff,
    title: 'Cero anuncios, para siempre',
    desc: 'Elimina todos los banners publicitarios del Dashboard y de tus Materias.',
  },
  {
    icon: Zap,
    title: 'Experiencia más rápida y limpia',
    desc: 'Interfaz enfocada 100% en tus notas, proyecciones y simulaciones sin distracciones.',
  },
  {
    icon: Heart,
    title: 'Apoyas a un proyecto independiente de estudiantes',
    desc: 'Tu aporte mantiene la app privada, sin venta de datos y en constante evolución.',
  },
  {
    icon: Sparkles,
    title: 'Acceso prioritario a funciones nuevas',
    desc: 'Sé el primero en recibir las mejoras de la V2 sin pagos adicionales.',
  },
];

export default function ProPage() {
  const proState = useAppStore((s) => s.proState);
  const setPro = useAppStore((s) => s.setPro);
  const isPro = proState.isPro;

  const [storeDialogOpen, setStoreDialogOpen] = useState(false);
  const [purchasing, setPurchasing] = useState(false);

  useEffect(() => {
    trackEvent('pro_paywall_viewed', { isPro });
  }, [isPro]);

  const handleOpenPurchaseDialog = () => {
    trackEvent('pro_purchase_clicked', { priceUsd: 2.99 });
    setStoreDialogOpen(true);
  };

  const handleConfirmPurchase = async () => {
    setPurchasing(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const unlockedAt = Date.now();
    await setPro({
      id: 'pro-state',
      isPro: true,
      unlockedVia: 'simulated',
      unlockedAt,
    });
    trackEvent('pro_purchase_completed', {
      priceUsd: 2.99,
      unlockedVia: 'simulated',
    });
    setPurchasing(false);
    setStoreDialogOpen(false);
    toast.success('¡Bienvenido a Pro! 🎉');
  };

  const handleRestorePurchase = () => {
    trackEvent('pro_restore_clicked', { isPro });
    toast.info(
      'En la app móvil podrás restaurar tu compra con tu cuenta de Google'
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-16">
      {/* Header con badge PRO dorado/ámbar */}
      <div className="flex flex-col items-center text-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-status-yellow-bg)] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[var(--color-status-yellow-text)] border border-[var(--color-status-yellow-border)] shadow-xs">
          <Crown size={14} strokeWidth={2.5} />
          PRO
        </span>
        <h1 className="font-serif-heading text-3xl font-bold tracking-tight text-[var(--color-text-primary)] md:text-4xl">
          Promedia Pro
        </h1>
        <p className="max-w-lg text-sm text-[var(--color-text-secondary)]">
          Tu centro de mando académico limpio, sin anuncios y tuyo para siempre.
        </p>
      </div>

      {/* Main Paywall Card */}
      <Card className="space-y-6 border-[var(--color-brand)]/40">
        {/* Price Header */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-[var(--color-surface-muted)] p-5 sm:flex-row border border-[var(--color-border)]">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand)]">
              Desbloqueo Vitalicio
            </span>
            <p className="mt-1 font-serif-heading text-2xl font-bold text-[var(--color-text-primary)]">
              $2.99 · pago único
            </p>
            <p className="mt-1 text-xs font-medium text-[var(--color-text-secondary)] underline decoration-[var(--color-brand)]/50 underline-offset-4">
              No es suscripción. Pagas una vez, tuyo para siempre.
            </p>
          </div>

          {isPro ? (
            <div className="flex items-center gap-2 rounded-xl bg-[var(--color-status-green-bg)] px-4 py-2.5 text-sm font-bold text-[var(--color-status-green-text)] border border-[var(--color-status-green-border)]">
              <CheckCircle2 size={18} />
              <span>Ya eres Pro ✓</span>
            </div>
          ) : (
            <div className="text-center sm:text-right">
              <span className="font-number text-3xl font-extrabold text-[var(--color-text-primary)]">
                $2.99
              </span>
              <span className="block text-[11px] text-[var(--color-text-muted)]">
                USD · Para toda la vida
              </span>
            </div>
          )}
        </div>

        {/* 4 Value Props */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {VALUE_PROPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand)]/25">
                  <Icon size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <p className="text-sm font-bold text-[var(--color-text-primary)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Area */}
        <div className="space-y-3 border-t border-[var(--color-border)] pt-5">
          {isPro ? (
            <div className="rounded-xl border border-[var(--color-status-green-border)] bg-[var(--color-status-green-bg)] p-4 text-center">
              <p className="text-sm font-bold text-[var(--color-status-green-text)]">
                Ya eres Pro ✓ — Todos los anuncios están desactivados
              </p>
              {proState.unlockedAt && (
                <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                  Activado el {formatShortDate(proState.unlockedAt)} · Licencia permanente
                </p>
              )}
            </div>
          ) : (
            <Button
              size="lg"
              onClick={handleOpenPurchaseDialog}
              className="w-full text-base font-bold py-3.5"
            >
              <Crown size={18} />
              <span>Quitar anuncios — $2.99</span>
            </Button>
          )}

          <div className="flex flex-col items-center justify-between gap-2 pt-1 sm:flex-row">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRestorePurchase}
              className="w-full sm:w-auto"
            >
              <RotateCcw size={14} />
              <span>Restaurar compra</span>
            </Button>

            <Link
              href="/"
              className="text-xs font-medium text-[var(--color-text-muted)] underline hover:text-[var(--color-text-primary)] py-1"
            >
              {isPro ? 'Volver al inicio' : 'Seguir con anuncios'}
            </Link>
          </div>

          <p className="pt-2 text-center text-[11px] text-[var(--color-text-muted)]">
            Esta versión web es de demostración. El pago real estará disponible próximamente.
          </p>
        </div>
      </Card>

      {/* Privacy & Trust Footer Card */}
      <Card variant="muted" className="flex items-center gap-3 p-4">
        <ShieldCheck size={20} className="shrink-0 text-[var(--color-brand)]" />
        <p className="text-xs text-[var(--color-text-secondary)]">
          <strong>Tus notas nunca salen de tu dispositivo.</strong> Tanto en la versión gratuita como en Promedia Pro, tus calificaciones viven localmente en tu celular o computador.
        </p>
      </Card>

      {/* Store-style Simulated Purchase Confirmation Modal */}
      <Modal
        isOpen={storeDialogOpen}
        onClose={() => !purchasing && setStoreDialogOpen(false)}
        title="Confirmar compra — Google Play (Demo)"
        maxWidth="md:max-w-sm"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3.5">
            <div className="flex items-center gap-3">
              <Image
                src="/icons/icon-192.png"
                alt="Logo Promedia"
                width={40}
                height={40}
                className="h-10 w-10 rounded-xl shadow-xs"
              />
              <div>
                <p className="text-sm font-bold text-[var(--color-text-primary)]">
                  Promedia Pro (Vitalicio)
                </p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Pago único · Sin suscripción
                </p>
              </div>
            </div>
            <span className="font-number text-lg font-extrabold text-[var(--color-text-primary)]">
              $2.99
            </span>
          </div>

          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            Esta es una compra simulada para probar la experiencia Pro sin ningún cargo real. Al confirmar, tu estado Pro quedará guardado en este dispositivo (incluso sin internet).
          </p>

          <ModalActions>
            <Button
              variant="secondary"
              disabled={purchasing}
              onClick={() => setStoreDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              disabled={purchasing}
              onClick={handleConfirmPurchase}
            >
              {purchasing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Procesando compra...</span>
                </>
              ) : (
                <span>Confirmar compra (demo)</span>
              )}
            </Button>
          </ModalActions>
        </div>
      </Modal>
    </div>
  );
}
