/**
 * Fechas en hora LOCAL. `new Date('2026-10-26')` se interpreta como UTC y en
 * Colombia (UTC-5) se mostraría el 25: por eso nunca parseamos ISO cortos directamente.
 */

/** 'YYYY-MM-DD' (valor de <input type="date">) → epoch ms a medianoche local. */
export function dateInputToEpoch(value: string): number | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return undefined;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
}

/** epoch ms → 'YYYY-MM-DD' en hora local (para rellenar <input type="date">). */
export function epochToDateInput(epoch?: number): string {
  if (epoch === undefined) return '';
  const d = new Date(epoch);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Fecha corta legible: "26 oct". */
export function formatShortDate(epoch: number): string {
  return new Date(epoch).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
}
