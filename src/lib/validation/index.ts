/**
 * Validaciones puras del dominio (doc 02 §5).
 * Sin React, sin Dexie: se prueban igual que el engine y viajan a la Fase 2.
 */
import type { AppConfig } from '@/lib/engine/types';

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

type ScaleConfig = Pick<AppConfig, 'scaleMin' | 'scaleMax'>;

const fmt = (n: number) => n.toFixed(1);

/** Normaliza "3,5" → "3.5" y recorta espacios. */
export function normalizeDecimal(input: string): string {
  return input.trim().replace(',', '.');
}

/** Valida una nota escrita por el usuario contra la escala configurada. */
export function parseGrade(input: string, config: ScaleConfig): ValidationResult<number> {
  const normalized = normalizeDecimal(input);
  if (normalized === '') return { ok: false, error: 'Escribe una nota.' };
  if (!/^-?\d+(\.\d{1,2})?$/.test(normalized)) {
    return { ok: false, error: 'La nota debe ser un número (ej. 3.5).' };
  }
  const value = Number(normalized);
  if (value < config.scaleMin || value > config.scaleMax) {
    return {
      ok: false,
      error: `La nota debe estar entre ${fmt(config.scaleMin)} y ${fmt(config.scaleMax)}.`,
    };
  }
  return { ok: true, value };
}

/** Nota mínima opcional por materia: vacío → undefined (usa la global). */
export function parseOptionalMinGrade(
  input: string,
  config: ScaleConfig
): ValidationResult<number | undefined> {
  if (normalizeDecimal(input) === '') return { ok: true, value: undefined };
  const parsed = parseGrade(input, config);
  if (!parsed.ok) return { ok: false, error: `Nota mínima: ${parsed.error}` };
  return parsed;
}

/** Peso porcentual (0–100). */
export function parseWeight(input: string, label = 'El peso'): ValidationResult<number> {
  const normalized = normalizeDecimal(input);
  const value = Number(normalized);
  if (normalized === '' || Number.isNaN(value)) {
    return { ok: false, error: `${label} debe ser un número.` };
  }
  if (value < 0 || value > 100) {
    return { ok: false, error: `${label} debe estar entre 0 y 100%.` };
  }
  return { ok: true, value };
}

export interface SubjectInput {
  name: string;
  intensity: string;
  notaMinima: string;
}

export function validateSubject(
  input: SubjectInput,
  config: ScaleConfig
): ValidationResult<{ name: string; intensity: number; notaMinima?: number }> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'El nombre de la materia es requerido.' };
  if (name.length > 40) return { ok: false, error: 'El nombre no puede superar 40 caracteres.' };

  const intensity = Number(input.intensity);
  if (!Number.isInteger(intensity) || intensity < 1 || intensity > 40) {
    return { ok: false, error: 'La intensidad horaria debe ser un entero entre 1 y 40.' };
  }

  const min = parseOptionalMinGrade(input.notaMinima, config);
  if (!min.ok) return min;

  return { ok: true, value: { name, intensity, notaMinima: min.value } };
}

export interface CategoryDraft {
  name: string;
  weight: number;
}

export function validateCategoryName(raw: string): ValidationResult<string> {
  const name = raw.trim();
  if (!name) return { ok: false, error: 'Cada categoría necesita un nombre.' };
  if (name.length > 20) return { ok: false, error: 'El nombre de la categoría admite máximo 20 caracteres.' };
  return { ok: true, value: name };
}

/** Valida un conjunto de categorías nuevas (presets o personalizado). */
export function validateCategorySet(drafts: CategoryDraft[]): ValidationResult<CategoryDraft[]> {
  if (drafts.length === 0) return { ok: false, error: 'Agrega al menos una categoría.' };
  const out: CategoryDraft[] = [];
  for (const d of drafts) {
    const n = validateCategoryName(d.name);
    if (!n.ok) return n;
    if (d.weight < 0 || d.weight > 100) return { ok: false, error: 'Cada peso debe estar entre 0 y 100%.' };
    out.push({ name: n.value, weight: d.weight });
  }
  const sum = weightSum(out.map((d) => d.weight));
  if (!sum.complete) {
    return { ok: false, error: `Los pesos deben sumar 100% (ahora suman ${sum.total}%).` };
  }
  return { ok: true, value: out };
}

export interface EvaluationInput {
  name: string;
  categoryId: string;
  status: 'pending' | 'graded' | 'exempt';
  grade: string;
  weight: string;
  useActivityWeights: boolean;
}

export function validateEvaluation(
  input: EvaluationInput,
  config: ScaleConfig
): ValidationResult<{ name: string; categoryId: string; grade?: number; weight?: number }> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'El nombre de la actividad es requerido.' };
  if (name.length > 30) return { ok: false, error: 'El nombre admite máximo 30 caracteres.' };
  if (!input.categoryId) return { ok: false, error: 'Selecciona una categoría.' };

  let grade: number | undefined;
  if (input.status === 'graded') {
    const g = parseGrade(input.grade, config);
    if (!g.ok) return g;
    grade = g.value;
  }

  let weight: number | undefined;
  if (input.useActivityWeights) {
    const w = parseWeight(input.weight, 'El peso de la actividad');
    if (!w.ok) return w;
    weight = w.value;
  }

  return { ok: true, value: { name, categoryId: input.categoryId, grade, weight } };
}

/** Estado de una suma de pesos (barra verde/amarilla de la UI). */
export function weightSum(weights: number[]): { total: number; missing: number; complete: boolean; over: boolean } {
  const total = Math.round(weights.reduce((a, b) => a + b, 0) * 100) / 100;
  return {
    total,
    missing: Math.round((100 - total) * 100) / 100,
    complete: Math.abs(total - 100) < 0.001,
    over: total > 100.001,
  };
}

/** Reparte 100% en n partes enteras (el residuo va a la primera). */
export function distributeEqually(n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(100 / n);
  const rest = 100 - base * n;
  return Array.from({ length: n }, (_, i) => (i === 0 ? base + rest : base));
}

/**
 * 5 valores rápidos para el GradeInput derivados de la configuración
 * (de la nota mínima a scaleMax). Escala 0–5 con mínimo 3.0 → 3.0, 3.5, 4.0, 4.5, 5.0.
 */
export function quickGrades(config: Pick<AppConfig, 'scaleMin' | 'scaleMax' | 'notaMinima'>): number[] {
  const from = Math.max(config.scaleMin, Math.min(config.notaMinima, config.scaleMax));
  const step = (config.scaleMax - from) / 4;
  if (step <= 0) return [config.scaleMax];
  return Array.from({ length: 5 }, (_, i) => Math.round((from + step * i) * 10) / 10);
}
