import { AppConfig, Category, Evaluation, Subject, YearProjection } from './types';
import { projectYear } from './year';
import { requiredGrade } from './periods';

/**
 * Simula el resultado general del año asumiendo una calificación uniforme
 * en todas las evaluaciones actualmente pendientes.
 * Opera sobre una copia pura en memoria, sin mutar el arreglo de evaluaciones original.
 */
export function whatIfUniform(
  evals: Evaluation[],
  config: AppConfig,
  assumedGrade: number,
  subjects: Subject[],
  categories?: Category[]
): YearProjection {
  const simulatedEvals: Evaluation[] = evals.map((e) => {
    if (e.status === 'pending') {
      return {
        ...e,
        status: 'graded' as const,
        grade: assumedGrade,
      };
    }
    return { ...e };
  });

  return projectYear(subjects, simulatedEvals, config, categories);
}

/**
 * Calcula la calificación mínima necesaria en las actividades pendientes de un período
 * para alcanzar la nota mínima requerida.
 */
export function minimumNeededForPeriod(
  categories: Category[],
  evals: Evaluation[],
  config: AppConfig,
  subject?: Pick<Subject, 'notaMinima'>
): { possible: boolean; required?: number } {
  const result = requiredGrade(categories, evals, config, subject);

  if (!result) {
    return { possible: false, required: undefined };
  }

  return {
    possible: result.possible,
    required: result.required,
  };
}
