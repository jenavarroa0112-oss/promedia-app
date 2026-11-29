'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { trackEvent, isAnalyticsEnabled } from '@/lib/analytics/events';

const FIRST_OPEN_KEY = 'promedia-first-open-tracked';

export function AnalyticsTracker() {
  const pathname = usePathname();
  const lastPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAnalyticsEnabled()) return;
    try {
      if (!localStorage.getItem(FIRST_OPEN_KEY)) {
        localStorage.setItem(FIRST_OPEN_KEY, '1');
        trackEvent('app_first_open');
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!isAnalyticsEnabled()) return;
    if (lastPathRef.current === pathname) return;
    lastPathRef.current = pathname;
    trackEvent('pageview', { path: pathname });
  }, [pathname]);

  return null;
}
