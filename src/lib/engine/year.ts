import { AppConfig, Category, Evaluation, Subject, YearProjection } from './types';
import { EPSILON, effectiveMinGrade } from './utils';
import { periodGrade } from './periods';
import { subjectFinalGrade, isSubjectLost } from './subjects';

/**
 * Calcula el promedio general ponderado de todas las materias en un período específico,
 * teniendo en cuenta la intensidad horaria de cada materia.
 */
export function periodAverage(
  period: number,
  subjects: Subject[],
  evals: Evaluation[],
  config: AppConfig,
  categories?: Category[]
): number | null {
  let sumProduct = 0;
  let totalIntensity = 0;

  for (const s of subjects) {
    const sEvals = evals.filter((e) => e.subjectId === s.id && e.period === period);
    const sCategories = categories?.filter((c) => c.subjectId === s.id) || [];
    const pGrade = periodGrade(sCategories, sEvals, config);

    if (pGrade !== null) {
      const intensity = s.intensity || 1;
      sumProduct += pGrade * intensity;
      totalIntensity += intensity;
    }
  }

  if (totalIntensity <= 0) {
    return null;
  }

  return sumProduct / totalIntensity;
}

/**
 * Calcula el promedio acumulado del año ponderado por la intensidad horaria de cada materia.
 */
export function cumulativeAverage(
  subjects: Subject[],
  evals: Evaluation[],
  config: AppConfig,
  categories?: Category[]
): number | null {
  let sumProduct = 0;
  let totalIntensity = 0;

  for (const s of subjects) {
    const finalResult = subjectFinalGrade(evals, config, s, categories);

    if (finalResult !== null) {
      const intensity = s.intensity || 1;
      sumProduct += finalResult.grade * intensity;
      totalIntensity += intensity;
    }
  }

  if (totalIntensity <= 0) {
    return null;
  }

  return sumProduct / totalIntensity;
}

/**
 * Proyecta el estado general del año escolar ('WINNING', 'AT_RISK', 'LOSING', 'HABILITABLE')
 * siguiendo de forma estricta el orden determinista especificado en 02-REGLAS-DE-NEGOCIO-COLOMBIA.md §3.6.
 */
export function projectYear(
  subjects: Subject[],
  evals: Evaluation[],
  config: AppConfig,
  categories?: Category[]
): YearProjection {
  const lostMap = new Map<string, Subject>();
  const atRiskMap = new Map<string, Subject>();

  for (const s of subjects) {
    const lostStatus = isSubjectLost(s, evals, config, categories);
    const finalResult = subjectFinalGrade(evals, config, s, categories);
    const minRequired = effectiveMinGrade(s, config);
    const margin = config.riskMargin ?? 0.6;

    if (lostStatus === 'definitive') {
      lostMap.set(s.id, s);
    } else if (lostStatus === 'possible') {
      atRiskMap.set(s.id, s);
    } else if (finalResult !== null) {
      if (finalResult.grade < minRequired - EPSILON) {
        if (!finalResult.provisional) {
          lostMap.set(s.id, s);
        } else {
          atRiskMap.set(s.id, s);
        }
      } else if (finalResult.grade < minRequired + margin - EPSILON) {
        atRiskMap.set(s.id, s);
      }
    }
  }

  // Quitar de atRisk las materias que ya son pérdidas definitivas
  for (const lostId of lostMap.keys()) {
    atRiskMap.delete(lostId);
  }

  const lostSubjects = Array.from(lostMap.values());
  const atRiskSubjects = Array.from(atRiskMap.values());

  const defLostCount = lostSubjects.length;
  const maxLost = config.maxMateriasPerdidas ?? 2;
  const rule = config.reglaConteo ?? 'masDe';
  const limitExceeded = rule === 'desde' ? defLostCount >= maxLost : defLostCount > maxLost;

  const currentAverage = cumulativeAverage(subjects, evals, config, categories) ?? 0;
  const minAnnualAvg = config.minPromedioAnual ?? 2.0;

  // 1º y 2º Orden: Límite de materias perdidas superado
  if (limitExceeded) {
    if (config.habilitacionesActivas) {
      return {
        status: 'HABILITABLE',
        lostSubjects,
        atRiskSubjects,
        average: currentAverage,
        message: `Según tu configuración superaste el límite de materias perdidas, pero tu colegio ofrece habilitaciones, así que aún hay camino. Confirma en el manual de convivencia cuáles materias puedes habilitar; para habilitar ${lostSubjects.map((s) => s.name).join(', ')}, típicamente necesitas ${config.notaHabilitacion ?? 3.5}. Esto es una proyección.`,
      };
    } else {
      return {
        status: 'LOSING',
        lostSubjects,
        atRiskSubjects,
        average: currentAverage,
        message: 'Según tu configuración, irías perdiendo el año y tu colegio no ofrece habilitaciones. Habla con tus profesores sobre nivelaciones o planes de apoyo. Esto es una proyección: confirma las reglas en el manual de convivencia de tu colegio.',
      };
    }
  }

  // 3º Orden: En riesgo (pérdidas dentro del límite, o promedio bajo, o materias en riesgo)
  const potentialTotalLost = defLostCount + atRiskSubjects.length;
  const potentialLimitExceeded = rule === 'desde' ? potentialTotalLost >= maxLost : potentialTotalLost > maxLost;

  if (
    defLostCount > 0 ||
    currentAverage < minAnnualAvg - EPSILON ||
    potentialLimitExceeded ||
    atRiskSubjects.length > 0
  ) {
    const priorityNames = [...atRiskSubjects, ...lostSubjects].map((s) => s.name).join(', ');
    return {
      status: 'AT_RISK',
      lostSubjects,
      atRiskSubjects,
      average: currentAverage,
      message: `Vas justo. Si mantienes estas notas, podrías ponerte en peligro.${priorityNames ? ` Prioriza: ${priorityNames}.` : ''}`,
    };
  }

  // 4º Orden: GANA
  return {
    status: 'WINNING',
    lostSubjects: [],
    atRiskSubjects: [],
    average: currentAverage,
    message: '¡Vas ganando el año! Sigue con este ritmo.',
  };
}
