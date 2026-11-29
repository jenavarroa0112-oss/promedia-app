import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  DexieAcademicRepository,
  PromediaDatabase,
  DEFAULT_CONFIG,
} from '@/lib/repositories/dexie-repository';
import { Subject, Category, Evaluation, AppConfig } from '@/lib/engine/types';

describe('DexieAcademicRepository (IndexedDB)', () => {
  let db: PromediaDatabase;
  let repo: DexieAcademicRepository;

  beforeEach(() => {
    // Generate a fresh unique in-memory database name for each test
    const dbName = `test-db-${crypto.randomUUID()}`;
    db = new PromediaDatabase(dbName);
    repo = new DexieAcademicRepository(db);
  });

  afterEach(async () => {
    await db.delete();
  });

  describe('Configuración (Singleton)', () => {
    it('debe inicializar y retornar DEFAULT_CONFIG si la base está vacía', async () => {
      const config = await repo.getConfig();
      expect(config).toBeDefined();
      expect(config.id).toBe('app-config');
      expect(config.scaleMax).toBe(5.0);
      expect(config.notaMinima).toBe(3.0);
      expect(config.periodosPorAno).toBe(3);
      expect(config.periodWeights).toEqual([30, 40, 30]);
    });

    it('debe guardar y recuperar modificaciones de configuración', async () => {
      const customConfig: AppConfig = {
        ...DEFAULT_CONFIG,
        notaMinima: 3.5,
        schoolYear: 2027,
      };

      await repo.saveConfig(customConfig);
      const saved = await repo.getConfig();
      expect(saved.notaMinima).toBe(3.5);
      expect(saved.schoolYear).toBe(2027);
    });
  });

  describe('Materias (Subject CRUD y Categoría Default)', () => {
    it('createSubject debe crear la materia y generar automáticamente la categoría default "Notas" 100%', async () => {
      const { subject: created } = await repo.createSubject({
        name: 'Matemáticas',
        intensity: 4,
        color: '#10B981',
      });

      expect(created.id).toBeDefined();
      expect(created.name).toBe('Matemáticas');
      expect(created.intensity).toBe(4);

      // Verificar que se listan materias
      const subjects = await repo.getSubjects();
      expect(subjects).toHaveLength(1);
      expect(subjects[0].id).toBe(created.id);

      // Verificar categoría default
      const cats = await repo.getCategories(created.id);
      expect(cats).toHaveLength(1);
      expect(cats[0].name).toBe('Notas');
      expect(cats[0].weight).toBe(100);
      expect(cats[0].useActivityWeights).toBe(false);
      expect(cats[0].subjectId).toBe(created.id);
    });

    it('updateSubject debe actualizar los datos de la materia sin alterar sus categorías', async () => {
      const { subject: created } = await repo.createSubject({
        name: 'Física',
        intensity: 3,
      });

      const updated: Subject = {
        ...created,
        name: 'Física Fundamental',
        intensity: 5,
        notaMinima: 3.5, // override propio
      };

      await repo.updateSubject(updated);

      const subjects = await repo.getSubjects();
      expect(subjects[0].name).toBe('Física Fundamental');
      expect(subjects[0].intensity).toBe(5);
      expect(subjects[0].notaMinima).toBe(3.5);

      const cats = await repo.getCategories(created.id);
      expect(cats).toHaveLength(1);
    });

    it('deleteSubject debe borrar en CASCADA la materia, sus categorías y sus evaluaciones', async () => {
      const { subject } = await repo.createSubject({
        name: 'Química',
        intensity: 3,
      });

      const [defaultCat] = await repo.getCategories(subject.id);

      // Agregar otra categoría y evaluaciones
      const cat2: Category = {
        id: crypto.randomUUID(),
        subjectId: subject.id,
        name: 'Laboratorios',
        weight: 30,
        useActivityWeights: false,
        createdAt: Date.now(),
      };
      await repo.upsertCategory(cat2);

      const eval1: Evaluation = {
        id: crypto.randomUUID(),
        subjectId: subject.id,
        categoryId: defaultCat.id,
        period: 1,
        name: 'Parcial 1',
        status: 'graded',
        grade: 4.0,
        createdAt: Date.now(),
      };
      const eval2: Evaluation = {
        id: crypto.randomUUID(),
        subjectId: subject.id,
        categoryId: cat2.id,
        period: 1,
        name: 'Lab 1',
        status: 'graded',
        grade: 4.5,
        createdAt: Date.now(),
      };
      await repo.upsertEvaluation(eval1);
      await repo.upsertEvaluation(eval2);

      // Comprobar que existen
      expect(await repo.getSubjects()).toHaveLength(1);
      expect(await repo.getCategories(subject.id)).toHaveLength(2);
      expect(await repo.getEvaluations(subject.id)).toHaveLength(2);

      // Ejecutar borrado en cascada
      await repo.deleteSubject(subject.id);

      // Verificar que todo se eliminó
      expect(await repo.getSubjects()).toHaveLength(0);
      expect(await repo.getCategories(subject.id)).toHaveLength(0);
      expect(await repo.getEvaluations(subject.id)).toHaveLength(0);
    });
  });

  describe('Creación atómica con categorías', () => {
    it('createSubject con categorías crea materia + categorías en orden, sin "Notas" residual', async () => {
      const { subject, categories } = await repo.createSubject({ name: 'Inglés', intensity: 3 }, [
        { name: 'Saber', weight: 50 },
        { name: 'Hacer', weight: 30 },
        { name: 'Ser', weight: 20 },
      ]);
      expect(categories.map((c) => c.name)).toEqual(['Saber', 'Hacer', 'Ser']);
      const stored = await repo.getCategories(subject.id);
      expect(stored.map((c) => c.name)).toEqual(['Saber', 'Hacer', 'Ser']);
      expect(stored.map((c) => c.weight)).toEqual([50, 30, 20]);
    });

    it('permite crear "Notas" con pesos por actividad (Parcial 40 / Quices 30 / Tareas 30)', async () => {
      const { subject } = await repo.createSubject({ name: 'Matemáticas', intensity: 4 }, [
        { name: 'Notas', weight: 100, useActivityWeights: true },
      ]);
      const [cat] = await repo.getCategories(subject.id);
      expect(cat.useActivityWeights).toBe(true);
    });
  });

  describe('Categorías y migración de evaluaciones', () => {
    it('deleteCategory debe migrar evaluaciones a la categoría destino especificada', async () => {
      const { subject } = await repo.createSubject({ name: 'Inglés', intensity: 3 });
      const [catNotas] = await repo.getCategories(subject.id);

      const catSaber: Category = {
        id: crypto.randomUUID(),
        subjectId: subject.id,
        name: 'Saber',
        weight: 60,
        useActivityWeights: false,
        createdAt: Date.now(),
      };
      await repo.upsertCategory(catSaber);

      const ev: Evaluation = {
        id: crypto.randomUUID(),
        subjectId: subject.id,
        categoryId: catSaber.id,
        period: 1,
        name: 'Quiz 1',
        status: 'graded',
        grade: 4.8,
        createdAt: Date.now(),
      };
      await repo.upsertEvaluation(ev);

      // Borrar catSaber migrando a catNotas
      await repo.deleteCategory(catSaber.id, catNotas.id);

      const cats = await repo.getCategories(subject.id);
      expect(cats).toHaveLength(1);
      expect(cats[0].id).toBe(catNotas.id);

      const evals = await repo.getEvaluations(subject.id);
      expect(evals).toHaveLength(1);
      expect(evals[0].categoryId).toBe(catNotas.id);
    });
  });

  describe('Evaluaciones CRUD', () => {
    it('debe permitir crear, consultar por materia y eliminar evaluaciones', async () => {
      const { subject } = await repo.createSubject({ name: 'Filosofía', intensity: 2 });
      const [cat] = await repo.getCategories(subject.id);

      const eval1: Evaluation = {
        id: crypto.randomUUID(),
        subjectId: subject.id,
        categoryId: cat.id,
        period: 2,
        name: 'Ensayo Ética',
        status: 'graded',
        grade: 4.2,
        createdAt: Date.now(),
      };

      await repo.upsertEvaluation(eval1);

      const allEvals = await repo.getEvaluations();
      expect(allEvals).toHaveLength(1);

      const subjectEvals = await repo.getEvaluations(subject.id);
      expect(subjectEvals).toHaveLength(1);
      expect(subjectEvals[0].name).toBe('Ensayo Ética');

      await repo.deleteEvaluation(eval1.id);
      expect(await repo.getEvaluations(subject.id)).toHaveLength(0);
    });
  });

  describe('Bulk Import (Idempotencia)', () => {
    it('debe importar datos masivos y sobreescribir si ya existen sin duplicar', async () => {
      const sId = crypto.randomUUID();
      const cId = crypto.randomUUID();
      const eId = crypto.randomUUID();

      const data = {
        subjects: [{ id: sId, name: 'Biología', intensity: 3, createdAt: 1000 }],
        categories: [
          {
            id: cId,
            subjectId: sId,
            name: 'Notas',
            weight: 100,
            useActivityWeights: false,
            createdAt: 1000,
          },
        ],
        evaluations: [
          {
            id: eId,
            subjectId: sId,
            categoryId: cId,
            period: 1,
            name: 'Examen Célula',
            status: 'graded' as const,
            grade: 4.5,
            createdAt: 1000,
          },
        ],
      };

      await repo.bulkImport(data);
      expect(await repo.getSubjects()).toHaveLength(1);
      expect(await repo.getCategories(sId)).toHaveLength(1);
      expect(await repo.getEvaluations(sId)).toHaveLength(1);

      // Repetir importación con los mismos IDs
      await repo.bulkImport(data);
      expect(await repo.getSubjects()).toHaveLength(1);
      expect(await repo.getCategories(sId)).toHaveLength(1);
      expect(await repo.getEvaluations(sId)).toHaveLength(1);
    });
  });

  describe('ProState', () => {
    it('debe manejar el estado Pro por defecto y actualizaciones', async () => {
      const state = await repo.getProState();
      expect(state.isPro).toBe(false);
      expect(state.unlockedVia).toBeNull();

      await repo.setPro({
        id: 'pro-state',
        isPro: true,
        unlockedVia: 'simulated',
        unlockedAt: Date.now(),
      });

      const updated = await repo.getProState();
      expect(updated.isPro).toBe(true);
      expect(updated.unlockedVia).toBe('simulated');
    });
  });
});
