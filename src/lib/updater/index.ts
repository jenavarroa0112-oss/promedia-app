export interface VersionManifest {
  latestVersion: string;
  minVersion: string;
  apkUrl: string;
  notes?: string;
}

export type UpdateCheckResult =
  | { status: 'up-to-date'; manifest?: VersionManifest }
  | { status: 'optional-update'; manifest: VersionManifest }
  | { status: 'critical-update'; manifest: VersionManifest }
  | { status: 'offline-or-error' };

export const DEFAULT_MANIFEST_URL = '/version-manifest.json';

/**
 * Compara dos versiones semver simples (mayor.menor.parche).
 * Devuelve:
 *   1 si a > b
 *  -1 si a < b
 *   0 si a === b
 */
export function compareSemver(a: string, b: string): -1 | 0 | 1 {
  const parse = (v: string): [number, number, number] => {
    const clean = v.trim().replace(/^v/i, '').split('-')[0];
    const parts = clean.split('.').map((n) => parseInt(n, 10) || 0);
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
  };

  const [aMaj, aMin, aPat] = parse(a);
  const [bMaj, bMin, bPat] = parse(b);

  if (aMaj !== bMaj) return aMaj > bMaj ? 1 : -1;
  if (aMin !== bMin) return aMin > bMin ? 1 : -1;
  if (aPat !== bPat) return aPat > bPat ? 1 : -1;
  return 0;
}

export function evaluateVersionManifest(
  currentVersion: string,
  manifest: VersionManifest
): UpdateCheckResult {
  if (
    !manifest ||
    typeof manifest.latestVersion !== 'string' ||
    typeof manifest.minVersion !== 'string' ||
    typeof manifest.apkUrl !== 'string'
  ) {
    return { status: 'offline-or-error' };
  }

  if (compareSemver(manifest.minVersion, currentVersion) === 1) {
    return { status: 'critical-update', manifest };
  }

  if (compareSemver(manifest.latestVersion, currentVersion) === 1) {
    return { status: 'optional-update', manifest };
  }

  return { status: 'up-to-date', manifest };
}

/**
 * Consulta el manifest de versión con timeout de 5s.
 * Si no hay red o falla el servidor, retorna `offline-or-error` en silencio sin romper la app.
 */
export async function checkForAppUpdate(
  currentVersion: string,
  manifestUrl: string = DEFAULT_MANIFEST_URL,
  fetchImpl: typeof fetch = fetch
): Promise<UpdateCheckResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetchImpl(manifestUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) {
      return { status: 'offline-or-error' };
    }
    const data = (await res.json()) as VersionManifest;
    return evaluateVersionManifest(currentVersion, data);
  } catch {
    return { status: 'offline-or-error' };
  } finally {
    clearTimeout(timer);
  }
}
