'use client';

import { useEffect } from 'react';

export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    const isDev = process.env.NODE_ENV === 'development';
    const forceSw = window.location.search.includes('sw=1');

    if (isDev && !forceSw) {
      // En modo desarrollo desregistramos cualquier SW previo para no interferir con Turbopack HMR
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) {
          reg.unregister();
        }
      });
      return;
    }

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .catch((err) => {
        console.warn('[PWA] No se pudo registrar el Service Worker:', err);
      });
  }, []);

  return null;
}
