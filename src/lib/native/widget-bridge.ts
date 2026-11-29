import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { AppConfig, Category, Evaluation, Subject } from '@/lib/engine/types';
import { cumulativeAverage, projectYear } from '@/lib/engine';
import { calculateCurrentStreak } from '@/lib/utils/streak';

interface WidgetBridgePlugin {
  updateData(options: {
    average: string;
    progressPercent: number;
    atRisk: number;
    streak: number;
    lastUpdated: string;
  }): Promise<void>;
  consumePendingRoute(): Promise<{ route: string | null }>;
  addListener(
    eventName: 'widgetDeepLink',
    listenerFunc: (data: { route?: string }) => void
  ): Promise<PluginListenerHandle>;
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

export interface WidgetSyncInput {
  config: AppConfig;
  subjects: Subject[];
  categories: Category[];
  evaluations: Evaluation[];
}

/**
 * Calcula el resumen simplificado y el progreso dinámico según la escala configurada,
 * y los envía al widget nativo de Android. En Web/SSR es un no-op silencioso.
 */
export async function syncWidgetData(input: WidgetSyncInput): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const { config, subjects, categories, evaluations } = input;
    const avg = cumulativeAverage(subjects, evaluations, config, categories);
    const hasData = subjects.length > 0 && avg !== null;

    let atRisk = -1;
    let progressPercent = 0;

    if (hasData) {
      const projection = projectYear(subjects, evaluations, config, categories);
      atRisk = projection.atRiskSubjects.length + projection.lostSubjects.length;

      const scaleMin = Number.isFinite(config.scaleMin) ? config.scaleMin : 0;
      const scaleMax = Number.isFinite(config.scaleMax) ? config.scaleMax : 5;
      const span = scaleMax - scaleMin;
      const pct = span > 0 ? ((avg - scaleMin) / span) * 100 : 0;
      progressPercent = Math.max(0, Math.min(100, Math.round(pct)));
    }

    const streak = calculateCurrentStreak(config.streakLog);

    await WidgetBridge.updateData({
      average: hasData ? avg.toFixed(1) : '—',
      progressPercent,
      atRisk,
      streak,
      lastUpdated: new Date().toISOString(),
    });
  } catch {
    // Nunca romper la app si el bridge nativo no está disponible
  }
}

export async function consumeWidgetDeepLink(): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const res = await WidgetBridge.consumePendingRoute();
    return res?.route || null;
  } catch {
    return null;
  }
}

export async function listenWidgetDeepLink(
  onRoute: (route: string) => void
): Promise<(() => void) | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const handle = await WidgetBridge.addListener('widgetDeepLink', (data) => {
      if (data?.route) {
        onRoute(data.route);
      }
    });
    return () => {
      handle.remove().catch(() => {});
    };
  } catch {
    return null;
  }
}
