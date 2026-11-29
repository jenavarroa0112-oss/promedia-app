import type {
  AppConfig,
  Category,
  Evaluation,
  OnboardingProfile,
  Subject,
} from '@/lib/engine/types';
import type {
  AcademicRepository,
  NewCategoryInput,
  ProRepository,
  ProState,
} from './types';
import {
  DEFAULT_CONFIG,
  DEFAULT_ONBOARDING_PROFILE,
  DEFAULT_PRO_STATE,
} from './dexie-repository';

/**
 * Interfaz compatible 1:1 con `SQLiteDatabase` de `expo-sqlite` (SDK 52+),
 * permitiendo inyectar `expo-sqlite` en la app móvil React Native o un driver
 * en memoria para pruebas unitarias de paridad en Vitest.
 */
export interface SqliteDriver {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: unknown[]): Promise<void>;
  getFirstAsync<T>(sql: string, params?: unknown[]): Promise<T | null>;
  getAllAsync<T>(sql: string, params?: unknown[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

export const SQLITE_SCHEMA_DDL = `
  CREATE TABLE IF NOT EXISTS configs (
    id TEXT PRIMARY KEY NOT NULL,
    payload TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS subjects (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    intensity REAL NOT NULL,
    color TEXT,
    notaMinima REAL,
    createdAt INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY NOT NULL,
    subjectId TEXT NOT NULL,
    name TEXT NOT NULL,
    weight REAL NOT NULL,
    useActivityWeights INTEGER NOT NULL DEFAULT 0,
    createdAt INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS evaluations (
    id TEXT PRIMARY KEY NOT NULL,
    subjectId TEXT NOT NULL,
    categoryId TEXT NOT NULL,
    period INTEGER NOT NULL,
    name TEXT NOT NULL,
    date INTEGER,
    weight REAL,
    status TEXT NOT NULL,
    grade REAL,
    createdAt INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pro_states (
    id TEXT PRIMARY KEY NOT NULL,
    payload TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS onboarding_profiles (
    id TEXT PRIMARY KEY NOT NULL,
    payload TEXT NOT NULL
  );
`;

interface CategoryRow {
  id: string;
  subjectId: string;
  name: string;
  weight: number;
  useActivityWeights: number;
  createdAt: number;
}

interface EvaluationRow {
  id: string;
  subjectId: string;
  categoryId: string;
  period: number;
  name: string;
  date: number | null;
  weight: number | null;
  status: 'pending' | 'graded' | 'exempt';
  grade: number | null;
  createdAt: number;
}

interface SubjectRow {
  id: string;
  name: string;
  intensity: number;
  color: string | null;
  notaMinima: number | null;
  createdAt: number;
}

/**
 * Implementación móvil (Fase 2 — Sesión 15) del contrato `AcademicRepository` + `ProRepository`
 * sobre SQLite (`expo-sqlite`), garantizando 100% de paridad con `DexieAcademicRepository`.
 */
export class SqliteAcademicRepository implements AcademicRepository, ProRepository {
  private db: SqliteDriver;
  private initPromise: Promise<void> | null = null;

  constructor(db: SqliteDriver) {
    this.db = db;
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.db.execAsync(SQLITE_SCHEMA_DDL);
    }
    await this.initPromise;
  }

  async getConfig(): Promise<AppConfig> {
    await this.ensureInitialized();
    const row = await this.db.getFirstAsync<{ payload: string }>(
      'SELECT payload FROM configs WHERE id = ?',
      ['app-config']
    );
    if (row?.payload) {
      return JSON.parse(row.payload) as AppConfig;
    }
    await this.saveConfig(DEFAULT_CONFIG);
    return DEFAULT_CONFIG;
  }

  async saveConfig(config: AppConfig): Promise<void> {
    await this.ensureInitialized();
    const normalized: AppConfig = { ...config, id: 'app-config' };
    await this.db.runAsync(
      'INSERT OR REPLACE INTO configs (id, payload) VALUES (?, ?)',
      ['app-config', JSON.stringify(normalized)]
    );
  }

  async getSubjects(): Promise<Subject[]> {
    await this.ensureInitialized();
    const rows = await this.db.getAllAsync<SubjectRow>(
      'SELECT id, name, intensity, color, notaMinima, createdAt FROM subjects ORDER BY createdAt ASC'
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      intensity: r.intensity,
      ...(r.color !== null ? { color: r.color } : {}),
      ...(r.notaMinima !== null ? { notaMinima: r.notaMinima } : {}),
      createdAt: r.createdAt,
    }));
  }

  async createSubject(
    s: Omit<Subject, 'id' | 'createdAt'>,
    categoryInputs?: NewCategoryInput[]
  ): Promise<{ subject: Subject; categories: Category[] }> {
    await this.ensureInitialized();
    const id = crypto.randomUUID();
    const now = Date.now();
    const subject: Subject = { ...s, id, createdAt: now };

    const inputs: NewCategoryInput[] =
      categoryInputs && categoryInputs.length > 0
        ? categoryInputs
        : [{ name: 'Notas', weight: 100, useActivityWeights: false }];

    const categories: Category[] = inputs.map((c, i) => ({
      id: crypto.randomUUID(),
      subjectId: id,
      name: c.name,
      weight: c.weight,
      useActivityWeights: c.useActivityWeights ?? false,
      createdAt: now + i,
    }));

    await this.db.withTransactionAsync(async () => {
      await this.db.runAsync(
        'INSERT INTO subjects (id, name, intensity, color, notaMinima, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
        [
          subject.id,
          subject.name,
          subject.intensity,
          subject.color ?? null,
          subject.notaMinima ?? null,
          subject.createdAt,
        ]
      );

      for (const cat of categories) {
        await this.db.runAsync(
          'INSERT INTO categories (id, subjectId, name, weight, useActivityWeights, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
          [
            cat.id,
            cat.subjectId,
            cat.name,
            cat.weight,
            cat.useActivityWeights ? 1 : 0,
            cat.createdAt,
          ]
        );
      }
    });

    return { subject, categories };
  }

  async updateSubject(s: Subject): Promise<void> {
    await this.ensureInitialized();
    await this.db.runAsync(
      'INSERT OR REPLACE INTO subjects (id, name, intensity, color, notaMinima, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
      [s.id, s.name, s.intensity, s.color ?? null, s.notaMinima ?? null, s.createdAt]
    );
  }

  async deleteSubject(id: string): Promise<void> {
    await this.ensureInitialized();
    await this.db.withTransactionAsync(async () => {
      await this.db.runAsync('DELETE FROM evaluations WHERE subjectId = ?', [id]);
      await this.db.runAsync('DELETE FROM categories WHERE subjectId = ?', [id]);
      await this.db.runAsync('DELETE FROM subjects WHERE id = ?', [id]);
    });
  }

  async getCategories(subjectId?: string): Promise<Category[]> {
    await this.ensureInitialized();
    const rows = subjectId
      ? await this.db.getAllAsync<CategoryRow>(
          'SELECT id, subjectId, name, weight, useActivityWeights, createdAt FROM categories WHERE subjectId = ? ORDER BY createdAt ASC',
          [subjectId]
        )
      : await this.db.getAllAsync<CategoryRow>(
          'SELECT id, subjectId, name, weight, useActivityWeights, createdAt FROM categories ORDER BY createdAt ASC'
        );

    return rows.map((r) => ({
      id: r.id,
      subjectId: r.subjectId,
      name: r.name,
      weight: r.weight,
      useActivityWeights: Boolean(r.useActivityWeights),
      createdAt: r.createdAt,
    }));
  }

  async upsertCategory(c: Category): Promise<void> {
    await this.ensureInitialized();
    await this.db.runAsync(
      'INSERT OR REPLACE INTO categories (id, subjectId, name, weight, useActivityWeights, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
      [
        c.id,
        c.subjectId,
        c.name,
        c.weight,
        c.useActivityWeights ? 1 : 0,
        c.createdAt,
      ]
    );
  }

  async deleteCategory(id: string, migrateToCategoryId?: string): Promise<void> {
    await this.ensureInitialized();
    await this.db.withTransactionAsync(async () => {
      const cat = await this.db.getFirstAsync<CategoryRow>(
        'SELECT id, subjectId, name, weight, useActivityWeights, createdAt FROM categories WHERE id = ?',
        [id]
      );
      if (!cat) return;

      const evals = await this.db.getAllAsync<EvaluationRow>(
        'SELECT id FROM evaluations WHERE categoryId = ?',
        [id]
      );

      if (evals.length > 0) {
        let targetId = migrateToCategoryId;
        if (!targetId) {
          const other = await this.db.getFirstAsync<CategoryRow>(
            'SELECT id FROM categories WHERE subjectId = ? AND id != ? ORDER BY createdAt ASC',
            [cat.subjectId, id]
          );
          if (other) {
            targetId = other.id;
          } else {
            targetId = crypto.randomUUID();
            await this.db.runAsync(
              'INSERT INTO categories (id, subjectId, name, weight, useActivityWeights, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
              [targetId, cat.subjectId, 'Notas', 100, 0, Date.now()]
            );
          }
        }
        await this.db.runAsync(
          'UPDATE evaluations SET categoryId = ? WHERE categoryId = ?',
          [targetId, id]
        );
      }

      await this.db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
    });
  }

  async getEvaluations(subjectId?: string): Promise<Evaluation[]> {
    await this.ensureInitialized();
    const rows = subjectId
      ? await this.db.getAllAsync<EvaluationRow>(
          'SELECT id, subjectId, categoryId, period, name, date, weight, status, grade, createdAt FROM evaluations WHERE subjectId = ? ORDER BY createdAt ASC',
          [subjectId]
        )
      : await this.db.getAllAsync<EvaluationRow>(
          'SELECT id, subjectId, categoryId, period, name, date, weight, status, grade, createdAt FROM evaluations ORDER BY createdAt ASC'
        );

    return rows.map((r) => ({
      id: r.id,
      subjectId: r.subjectId,
      categoryId: r.categoryId,
      period: r.period,
      name: r.name,
      ...(r.date !== null ? { date: r.date } : {}),
      ...(r.weight !== null ? { weight: r.weight } : {}),
      status: r.status,
      ...(r.grade !== null ? { grade: r.grade } : {}),
      createdAt: r.createdAt,
    }));
  }

  async upsertEvaluation(e: Evaluation): Promise<void> {
    await this.ensureInitialized();
    await this.db.runAsync(
      'INSERT OR REPLACE INTO evaluations (id, subjectId, categoryId, period, name, date, weight, status, grade, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        e.id,
        e.subjectId,
        e.categoryId,
        e.period,
        e.name,
        e.date ?? null,
        e.weight ?? null,
        e.status,
        e.grade ?? null,
        e.createdAt,
      ]
    );
  }

  async deleteEvaluation(id: string): Promise<void> {
    await this.ensureInitialized();
    await this.db.runAsync('DELETE FROM evaluations WHERE id = ?', [id]);
  }

  async bulkImport(data: {
    subjects: Subject[];
    categories: Category[];
    evaluations: Evaluation[];
  }): Promise<void> {
    await this.ensureInitialized();
    await this.db.withTransactionAsync(async () => {
      for (const s of data.subjects) {
        await this.db.runAsync(
          'INSERT OR REPLACE INTO subjects (id, name, intensity, color, notaMinima, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
          [s.id, s.name, s.intensity, s.color ?? null, s.notaMinima ?? null, s.createdAt]
        );
      }
      for (const c of data.categories) {
        await this.db.runAsync(
          'INSERT OR REPLACE INTO categories (id, subjectId, name, weight, useActivityWeights, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
          [c.id, c.subjectId, c.name, c.weight, c.useActivityWeights ? 1 : 0, c.createdAt]
        );
      }
      for (const e of data.evaluations) {
        await this.db.runAsync(
          'INSERT OR REPLACE INTO evaluations (id, subjectId, categoryId, period, name, date, weight, status, grade, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            e.id,
            e.subjectId,
            e.categoryId,
            e.period,
            e.name,
            e.date ?? null,
            e.weight ?? null,
            e.status,
            e.grade ?? null,
            e.createdAt,
          ]
        );
      }
    });
  }

  async clearAll(): Promise<void> {
    await this.ensureInitialized();
    await this.db.withTransactionAsync(async () => {
      await this.db.runAsync('DELETE FROM evaluations');
      await this.db.runAsync('DELETE FROM categories');
      await this.db.runAsync('DELETE FROM subjects');
      await this.db.runAsync(
        'INSERT OR REPLACE INTO configs (id, payload) VALUES (?, ?)',
        ['app-config', JSON.stringify(DEFAULT_CONFIG)]
      );
      await this.db.runAsync(
        'INSERT OR REPLACE INTO onboarding_profiles (id, payload) VALUES (?, ?)',
        ['onboarding-profile', JSON.stringify(DEFAULT_ONBOARDING_PROFILE)]
      );
    });
  }

  async getOnboardingProfile(): Promise<OnboardingProfile> {
    await this.ensureInitialized();
    const row = await this.db.getFirstAsync<{ payload: string }>(
      'SELECT payload FROM onboarding_profiles WHERE id = ?',
      ['onboarding-profile']
    );
    if (row?.payload) {
      return JSON.parse(row.payload) as OnboardingProfile;
    }
    await this.saveOnboardingProfile(DEFAULT_ONBOARDING_PROFILE);
    return DEFAULT_ONBOARDING_PROFILE;
  }

  async saveOnboardingProfile(profile: OnboardingProfile): Promise<void> {
    await this.ensureInitialized();
    const normalized: OnboardingProfile = { ...profile, id: 'onboarding-profile' };
    await this.db.runAsync(
      'INSERT OR REPLACE INTO onboarding_profiles (id, payload) VALUES (?, ?)',
      ['onboarding-profile', JSON.stringify(normalized)]
    );
  }

  async getProState(): Promise<ProState> {
    await this.ensureInitialized();
    const row = await this.db.getFirstAsync<{ payload: string }>(
      'SELECT payload FROM pro_states WHERE id = ?',
      ['pro-state']
    );
    if (row?.payload) {
      return JSON.parse(row.payload) as ProState;
    }
    await this.setPro(DEFAULT_PRO_STATE);
    return DEFAULT_PRO_STATE;
  }

  async setPro(state: ProState): Promise<void> {
    await this.ensureInitialized();
    const normalized: ProState = { ...state, id: 'pro-state' };
    await this.db.runAsync(
      'INSERT OR REPLACE INTO pro_states (id, payload) VALUES (?, ?)',
      ['pro-state', JSON.stringify(normalized)]
    );
  }
}
