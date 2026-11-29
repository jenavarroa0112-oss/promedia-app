import { describe, expect, it } from 'vitest';
import {
  SqliteAcademicRepository,
  type SqliteDriver,
} from '@/lib/repositories/sqlite-repository';

/**
 * Driver SQLite ligero en memoria para probar el contrato exacto de SqliteAcademicRepository
 * (Fase 2 — Sesión 15) dentro de la suite de Vitest sin depender de binarios nativos de Android.
 */
function createInMemorySqliteDriver(): SqliteDriver {
  const tables: Record<string, Map<string, Record<string, unknown>>> = {
    configs: new Map(),
    subjects: new Map(),
    categories: new Map(),
    evaluations: new Map(),
    pro_states: new Map(),
    onboarding_profiles: new Map(),
  };

  return {
    async execAsync() {
      // DDL initialized
    },
    async runAsync(sql: string, params: unknown[] = []) {
      const normalized = sql.trim().replace(/\s+/g, ' ');

      if (normalized.startsWith('INSERT OR REPLACE INTO configs')) {
        const [id, payload] = params as [string, string];
        tables.configs.set(id, { id, payload });
        return;
      }
      if (normalized.startsWith('INSERT OR REPLACE INTO pro_states')) {
        const [id, payload] = params as [string, string];
        tables.pro_states.set(id, { id, payload });
        return;
      }
      if (normalized.startsWith('INSERT OR REPLACE INTO onboarding_profiles')) {
        const [id, payload] = params as [string, string];
        tables.onboarding_profiles.set(id, { id, payload });
        return;
      }
      if (
        normalized.startsWith('INSERT INTO subjects') ||
        normalized.startsWith('INSERT OR REPLACE INTO subjects')
      ) {
        const [id, name, intensity, color, notaMinima, createdAt] = params as [
          string,
          string,
          number,
          string | null,
          number | null,
          number,
        ];
        tables.subjects.set(id, { id, name, intensity, color, notaMinima, createdAt });
        return;
      }
      if (
        normalized.startsWith('INSERT INTO categories') ||
        normalized.startsWith('INSERT OR REPLACE INTO categories')
      ) {
        const [id, subjectId, name, weight, useActivityWeights, createdAt] = params as [
          string,
          string,
          string,
          number,
          number,
          number,
        ];
        tables.categories.set(id, {
          id,
          subjectId,
          name,
          weight,
          useActivityWeights,
          createdAt,
        });
        return;
      }
      if (normalized.startsWith('INSERT OR REPLACE INTO evaluations')) {
        const [id, subjectId, categoryId, period, name, date, weight, status, grade, createdAt] =
          params as [
            string,
            string,
            string,
            number,
            string,
            number | null,
            number | null,
            string,
            number | null,
            number,
          ];
        tables.evaluations.set(id, {
          id,
          subjectId,
          categoryId,
          period,
          name,
          date,
          weight,
          status,
          grade,
          createdAt,
        });
        return;
      }
      if (normalized.startsWith('UPDATE evaluations SET categoryId = ? WHERE categoryId = ?')) {
        const [targetId, oldId] = params as [string, string];
        for (const [k, row] of tables.evaluations.entries()) {
          if (row.categoryId === oldId) {
            tables.evaluations.set(k, { ...row, categoryId: targetId });
          }
        }
        return;
      }
      if (normalized.startsWith('DELETE FROM evaluations WHERE subjectId = ?')) {
        const [subjectId] = params as [string];
        for (const [k, row] of tables.evaluations.entries()) {
          if (row.subjectId === subjectId) tables.evaluations.delete(k);
        }
        return;
      }
      if (normalized.startsWith('DELETE FROM categories WHERE subjectId = ?')) {
        const [subjectId] = params as [string];
        for (const [k, row] of tables.categories.entries()) {
          if (row.subjectId === subjectId) tables.categories.delete(k);
        }
        return;
      }
      if (normalized.startsWith('DELETE FROM subjects WHERE id = ?')) {
        tables.subjects.delete(params[0] as string);
        return;
      }
      if (normalized.startsWith('DELETE FROM categories WHERE id = ?')) {
        tables.categories.delete(params[0] as string);
        return;
      }
      if (normalized.startsWith('DELETE FROM evaluations WHERE id = ?')) {
        tables.evaluations.delete(params[0] as string);
        return;
      }
      if (normalized === 'DELETE FROM evaluations') {
        tables.evaluations.clear();
        return;
      }
      if (normalized === 'DELETE FROM categories') {
        tables.categories.clear();
        return;
      }
      if (normalized === 'DELETE FROM subjects') {
        tables.subjects.clear();
        return;
      }
    },
    async getFirstAsync<T>(sql: string, params: unknown[] = []): Promise<T | null> {
      const all = await this.getAllAsync<T>(sql, params);
      return all[0] ?? null;
    },
    async getAllAsync<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const normalized = sql.trim().replace(/\s+/g, ' ');
      if (normalized.includes('FROM configs WHERE id = ?')) {
        const row = tables.configs.get(params[0] as string);
        return (row ? [row] : []) as T[];
      }
      if (normalized.includes('FROM pro_states WHERE id = ?')) {
        const row = tables.pro_states.get(params[0] as string);
        return (row ? [row] : []) as T[];
      }
      if (normalized.includes('FROM onboarding_profiles WHERE id = ?')) {
        const row = tables.onboarding_profiles.get(params[0] as string);
        return (row ? [row] : []) as T[];
      }
      if (normalized.includes('FROM subjects')) {
        return Array.from(tables.subjects.values()).sort(
          (a, b) => (a.createdAt as number) - (b.createdAt as number)
        ) as T[];
      }
      if (normalized.includes('FROM categories WHERE id = ?')) {
        const row = tables.categories.get(params[0] as string);
        return (row ? [row] : []) as T[];
      }
      if (normalized.includes('FROM categories WHERE subjectId = ? AND id != ?')) {
        const [subjectId, excludeId] = params as [string, string];
        return Array.from(tables.categories.values())
          .filter((r) => r.subjectId === subjectId && r.id !== excludeId)
          .sort((a, b) => (a.createdAt as number) - (b.createdAt as number)) as T[];
      }
      if (normalized.includes('FROM categories WHERE subjectId = ?')) {
        const [subjectId] = params as [string];
        return Array.from(tables.categories.values())
          .filter((r) => r.subjectId === subjectId)
          .sort((a, b) => (a.createdAt as number) - (b.createdAt as number)) as T[];
      }
      if (normalized.includes('FROM categories')) {
        return Array.from(tables.categories.values()).sort(
          (a, b) => (a.createdAt as number) - (b.createdAt as number)
        ) as T[];
      }
      if (normalized.includes('FROM evaluations WHERE categoryId = ?')) {
        const [categoryId] = params as [string];
        return Array.from(tables.evaluations.values()).filter(
          (r) => r.categoryId === categoryId
        ) as T[];
      }
      if (normalized.includes('FROM evaluations WHERE subjectId = ?')) {
        const [subjectId] = params as [string];
        return Array.from(tables.evaluations.values())
          .filter((r) => r.subjectId === subjectId)
          .sort((a, b) => (a.createdAt as number) - (b.createdAt as number)) as T[];
      }
      if (normalized.includes('FROM evaluations')) {
        return Array.from(tables.evaluations.values()).sort(
          (a, b) => (a.createdAt as number) - (b.createdAt as number)
        ) as T[];
      }
      return [];
    },
    async withTransactionAsync(task: () => Promise<void>) {
      await task();
    },
  };
}

describe('SqliteAcademicRepository — Paridad Fase 2 (Sesión 15)', () => {
  it('crea materia con categoría default o personalizada y elimina en cascada', async () => {
    const repo = new SqliteAcademicRepository(createInMemorySqliteDriver());

    const { subject, categories } = await repo.createSubject(
      { name: 'Inglés', intensity: 3, notaMinima: 3.5 },
      [
        { name: 'Saber', weight: 50 },
        { name: 'Hacer', weight: 30 },
        { name: 'Ser', weight: 20 },
      ]
    );

    expect(subject.notaMinima).toBe(3.5);
    expect(categories).toHaveLength(3);

    await repo.upsertEvaluation({
      id: 'ev-1',
      subjectId: subject.id,
      categoryId: categories[0].id,
      period: 1,
      name: 'Quiz 1',
      status: 'graded',
      grade: 4.5,
      createdAt: Date.now(),
    });

    expect(await repo.getEvaluations(subject.id)).toHaveLength(1);

    await repo.deleteSubject(subject.id);
    expect(await repo.getSubjects()).toHaveLength(0);
    expect(await repo.getCategories(subject.id)).toHaveLength(0);
    expect(await repo.getEvaluations(subject.id)).toHaveLength(0);
  });

  it('migra evaluaciones al eliminar una categoría y persiste ProState + OnboardingProfile', async () => {
    const repo = new SqliteAcademicRepository(createInMemorySqliteDriver());
    const { subject, categories } = await repo.createSubject(
      { name: 'Biología', intensity: 2 },
      [
        { name: 'Teoría', weight: 60 },
        { name: 'Lab', weight: 40 },
      ]
    );

    await repo.upsertEvaluation({
      id: 'ev-lab',
      subjectId: subject.id,
      categoryId: categories[1].id,
      period: 1,
      name: 'Informe',
      status: 'graded',
      grade: 4.2,
      createdAt: Date.now(),
    });

    await repo.deleteCategory(categories[1].id, categories[0].id);
    const evals = await repo.getEvaluations(subject.id);
    expect(evals[0].categoryId).toBe(categories[0].id);

    await repo.setPro({ id: 'pro-state', isPro: true, unlockedVia: 'simulated' });
    expect((await repo.getProState()).isPro).toBe(true);

    await repo.saveOnboardingProfile({
      id: 'onboarding-profile',
      completed: true,
      goal: 'semester',
      primaryWidget: 'projection',
    });
    expect((await repo.getOnboardingProfile()).goal).toBe('semester');
  });
});
