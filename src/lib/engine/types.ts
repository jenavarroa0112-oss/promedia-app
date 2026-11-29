// ── Configuración del año ──────────────────────────────
export interface AppConfig {
  id: 'app-config';
  schoolYear: number;
  studentName?: string;
  scaleMin: number;
  scaleMax: number;
  notaMinima: number; // Global por defecto (ej. 3.0)
  periodosPorAno: 3 | 4;
  currentPeriod?: number; // Período actual en curso (1..periodosPorAno, default 1)
  periodWeights: number[]; // suma 100 (ej. [25, 25, 25, 25])
  maxMateriasPerdidas: number; // default 2
  reglaConteo: 'masDe' | 'desde'; // 'masDe': > max; 'desde': >= max
  habilitacionesActivas: boolean; // true -> HABILITABLE, false -> LOSING cuando supera límite
  minPromedioAnual: number; // default 2.0
  notaHabilitacion: number; // default 3.5
  riskMargin: number; // default 0.6
  streakLog?: number[];
  analyticsEnabled?: boolean; // default true (apagable en Ajustes)
}

// ── Onboarding interactivo (Sesión 12) ─────────────────
export type OnboardingGoal = 'semester' | 'focus-subject' | 'full-setup' | 'explore' | null;
export type PrimaryDashboardWidget = 'projection' | 'focus' | 'setup-checklist' | 'default';

export interface OnboardingProfile {
  id: 'onboarding-profile';
  completed: boolean;
  name?: string;
  goal: OnboardingGoal;
  focusSubjectId?: string;
  primaryWidget: PrimaryDashboardWidget;
  currentPeriod?: number;
  completedAt?: number;
}

// ── Académico ──────────────────────────────────────────
export interface Subject {
  id: string;
  name: string;
  intensity: number; // horas semanales (default 1)
  color?: string;
  notaMinima?: number; // Override opcional del mínimo para esta materia
  createdAt: number;
}

export interface Category {
  id: string;
  subjectId: string; // La categoría pertenece a UNA materia
  name: string; // ej. "Saber", "Hacer", "Ser" o "Notas"
  weight: number; // % dentro de SU materia (suma 100 por materia)
  useActivityWeights: boolean; // default false: promedio simple de actividades
  createdAt: number;
}

export interface Evaluation {
  id: string;
  subjectId: string;
  categoryId: string;
  period: number; // 1..periodosPorAno
  name: string;
  date?: number;
  weight?: number; // solo si category.useActivityWeights
  status: 'pending' | 'graded' | 'exempt';
  grade?: number; // solo si status === 'graded'
  createdAt: number;
}

// ── Semáforo y Proyecciones ────────────────────────────
export type TrafficLightStatus = 'green' | 'yellow' | 'red' | 'black';

export type YearProjectionStatus = 'WINNING' | 'AT_RISK' | 'LOSING' | 'HABILITABLE';

export interface YearProjection {
  status: YearProjectionStatus;
  lostSubjects: Subject[];
  atRiskSubjects: Subject[];
  average: number;
  message: string;
}

export interface SubjectFinalGradeResult {
  grade: number;
  provisional: boolean;
}

export interface RequiredGradeResult {
  activityLevel?: number;
  categoryLevel?: Record<string, number>;
  possible: boolean;
  required?: number;
}
