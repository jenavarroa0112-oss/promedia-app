import { describe, expect, it, vi } from 'vitest';
import {
  checkForAppUpdate,
  compareSemver,
  evaluateVersionManifest,
  parseManifestResponse,
  type VersionManifest,
} from '@/lib/updater';

describe('Updater y comparador Semver (Sesión 17)', () => {
  it('compara versiones mayor.menor.parche correctamente (ignorando sufijos -beta)', () => {
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);
    expect(compareSemver('1.1.0', '1.0.9')).toBe(1);
    expect(compareSemver('1.0.0-beta', '1.0.0')).toBe(0);
    expect(compareSemver('0.9.5', '1.0.0')).toBe(-1);
    expect(compareSemver('2.0.0', '1.9.9')).toBe(1);
  });

  it('distingue entre up-to-date, optional-update y critical-update', () => {
    const manifest: VersionManifest = {
      latestVersion: '1.2.0',
      minVersion: '1.1.0',
      apkUrl: 'https://github.com/promedia/releases/latest',
      notes: 'Mejoras de rendimiento',
    };

    expect(evaluateVersionManifest('1.2.0', manifest).status).toBe('up-to-date');
    expect(evaluateVersionManifest('1.1.0', manifest).status).toBe('optional-update');
    expect(evaluateVersionManifest('1.0.0', manifest).status).toBe('critical-update');
  });

  it('parseManifestResponse reconoce respuestas de GitHub Releases API y manifiestos estándar', () => {
    // Manifiesto estándar
    const standard = parseManifestResponse({
      latestVersion: '1.0.1',
      minVersion: '1.0.0',
      apkUrl: 'https://github.com/promedia/releases/download/v1.0.1/app.apk',
      notes: 'Nuevas funciones',
    });
    expect(standard?.latestVersion).toBe('1.0.1');
    expect(standard?.apkUrl).toContain('app.apk');

    // GitHub Releases API
    const ghRelease = parseManifestResponse({
      tag_name: 'v1.1.0',
      body: 'Mejoras de cálculo',
      assets: [
        {
          name: 'app-debug.apk',
          browser_download_url: 'https://github.com/releases/download/v1.1.0/app-debug.apk',
        },
      ],
    });
    expect(ghRelease?.latestVersion).toBe('1.1.0');
    expect(ghRelease?.apkUrl).toBe('https://github.com/releases/download/v1.1.0/app-debug.apk');
    expect(ghRelease?.notes).toBe('Mejoras de cálculo');
  });

  it('checkForAppUpdate maneja respuestas exitosas y fallos de red en silencio', async () => {
    const mockFetchOk = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        latestVersion: '1.1.0',
        minVersion: '1.0.0',
        apkUrl: 'https://github.com/promedia/releases/latest',
      }),
    });

    const res = await checkForAppUpdate(
      '1.0.0',
      'https://example.com/version-manifest.json',
      mockFetchOk as unknown as typeof fetch
    );
    expect(res.status).toBe('optional-update');

    const mockFetchFail = vi.fn().mockRejectedValue(new Error('Network offline'));
    const offlineRes = await checkForAppUpdate(
      '1.0.0',
      'https://example.com/version-manifest.json',
      mockFetchFail as unknown as typeof fetch
    );
    expect(offlineRes.status).toBe('offline-or-error');
  });
});
