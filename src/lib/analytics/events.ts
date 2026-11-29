export type ProductEventName =
  | 'pageview'
  | 'pro_paywall_viewed'
  | 'pro_purchase_clicked'
  | 'pro_purchase_completed'
  | 'pro_restore_clicked'
  | 'app_first_open'
  | 'onboarding_started'
  | 'onboarding_goal_selected'
  | 'onboarding_completed'
  | 'subject_created'
  | 'grade_saved'
  | 'simulator_used';

export interface ProductEventPayload {
  event: ProductEventName;
  timestamp: number;
  iso: string;
  props?: Record<string, string | number | boolean | null>;
}

const ANALYTICS_STORAGE_KEY = 'promedia-analytics-enabled';
const ANON_DISTINCT_ID_KEY = 'promedia-anon-id';
const recentEvents: ProductEventPayload[] = [];

export function isAnalyticsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

export function setAnalyticsEnabledFlag(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ANALYTICS_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

function getAnonymousId(): string {
  if (typeof window === 'undefined') return 'anon-server';
  try {
    let id = localStorage.getItem(ANON_DISTINCT_ID_KEY);
    if (!id) {
      id = `anon-${crypto.randomUUID()}`;
      localStorage.setItem(ANON_DISTINCT_ID_KEY, id);
    }
    return id;
  } catch {
    return 'anon-client';
  }
}

export function trackEvent(
  event: ProductEventName,
  props?: Record<string, string | number | boolean | null>
): ProductEventPayload | null {
  if (!isAnalyticsEnabled()) {
    return null;
  }

  const now = Date.now();
  const entry: ProductEventPayload = {
    event,
    timestamp: now,
    iso: new Date(now).toISOString(),
    ...(props ? { props } : {}),
  };

  recentEvents.push(entry);
  if (recentEvents.length > 100) {
    recentEvents.shift();
  }

  if (typeof window !== 'undefined') {
    console.log(JSON.stringify(entry));

    const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const posthogHost =
      process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

    if (posthogKey) {
      fetch(`${posthogHost}/capture/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: posthogKey,
          event: event === 'pageview' ? '$pageview' : event,
          distinct_id: getAnonymousId(),
          properties: {
            $process_person_profile: false,
            ...props,
          },
          timestamp: entry.iso,
        }),
        keepalive: true,
      }).catch(() => {
        // Silencioso en modo offline
      });
    }
  }

  return entry;
}

export function getRecentEvents(): readonly ProductEventPayload[] {
  return recentEvents;
}
