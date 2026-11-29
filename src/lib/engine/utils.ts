import { AppConfig, Subject } from './types';

export const EPSILON = 1e-9;

/**
 * Redondea un número a un decimal para presentación a la UI.
 * El motor calcula internamente con precisión completa y solo usa esto al exponer resultados.
 */
export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Resuelve la nota mínima aprobatoria efectiva para una materia.
 * Si la materia tiene override propio (subject.notaMinima), se usa este;
 * de lo contrario, se hereda la nota mínima global de AppConfig.
 */
export function effectiveMinGrade(
  subject?: Pick<Subject, 'notaMinima'> | null,
  config?: Pick<AppConfig, 'notaMinima'> | null
): number {
  return subject?.notaMinima ?? config?.notaMinima ?? 3.0;
}

/**
 * Comparación segura de números con tolerancia de punto flotante.
 */
export function almostEqual(a: number, b: number, epsilon: number = EPSILON): boolean {
  return Math.abs(a - b) < epsilon;
}
