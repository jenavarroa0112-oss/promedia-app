import { AppConfig, Subject, TrafficLightStatus } from './types';
import { EPSILON, effectiveMinGrade } from './utils';

/**
 * Determina el estado de semáforo para una nota dada.
 * - 'green': n >= min + margin (Aprobado con holgura)
 * - 'yellow': min <= n < min + margin (En riesgo / aprobado justo)
 * - 'red': n < min pero aún matemáticamente recuperable
 * - 'black': Punto de no retorno (matemáticamente irrecuperable)
 */
export function trafficLight(
  grade: number | null,
  config: AppConfig,
  subject?: Pick<Subject, 'notaMinima'> | null,
  isPointOfNoReturn: boolean = false
): TrafficLightStatus {
  if (isPointOfNoReturn) {
    return 'black';
  }

  if (grade === null || typeof grade !== 'number') {
    return 'yellow';
  }

  const minRequired = effectiveMinGrade(subject, config);
  const margin = config.riskMargin ?? 0.6;

  if (grade >= minRequired + margin - EPSILON) {
    return 'green';
  }

  if (grade >= minRequired - EPSILON) {
    return 'yellow';
  }

  return 'red';
}
