import { describe, it, expect } from 'vitest';
import {
  parseGrade,
  parseOptionalMinGrade,
  validateSubject,
  validateCategorySet,
  validateEvaluation,
  weightSum,
  distributeEqually,
  quickGrades,
} from '@/lib/validation';
import { dateInputToEpoch, epochToDateInput } from '@/lib/utils/date';
import {
  addLocalDays,
  computeStreakSummary,
  recordStudyDay,
  toLocalMidnight,
} from '@/lib/utils/streak';
import { parseMultipleGradesInput } from '@/components/subjects/bulk-grades-modal';

const scale = { scaleMin: 0, scaleMax: 5, notaMinima: 3 };

describe('Validaciones (doc 02 §5)', () => {
  it('acepta coma decimal: "3,5" → 3.5', () => {
    expect(parseGrade('3,5', scale)).toEqual({ ok: true, value: 3.5 });
  });

  it('rechaza notas fuera de escala con mensaje claro', () => {
    const r = parseGrade('6.0', scale);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('entre 0.0 y 5.0');
  });

  it('respeta escalas distintas (1–10)', () => {
    expect(parseGrade('8', { scaleMin: 1, scaleMax: 10 }).ok).toBe(true);
    expect(parseGrade('0.5', { scaleMin: 1, scaleMax: 10 }).ok).toBe(false);
  });

  it('rechaza texto no numérico', () => {
    expect(parseGrade('abc', scale).ok).toBe(false);
    expect(parseGrade('', scale).ok).toBe(false);
  });

  it('nota mínima vacía = sin override (undefined), no 0', () => {
    expect(parseOptionalMinGrade('', scale)).toEqual({ ok: true, value: undefined });
    expect(parseOptionalMinGrade('3.5', scale)).toEqual({ ok: true, value: 3.5 });
  });

  it('valida materia: nombre requerido, máx 40, intensidad entera', () => {
    expect(validateSubject({ name: '  ', intensity: '1', notaMinima: '' }, scale).ok).toBe(false);
    expect(validateSubject({ name: 'x'.repeat(41), intensity: '1', notaMinima: '' }, scale).ok).toBe(false);
    expect(validateSubject({ name: 'Inglés', intensity: '0', notaMinima: '' }, scale).ok).toBe(false);
    expect(validateSubject({ name: ' Inglés ', intensity: '3', notaMinima: '3,5' }, scale)).toEqual({
      ok: true,
      value: { name: 'Inglés', intensity: 3, notaMinima: 3.5 },
    });
  });

  it('el set de categorías debe sumar 100', () => {
    expect(validateCategorySet([{ name: 'Saber', weight: 50 }, { name: 'Hacer', weight: 30 }]).ok).toBe(false);
    expect(
      validateCategorySet([
        { name: 'Saber', weight: 30 },
        { name: 'Hacer', weight: 50 },
        { name: 'Ser', weight: 20 },
      ]).ok
    ).toBe(true);
  });

  it('evaluación calificada exige nota válida; pendiente no', () => {
    const base = { name: 'Parcial 1', categoryId: 'c1', grade: '', weight: '', useActivityWeights: false };
    expect(validateEvaluation({ ...base, status: 'graded' }, scale).ok).toBe(false);
    expect(validateEvaluation({ ...base, status: 'pending' }, scale).ok).toBe(true);
    expect(validateEvaluation({ ...base, status: 'graded', grade: '4,5' }, scale)).toEqual({
      ok: true,
      value: { name: 'Parcial 1', categoryId: 'c1', grade: 4.5, weight: undefined },
    });
  });

  it('peso de actividad requerido solo si la categoría es ponderada', () => {
    const base = { name: 'Quiz', categoryId: 'c1', status: 'pending' as const, grade: '', weight: '' };
    expect(validateEvaluation({ ...base, useActivityWeights: true }, scale).ok).toBe(false);
    expect(validateEvaluation({ ...base, useActivityWeights: true, weight: '40' }, scale).ok).toBe(true);
  });

  it('weightSum indica faltante (barra amarilla "Faltan 20%")', () => {
    expect(weightSum([40, 30, 30]).complete).toBe(true);
    expect(weightSum([20, 30, 30])).toMatchObject({ total: 80, missing: 20, complete: false });
  });

  it('distributeEqually reparte enteros que suman 100', () => {
    expect(distributeEqually(3)).toEqual([34, 33, 33]);
    expect(distributeEqually(3).reduce((a, b) => a + b)).toBe(100);
  });

  it('quickGrades se deriva de la escala, no está hardcodeado', () => {
    expect(quickGrades(scale)).toEqual([3, 3.5, 4, 4.5, 5]);
    expect(quickGrades({ scaleMin: 1, scaleMax: 10, notaMinima: 6 })).toEqual([6, 7, 8, 9, 10]);
  });
});

describe('Fechas locales', () => {
  it('no corre el día por zona horaria (UTC-5)', () => {
    const epoch = dateInputToEpoch('2026-10-26')!;
    expect(new Date(epoch).getDate()).toBe(26);
    expect(epochToDateInput(epoch)).toBe('2026-10-26');
  });
});

describe('Racha de estudio 🔥 (Sesión 12)', () => {
  it('suma días consecutivos y detecta hito de 3 días', () => {
    const today = toLocalMidnight(new Date(2026, 9, 28, 15, 30).getTime());
    const d1 = addLocalDays(today, -2);
    const d2 = addLocalDays(today, -1);

    const res = recordStudyDay([d1, d2], today);
    expect(res.addedToday).toBe(true);
    expect(res.newStreak).toBe(3);
    expect(res.milestoneReached).toBe(3);
  });

  it('muestra mensaje sin culpa cuando la racha se interrumpe', () => {
    const today = toLocalMidnight(new Date(2026, 9, 28, 15, 30).getTime());
    const fourDaysAgo = addLocalDays(today, -4);

    const summary = computeStreakSummary([fourDaysAgo], today);
    expect(summary.currentStreak).toBe(0);
    expect(summary.isBroken).toBe(true);
    expect(summary.motivationalMessage).toBe('Nueva semana, nueva racha 💪');
    expect(summary.weekDays).toHaveLength(7);
  });
});

describe('Carga en lote de notas (Exámenes y Tareas)', () => {
  it('parsea múltiples notas separadas por espacios o comas decimales', () => {
    const res = parseMultipleGradesInput('4.2 3,8 4.5 5.0', scale);
    expect(res).toEqual({ ok: true, grades: [4.2, 3.8, 4.5, 5] });
  });

  it('rechaza entradas con tokens fuera de escala o inválidos indicando el token', () => {
    const res = parseMultipleGradesInput('3.5  6.2  4.0', scale);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('"6.2"');
  });
});

