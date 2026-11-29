import { AppConfig, Category, Evaluation, Subject, SubjectFinalGradeResult } from './types';
import { EPSILON, effectiveMinGrade } from './utils';
import { periodGrade, maxPossibleGrade } from './periods';

/**
 * Calcula la nota final acumulada o provisional de una materia en el año.
 * Normaliza los pesos entre los períodos que ya tienen calificaciones registradas.
 * Si faltan períodos por calificar, marca provisional: true.
 */
export function subjectFinalGrade(
  evals: Evaluation[],
  config: AppConfig,
  subject?: Subject,
  categories?: Category[]
): SubjectFinalGradeResult | null {
  const periodCount = config.periodosPorAno || 4;
  const weights = config.periodWeights && config.periodWeights.length === periodCount
    ? config.periodWeights
    : Array(periodCount).fill(100 / periodCount);

  const subjectId = subject?.id || evals[0]?.subjectId;
  const subjectEvals = subjectId ? evals.filter((e) => e.subjectId === subjectId) : evals;
  const subjectCategories = categories && subjectId
    ? categories.filter((c) => c.subjectId === subjectId)
    : categories || [];

  let sumWeighted = 0;
  let activeWeightSum = 0;
  let gradedPeriodsCount = 0;

  for (let p = 1; p <= periodCount; p++) {
    const periodEvals = subjectEvals.filter((e) => e.period === p);

    if (periodEvals.length === 0) {
      continue;
    }

    const grade = periodGrade(subjectCategories, periodEvals, config);

    if (grade !== null) {
      const pWeight = weights[p - 1] ?? 100 / periodCount;
      sumWeighted += grade * pWeight;
      activeWeightSum += pWeight;
      gradedPeriodsCount++;
    }
  }

  if (activeWeightSum <= 0) {
    return null;
  }

  const finalGrade = sumWeighted / activeWeightSum;
  const isProvisional = gradedPeriodsCount < periodCount;

  return {
    grade: finalGrade,
    provisional: isProvisional,
  };
}

/**
 * Determina el estado de pérdida de una materia en el año:
 * - 'definitive': Matemáticamente imposible de aprobar (punto de no retorno del año alcanzado),
 *   o año concluido con nota final < notaMinima.
 * - 'possible': Nota actual provisional < notaMinima, pero aún recuperable en periodos futuros.
 * - false: Materia aprobada o en curso sin riesgo inmediato de pérdida definitiva.
 */
export function isSubjectLost(
  subject: Subject,
  evals: Evaluation[],
  config: AppConfig,
  categories?: Category[]
): 'definitive' | 'possible' | false {
  const minRequired = effectiveMinGrade(subject, config);
  const scaleMax = config.scaleMax ?? 5.0;
  const periodCount = config.periodosPorAno || 4;
  const weights = config.periodWeights && config.periodWeights.length === periodCount
    ? config.periodWeights
    : Array(periodCount).fill(100 / periodCount);

  const subjectEvals = evals.filter((e) => e.subjectId === subject.id);
  const subjectCategories = categories?.filter((c) => c.subjectId === subject.id) || [];

  // Calcular la nota máxima posible en el año asumiendo scaleMax en todos los periodos futuros
  let sumWeightedMax = 0;
  let totalYearWeight = 0;
  let hasAnyGrades = false;

  for (let p = 1; p <= periodCount; p++) {
    const pWeight = weights[p - 1] ?? 100 / periodCount;
    totalYearWeight += pWeight;

    const periodEvals = subjectEvals.filter((e) => e.period === p);

    if (periodEvals.length === 0) {
      // Período completamente futuro: asume la nota máxima de la escala
      sumWeightedMax += scaleMax * pWeight;
      continue;
    }

    // Hay evaluaciones en este período
    const currentPeriodGrade = periodGrade(subjectCategories, periodEvals, config);

    if (currentPeriodGrade !== null) {
      hasAnyGrades = true;
      // Para este período, calcula su nota máxima posible
      const pMax = maxPossibleGrade(subjectCategories, periodEvals, config);
      sumWeightedMax += pMax * pWeight;
    } else {
      // Tiene evals pero ninguna calificada → trata como futuro
      sumWeightedMax += scaleMax * pWeight;
    }
  }

  if (!hasAnyGrades) {
    return false;
  }

  const maxYearGrade = totalYearWeight > 0 ? sumWeightedMax / totalYearWeight : scaleMax;

  // Si ni sacando scaleMax en todo lo restante alcanza el mínimo -> Pérdida definitiva
  if (maxYearGrade < minRequired - EPSILON) {
    return 'definitive';
  }

  // Verificar la nota provisional acumulada
  const currentFinal = subjectFinalGrade(evals, config, subject, categories);
  if (currentFinal !== null && currentFinal.grade < minRequired - EPSILON) {
    // Si el año ya concluyó (no provisional), es definitiva
    if (!currentFinal.provisional) {
      return 'definitive';
    }
    return 'possible';
  }

  return false;
}
