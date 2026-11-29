import { describe, it, expect } from 'vitest';
import {
  AppConfig,
  Category,
  Evaluation,
  Subject,
  periodGrade,
  periodGuaranteedClosingGrade,
  categoryGrade,
  maxPossibleGrade,
  pointOfNoReturn,
  requiredGrade,
  subjectFinalGrade,
  isSubjectLost,
  trafficLight,
  whatIfUniform,
} from '@/lib/engine';
import fs from 'fs';
import path from 'path';

const baseConfig: AppConfig = {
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

describe('Casos de Borde y Resistencia Defensiva del Motor', () => {
  it('Materia sin evaluaciones devuelve null sin arrojar excepción', () => {
    const categories: Category[] = [
      { id: 'c1', subjectId: 's1', name: 'Notas', weight: 100, useActivityWeights: false, createdAt: 0 },
    ];
    const grade = periodGrade(categories, [], baseConfig);
    expect(grade).toBeNull();

    const final = subjectFinalGrade([], baseConfig);
    expect(final).toBeNull();
  });

  it('Categoría sin actividades calificadas devuelve null', () => {
    const cat: Category = { id: 'c1', subjectId: 's1', name: 'Notas', weight: 100, useActivityWeights: false, createdAt: 0 };
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Pendiente', status: 'pending', createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Exenta', status: 'exempt', createdAt: 0 },
    ];
    expect(categoryGrade(cat, evals)).toBeNull();
  });

  it('Evaluaciones todas pendientes permite calcular maxPossibleGrade pero periodGrade es null', () => {
    const cat: Category = { id: 'c1', subjectId: 's1', name: 'Notas', weight: 100, useActivityWeights: false, createdAt: 0 };
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'P1', status: 'pending', createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 1, name: 'P2', status: 'pending', createdAt: 0 },
    ];
    expect(periodGrade([cat], evals, baseConfig)).toBeNull();
    expect(maxPossibleGrade([cat], evals, baseConfig)).toBe(5.0);
    expect(pointOfNoReturn([cat], evals, baseConfig)).toBe(false);
  });

  it('Escala máxima no estándar (ej. Chile / escala 1.0 a 7.0)', () => {
    const configChile: AppConfig = {
      ...baseConfig,
      scaleMin: 1.0,
      scaleMax: 7.0,
      notaMinima: 4.0,
    };

    const cat: Category = { id: 'c1', subjectId: 's1', name: 'Notas', weight: 100, useActivityWeights: true, createdAt: 0 };
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'E1', weight: 50, status: 'graded', grade: 2.0, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 1, name: 'E2', weight: 50, status: 'pending', createdAt: 0 },
    ];

    // Con escala hasta 7.0: max = (2.0*50 + 7.0*50) / 100 = 4.5 >= 4.0 -> NO es punto de no retorno
    expect(pointOfNoReturn([cat], evals, configChile)).toBe(false);

    // Requerido: (4.0 * 100 - 100) / 50 = 300 / 50 = 6.0 <= 7.0 (posible)
    const req = requiredGrade([cat], evals, configChile);
    expect(req?.possible).toBe(true);
    expect(req?.required).toBe(6.0);
  });

  it('whatIfUniform genera proyección sin mutar las evaluaciones originales', () => {
    const subjects: Subject[] = [{ id: 's1', name: 'Materia 1', intensity: 1, createdAt: 0 }];
    const originalEvals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'E1', status: 'graded', grade: 2.0, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 2, name: 'E2', status: 'pending', createdAt: 0 },
    ];

    const projection = whatIfUniform(originalEvals, baseConfig, 5.0, subjects);
    expect(projection).toBeDefined();

    // Comprobar que originalEvals no fue mutado
    expect(originalEvals[1].status).toBe('pending');
    expect(originalEvals[1].grade).toBeUndefined();
  });

  it('Materia sin evaluaciones no se marca como perdida por defecto', () => {
    const subject: Subject = { id: 's1', name: 'Materia Vacía', intensity: 1, createdAt: 0 };
    expect(isSubjectLost(subject, [], baseConfig)).toBe(false);
  });

  it('trafficLight maneja valores nulos e indefinidos de forma segura', () => {
    expect(trafficLight(null, baseConfig)).toBe('yellow');
    // @ts-expect-error probando entrada inválida
    expect(trafficLight(undefined, baseConfig)).toBe('yellow');
  });

  it('Escala 0.0 a 10.0 con notaMinima 6.0 (Sesión 08 §6: sin hardcodeo a 5.0/3.0)', () => {
    const config10: AppConfig = {
      ...baseConfig,
      scaleMin: 0.0,
      scaleMax: 10.0,
      notaMinima: 6.0,
      riskMargin: 1.0,
    };
    const cat: Category = {
      id: 'c1',
      subjectId: 's1',
      name: 'Notas',
      weight: 100,
      useActivityWeights: false,
      createdAt: 0,
    };
    const evals: Evaluation[] = [
      { id: '1', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Quiz 1', status: 'graded', grade: 4.0, createdAt: 0 },
      { id: '2', subjectId: 's1', categoryId: 'c1', period: 1, name: 'Quiz 2', status: 'pending', createdAt: 0 },
    ];
    // Con Quiz 1 = 4.0 y Quiz 2 pendiente en promedio simple, para llegar a 6.0 necesita 8.0 <= 10.0
    const req = requiredGrade([cat], evals, config10);
    expect(req?.possible).toBe(true);
    expect(req?.required).toBe(8.0);
    expect(trafficLight(7.5, config10)).toBe('green');
    expect(trafficLight(6.4, config10)).toBe('yellow');
    expect(trafficLight(5.5, config10)).toBe('red');
  });

  it('periodGuaranteedClosingGrade refleja cómo quedaría la materia al cierre del período según la cantidad total de evaluaciones', () => {
    const cats: Category[] = [
      { id: 'c-ex', subjectId: 's1', name: 'Exámenes', weight: 40, useActivityWeights: false, createdAt: 0 },
      { id: 'c-ta', subjectId: 's1', name: 'Tareas', weight: 60, useActivityWeights: false, createdAt: 0 },
    ];
    // Caso A: el profesor solo hace 2 exámenes (ambos calificados en 4.0) y 2 tareas (ambas en 4.0) -> cierre del período = 4.0
    const evals2Exams: Evaluation[] = [
      { id: 'e1', subjectId: 's1', categoryId: 'c-ex', period: 1, name: 'Examen 1', status: 'graded', grade: 4.0, createdAt: 0 },
      { id: 'e2', subjectId: 's1', categoryId: 'c-ex', period: 1, name: 'Examen 2', status: 'graded', grade: 4.0, createdAt: 0 },
      { id: 't1', subjectId: 's1', categoryId: 'c-ta', period: 1, name: 'Tarea 1', status: 'graded', grade: 4.0, createdAt: 0 },
      { id: 't2', subjectId: 's1', categoryId: 'c-ta', period: 1, name: 'Tarea 2', status: 'graded', grade: 4.0, createdAt: 0 },
    ];
    expect(periodGuaranteedClosingGrade(cats, evals2Exams)).toBeCloseTo(4.0, 4);

    // Caso B: el profesor hace 4 exámenes (2 calificados en 4.0 y 2 pendientes) y 2 tareas (ambas en 4.0)
    // En exámenes lleva asegurado (4+4+0+0)/4 = 2.0 (40% -> 0.8) y en tareas 4.0 (60% -> 2.4) => cierre garantizado = 3.2
    const evals4Exams: Evaluation[] = [
      ...evals2Exams,
      { id: 'e3', subjectId: 's1', categoryId: 'c-ex', period: 1, name: 'Examen 3', status: 'pending', createdAt: 0 },
      { id: 'e4', subjectId: 's1', categoryId: 'c-ex', period: 1, name: 'Examen 4', status: 'pending', createdAt: 0 },
    ];
    expect(periodGuaranteedClosingGrade(cats, evals4Exams)).toBeCloseTo(3.2, 4);
  });

  it('🛡️ Auditoría de pureza: src/lib/engine NO importa React, Dexie ni Zustand', () => {
    const engineDir = path.resolve(import.meta.dirname, '../../lib/engine');
    const files = fs.readdirSync(engineDir).filter((f) => f.endsWith('.ts'));

    for (const file of files) {
      const content = fs.readFileSync(path.join(engineDir, file), 'utf8');
      expect(content).not.toMatch(/from\s+['"]react['"]/);
      expect(content).not.toMatch(/from\s+['"]dexie['"]/);
      expect(content).not.toMatch(/from\s+['"]zustand['"]/);
      expect(content).not.toMatch(/console\.log/);
    }
  });
});
