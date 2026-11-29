import Dexie, { type EntityTable } from 'dexie';
import { AppConfig, Subject, Category, Evaluation, OnboardingProfile } from '@/lib/engine/types';
import { AcademicRepository, NewCategoryInput, ProRepository, ProState } from './types';

export const DEFAULT_CONFIG: AppConfig = {
  id: 'app-config',
  schoolYear: 2026,
  scaleMin: 0.0,
  scaleMax: 5.0,
  notaMinima: 3.0,
  periodosPorAno: 4,
  currentPeriod: 1,
  periodWeights: [25, 25, 25, 25],
  maxMateriasPerdidas: 2,
  reglaConteo: 'masDe',
  habilitacionesActivas: true,
  minPromedioAnual: 2.0,
  notaHabilitacion: 3.5,
  riskMargin: 0.6,
  streakLog: [],
  analyticsEnabled: true,
};

export const DEFAULT_PRO_STATE: ProState = {
  id: 'pro-state',
  isPro: false,
  unlockedVia: null,
};

export const DEFAULT_ONBOARDING_PROFILE: OnboardingProfile = {
  id: 'onboarding-profile',
  completed: false,
  goal: null,
  primaryWidget: 'default',
};

export class PromediaDatabase extends Dexie {
  configs!: EntityTable<AppConfig, 'id'>;
  subjects!: EntityTable<Subject, 'id'>;
  categories!: EntityTable<Category, 'id'>;
  evaluations!: EntityTable<Evaluation, 'id'>;
  proStates!: EntityTable<ProState, 'id'>;
  onboardingProfiles!: EntityTable<OnboardingProfile, 'id'>;

  constructor(dbName = 'promedia-db') {
    super(dbName);
    this.version(1).stores({
      configs: 'id',
      subjects: 'id, name, createdAt',
      categories: 'id, subjectId, createdAt',
      evaluations: 'id, subjectId, categoryId, period, [subjectId+period], createdAt',
      proStates: 'id',
    });
    this.version(2).stores({
      configs: 'id',
      subjects: 'id, name, createdAt',
      categories: 'id, subjectId, createdAt',
      evaluations: 'id, subjectId, categoryId, period, [subjectId+period], createdAt',
      proStates: 'id',
      onboardingProfiles: 'id',
    });
  }
}

export class DexieAcademicRepository implements AcademicRepository, ProRepository {
  private db: PromediaDatabase;

  constructor(db?: PromediaDatabase) {
    this.db = db ?? new PromediaDatabase();
  }

  async getConfig(): Promise<AppConfig> {
    const config = await this.db.configs.get('app-config');
    if (config) return config;
    await this.db.configs.put(DEFAULT_CONFIG);
    return DEFAULT_CONFIG;
  }

  async saveConfig(config: AppConfig): Promise<void> {
    await this.db.configs.put({ ...config, id: 'app-config' });
  }

  async getSubjects(): Promise<Subject[]> {
    return this.db.subjects.orderBy('createdAt').toArray();
  }

  async createSubject(
    s: Omit<Subject, 'id' | 'createdAt'>,
    categoryInputs?: NewCategoryInput[]
  ): Promise<{ subject: Subject; categories: Category[] }> {
    const id = crypto.randomUUID();
    const now = Date.now();
    const subject: Subject = { ...s, id, createdAt: now };

    const inputs: NewCategoryInput[] =
      categoryInputs && categoryInputs.length > 0
        ? categoryInputs
        : [{ name: 'Notas', weight: 100, useActivityWeights: false }];

    // createdAt incremental para conservar el orden en que el usuario las definió
    const categories: Category[] = inputs.map((c, i) => ({
      id: crypto.randomUUID(),
      subjectId: id,
      name: c.name,
      weight: c.weight,
      useActivityWeights: c.useActivityWeights ?? false,
      createdAt: now + i,
    }));

    await this.db.transaction('rw', [this.db.subjects, this.db.categories], async () => {
      await this.db.subjects.add(subject);
      await this.db.categories.bulkAdd(categories);
    });

    return { subject, categories };
  }

  async updateSubject(s: Subject): Promise<void> {
    await this.db.subjects.put(s);
  }

  async deleteSubject(id: string): Promise<void> {
    await this.db.transaction('rw', [this.db.subjects, this.db.categories, this.db.evaluations], async () => {
      await this.db.subjects.delete(id);
      await this.db.categories.where('subjectId').equals(id).delete();
      await this.db.evaluations.where('subjectId').equals(id).delete();
    });
  }

  async getCategories(subjectId?: string): Promise<Category[]> {
    if (subjectId) {
      return this.db.categories.where('subjectId').equals(subjectId).sortBy('createdAt');
    }
    return this.db.categories.orderBy('createdAt').toArray();
  }

  async upsertCategory(c: Category): Promise<void> {
    await this.db.categories.put(c);
  }

  async deleteCategory(id: string, migrateToCategoryId?: string): Promise<void> {
    await this.db.transaction('rw', [this.db.categories, this.db.evaluations], async () => {
      const category = await this.db.categories.get(id);
      if (!category) return;
      const subjectId = category.subjectId;

      const evals = await this.db.evaluations.where('categoryId').equals(id).toArray();

      if (evals.length > 0) {
        let targetCategoryId = migrateToCategoryId;
        if (!targetCategoryId) {
          const otherCats = await this.db.categories
            .where('subjectId')
            .equals(subjectId)
            .filter((c) => c.id !== id)
            .toArray();

          if (otherCats.length > 0) {
            targetCategoryId = otherCats[0].id;
          } else {
            targetCategoryId = crypto.randomUUID();
            await this.db.categories.add({
              id: targetCategoryId,
              subjectId,
              name: 'Notas',
              weight: 100,
              useActivityWeights: false,
              createdAt: Date.now(),
            });
          }
        }

        for (const ev of evals) {
          await this.db.evaluations.update(ev.id, { categoryId: targetCategoryId });
        }
      }

      await this.db.categories.delete(id);
    });
  }

  async getEvaluations(subjectId?: string): Promise<Evaluation[]> {
    if (subjectId) {
      return this.db.evaluations.where('subjectId').equals(subjectId).sortBy('createdAt');
    }
    return this.db.evaluations.orderBy('createdAt').toArray();
  }

  async upsertEvaluation(e: Evaluation): Promise<void> {
    await this.db.evaluations.put(e);
  }

  async deleteEvaluation(id: string): Promise<void> {
    await this.db.evaluations.delete(id);
  }

  async bulkImport(data: { subjects: Subject[]; categories: Category[]; evaluations: Evaluation[] }): Promise<void> {
    await this.db.transaction('rw', [this.db.subjects, this.db.categories, this.db.evaluations], async () => {
      if (data.subjects.length > 0) {
        await this.db.subjects.bulkPut(data.subjects);
      }
      if (data.categories.length > 0) {
        await this.db.categories.bulkPut(data.categories);
      }
      if (data.evaluations.length > 0) {
        await this.db.evaluations.bulkPut(data.evaluations);
      }
    });
  }

  async clearAll(): Promise<void> {
    await this.db.transaction(
      'rw',
      [
        this.db.configs,
        this.db.subjects,
        this.db.categories,
        this.db.evaluations,
        this.db.onboardingProfiles,
      ],
      async () => {
        await this.db.subjects.clear();
        await this.db.categories.clear();
        await this.db.evaluations.clear();
        await this.db.configs.put(DEFAULT_CONFIG);
        await this.db.onboardingProfiles.put(DEFAULT_ONBOARDING_PROFILE);
      }
    );
  }

  async getOnboardingProfile(): Promise<OnboardingProfile> {
    const profile = await this.db.onboardingProfiles.get('onboarding-profile');
    if (profile) return profile;
    await this.db.onboardingProfiles.put(DEFAULT_ONBOARDING_PROFILE);
    return DEFAULT_ONBOARDING_PROFILE;
  }

  async saveOnboardingProfile(profile: OnboardingProfile): Promise<void> {
    await this.db.onboardingProfiles.put({ ...profile, id: 'onboarding-profile' });
  }

  async getProState(): Promise<ProState> {
    const state = await this.db.proStates.get('pro-state');
    if (state) return state;
    await this.db.proStates.put(DEFAULT_PRO_STATE);
    return DEFAULT_PRO_STATE;
  }

  async setPro(state: ProState): Promise<void> {
    await this.db.proStates.put({ ...state, id: 'pro-state' });
  }

  getDatabaseInstance(): PromediaDatabase {
    return this.db;
  }
}

let defaultRepoInstance: DexieAcademicRepository | null = null;

export function getAcademicRepository(): DexieAcademicRepository {
  if (!defaultRepoInstance) {
    defaultRepoInstance = new DexieAcademicRepository();
  }
  return defaultRepoInstance;
}
