import { AppConfig, Category, Evaluation, Subject, RequiredGradeResult } from './types';
import { EPSILON, effectiveMinGrade } from './utils';

/**
 * Calcula la calificación de una categoría en un período dado.
 * Si useActivityWeights es true, realiza promedio ponderado según evaluation.weight.
 * Por defecto (false), realiza un promedio simple de las actividades calificadas.
 * Actividades exentas se excluyen.
 * Si no hay actividades calificadas, devuelve null.
 */
export function categoryGrade(category: Category, evals: Evaluation[]): number | null {
  const catEvals = evals.filter(
    (e) => e.categoryId === category.id && e.status !== 'exempt'
  );

  const gradedEvals = catEvals.filter(
    (e) => e.status === 'graded' && typeof e.grade === 'number'
  );

  if (gradedEvals.length === 0) {
    return null;
  }

  if (category.useActivityWeights) {
    let sumWeighted = 0;
    let sumWeight = 0;

    for (const e of gradedEvals) {
      const w = e.weight ?? 0;
      sumWeighted += (e.grade as number) * w;
      sumWeight += w;
    }

    if (sumWeight > 0) {
      return sumWeighted / sumWeight;
    }
  }

  // Promedio simple (comportamiento por defecto del sistema MEN)
  const sum = gradedEvals.reduce((acc, curr) => acc + (curr.grade as number), 0);
  return sum / gradedEvals.length;
}

/**
 * Sintetiza categorías a partir de evaluaciones cuando no se proporcionan categorías explícitas.
 * Esto soporta el caso retrocompatible (sin categorías definidas por el usuario)
 * y el caso donde las evaluaciones ya están vinculadas a categoryIds.
 */
export function synthesizeCategories(
  evals: Evaluation[]
): Category[] {
  if (evals.length === 0) {
    return [];
  }

  const subjectId = evals[0]?.subjectId ?? 'default';
  const hasAnyActivityWeights = evals.some(
    (e) => typeof e.weight === 'number' && e.weight > 0
  );

  // Agrupar por categoryId
  const uniqueCategoryIds = Array.from(
    new Set(evals.map((e) => e.categoryId).filter(Boolean))
  );

  if (uniqueCategoryIds.length > 0) {
    // Crear una categoría sintética por cada categoryId encontrado.
    // Para el caso retrocompatible (una sola categoría), asignamos 100%.
    // Para múltiples, asignamos peso igual (el usuario real proveerá categorías explícitas).
    const weightPerCat = 100 / uniqueCategoryIds.length;
    return uniqueCategoryIds.map((id) => ({
      id,
      subjectId,
      name: 'Categoría',
      weight: weightPerCat,
      useActivityWeights: hasAnyActivityWeights,
      createdAt: 0,
    }));
  }

  // Sin categoryIds, una categoría default al 100%
  return [{
    id: 'default-cat',
    subjectId,
    name: 'Notas',
    weight: 100,
    useActivityWeights: hasAnyActivityWeights,
    createdAt: 0,
  }];
}

/**
 * Resuelve las categorías efectivas para un conjunto de evaluaciones.
 * Si se proporcionan categorías explícitas (y son válidas), las usa.
 * Si no, sintetiza categorías a partir de las evaluaciones.
 * Asegura que las evaluaciones sin categoryId reciban uno válido.
 */
export function resolveCategories(
  categories: Category[],
  evals: Evaluation[]
): { categories: Category[]; evals: Evaluation[] } {
  // Si se proporcionaron categorías explícitas y válidas, usarlas
  if (categories.length > 0) {
    return { categories, evals };
  }

  // Sintetizar categorías desde las evaluaciones
  if (evals.length === 0) {
    return { categories: [], evals: [] };
  }

  const synthCats = synthesizeCategories(evals);

  // Si hay una sola categoría sintética, asegurar que las evaluaciones
  // sin categoryId la hereden
  if (synthCats.length === 1) {
    const catId = synthCats[0].id;
    const adaptedEvals = evals.map((e) => ({
      ...e,
      categoryId: e.categoryId || catId,
    }));
    return { categories: synthCats, evals: adaptedEvals };
  }

  return { categories: synthCats, evals };
}

/**
 * Calcula la nota del período para una materia.
 * Pondera las notas de las categorías activas (con al menos una actividad calificada)
 * normalizando sus pesos.
 * Si ninguna categoría tiene actividades calificadas, devuelve null.
 */
export function periodGrade(
  categories: Category[],
  evals: Evaluation[],
  _config?: AppConfig  // eslint-disable-line @typescript-eslint/no-unused-vars
): number | null {
  const resolved = resolveCategories(categories, evals);

  let sumProduct = 0;
  let activeWeightSum = 0;

  for (const cat of resolved.categories) {
    const grade = categoryGrade(cat, resolved.evals);
    if (grade !== null) {
      sumProduct += grade * cat.weight;
      activeWeightSum += cat.weight;
    }
  }

  if (activeWeightSum <= 0) {
    return null;
  }

  return sumProduct / activeWeightSum;
}

/**
 * Calcula cuánto lleva asegurado el estudiante al cierre del período si no suma más puntos
 * (es decir, contando las evaluaciones pendientes como 0 sobre el total de evaluaciones del período).
 * Si todas las evaluaciones del período ya están calificadas, coincide exactamente con periodGrade.
 * Si no hay ninguna evaluación calificada, devuelve null.
 */
export function periodGuaranteedClosingGrade(
  categories: Category[],
  evals: Evaluation[]
): number | null {
  const resolved = resolveCategories(categories, evals);
  const hasAnyGraded = resolved.evals.some(
    (e) => e.status === 'graded' && typeof e.grade === 'number'
  );
  if (!hasAnyGraded) return null;

  let sumProduct = 0;
  let totalCategoryWeight = 0;

  for (const cat of resolved.categories) {
    const catEvals = resolved.evals.filter(
      (e) => e.categoryId === cat.id && e.status !== 'exempt'
    );
    if (catEvals.length === 0) continue;

    totalCategoryWeight += cat.weight;
    const gradedEvals = catEvals.filter(
      (e) => e.status === 'graded' && typeof e.grade === 'number'
    );

    if (gradedEvals.length === 0) {
      continue;
    }

    let catClosing = 0;
    if (cat.useActivityWeights) {
      const sumGradedW = gradedEvals.reduce(
        (acc, e) => acc + (e.grade as number) * (e.weight ?? 0),
        0
      );
      const totalW = catEvals.reduce((acc, e) => acc + (e.weight ?? 0), 0);
      catClosing = totalW > 0 ? sumGradedW / totalW : 0;
    } else {
      const sumGraded = gradedEvals.reduce(
        (acc, e) => acc + (e.grade as number),
        0
      );
      catClosing = sumGraded / catEvals.length;
    }

    sumProduct += catClosing * cat.weight;
  }

  if (totalCategoryWeight <= 0) return null;
  return sumProduct / totalCategoryWeight;
}

/**
 * Calcula la nota máxima posible en el período asumiendo la nota máxima de la escala
 * (config.scaleMax, por defecto 5.0) en todas las evaluaciones pendientes.
 */
export function maxPossibleGrade(
  categories: Category[],
  evals: Evaluation[],
  config?: AppConfig
): number {
  const resolved = resolveCategories(categories, evals);
  const scaleMax = config?.scaleMax ?? 5.0;

  let sumWeightedMax = 0;
  let totalActiveCategoryWeight = 0;

  for (const cat of resolved.categories) {
    const catEvals = resolved.evals.filter(
      (e) => e.categoryId === cat.id && e.status !== 'exempt'
    );

    if (catEvals.length === 0) {
      continue;
    }

    let catMax = 0;
    if (cat.useActivityWeights) {
      let sumW = 0;
      let totalW = 0;
      for (const e of catEvals) {
        const w = e.weight ?? 0;
        const g = e.status === 'graded' && typeof e.grade === 'number' ? e.grade : scaleMax;
        sumW += g * w;
        totalW += w;
      }
      catMax = totalW > 0 ? sumW / totalW : scaleMax;
    } else {
      const sum = catEvals.reduce((acc, e) => {
        const g = e.status === 'graded' && typeof e.grade === 'number' ? e.grade : scaleMax;
        return acc + g;
      }, 0);
      catMax = sum / catEvals.length;
    }

    sumWeightedMax += catMax * cat.weight;
    totalActiveCategoryWeight += cat.weight;
  }

  if (totalActiveCategoryWeight <= 0) {
    return scaleMax;
  }

  return sumWeightedMax / totalActiveCategoryWeight;
}

/**
 * Determina si se alcanzó el punto de no retorno:
 * Devuelve true si la nota máxima matemáticamente alcanzable en el período
 * es inferior a la nota mínima requerida (materia.notaMinima ?? config.notaMinima).
 */
export function pointOfNoReturn(
  categories: Category[],
  evals: Evaluation[],
  config: AppConfig,
  subject?: Pick<Subject, 'notaMinima'>
): boolean {
  const minRequired = effectiveMinGrade(subject, config);
  const maxPossible = maxPossibleGrade(categories, evals, config);

  return maxPossible < minRequired - EPSILON;
}

/**
 * Calcula la calificación requerida en las evaluaciones pendientes para alcanzar la nota mínima.
 */
export function requiredGrade(
  categories: Category[],
  evals: Evaluation[],
  config: AppConfig,
  subject?: Pick<Subject, 'notaMinima'>
): RequiredGradeResult | null {
  const resolved = resolveCategories(categories, evals);
  const minRequired = effectiveMinGrade(subject, config);
  const scaleMax = config.scaleMax ?? 5.0;

  // Caso 1: Estructura plana o retrocompatible con pesos por actividad
  const pendingEvals = resolved.evals.filter((e) => e.status === 'pending');
  const gradedEvals = resolved.evals.filter((e) => e.status === 'graded' && typeof e.grade === 'number');

  if (pendingEvals.length === 0) {
    return null;
  }

  // Si todas las evaluaciones pertenecen a una sola categoría con pesos en actividades
  if (resolved.categories.length === 1 && resolved.categories[0].useActivityWeights) {
    let gradedSum = 0;
    for (const e of gradedEvals) {
      gradedSum += (e.grade as number) * (e.weight ?? 0);
    }
    const pendingWeight = pendingEvals.reduce((acc, e) => acc + (e.weight ?? 0), 0);

    if (pendingWeight <= 0) {
      return null;
    }

    // Fórmula: (min * 100 - gradedSum) / pendingWeight
    const required = (minRequired * 100 - gradedSum) / pendingWeight;
    const isPossible = required <= scaleMax + EPSILON;

    return {
      activityLevel: required,
      required,
      possible: isPossible,
    };
  }

  // Caso 2: Jerarquía de categorías (Caso dorado 20)
  // ej. Saber (50%) con 4.3 calificado; Hacer (30%) con actividad pendiente; Ser (20%)
  let knownProduct = 0;
  let pendingCategoryWeight = 0;

  for (const cat of resolved.categories) {
    const catGrade = categoryGrade(cat, resolved.evals);
    if (catGrade !== null) {
      knownProduct += catGrade * cat.weight;
    } else {
      const hasPending = resolved.evals.some(
        (e) => e.categoryId === cat.id && e.status === 'pending'
      );
      if (hasPending) {
        pendingCategoryWeight += cat.weight;
      }
    }
  }

  if (pendingCategoryWeight <= 0) {
    // Las actividades pendientes pertenecen a categorías que ya tienen alguna nota calificada.
    // Calculamos cuánto necesita promediar en esas actividades pendientes para alcanzar minRequired.
    let fixedProduct = 0;
    let activeWeightTotal = 0;
    let pendingEffectWeight = 0;
    let partialKnownProduct = 0;

    for (const cat of resolved.categories) {
      const catEvals = resolved.evals.filter(
        (e) => e.categoryId === cat.id && e.status !== 'exempt'
      );
      if (catEvals.length === 0) continue;
      activeWeightTotal += cat.weight;

      const catPending = catEvals.filter((e) => e.status === 'pending');
      const catGraded = catEvals.filter(
        (e) => e.status === 'graded' && typeof e.grade === 'number'
      );

      if (catPending.length === 0) {
        const g = categoryGrade(cat, resolved.evals);
        if (g !== null) fixedProduct += g * cat.weight;
      } else if (cat.useActivityWeights) {
        const gradedW = catGraded.reduce((acc, e) => acc + (e.grade as number) * (e.weight ?? 0), 0);
        const pendW = catPending.reduce((acc, e) => acc + (e.weight ?? 0), 0);
        const totalW = catEvals.reduce((acc, e) => acc + (e.weight ?? 0), 0);
        if (totalW > 0) {
          partialKnownProduct += (gradedW / totalW) * cat.weight;
          pendingEffectWeight += (pendW / totalW) * cat.weight;
        }
      } else {
        const gradedSum = catGraded.reduce((acc, e) => acc + (e.grade as number), 0);
        const totalCount = catEvals.length;
        partialKnownProduct += (gradedSum / totalCount) * cat.weight;
        pendingEffectWeight += (catPending.length / totalCount) * cat.weight;
      }
    }

    if (pendingEffectWeight <= 0) {
      return null;
    }

    const req =
      (minRequired * activeWeightTotal - fixedProduct - partialKnownProduct) /
      pendingEffectWeight;
    const possible = req <= scaleMax + EPSILON;
    return {
      activityLevel: req,
      required: req,
      possible,
    };
  }

  // Requerido en las categorías pendientes para completar minRequired sobre 100% de la materia:
  // (minRequired * 100 - knownProduct) / pendingCategoryWeight
  const required = (minRequired * 100 - knownProduct) / pendingCategoryWeight;
  const isPossible = required <= scaleMax + EPSILON;

  return {
    categoryLevel: {
      requiredCategoryGrade: required,
    },
    required,
    activityLevel: required,
    possible: isPossible,
  };
}
