import { AppConfig, Subject, Category, Evaluation, OnboardingProfile } from '@/lib/engine/types';

export interface ProState {
  id: 'pro-state';
  isPro: boolean;
  unlockedVia: null | 'simulated' | 'play-billing';
  unlockedAt?: number;
}

/** Categoría inicial al crear una materia (preset o personalizada). */
export interface NewCategoryInput {
  name: string;
  weight: number;
  useActivityWeights?: boolean;
}

/**
 * Contrato estable entre fases (doc 03 §3). Fase 1 → Dexie, Fase 2 → SQLite.
 *
 * Extensiones compatibles respecto al documento (registradas en SEGUIMIENTO.md, S04 saneamiento):
 * - createSubject acepta `categories?` para crear materia + categorías en UNA transacción.
 *   Sin ese parámetro se comporta como el contrato original (categoría "Notas" 100%).
 * - getCategories(subjectId?) sin argumento devuelve todas (hidratación del store).
 * - deleteCategory(id, migrateToCategoryId?) permite elegir el destino de las evaluaciones.
 */
export interface AcademicRepository {
  getConfig(): Promise<AppConfig>;
  saveConfig(config: AppConfig): Promise<void>;
  getSubjects(): Promise<Subject[]>;
  createSubject(
    s: Omit<Subject, 'id' | 'createdAt'>,
    categories?: NewCategoryInput[]
  ): Promise<{ subject: Subject; categories: Category[] }>;
  updateSubject(s: Subject): Promise<void>;
  deleteSubject(id: string): Promise<void>;
  getCategories(subjectId?: string): Promise<Category[]>;
  upsertCategory(c: Category): Promise<void>;
  deleteCategory(id: string, migrateToCategoryId?: string): Promise<void>;
  getEvaluations(subjectId?: string): Promise<Evaluation[]>;
  upsertEvaluation(e: Evaluation): Promise<void>;
  deleteEvaluation(id: string): Promise<void>;
  bulkImport(data: { subjects: Subject[]; categories: Category[]; evaluations: Evaluation[] }): Promise<void>;
  clearAll(): Promise<void>;
  getOnboardingProfile(): Promise<OnboardingProfile>;
  saveOnboardingProfile(profile: OnboardingProfile): Promise<void>;
}

export interface ProRepository {
  getProState(): Promise<ProState>;
  setPro(state: ProState): Promise<void>;
}
