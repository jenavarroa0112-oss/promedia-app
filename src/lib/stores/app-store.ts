import { create } from 'zustand';
import type {
  AppConfig,
  Subject,
  Category,
  Evaluation,
  OnboardingProfile,
} from '@/lib/engine/types';
import type {
  AcademicRepository,
  NewCategoryInput,
  ProRepository,
  ProState,
} from '@/lib/repositories/types';
import {
  getAcademicRepository,
  DEFAULT_CONFIG,
  DEFAULT_PRO_STATE,
  DEFAULT_ONBOARDING_PROFILE,
} from '@/lib/repositories/dexie-repository';
import { recordStudyDay } from '@/lib/utils/streak';
import { setAnalyticsEnabledFlag, trackEvent } from '@/lib/analytics/events';
import { toast } from '@/components/ui/toast';

type Repo = AcademicRepository & ProRepository;

export type EvaluationResult =
  | { status: 'graded'; grade: number }
  | { status: 'pending' }
  | { status: 'exempt' };

export interface AppState {
  config: AppConfig;
  subjects: Subject[];
  categories: Category[];
  evaluations: Evaluation[];
  proState: ProState;
  onboardingProfile: OnboardingProfile;
  hydrated: boolean;
  /** Conteo EN MEMORIA de notas guardadas por materia en esta sesión de app (S05 §5). */
  subjectUsage: Record<string, number>;

  hydrate: (customRepo?: Repo) => Promise<void>;
  saveConfig: (config: AppConfig) => Promise<void>;
  saveOnboardingProfile: (profile: OnboardingProfile) => Promise<void>;

  createSubject: (
    data: Omit<Subject, 'id' | 'createdAt'>,
    categories?: NewCategoryInput[]
  ) => Promise<Subject>;
  updateSubject: (subject: Subject) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;

  createCategory: (data: Omit<Category, 'id' | 'createdAt'>) => Promise<Category>;
  updateCategory: (category: Category) => Promise<void>;
  setCategoryWeights: (weights: { id: string; weight: number }[]) => Promise<void>;
  deleteCategory: (id: string, migrateToCategoryId?: string) => Promise<void>;

  createEvaluation: (data: Omit<Evaluation, 'id' | 'createdAt'>) => Promise<Evaluation>;
  updateEvaluation: (evaluation: Evaluation) => Promise<void>;
  setEvaluationResult: (id: string, result: EvaluationResult) => Promise<void>;
  deleteEvaluation: (id: string) => Promise<void>;

  setPro: (state: ProState) => Promise<void>;
  importBackup: (data: {
    config?: AppConfig;
    subjects: Subject[];
    categories: Category[];
    evaluations: Evaluation[];
  }) => Promise<void>;
  resetAll: () => Promise<void>;
}

/**
 * Store único de la app (doc 03 §6).
 * - La UI solo habla con el store; el store solo habla con el repositorio.
 * - IDs (crypto.randomUUID) y createdAt se generan AQUÍ, nunca en componentes.
 * - Materias/categorías: write-through (repositorio primero, luego memoria).
 * - Evaluaciones: OPTIMISTAS (memoria primero, Dexie después, rollback si falla) para
 *   que registrar una nota se sienta instantáneo (golden path, Sesión 05).
 * - Promedios jamás se guardan aquí: se derivan con el engine en useMemo.
 */
export const useAppStore = create<AppState>((set, get) => {
  let repository: Repo | null = null;
  const repo = (): Repo => (repository ??= getAcademicRepository());

  /** Aplica un cambio optimista a evaluaciones y revierte si la persistencia falla. */
  const optimistic = async (next: Evaluation[], persist: () => Promise<void>) => {
    const previous = get().evaluations;
    set({ evaluations: next });
    try {
      await persist();
    } catch (err) {
      set({ evaluations: previous });
      throw err;
    }
  };

  /** Registra el día actual en `config.streakLog` cuando se guarda una nota calificada. */
  const logStreakOnGrade = async () => {
    const currentConfig = get().config;
    const { nextLog, addedToday, milestoneReached } = recordStudyDay(
      currentConfig.streakLog
    );
    if (addedToday) {
      const nextConfig: AppConfig = { ...currentConfig, streakLog: nextLog };
      set({ config: nextConfig });
      await repo().saveConfig(nextConfig);
      if (milestoneReached) {
        toast.info(
          `¡${milestoneReached} días seguidos registrando notas! 🔥`
        );
      }
    }
  };

  return {
    config: DEFAULT_CONFIG,
    subjects: [],
    categories: [],
    evaluations: [],
    proState: DEFAULT_PRO_STATE,
    onboardingProfile: DEFAULT_ONBOARDING_PROFILE,
    hydrated: false,
    subjectUsage: {},

    hydrate: async (customRepo) => {
      if (customRepo) repository = customRepo;
      try {
        const r = repo();
        const [config, subjects, categories, evaluations, proState, onboardingProfile] =
          await Promise.all([
            r.getConfig(),
            r.getSubjects(),
            r.getCategories(),
            r.getEvaluations(),
            r.getProState(),
            r.getOnboardingProfile(),
          ]);

        setAnalyticsEnabledFlag(config.analyticsEnabled !== false);

        // Si ya existen materias en la DB de una versión previa, no forzamos el onboarding inicial
        let effectiveOnboarding = onboardingProfile;
        if (!onboardingProfile.completed && subjects.length > 0) {
          effectiveOnboarding = {
            ...onboardingProfile,
            completed: true,
            completedAt: Date.now(),
          };
          await r.saveOnboardingProfile(effectiveOnboarding);
        }

        set({
          config,
          subjects,
          categories,
          evaluations,
          proState,
          onboardingProfile: effectiveOnboarding,
          hydrated: true,
          subjectUsage: {},
        });
      } catch (err) {
        console.error('Error hidratando el store desde IndexedDB:', err);
        set({ hydrated: true });
      }
    },

    saveConfig: async (config) => {
      setAnalyticsEnabledFlag(config.analyticsEnabled !== false);
      await repo().saveConfig(config);
      set({ config });
    },

    saveOnboardingProfile: async (profile) => {
      const normalized: OnboardingProfile = { ...profile, id: 'onboarding-profile' };
      await repo().saveOnboardingProfile(normalized);
      set({ onboardingProfile: normalized });
    },

    createSubject: async (data, categories) => {
      const result = await repo().createSubject(data, categories);
      set((s) => ({
        subjects: [...s.subjects, result.subject],
        categories: [...s.categories, ...result.categories],
      }));
      trackEvent('subject_created', {
        hasCustomMin: data.notaMinima !== undefined,
        categoriesCount: result.categories.length,
      });
      return result.subject;
    },

    updateSubject: async (subject) => {
      await repo().updateSubject(subject);
      set((s) => ({
        subjects: s.subjects.map((x) => (x.id === subject.id ? subject : x)),
      }));
    },

    deleteSubject: async (id) => {
      await repo().deleteSubject(id);
      set((s) => ({
        subjects: s.subjects.filter((x) => x.id !== id),
        categories: s.categories.filter((c) => c.subjectId !== id),
        evaluations: s.evaluations.filter((e) => e.subjectId !== id),
      }));
    },

    createCategory: async (data) => {
      const category: Category = {
        ...data,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
      };
      await repo().upsertCategory(category);
      set((s) => ({ categories: [...s.categories, category] }));
      return category;
    },

    updateCategory: async (category) => {
      await repo().upsertCategory(category);
      set((s) => ({
        categories: s.categories.map((c) => (c.id === category.id ? category : c)),
      }));
    },

    setCategoryWeights: async (weights) => {
      const byId = new Map(weights.map((w) => [w.id, w.weight]));
      const updated = get()
        .categories.filter((c) => byId.has(c.id))
        .map((c) => ({ ...c, weight: byId.get(c.id)! }));
      for (const c of updated) await repo().upsertCategory(c);
      set((s) => ({
        categories: s.categories.map(
          (c) => updated.find((u) => u.id === c.id) ?? c
        ),
      }));
    },

    deleteCategory: async (id, migrateToCategoryId) => {
      await repo().deleteCategory(id, migrateToCategoryId);
      const [categories, evaluations] = await Promise.all([
        repo().getCategories(),
        repo().getEvaluations(),
      ]);
      set({ categories, evaluations });
    },

    createEvaluation: async (data) => {
      const evaluation: Evaluation = {
        ...data,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
      };
      await optimistic([...get().evaluations, evaluation], () =>
        repo().upsertEvaluation(evaluation)
      );
      if (evaluation.status === 'graded') {
        await logStreakOnGrade();
        trackEvent('grade_saved', { period: evaluation.period, source: 'create' });
      }
      return evaluation;
    },

    updateEvaluation: async (evaluation) => {
      await optimistic(
        get().evaluations.map((e) => (e.id === evaluation.id ? evaluation : e)),
        () => repo().upsertEvaluation(evaluation)
      );
    },

    setEvaluationResult: async (id, result) => {
      const current = get().evaluations.find((e) => e.id === id);
      if (!current) throw new Error(`Evaluación ${id} no existe`);
      const updated: Evaluation = {
        ...current,
        status: result.status,
        grade: result.status === 'graded' ? result.grade : undefined,
      };
      if (result.status === 'graded') {
        set((s) => ({
          subjectUsage: {
            ...s.subjectUsage,
            [current.subjectId]: (s.subjectUsage[current.subjectId] ?? 0) + 1,
          },
        }));
      }
      await optimistic(
        get().evaluations.map((e) => (e.id === id ? updated : e)),
        () => repo().upsertEvaluation(updated)
      );
      if (result.status === 'graded') {
        await logStreakOnGrade();
        trackEvent('grade_saved', { period: current.period, source: 'golden-path' });
      }
    },

    deleteEvaluation: async (id) => {
      await optimistic(
        get().evaluations.filter((e) => e.id !== id),
        () => repo().deleteEvaluation(id)
      );
    },

    setPro: async (proState) => {
      await repo().setPro(proState);
      set({ proState });
    },

    importBackup: async (data) => {
      const r = repo();
      await r.clearAll();
      if (data.config) {
        await r.saveConfig({ ...data.config, id: 'app-config' });
      }
      await r.bulkImport({
        subjects: data.subjects,
        categories: data.categories,
        evaluations: data.evaluations,
      });
      const completedProfile: OnboardingProfile = {
        id: 'onboarding-profile',
        completed: true,
        goal: 'explore',
        primaryWidget: 'default',
        completedAt: Date.now(),
      };
      await r.saveOnboardingProfile(completedProfile);
      const [config, subjects, categories, evaluations] = await Promise.all([
        r.getConfig(),
        r.getSubjects(),
        r.getCategories(),
        r.getEvaluations(),
      ]);
      set({
        config,
        subjects,
        categories,
        evaluations,
        onboardingProfile: completedProfile,
        subjectUsage: {},
      });
    },

    resetAll: async () => {
      const r = repo();
      await r.clearAll();
      set({
        config: DEFAULT_CONFIG,
        subjects: [],
        categories: [],
        evaluations: [],
        onboardingProfile: DEFAULT_ONBOARDING_PROFILE,
        subjectUsage: {},
      });
    },
  };
});

export function useIsPro(): boolean {
  return useAppStore((s) => s.proState.isPro);
}
