'use client';

import React, { useEffect } from 'react';
import { useAppStore } from '@/lib/stores/app-store';
import { AppSkeletonPreRender } from '@/components/ui/skeleton';

export function StoreHydrator({ children }: { children: React.ReactNode }) {
  const hydrated = useAppStore((s) => s.hydrated);
  const hydrate = useAppStore((s) => s.hydrate);

  useEffect(() => {
    if (!hydrated) {
      hydrate();
    }
  }, [hydrated, hydrate]);

  if (!hydrated) {
    return <AppSkeletonPreRender />;
  }

  return <>{children}</>;
}
