'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/stores/app-store';
import { AppSkeletonPreRender } from '@/components/ui/skeleton';
import {
  consumeWidgetDeepLink,
  listenWidgetDeepLink,
  syncWidgetData,
} from '@/lib/native/widget-bridge';

export function StoreHydrator({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hydrated = useAppStore((s) => s.hydrated);
  const hydrate = useAppStore((s) => s.hydrate);
  const config = useAppStore((s) => s.config);
  const subjects = useAppStore((s) => s.subjects);
  const categories = useAppStore((s) => s.categories);
  const evaluations = useAppStore((s) => s.evaluations);

  useEffect(() => {
    if (!hydrated) {
      hydrate();
    }
  }, [hydrated, hydrate]);

  // Sincronizar datos con el widget nativo de Android al hidratar o modificar datos
  useEffect(() => {
    if (!hydrated) return;
    syncWidgetData({ config, subjects, categories, evaluations });
  }, [hydrated, config, subjects, categories, evaluations]);

  // Navegar si el usuario abrió la app desde el botón "+ Registrar nota" del widget
  useEffect(() => {
    if (!hydrated) return;
    let cleanup: (() => void) | null = null;

    consumeWidgetDeepLink().then((route) => {
      if (route) {
        router.push(route);
      }
    });

    listenWidgetDeepLink((route) => {
      router.push(route);
    }).then((fn) => {
      cleanup = fn;
    });

    return () => {
      if (cleanup) cleanup();
    };
  }, [hydrated, router]);

  if (!hydrated) {
    return <AppSkeletonPreRender />;
  }

  return <>{children}</>;
}
