const MAX_STREAK_LOG_DAYS = 90;
const MILESTONES = [3, 7, 14, 30] as const;

export type StreakMilestone = (typeof MILESTONES)[number];

export interface WeekDayDot {
  label: 'L' | 'M' | 'X' | 'J' | 'V' | 'S' | 'D';
  dayEpoch: number;
  completed: boolean;
  isToday: boolean;
}

export interface StreakSummary {
  currentStreak: number;
  isBroken: boolean;
  motivationalMessage: string;
  weekDays: WeekDayDot[];
}

/** Normaliza un epoch ms a las 00:00:00.000 de la zona horaria local. */
export function toLocalMidnight(epochMs: number): number {
  const d = new Date(epochMs);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Resta o suma N días calendario en hora local (seguro ante horario de verano). */
export function addLocalDays(midnightEpoch: number, deltaDays: number): number {
  const d = new Date(midnightEpoch);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + deltaDays).getTime();
}

/** Normaliza, deduplica y ordena ascendentemente hasta los 90 días más recientes. */
export function normalizeStreakLog(log: number[] | undefined): number[] {
  if (!log || log.length === 0) return [];
  const unique = Array.from(new Set(log.map(toLocalMidnight))).sort((a, b) => a - b);
  return unique.slice(-MAX_STREAK_LOG_DAYS);
}

/** Calcula los días consecutivos hasta hoy (o hasta ayer si hoy aún no registra). */
export function calculateCurrentStreak(
  log: number[] | undefined,
  nowMs: number = Date.now()
): number {
  const days = normalizeStreakLog(log);
  if (days.length === 0) return 0;

  const daySet = new Set(days);
  const today = toLocalMidnight(nowMs);
  const yesterday = addLocalDays(today, -1);

  let cursor: number | null = null;
  if (daySet.has(today)) {
    cursor = today;
  } else if (daySet.has(yesterday)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let count = 0;
  while (cursor !== null && daySet.has(cursor)) {
    count++;
    cursor = addLocalDays(cursor, -1);
  }
  return count;
}

/**
 * Registra el día actual en `streakLog` al guardar una nota.
 * Devuelve el nuevo log (máx. 90 días), la nueva racha y si se acaba de alcanzar un hito (3, 7, 14, 30).
 */
export function recordStudyDay(
  prevLog: number[] | undefined,
  nowMs: number = Date.now()
): {
  nextLog: number[];
  newStreak: number;
  addedToday: boolean;
  milestoneReached: StreakMilestone | null;
} {
  const normalizedPrev = normalizeStreakLog(prevLog);
  const today = toLocalMidnight(nowMs);
  const alreadyHadToday = normalizedPrev.includes(today);

  const nextLog = alreadyHadToday
    ? normalizedPrev
    : normalizeStreakLog([...normalizedPrev, today]);

  const newStreak = calculateCurrentStreak(nextLog, nowMs);
  const milestoneReached =
    !alreadyHadToday && (MILESTONES as readonly number[]).includes(newStreak)
      ? (newStreak as StreakMilestone)
      : null;

  return {
    nextLog,
    newStreak,
    addedToday: !alreadyHadToday,
    milestoneReached,
  };
}

const WEEK_LABELS: WeekDayDot['label'][] = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/**
 * Resumen derivado (para usar con `useMemo` en el Dashboard, nunca persistido).
 */
export function computeStreakSummary(
  log: number[] | undefined,
  nowMs: number = Date.now()
): StreakSummary {
  const days = normalizeStreakLog(log);
  const daySet = new Set(days);
  const today = toLocalMidnight(nowMs);
  const currentStreak = calculateCurrentStreak(days, nowMs);
  const isBroken = days.length > 0 && currentStreak === 0;

  // Lunes de la semana actual (en JS getDay(): 0 = Domingo, 1 = Lunes ... 6 = Sábado)
  const d = new Date(today);
  const jsDay = d.getDay();
  const offsetFromMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = addLocalDays(today, offsetFromMonday);

  const weekDays: WeekDayDot[] = WEEK_LABELS.map((label, i) => {
    const dayEpoch = addLocalDays(monday, i);
    return {
      label,
      dayEpoch,
      completed: daySet.has(dayEpoch),
      isToday: dayEpoch === today,
    };
  });

  let motivationalMessage = 'Registra una nota hoy para encender tu racha 🔥';
  if (isBroken) {
    motivationalMessage = 'Nueva semana, nueva racha 💪';
  } else if (currentStreak === 1) {
    motivationalMessage = '¡Buen comienzo! Mañana sumas tu segundo día 🔥';
  } else if (currentStreak > 1) {
    motivationalMessage = `¡Llevas ${currentStreak} días seguidos al día con tus notas! 🔥`;
  }

  return {
    currentStreak,
    isBroken,
    motivationalMessage,
    weekDays,
  };
}
