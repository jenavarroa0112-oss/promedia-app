import { describe, it, expect } from 'vitest';
import {
  AppConfig,
  Subject,
  Category,
  Evaluation,
  periodGrade,
  pointOfNoReturn,
  requiredGrade,
  trafficLight,
  projectYear,
  subjectFinalGrade,
  round1,
  almostEqual,
  categoryGrade,
} from '@/lib/engine';

const defaultConfig: AppConfig = {
  id: 'app-config',
  schoolYear: 2026,
  scaleMin: 0.0,
  scaleMax: 5.0,
  notaMinima: 3.0,
  periodosPorAno: 4,
  periodWeights: [25, 25, 25, 25],
  maxMateriasPerdidas: 2,
  reglaConteo: 'masDe',
  habilitacionesActivas: true,
  minPromedioAnual: 2.0,
  notaHabilitacion: 3.5,
  riskMargin: 0.6,
};

describe('⭐ Los 22 Casos Dorados de Reglas de Negocio (Colombia)', () => {
  // Caso 1: Promedio ponderado básico
  it('Caso 1: Promedio ponderado básico (4.0 al 40%, 3.0 al 30%, pendiente 30% -> 3.57)', () => {
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Parcial', weight: 40, status: 'graded', grade: 4.0, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Quices', weight: 30, status: 'graded', grade: 3.0, createdAt: 0 },
      { id: '3', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Final', weight: 30, status: 'pending', createdAt: 0 },
    ];
    const cat: Category = { id: 'c1', subjectId: 's1', name: 'Notas', weight: 100, useActivityWeights: true, createdAt: 0 };

    const grade = periodGrade([cat], evals, defaultConfig);
    expect(grade).not.toBeNull();
    // (4.0 * 40 + 3.0 * 30) / 70 = 250 / 70 = 3.57142857...
    expect(almostEqual(grade!, 250 / 70)).toBe(true);
    expect(round1(grade!)).toBe(3.6);
  });

  // Caso 2: Materia aprobada con holgura
  it('Caso 2: Materia aprobada con holgura (nota 4.5 -> verde)', () => {
    const status = trafficLight(4.5, defaultConfig);
    expect(status).toBe('green');
  });

  // Caso 3: Zona amarilla
  it('Caso 3: Zona amarilla (nota 3.2 con min 3.0 y margen 0.6 -> amarillo)', () => {
    const status = trafficLight(3.2, defaultConfig);
    expect(status).toBe('yellow');
  });

  // Caso 4: Nota requerida en una pendiente
  it('Caso 4: Nota requerida en una pendiente (4.0 en 40%, queda 60% -> 2.33)', () => {
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Act1', weight: 40, status: 'graded', grade: 4.0, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Act2', weight: 60, status: 'pending', createdAt: 0 },
    ];
    const cat: Category = { id: 'c1', subjectId: 's1', name: 'Notas', weight: 100, useActivityWeights: true, createdAt: 0 };

    const result = requiredGrade([cat], evals, defaultConfig);
    expect(result).not.toBeNull();
    expect(result?.possible).toBe(true);
    // (3.0 * 100 - 160) / 60 = 140 / 60 = 2.33333333...
    expect(almostEqual(result!.required!, 140 / 60)).toBe(true);
    expect(round1(result!.required!)).toBe(2.3);
  });

  // Caso 5: Punto de no retorno
  it('Caso 5: Punto de no retorno (1.0 en 70%, queda 30% -> máx 2.2 < 3.0 -> black)', () => {
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Act1', weight: 70, status: 'graded', grade: 1.0, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Act2', weight: 30, status: 'pending', createdAt: 0 },
    ];
    const cat: Category = { id: 'c1', subjectId: 's1', name: 'Notas', weight: 100, useActivityWeights: true, createdAt: 0 };

    const isNoReturn = pointOfNoReturn([cat], evals, defaultConfig);
    expect(isNoReturn).toBe(true);

    const status = trafficLight(1.0, defaultConfig, null, isNoReturn);
    expect(status).toBe('black');
  });

  // Caso 6: Nota requerida imposible / muy difícil
  it('Caso 6: Nota requerida muy exigente (1.5 en 50%, queda 50% -> requerida 4.5)', () => {
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Act1', weight: 50, status: 'graded', grade: 1.5, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Act2', weight: 50, status: 'pending', createdAt: 0 },
    ];
    const cat: Category = { id: 'c1', subjectId: 's1', name: 'Notas', weight: 100, useActivityWeights: true, createdAt: 0 };

    const result = requiredGrade([cat], evals, defaultConfig);
    expect(result?.possible).toBe(true);
    // (3.0 * 100 - 1.5 * 50) / 50 = (300 - 75) / 50 = 225 / 50 = 4.5
    expect(result?.required).toBe(4.5);
    // Nota actual provisional: 1.5 < 3.0 pero recuperable -> rojo suave
    expect(trafficLight(1.5, defaultConfig, null, false)).toBe('red');
  });

  // Caso 7: Gana el año
  it('Caso 7: Gana el año (6 materias aprobadas >= 3.0, promedio 4.1 -> WINNING)', () => {
    const subjects: Subject[] = Array.from({ length: 6 }, (_, i) => ({
      id: `s${i + 1}`,
      name: `Materia ${i + 1}`,
      intensity: 1,
      createdAt: 0,
    }));

    const evals: Evaluation[] = [];
    subjects.forEach((s) => {
      for (let p = 1; p <= 4; p++) {
        evals.push({
          id: `${s.id}-p${p}`,
          subjectId: s.id,
          categoryId: `cat-${s.id}`,
          period: p,
          name: 'Examen',
          weight: 100,
          status: 'graded',
          grade: 4.1,
          createdAt: 0,
        });
      }
    });

    const projection = projectYear(subjects, evals, defaultConfig);
    expect(projection.status).toBe('WINNING');
    expect(projection.lostSubjects.length).toBe(0);
    expect(almostEqual(projection.average, 4.1)).toBe(true);
  });

  // Caso 8: Pierde por materias (regla masDe, SIN habilitaciones)
  it('Caso 8: Pierde por materias (3 perdidas > 2, habilitacionesActivas=false -> LOSING)', () => {
    const configNoHab: AppConfig = { ...defaultConfig, habilitacionesActivas: false };

    const subjects: Subject[] = Array.from({ length: 7 }, (_, i) => ({
      id: `s${i + 1}`,
      name: `Materia ${i + 1}`,
      intensity: 1,
      createdAt: 0,
    }));

    // 3 materias concluidas con 1.0 (perdidas definitivas), 4 aprobadas con 4.0
    const evals: Evaluation[] = [];
    subjects.forEach((s, idx) => {
      const grade = idx < 3 ? 1.0 : 4.0;
      for (let p = 1; p <= 4; p++) {
        evals.push({
          id: `${s.id}-p${p}`,
          subjectId: s.id,
          categoryId: `cat-${s.id}`,
          period: p,
          name: 'Final',
          weight: 100,
          status: 'graded',
          grade,
          createdAt: 0,
        });
      }
    });

    const projection = projectYear(subjects, evals, configNoHab);
    expect(projection.status).toBe('LOSING');
    expect(projection.lostSubjects.length).toBe(3);
  });

  // Caso 9: No pierde aún (en riesgo)
  it('Caso 9: No pierde aún (1 perdida definitiva dentro del límite 2 + 2 recuperables -> AT_RISK)', () => {
    const subjects: Subject[] = Array.from({ length: 7 }, (_, i) => ({
      id: `s${i + 1}`,
      name: `Materia ${i + 1}`,
      intensity: 1,
      createdAt: 0,
    }));

    // s1 perdida definitiva en todo el año (1.0 en los 4 periodos)
    // s2 y s3 tienen 2.0 en P1 pero P2-P4 pendientes (recuperables)
    // s4 a s7 aprobadas con 4.0 en P1
    const evals: Evaluation[] = [
      ...[1, 2, 3, 4].map((p) => ({
        id: `s1-p${p}`, subjectId: 's1', categoryId: 'c1', period: p, name: 'Eval', weight: 100, status: 'graded' as const, grade: 1.0, createdAt: 0
      })),
      { id: 's2-p1', subjectId: 's2', categoryId: 'c2', period: 1, name: 'Eval', weight: 100, status: 'graded', grade: 2.0, createdAt: 0 },
      { id: 's3-p1', subjectId: 's3', categoryId: 'c3', period: 1, name: 'Eval', weight: 100, status: 'graded', grade: 2.0, createdAt: 0 },
      { id: 's4-p1', subjectId: 's4', categoryId: 'c4', period: 1, name: 'Eval', weight: 100, status: 'graded', grade: 4.0, createdAt: 0 },
      { id: 's5-p1', subjectId: 's5', categoryId: 'c5', period: 1, name: 'Eval', weight: 100, status: 'graded', grade: 4.0, createdAt: 0 },
      { id: 's6-p1', subjectId: 's6', categoryId: 'c6', period: 1, name: 'Eval', weight: 100, status: 'graded', grade: 4.0, createdAt: 0 },
      { id: 's7-p1', subjectId: 's7', categoryId: 'c7', period: 1, name: 'Eval', weight: 100, status: 'graded', grade: 4.0, createdAt: 0 },
    ];

    const projection = projectYear(subjects, evals, defaultConfig);
    expect(projection.status).toBe('AT_RISK');
    expect(projection.lostSubjects.length).toBe(1);
  });

  // Caso 10: Habilitable
  it('Caso 10: Habilitable (3 materias perdidas definitivas con habilitacionesActivas=true -> HABILITABLE)', () => {
    const subjects: Subject[] = Array.from({ length: 7 }, (_, i) => ({
      id: `s${i + 1}`,
      name: `Materia ${i + 1}`,
      intensity: 1,
      createdAt: 0,
    }));

    const evals: Evaluation[] = [];
    subjects.forEach((s, idx) => {
      const grade = idx < 3 ? 1.0 : 4.0;
      for (let p = 1; p <= 4; p++) {
        evals.push({
          id: `${s.id}-p${p}`,
          subjectId: s.id,
          categoryId: `cat-${s.id}`,
          period: p,
          name: 'Final',
          weight: 100,
          status: 'graded',
          grade,
          createdAt: 0,
        });
      }
    });

    const projection = projectYear(subjects, evals, defaultConfig);
    expect(projection.status).toBe('HABILITABLE');
    expect(projection.lostSubjects.length).toBe(3);
  });

  // Caso 11: Promedio anual mínimo
  it('Caso 11: Promedio anual mínimo (materias aprobadas pero promedio 1.8 < min 2.0 -> AT_RISK)', () => {
    // Escala con nota mínima 1.5 y promedio anual exigido 2.0
    const configLow: AppConfig = {
      ...defaultConfig,
      notaMinima: 1.5,
      minPromedioAnual: 2.0,
    };

    const subjects: Subject[] = [
      { id: 's1', name: 'M1', intensity: 1, createdAt: 0 },
      { id: 's2', name: 'M2', intensity: 1, createdAt: 0 },
    ];

    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'E1', weight: 100, status: 'graded', grade: 1.8, createdAt: 0 },
      { id: '2', subjectId: 's2', categoryId: 'c2', period: 1, name: 'E2', weight: 100, status: 'graded', grade: 1.8, createdAt: 0 },
    ];

    const projection = projectYear(subjects, evals, configLow);
    expect(projection.status).toBe('AT_RISK');
    expect(round1(projection.average)).toBe(1.8);
  });

  // Caso 12: Evaluación exenta
  it('Caso 12: Evaluación exenta (se excluye de numerador y denominador)', () => {
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'E1', weight: 50, status: 'graded', grade: 4.0, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 1, name: 'E2', weight: 50, status: 'exempt', createdAt: 0 },
    ];
    const cat: Category = { id: 'c1', subjectId: 's1', name: 'Notas', weight: 100, useActivityWeights: true, createdAt: 0 };

    const grade = periodGrade([cat], evals, defaultConfig);
    expect(grade).toBe(4.0);
  });

  // Caso 13: Redondeo
  it('Caso 13: Redondeo (round1 redondea a 1 decimal sin truncar prematuramente)', () => {
    expect(round1(3.571428)).toBe(3.6);
    expect(round1(3.54)).toBe(3.5);
    expect(round1(4.05)).toBe(4.1);
  });

  // Caso 14: Pesos de período editados
  it('Caso 14: Pesos de período editados (20/25/25/30 con 4.0/3.0/2.0/5.0 -> 3.55)', () => {
    const configWeights: AppConfig = {
      ...defaultConfig,
      periodWeights: [20, 25, 25, 30],
    };

    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'P1', weight: 100, status: 'graded', grade: 4.0, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 2, name: 'P2', weight: 100, status: 'graded', grade: 3.0, createdAt: 0 },
      { id: '3', subjectId: 's1', categoryId: 'c1', period: 3, name: 'P3', weight: 100, status: 'graded', grade: 2.0, createdAt: 0 },
      { id: '4', subjectId: 's1', categoryId: 'c1', period: 4, name: 'P4', weight: 100, status: 'graded', grade: 5.0, createdAt: 0 },
    ];

    const result = subjectFinalGrade(evals, configWeights);
    expect(result).not.toBeNull();
    // (4.0*20 + 3.0*25 + 2.0*25 + 5.0*30) / 100 = 80 + 75 + 50 + 150 = 355 / 100 = 3.55
    expect(almostEqual(result!.grade, 3.55)).toBe(true);
    expect(result!.provisional).toBe(false);
  });

  // Caso 15: Normalización de pesos con período sin notas
  it('Caso 15: Normalización de pesos con período sin notas (P2=3.0, P3=4.0, P4=5.0 con 25% c/u -> 4.0)', () => {
    const evals: Evaluation[] = [
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 2, name: 'P2', weight: 100, status: 'graded', grade: 3.0, createdAt: 0 },
      { id: '3', subjectId: 's1', categoryId: 'c1', period: 3, name: 'P3', weight: 100, status: 'graded', grade: 4.0, createdAt: 0 },
      { id: '4', subjectId: 's1', categoryId: 'c1', period: 4, name: 'P4', weight: 100, status: 'graded', grade: 5.0, createdAt: 0 },
    ];

    const result = subjectFinalGrade(evals, defaultConfig);
    expect(result).not.toBeNull();
    // (3.0*25 + 4.0*25 + 5.0*25) / 75 = 300 / 75 = 4.0
    expect(almostEqual(result!.grade, 4.0)).toBe(true);
    expect(result!.provisional).toBe(true);
  });

  // Caso 16: Pesos que no suman 100
  it('Caso 16: Pesos que no suman 100 (normaliza los pesos existentes)', () => {
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Act1', weight: 30, status: 'graded', grade: 4.0, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Act2', weight: 30, status: 'graded', grade: 2.0, createdAt: 0 },
    ];
    const cat: Category = { id: 'c1', subjectId: 's1', name: 'Notas', weight: 100, useActivityWeights: true, createdAt: 0 };

    const grade = periodGrade([cat], evals, defaultConfig);
    // (4.0 * 30 + 2.0 * 30) / 60 = 180 / 60 = 3.0
    expect(grade).toBe(3.0);
  });

  // Caso 17: Jerarquía con categorías (caso real Inglés)
  it('Caso 17: Jerarquía con categorías - Inglés Saber 50%, Hacer 30%, Ser 20% -> 4.46 -> 4.5', () => {
    const categories: Category[] = [
      { id: 'saber', subjectId: 'ing', name: 'Saber', weight: 50, useActivityWeights: false, createdAt: 0 },
      { id: 'hacer', subjectId: 'ing', name: 'Hacer', weight: 30, useActivityWeights: false, createdAt: 0 },
      { id: 'ser', subjectId: 'ing', name: 'Ser', weight: 20, useActivityWeights: false, createdAt: 0 },
    ];

    const evals: Evaluation[] = [
      // Saber (50%): Discusión 4.0, Quiz 4.6 -> promedio simple 4.3
      { id: 'e1', subjectId: 'ing', categoryId: 'saber', period: 1, name: 'Discusión', status: 'graded', grade: 4.0, createdAt: 0 },
      { id: 'e2', subjectId: 'ing', categoryId: 'saber', period: 1, name: 'Quiz', status: 'graded', grade: 4.6, createdAt: 0 },
      // Hacer (30%): Vocabulario 5.0, Grammar 4.7, Relative 4.5 -> promedio simple 4.733333333333333
      { id: 'e3', subjectId: 'ing', categoryId: 'hacer', period: 1, name: 'Vocabulario', status: 'graded', grade: 5.0, createdAt: 0 },
      { id: 'e4', subjectId: 'ing', categoryId: 'hacer', period: 1, name: 'Grammar', status: 'graded', grade: 4.7, createdAt: 0 },
      { id: 'e5', subjectId: 'ing', categoryId: 'hacer', period: 1, name: 'Relative', status: 'graded', grade: 4.5, createdAt: 0 },
      // Ser (20%): sin notas
    ];

    expect(categoryGrade(categories[0], evals)).toBe(4.3);
    expect(almostEqual(categoryGrade(categories[1], evals)!, 4.733333333333333)).toBe(true);
    expect(categoryGrade(categories[2], evals)).toBeNull();

    const grade = periodGrade(categories, evals, defaultConfig);
    expect(grade).not.toBeNull();
    // (4.3 * 50 + 4.733333333333333 * 30) / 80 = (215 + 142) / 80 = 357 / 80 = 4.4625
    expect(almostEqual(grade!, 4.4625)).toBe(true);
    expect(round1(grade!)).toBe(4.5);
  });

  // Caso 18: Categoría con actividad exenta
  it('Caso 18: Categoría con actividad exenta (Saber 50% con 4.0 y exenta, Hacer 30% con 4.0 -> 4.0)', () => {
    const categories: Category[] = [
      { id: 'saber', subjectId: 's1', name: 'Saber', weight: 50, useActivityWeights: false, createdAt: 0 },
      { id: 'hacer', subjectId: 's1', name: 'Hacer', weight: 30, useActivityWeights: false, createdAt: 0 },
    ];

    const evals: Evaluation[] = [
      { id: 'e1', subjectId: 's1', categoryId: 'saber', period: 1, name: 'Act1', status: 'graded', grade: 4.0, createdAt: 0 },
      { id: 'e2', subjectId: 's1', categoryId: 'saber', period: 1, name: 'Act2', status: 'exempt', createdAt: 0 },
      { id: 'e3', subjectId: 's1', categoryId: 'hacer', period: 1, name: 'Act3', status: 'graded', grade: 4.0, createdAt: 0 },
    ];

    const grade = periodGrade(categories, evals, defaultConfig);
    expect(grade).toBe(4.0);
  });

  // Caso 19: Retrocompatibilidad (una sola categoría 100%)
  it('Caso 19: Retrocompatibilidad (una sola categoría al 100% reproduce el caso 1 -> 3.57)', () => {
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'default', period: 1, name: 'P1', weight: 40, status: 'graded', grade: 4.0, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'default', period: 1, name: 'P2', weight: 30, status: 'graded', grade: 3.0, createdAt: 0 },
      { id: '3', subjectId: 's1', categoryId: 'default', period: 1, name: 'P3', weight: 30, status: 'pending', createdAt: 0 },
    ];

    const grade = periodGrade([], evals, defaultConfig);
    expect(grade).not.toBeNull();
    expect(almostEqual(grade!, 250 / 70)).toBe(true);
    expect(round1(grade!)).toBe(3.6);
  });

  // Caso 20: Nota requerida con categorías
  it('Caso 20: Nota requerida con categorías (Saber 50% con 4.3, Hacer 30% con pendiente, min 3.0 -> 2.83)', () => {
    const categories: Category[] = [
      { id: 'saber', subjectId: 's1', name: 'Saber', weight: 50, useActivityWeights: false, createdAt: 0 },
      { id: 'hacer', subjectId: 's1', name: 'Hacer', weight: 30, useActivityWeights: false, createdAt: 0 },
      { id: 'ser', subjectId: 's1', name: 'Ser', weight: 20, useActivityWeights: false, createdAt: 0 },
    ];

    const evals: Evaluation[] = [
      { id: 'e1', subjectId: 's1', categoryId: 'saber', period: 1, name: 'E1', status: 'graded', grade: 4.3, createdAt: 0 },
      { id: 'e2', subjectId: 's1', categoryId: 'hacer', period: 1, name: 'E2', status: 'pending', createdAt: 0 },
    ];

    const result = requiredGrade(categories, evals, defaultConfig);
    expect(result).not.toBeNull();
    expect(result?.possible).toBe(true);
    // (3.0 * 100 - 4.3 * 50) / 30 = (300 - 215) / 30 = 85 / 30 = 2.83333333...
    expect(almostEqual(result!.required!, 85 / 30)).toBe(true);
    expect(round1(result!.required!)).toBe(2.8);
  });

  // Caso 21: Pesos de categorías independientes por materia
  it('Caso 21: ⭐ Pesos de categorías independientes por materia (Inglés 50/30/20 -> 4.46 vs Ed. Física 30/50/20 -> 4.57)', () => {
    // 1. Materia Inglés con pesos 50/30/20
    const catsIngles: Category[] = [
      { id: 'c-ing-saber', subjectId: 'ingles', name: 'Saber', weight: 50, useActivityWeights: false, createdAt: 0 },
      { id: 'c-ing-hacer', subjectId: 'ingles', name: 'Hacer', weight: 30, useActivityWeights: false, createdAt: 0 },
      { id: 'c-ing-ser', subjectId: 'ingles', name: 'Ser', weight: 20, useActivityWeights: false, createdAt: 0 },
    ];

    // 2. Materia Educación Física con pesos 30/50/20
    const catsEdFisica: Category[] = [
      { id: 'c-edf-saber', subjectId: 'ed_fisica', name: 'Saber', weight: 30, useActivityWeights: false, createdAt: 0 },
      { id: 'c-edf-hacer', subjectId: 'ed_fisica', name: 'Hacer', weight: 50, useActivityWeights: false, createdAt: 0 },
      { id: 'c-edf-ser', subjectId: 'ed_fisica', name: 'Ser', weight: 20, useActivityWeights: false, createdAt: 0 },
    ];

    // Mismas notas de actividades para ambas materias
    const evalsIngles: Evaluation[] = [
      { id: 'i1', subjectId: 'ingles', categoryId: 'c-ing-saber', period: 1, name: 'Act1', status: 'graded', grade: 4.0, createdAt: 0 },
      { id: 'i2', subjectId: 'ingles', categoryId: 'c-ing-saber', period: 1, name: 'Act2', status: 'graded', grade: 4.6, createdAt: 0 },
      { id: 'i3', subjectId: 'ingles', categoryId: 'c-ing-hacer', period: 1, name: 'Act3', status: 'graded', grade: 5.0, createdAt: 0 },
      { id: 'i4', subjectId: 'ingles', categoryId: 'c-ing-hacer', period: 1, name: 'Act4', status: 'graded', grade: 4.7, createdAt: 0 },
      { id: 'i5', subjectId: 'ingles', categoryId: 'c-ing-hacer', period: 1, name: 'Act5', status: 'graded', grade: 4.5, createdAt: 0 },
    ];

    const evalsEdFisica: Evaluation[] = [
      { id: 'f1', subjectId: 'ed_fisica', categoryId: 'c-edf-saber', period: 1, name: 'Act1', status: 'graded', grade: 4.0, createdAt: 0 },
      { id: 'f2', subjectId: 'ed_fisica', categoryId: 'c-edf-saber', period: 1, name: 'Act2', status: 'graded', grade: 4.6, createdAt: 0 },
      { id: 'f3', subjectId: 'ed_fisica', categoryId: 'c-edf-hacer', period: 1, name: 'Act3', status: 'graded', grade: 5.0, createdAt: 0 },
      { id: 'f4', subjectId: 'ed_fisica', categoryId: 'c-edf-hacer', period: 1, name: 'Act4', status: 'graded', grade: 4.7, createdAt: 0 },
      { id: 'f5', subjectId: 'ed_fisica', categoryId: 'c-edf-hacer', period: 1, name: 'Act5', status: 'graded', grade: 4.5, createdAt: 0 },
    ];

    const gradeIngles = periodGrade(catsIngles, evalsIngles, defaultConfig);
    const gradeEdFisica = periodGrade(catsEdFisica, evalsEdFisica, defaultConfig);

    expect(gradeIngles).not.toBeNull();
    expect(gradeEdFisica).not.toBeNull();

    // Inglés: (4.3*50 + 4.7333*30) / 80 = 4.4625 -> 4.5
    expect(almostEqual(gradeIngles!, 4.4625)).toBe(true);
    expect(round1(gradeIngles!)).toBe(4.5);

    // Educación Física: (4.3*30 + 4.733333333333333*50) / 80 = (129 + 236.66666666666666) / 80 = 365.6666666666667 / 80 = 4.570833333333333 -> 4.6
    expect(almostEqual(gradeEdFisica!, 365.6666666666667 / 80)).toBe(true);
    expect(round1(gradeEdFisica!)).toBe(4.6);

    // Los dos resultados DEBEN ser diferentes
    expect(gradeIngles).not.toBe(gradeEdFisica);
  });

  // Caso 22: Nota mínima por materia (override)
  it('Caso 22: ⭐ Nota mínima por materia (override propio 3.5 con nota 3.2 -> rojo; sin override con nota 3.2 -> amarillo)', () => {
    const materiaConOverride: Subject = {
      id: 'sub-override',
      name: 'Área Avanzada',
      intensity: 1,
      notaMinima: 3.5, // Exige 3.5
      createdAt: 0,
    };

    const materiaNormal: Subject = {
      id: 'sub-normal',
      name: 'Área Regular',
      intensity: 1,
      // Hereda notaMinima global: 3.0
      createdAt: 0,
    };

    // Con nota 3.2:
    // En materiaConOverride (min 3.5): 3.2 < 3.5 -> 'red'
    const statusOverride = trafficLight(3.2, defaultConfig, materiaConOverride);
    expect(statusOverride).toBe('red');

    // En materiaNormal (min 3.0): 3.0 <= 3.2 < 3.6 -> 'yellow'
    const statusNormal = trafficLight(3.2, defaultConfig, materiaNormal);
    expect(statusNormal).toBe('yellow');
  });
});
