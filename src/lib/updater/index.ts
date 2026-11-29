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

export const DEFAULT_MANIFEST_URL =
  'https://raw.githubusercontent.com/jenavarroa0112-oss/promedia-app/main/public/version-manifest.json';

export const GITHUB_RELEASES_API_URL =
  'https://api.github.com/repos/jenavarroa0112-oss/promedia-app/releases/latest';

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

/**
 * Parsea tanto el formato estándar VersionManifest como el JSON de GitHub Releases API.
 */
export function parseManifestResponse(data: unknown): VersionManifest | null {
  if (!data || typeof data !== 'object') return null;

  const obj = data as Record<string, any>;

  // Caso 1: Formato estándar VersionManifest
  if (
    typeof obj.latestVersion === 'string' &&
    typeof obj.minVersion === 'string' &&
    typeof obj.apkUrl === 'string'
  ) {
    return {
      latestVersion: obj.latestVersion,
      minVersion: obj.minVersion,
      apkUrl: obj.apkUrl,
      notes: typeof obj.notes === 'string' ? obj.notes : undefined,
    };
  }

  // Caso 2: Formato de GitHub Releases API (api.github.com/repos/.../releases/latest)
  if (typeof obj.tag_name === 'string' && Array.isArray(obj.assets)) {
    const cleanTag = obj.tag_name.trim().replace(/^v/i, '');
    const apkAsset =
      obj.assets.find(
        (a: any) =>
          typeof a === 'object' &&
          a !== null &&
          typeof a.name === 'string' &&
          a.name.toLowerCase().endsWith('.apk')
      ) || obj.assets[0];

    const apkUrl =
      apkAsset && typeof apkAsset.browser_download_url === 'string'
        ? apkAsset.browser_download_url
        : typeof obj.html_url === 'string'
        ? obj.html_url
        : '';

    if (!cleanTag || !apkUrl) return null;

    return {
      latestVersion: cleanTag,
      minVersion: '1.0.0',
      apkUrl,
      notes: typeof obj.body === 'string' ? obj.body.slice(0, 200) : undefined,
    };
  }

  return null;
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
 * Consulta el manifest de versión con timeout y fallback automático.
 * Si no hay red o falla el servidor, retorna `offline-or-error` en silencio sin interrumpir la app.
 */
export async function checkForAppUpdate(
  currentVersion: string,
  manifestUrl: string = DEFAULT_MANIFEST_URL,
  fetchImpl: typeof fetch = fetch
): Promise<UpdateCheckResult> {
  const tryFetch = async (url: string): Promise<VersionManifest | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    try {
      const res = await fetchImpl(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json();
      return parseManifestResponse(json);
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    let manifest = await tryFetch(manifestUrl);

    // Fallback a GitHub Releases API si el endpoint primario no respondió y se usó la URL por defecto
    if (!manifest && manifestUrl === DEFAULT_MANIFEST_URL) {
      manifest = await tryFetch(GITHUB_RELEASES_API_URL);
    }

    if (!manifest) {
      return { status: 'offline-or-error' };
    }

    return evaluateVersionManifest(currentVersion, manifest);
  } catch {
    return { status: 'offline-or-error' };
  }
}
