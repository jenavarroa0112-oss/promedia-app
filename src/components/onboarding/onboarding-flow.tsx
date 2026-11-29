'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Gauge,
  Target,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Lock,
  Plus,
  Minus,
  X,
  Check,
  FileCheck2,
  ClipboardList,
  History,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, FormError, Input } from '@/components/ui/field';
import {
  distributeEqually,
  normalizeDecimal,
  parseGrade,
  parseOptionalMinGrade,
  quickGrades,
} from '@/lib/validation';
import {
  CATEGORY_PRESETS,
  SUBJECT_COLORS,
  type CategoryPresetId,
} from '@/lib/constants/subject-colors';
import {
  parseMultipleGradesInput,
  type BulkGradesDraft,
} from '@/components/subjects/bulk-grades-modal';
import { trackEvent } from '@/lib/analytics/events';
import { toast } from '@/components/ui/toast';

const QUICK_SUBJECT_SUGGESTIONS = [
  'Matemáticas',
  'Inglés',
  'Español',
  'Ciencias Naturales',
  'Ciencias Sociales',
  'Educación Física',
  'Física',
  'Química',
];

const PERIOD_ORDINAL_LABELS: Record<number, string> = {
  1: '1er Período',
  2: '2do Período',
  3: '3er Período',
  4: '4to Período',
};

const EXAM_COUNT_OPTIONS = [0, 1, 2, 3, 4, 5, 6];
const TASK_COUNT_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12];

export function OnboardingFlow() {
  const config = useAppStore((s) => s.config);
  const saveConfig = useAppStore((s) => s.saveConfig);
  const saveOnboardingProfile = useAppStore((s) => s.saveOnboardingProfile);
  const createSubject = useAppStore((s) => s.createSubject);
  const createEvaluation = useAppStore((s) => s.createEvaluation);

  // Pregunta por pregunta:
  // 1: ¿Cómo te llamas?
  // 2: ¿En cuántos períodos se divide tu año escolar? (3 o 4)
  // 3: ¿Por qué período del año vas actualmente? (1er, 2do, 3er, 4to)
  // 4: ¿Con cuánto se pasa en tu colegio? (3.0, 3.5...)
  // 5: ¿Qué quieres hacer primero? (Meta principal)
  // 6: ¿Qué materia(s) quieres registrar?
  // 7: ¿Cómo divide las notas el profesor? (Exámenes + Tareas / Saber-Hacer-Ser / Sin categorías)
  // 8: Exámenes del período (hasta 4+) y notas tomadas
  // 9: Tareas y trabajos del período (hasta 10+) y notas tomadas (+ definitivas pasadas si P > 1)
  const [step, setStep] = useState<number>(1);
  const totalSteps = 9;

  // Respuestas acumuladas
  const [studentName, setStudentName] = useState(config.studentName ?? '');
  const [periodCount, setPeriodCount] = useState<3 | 4>(config.periodosPorAno);
  const [currentPeriod, setCurrentPeriod] = useState<number>(
    config.currentPeriod ?? 1
  );
  const [globalMinGrade, setGlobalMinGrade] = useState<string>(
    config.notaMinima.toFixed(1)
  );
  const [selectedGoal, setSelectedGoal] = useState<
    'semester' | 'focus-subject' | 'full-setup' | null
  >(null);

  // Materia(s)
  const [focusSubjectName, setFocusSubjectName] = useState('');
  const [focusMinGrade, setFocusMinGrade] = useState<string>(
    config.notaMinima.toFixed(1)
  );
  const [subjectChipInput, setSubjectChipInput] = useState('');
  const [subjectChips, setSubjectChips] = useState<string[]>([
    'Matemáticas',
    'Inglés',
    'Español',
  ]);
  const [selectedSubjectForInitialGrades, setSelectedSubjectForInitialGrades] =
    useState<string>('Matemáticas');

  // Esquema y notas (Saber/Hacer/Ser 50/30/20)
  const [focusPresetId, setFocusPresetId] =
    useState<CategoryPresetId>('saber-hacer-ser');
  const [gradesDraft, setGradesDraft] = useState<BulkGradesDraft>({
    totalExams: 2,
    examGrades: [],
    totalTasks: 4,
    taskGrades: [],
    pastPeriodGrades: {},
  });
  const [examInput, setExamInput] = useState('');
  const [taskInput, setTaskInput] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    trackEvent('onboarding_started');
  }, []);

  const shortcuts = quickGrades(config);

  const goToStep = (next: number) => {
    setError(null);
    setStep(next);
  };

  const persistBaseSchoolConfig = async () => {
    const trimmedName = studentName.trim().slice(0, 30);
    const minVal = Number(normalizeDecimal(globalMinGrade));
    const safeMin =
      Number.isFinite(minVal) &&
      minVal > config.scaleMin &&
      minVal < config.scaleMax
        ? Math.round(minVal * 100) / 100
        : config.notaMinima;
    const clampedPeriod = Math.min(Math.max(1, currentPeriod), periodCount);

    await saveConfig({
      ...config,
      studentName: trimmedName || undefined,
      notaMinima: safeMin,
      periodosPorAno: periodCount,
      currentPeriod: clampedPeriod,
      periodWeights:
        periodCount === 3 ? [30, 40, 30] : distributeEqually(periodCount),
    });

    return { trimmedName, safeMin, clampedPeriod };
  };

  const finishExploreSkip = async (fromStep: number) => {
    setSubmitting(true);
    const { trimmedName, clampedPeriod } = await persistBaseSchoolConfig();
    trackEvent('onboarding_goal_selected', { goal: 'explore', fromStep });
    trackEvent('onboarding_completed', {
      goal: 'explore',
      currentPeriod: clampedPeriod,
      skipped: true,
    });
    await saveOnboardingProfile({
      id: 'onboarding-profile',
      completed: true,
      name: trimmedName || undefined,
      goal: 'explore',
      primaryWidget: 'default',
      currentPeriod: clampedPeriod,
      completedAt: Date.now(),
    });
    setSubmitting(false);
    toast.success(
      `¡Todo listo${trimmedName ? `, ${trimmedName}` : ''}! Vas en el ${PERIOD_ORDINAL_LABELS[clampedPeriod]} 🎯`
    );
  };

  // Validadores por paso
  const handleStep4Continue = () => {
    const minVal = Number(normalizeDecimal(globalMinGrade));
    if (
      !Number.isFinite(minVal) ||
      minVal <= config.scaleMin ||
      minVal >= config.scaleMax
    ) {
      setError(
        `La nota mínima debe estar entre ${config.scaleMin.toFixed(1)} y ${config.scaleMax.toFixed(1)}.`
      );
      return;
    }
    setFocusMinGrade(minVal.toFixed(1));
    goToStep(5);
  };

  const handleSelectGoal = (
    goal: 'semester' | 'focus-subject' | 'full-setup'
  ) => {
    setSelectedGoal(goal);
    trackEvent('onboarding_goal_selected', { goal });
    goToStep(6);
  };

  const handleStep6Continue = () => {
    if (selectedGoal === 'focus-subject') {
      if (!focusSubjectName.trim()) {
        setError('Escribe o selecciona el nombre de la materia.');
        return;
      }
      const parsedMin = parseOptionalMinGrade(focusMinGrade, config);
      if (!parsedMin.ok) {
        setError(parsedMin.error);
        return;
      }
    } else {
      if (subjectChips.length === 0) {
        setError('Agrega al menos 1 materia para continuar.');
        return;
      }
    }
    goToStep(7);
  };

  // Helpers para chips de materias
  const addSubjectChip = (rawName: string) => {
    const clean = rawName.trim().slice(0, 40);
    if (!clean) return;
    if (subjectChips.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSubjectChipInput('');
      return;
    }
    const next = [...subjectChips, clean];
    setSubjectChips(next);
    if (!selectedSubjectForInitialGrades) {
      setSelectedSubjectForInitialGrades(clean);
    }
    setSubjectChipInput('');
    setError(null);
  };

  const removeSubjectChip = (name: string) => {
    const next = subjectChips.filter((s) => s !== name);
    setSubjectChips(next);
    if (selectedSubjectForInitialGrades === name) {
      setSelectedSubjectForInitialGrades(next[0] ?? '');
    }
  };

  // Helpers para notas de Exámenes (Paso 8) y Tareas (Paso 9)
  const addExamGradesFromText = (raw: string) => {
    const res = parseMultipleGradesInput(raw, config);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (res.grades.length === 0) return;
    setError(null);
    const nextExamGrades = [...gradesDraft.examGrades, ...res.grades];
    setGradesDraft({
      ...gradesDraft,
      examGrades: nextExamGrades,
      totalExams: Math.max(gradesDraft.totalExams, nextExamGrades.length),
    });
    setExamInput('');
  };

  const addSingleExamGrade = (val: number) => {
    setError(null);
    const nextExamGrades = [...gradesDraft.examGrades, val];
    setGradesDraft({
      ...gradesDraft,
      examGrades: nextExamGrades,
      totalExams: Math.max(gradesDraft.totalExams, nextExamGrades.length),
    });
  };

  const removeExamGradeAt = (idx: number) => {
    setGradesDraft({
      ...gradesDraft,
      examGrades: gradesDraft.examGrades.filter((_, i) => i !== idx),
    });
  };

  const addTaskGradesFromText = (raw: string) => {
    const res = parseMultipleGradesInput(raw, config);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (res.grades.length === 0) return;
    setError(null);
    const nextTaskGrades = [...gradesDraft.taskGrades, ...res.grades];
    setGradesDraft({
      ...gradesDraft,
      taskGrades: nextTaskGrades,
      totalTasks: Math.max(gradesDraft.totalTasks, nextTaskGrades.length),
    });
    setTaskInput('');
  };

  const addSingleTaskGrade = (val: number) => {
    setError(null);
    const nextTaskGrades = [...gradesDraft.taskGrades, val];
    setGradesDraft({
      ...gradesDraft,
      taskGrades: nextTaskGrades,
      totalTasks: Math.max(gradesDraft.totalTasks, nextTaskGrades.length),
    });
  };

  const removeTaskGradeAt = (idx: number) => {
    setGradesDraft({
      ...gradesDraft,
      taskGrades: gradesDraft.taskGrades.filter((_, i) => i !== idx),
    });
  };

  // Guardado final
  const saveBulkDraftIntoSubject = async (
    subjectId: string,
    clampedPeriod: number,
    includeDraft: boolean,
    draftToSave: BulkGradesDraft
  ) => {
    const latestCategories = useAppStore
      .getState()
      .categories.filter((c) => c.subjectId === subjectId);
    const examCat =
      latestCategories.find((c) => /examen|eval|saber/i.test(c.name)) ??
      latestCategories[0];
    const taskCat =
      latestCategories.find((c) => /tarea|trabajo|hacer/i.test(c.name)) ??
      latestCategories[Math.min(1, latestCategories.length - 1)] ??
      latestCategories[0];

    if (!examCat || !taskCat) return;

    if (!includeDraft) {
      await createEvaluation({
        subjectId,
        categoryId: examCat.id,
        period: clampedPeriod,
        name: 'Examen 1',
        status: 'pending',
      });
      return;
    }

    // 1. Notas definitivas de períodos anteriores (si va en P2, P3 o P4)
    for (const [pStr, rawVal] of Object.entries(draftToSave.pastPeriodGrades)) {
      if (rawVal.trim() !== '') {
        const parsed = parseGrade(rawVal, config);
        if (parsed.ok) {
          await createEvaluation({
            subjectId,
            categoryId: examCat.id,
            period: Number(pStr),
            name: `Definitiva P${pStr}`,
            status: 'graded',
            grade: parsed.value,
          });
        }
      }
    }

    // 2. Exámenes del período actual (calificados + pendientes hasta totalExams)
    const examCount = Math.max(
      draftToSave.totalExams,
      draftToSave.examGrades.length
    );
    for (let i = 0; i < examCount; i++) {
      const g = draftToSave.examGrades[i];
      await createEvaluation({
        subjectId,
        categoryId: examCat.id,
        period: clampedPeriod,
        name: `Examen ${i + 1}`,
        status: g !== undefined ? 'graded' : 'pending',
        grade: g,
      });
    }

    // 3. Tareas y trabajos del período actual (calificadas + pendientes hasta totalTasks)
    const taskCount = Math.max(
      draftToSave.totalTasks,
      draftToSave.taskGrades.length
    );
    for (let i = 0; i < taskCount; i++) {
      const g = draftToSave.taskGrades[i];
      await createEvaluation({
        subjectId,
        categoryId: taskCat.id,
        period: clampedPeriod,
        name: `Tarea / Trabajo ${i + 1}`,
        status: g !== undefined ? 'graded' : 'pending',
        grade: g,
      });
    }
  };

  const validatePastPeriodGrades = (): boolean => {
    for (const [pStr, rawVal] of Object.entries(gradesDraft.pastPeriodGrades)) {
      if (rawVal.trim() !== '') {
        const parsed = parseGrade(rawVal, config);
        if (!parsed.ok) {
          setError(`Período ${pStr}: ${parsed.error}`);
          return false;
        }
      }
    }
    return true;
  };

  const handleFinishAll = async (includeGrades: boolean) => {
    setError(null);

    let effectiveDraft: BulkGradesDraft = gradesDraft;
    // Si dejó un número escrito en el input de tareas sin presionar Enter, lo sumamos de forma inmutable
    if (includeGrades && taskInput.trim()) {
      const res = parseMultipleGradesInput(taskInput, config);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const nextTaskGrades = [...gradesDraft.taskGrades, ...res.grades];
      effectiveDraft = {
        ...gradesDraft,
        taskGrades: nextTaskGrades,
        totalTasks: Math.max(gradesDraft.totalTasks, nextTaskGrades.length),
      };
      setGradesDraft(effectiveDraft);
    }

    if (includeGrades && !validatePastPeriodGrades()) {
      return;
    }

    setSubmitting(true);
    const { trimmedName, safeMin, clampedPeriod } =
      await persistBaseSchoolConfig();
    const preset =
      CATEGORY_PRESETS.find((p) => p.id === focusPresetId) ??
      CATEGORY_PRESETS[1];

    if (selectedGoal === 'focus-subject') {
      const parsedMin = parseOptionalMinGrade(focusMinGrade, config);
      const customMin =
        parsedMin.ok &&
        parsedMin.value !== undefined &&
        Math.abs(parsedMin.value - safeMin) > 1e-6
          ? parsedMin.value
          : undefined;

      const created = await createSubject(
        {
          name: focusSubjectName.trim(),
          intensity: 1,
          color: SUBJECT_COLORS[0].hex,
          notaMinima: customMin,
        },
        preset.categories
      );

      await saveBulkDraftIntoSubject(
        created.id,
        clampedPeriod,
        includeGrades,
        effectiveDraft
      );

      await saveOnboardingProfile({
        id: 'onboarding-profile',
        completed: true,
        name: trimmedName || undefined,
        goal: 'focus-subject',
        focusSubjectId: created.id,
        primaryWidget: 'focus',
        currentPeriod: clampedPeriod,
        completedAt: Date.now(),
      });
      trackEvent('onboarding_completed', {
        goal: 'focus-subject',
        currentPeriod: clampedPeriod,
        examsRecorded: effectiveDraft.examGrades.length,
        tasksRecorded: effectiveDraft.taskGrades.length,
        skipped: !includeGrades,
      });
    } else {
      let targetSubjectId: string | undefined;
      for (let i = 0; i < subjectChips.length; i++) {
        const created = await createSubject(
          {
            name: subjectChips[i],
            intensity: 1,
            color: SUBJECT_COLORS[i % SUBJECT_COLORS.length].hex,
          },
          preset.categories
        );
        if (
          subjectChips[i] === selectedSubjectForInitialGrades ||
          (i === 0 && !targetSubjectId)
        ) {
          targetSubjectId = created.id;
        }
      }

      if (includeGrades && targetSubjectId) {
        await saveBulkDraftIntoSubject(
          targetSubjectId,
          clampedPeriod,
          true,
          effectiveDraft
        );
      }

      const isSemesterGoal = selectedGoal === 'semester';
      await saveOnboardingProfile({
        id: 'onboarding-profile',
        completed: true,
        name: trimmedName || undefined,
        goal: isSemesterGoal ? 'semester' : 'full-setup',
        primaryWidget: isSemesterGoal ? 'projection' : 'setup-checklist',
        currentPeriod: clampedPeriod,
        completedAt: Date.now(),
      });
      trackEvent('onboarding_completed', {
        goal: isSemesterGoal ? 'semester' : 'full-setup',
        subjectsCreated: subjectChips.length,
        currentPeriod: clampedPeriod,
        skipped: !includeGrades,
      });
    }

    setSubmitting(false);
    toast.success(
      `¡Todo listo${trimmedName ? `, ${trimmedName}` : ''}! Aquí está tu centro de mando 🎯`
    );
  };

  const progressPct = Math.round((step / totalSteps) * 100);
  const activeSubjectLabel =
    selectedGoal === 'focus-subject'
      ? focusSubjectName.trim() || 'tu materia'
      : selectedSubjectForInitialGrades || subjectChips[0] || 'tu materia';

  const pendingExams = Math.max(
    0,
    gradesDraft.totalExams - gradesDraft.examGrades.length
  );
  const pendingTasks = Math.max(
    0,
    gradesDraft.totalTasks - gradesDraft.taskGrades.length
  );

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 py-2">
      {/* Barra superior de progreso + botón Saltar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-muted)] border border-[var(--color-border)]">
            <div
              className="h-full rounded-full bg-[var(--color-brand)] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-number text-xs font-bold text-[var(--color-text-muted)]">
            {step} / {totalSteps}
          </span>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={() => finishExploreSkip(step)}
          className="text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] underline"
        >
          Saltar
        </button>
      </div>

      {/* =====================================================================
          PREGUNTA 1: ¿CÓMO TE LLAMAS?
         ===================================================================== */}
      {step === 1 && (
        <Card
          key="q-1"
          className="space-y-6 p-6 sm:p-8 animate-[step-in_200ms_ease-out]"
        >
          <div className="flex flex-col items-center text-center gap-3">
            <Image
              src="/icons/icon-192.png"
              alt="Logo Promedia"
              width={64}
              height={64}
              priority
              className="h-16 w-16 rounded-2xl shadow-sm"
            />
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand)]">
                Bienvenido a Promedia
              </span>
              <h1 className="mt-1 font-serif-heading text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
                ¿Cómo te llamas?
              </h1>
              <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                Para personalizar tu centro de mando desde el primer día.
              </p>
            </div>
          </div>

          <div className="mx-auto max-w-sm space-y-4">
            <Input
              maxLength={30}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  goToStep(2);
                }
              }}
              placeholder="Ej. Juan, Sofía... (opcional)"
              autoFocus
              className="text-center text-base"
            />

            <Button
              size="lg"
              className="w-full"
              onClick={() => goToStep(2)}
            >
              <span>Continuar</span>
              <ArrowRight size={16} />
            </Button>
          </div>

          <div className="flex flex-col items-center gap-2 pt-1 text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface-muted)] px-3.5 py-1.5 text-xs text-[var(--color-text-secondary)] border border-[var(--color-border)]">
              <Lock size={13} className="text-[var(--color-brand)] shrink-0" />
              <span>
                Tus notas se quedan en <strong>TU dispositivo</strong>. Sin cuentas. Sin nube.
              </span>
            </p>
            <p className="text-[11px] text-[var(--color-text-muted)]">
              Al continuar aceptas nuestra{' '}
              <Link
                href="/privacidad"
                className="font-semibold text-[var(--color-brand)] underline"
              >
                Política de Privacidad
              </Link>
              .
            </p>
          </div>
        </Card>
      )}

      {/* =====================================================================
          PREGUNTA 2: ¿EN CUÁNTOS PERÍODOS SE DIVIDE TU COLEGIO?
         ===================================================================== */}
      {step === 2 && (
        <Card
          key="q-2"
          className="space-y-6 p-6 sm:p-8 animate-[step-in_200ms_ease-out]"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ArrowLeft size={14} />
              <span>Atrás</span>
            </button>
            <span className="text-xs font-semibold text-[var(--color-brand)]">
              Calendario escolar
            </span>
          </div>

          <div className="text-center space-y-1.5">
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              {studentName.trim()
                ? `${studentName.trim()}, ¿en cuántos períodos se divide tu año?`
                : '¿En cuántos períodos se divide tu año escolar?'}
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Toca una opción para continuar automáticamente.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {([3, 4] as const).map((cnt) => {
              const active = periodCount === cnt;
              return (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    setPeriodCount(cnt);
                    if (currentPeriod > cnt) setCurrentPeriod(cnt);
                    goToStep(3);
                  }}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-6 text-center transition-all duration-150 ${
                    active
                      ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-text-primary)] shadow-xs'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 text-[var(--color-text-secondary)] hover:border-[var(--color-brand)]'
                  }`}
                >
                  <span className="font-number text-4xl font-extrabold text-[var(--color-brand)]">
                    {cnt}
                  </span>
                  <span className="text-base font-bold text-[var(--color-text-primary)]">
                    {cnt} Períodos al año
                  </span>
                  <span className="text-xs text-[var(--color-text-secondary)]">
                    {cnt === 3
                      ? 'Trimestres (34% · 33% · 33%)'
                      : 'Bimestres (25% cada uno)'}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* =====================================================================
          PREGUNTA 3: ¿POR QUÉ PERÍODO DEL AÑO VAS ACTUALMENTE?
         ===================================================================== */}
      {step === 3 && (
        <Card
          key="q-3"
          className="space-y-6 p-6 sm:p-8 animate-[step-in_200ms_ease-out]"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ArrowLeft size={14} />
              <span>Atrás</span>
            </button>
            <span className="text-xs font-semibold text-[var(--color-brand)]">
              {periodCount} períodos en el año
            </span>
          </div>

          <div className="text-center space-y-1.5">
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              ¿Por qué período del año vas ahora mismo?
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              La app abrirá directamente en este período para que no tengas que cambiarlo cada vez.
            </p>
          </div>

          <div
            className={`grid gap-3 ${
              periodCount === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {Array.from({ length: periodCount }, (_, i) => i + 1).map((p) => {
              const active = currentPeriod === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setCurrentPeriod(p);
                    goToStep(4);
                  }}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl border p-5 text-center transition-all duration-150 ${
                    active
                      ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-text-primary)] shadow-xs'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 text-[var(--color-text-secondary)] hover:border-[var(--color-brand)]'
                  }`}
                >
                  <span className="font-number text-2xl font-extrabold text-[var(--color-brand)]">
                    P{p}
                  </span>
                  <span className="text-sm font-bold text-[var(--color-text-primary)]">
                    {PERIOD_ORDINAL_LABELS[p]}
                  </span>
                  <span className="text-[11px] text-[var(--color-text-muted)]">
                    {p === 1
                      ? 'Empezando el año'
                      : p === periodCount
                        ? 'Recta final del año'
                        : 'Mitad de año en curso'}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* =====================================================================
          PREGUNTA 4: ¿CON CUÁNTO SE PASA EN TU COLEGIO?
         ===================================================================== */}
      {step === 4 && (
        <Card
          key="q-4"
          className="space-y-6 p-6 sm:p-8 animate-[step-in_200ms_ease-out]"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToStep(3)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ArrowLeft size={14} />
              <span>Atrás</span>
            </button>
            <span className="text-xs font-semibold text-[var(--color-brand)]">
              {PERIOD_ORDINAL_LABELS[currentPeriod]}
            </span>
          </div>

          <div className="text-center space-y-1.5">
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              ¿Con qué nota mínima se aprueba en tu colegio?
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              En escala de {config.scaleMin.toFixed(1)} a {config.scaleMax.toFixed(1)}, elige o escribe tu nota aprobatoria.
            </p>
          </div>

          <div className="mx-auto max-w-sm space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              {['3.0', '3.5', '3.8'].map((presetMin) => {
                const isSelected =
                  Math.abs(
                    Number(normalizeDecimal(globalMinGrade)) - Number(presetMin)
                  ) < 1e-4;
                return (
                  <button
                    key={presetMin}
                    type="button"
                    onClick={() => {
                      setGlobalMinGrade(presetMin);
                      setFocusMinGrade(presetMin);
                      goToStep(5);
                    }}
                    className={`rounded-2xl border py-4 text-center transition-all ${
                      isSelected
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-primary)] hover:border-[var(--color-brand)]'
                    }`}
                  >
                    <span className="block font-number text-2xl font-extrabold">
                      {presetMin}
                    </span>
                    <span className="text-[11px] text-[var(--color-text-muted)]">
                      {presetMin === '3.0' ? 'Estándar' : 'Exigente'}
                    </span>
                  </button>
                );
              })}
            </div>

            <Field label="O escribe otra nota mínima:">
              {(id) => (
                <Input
                  id={id}
                  type="text"
                  inputMode="decimal"
                  value={globalMinGrade}
                  onChange={(e) => {
                    setGlobalMinGrade(e.target.value);
                    setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleStep4Continue();
                    }
                  }}
                  className="text-center font-number text-lg font-bold"
                />
              )}
            </Field>

            <FormError message={error} />

            <Button size="lg" className="w-full" onClick={handleStep4Continue}>
              <span>Continuar</span>
              <ArrowRight size={16} />
            </Button>
          </div>
        </Card>
      )}

      {/* =====================================================================
          PREGUNTA 5: ¿QUÉ QUIERES HACER PRIMERO?
         ===================================================================== */}
      {step === 5 && (
        <Card
          key="q-5"
          className="space-y-5 p-6 sm:p-8 animate-[step-in_200ms_ease-out]"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToStep(4)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ArrowLeft size={14} />
              <span>Atrás</span>
            </button>
            <span className="text-xs font-semibold text-[var(--color-brand)]">
              {PERIOD_ORDINAL_LABELS[currentPeriod]} · Mínima {globalMinGrade}
            </span>
          </div>

          <div className="text-center space-y-1">
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              {studentName.trim()
                ? `${studentName.trim()}, ¿qué quieres hacer primero?`
                : '¿Qué quieres hacer primero?'}
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Elige tu prioridad para este {PERIOD_ORDINAL_LABELS[currentPeriod].toLowerCase()}.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5">
            <button
              type="button"
              onClick={() => handleSelectGoal('semester')}
              className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 p-4 text-left transition-all duration-150 hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]/40"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand)]/30">
                  <Gauge size={22} />
                </div>
                <div>
                  <p className="text-base font-bold text-[var(--color-text-primary)]">
                    Ver cómo va mi {PERIOD_ORDINAL_LABELS[currentPeriod].toLowerCase()}
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Ya tengo notas, quiero ver mi promedio y proyección
                  </p>
                </div>
              </div>
              <ArrowRight
                size={18}
                className="shrink-0 text-[var(--color-text-muted)] group-hover:text-[var(--color-brand)]"
              />
            </button>

            <button
              type="button"
              onClick={() => handleSelectGoal('focus-subject')}
              className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 p-4 text-left transition-all duration-150 hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]/40"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-warning-soft)] text-[var(--color-warning)] border border-[var(--color-warning)]/30">
                  <Target size={22} />
                </div>
                <div>
                  <p className="text-base font-bold text-[var(--color-text-primary)]">
                    Salvar una materia
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Registrar una materia urgente y saber exactamente cuánto necesito
                  </p>
                </div>
              </div>
              <ArrowRight
                size={18}
                className="shrink-0 text-[var(--color-text-muted)] group-hover:text-[var(--color-brand)]"
              />
            </button>

            <button
              type="button"
              onClick={() => handleSelectGoal('full-setup')}
              className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 p-4 text-left transition-all duration-150 hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]/40"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-info-soft)] text-[var(--color-info)] border border-[var(--color-info)]/30">
                  <BookOpen size={22} />
                </div>
                <div>
                  <p className="text-base font-bold text-[var(--color-text-primary)]">
                    Armar todas mis materias
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Crear mi lista de materias del año paso a paso
                  </p>
                </div>
              </div>
              <ArrowRight
                size={18}
                className="shrink-0 text-[var(--color-text-muted)] group-hover:text-[var(--color-brand)]"
              />
            </button>
          </div>

          <div className="pt-1 text-center">
            <button
              type="button"
              disabled={submitting}
              onClick={() => finishExploreSkip(5)}
              className="text-xs font-medium text-[var(--color-text-muted)] underline hover:text-[var(--color-text-primary)]"
            >
              Prefiero explorar solo
            </button>
          </div>
        </Card>
      )}

      {/* =====================================================================
          PREGUNTA 6: ¿QUÉ MATERIA(S) QUIERES REGISTRAR?
         ===================================================================== */}
      {step === 6 && (
        <Card
          key="q-6"
          className="space-y-6 p-6 sm:p-8 animate-[step-in_200ms_ease-out]"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToStep(5)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ArrowLeft size={14} />
              <span>Atrás</span>
            </button>
            <span className="text-xs font-semibold text-[var(--color-brand)]">
              {selectedGoal === 'focus-subject'
                ? 'Materia objetivo'
                : 'Tus materias'}
            </span>
          </div>

          {selectedGoal === 'focus-subject' ? (
            <>
              <div className="text-center space-y-1.5">
                <h2 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
                  ¿Qué materia quieres analizar primero?
                </h2>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  Escribe el nombre o toca una sugerencia rápida.
                </p>
              </div>

              <div className="space-y-4">
                <Input
                  maxLength={40}
                  value={focusSubjectName}
                  onChange={(e) => {
                    setFocusSubjectName(e.target.value);
                    setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleStep6Continue();
                    }
                  }}
                  placeholder="Ej. Matemáticas, Física, Inglés..."
                  autoFocus
                  className="text-center text-base font-semibold"
                />

                <div className="flex flex-wrap justify-center gap-1.5">
                  {QUICK_SUBJECT_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setFocusSubjectName(s);
                        setError(null);
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        focusSubjectName.toLowerCase() === s.toLowerCase()
                          ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]'
                          : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <FormError message={error} />

                <Button
                  size="lg"
                  className="w-full"
                  onClick={handleStep6Continue}
                >
                  <span>Continuar</span>
                  <ArrowRight size={16} />
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="text-center space-y-1.5">
                <h2 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
                  ¿Qué materias estás viendo este año?
                </h2>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  Toca las sugerencias o escribe las tuyas.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    value={subjectChipInput}
                    onChange={(e) => setSubjectChipInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSubjectChip(subjectChipInput);
                      }
                    }}
                    placeholder="Añadir otra materia (ej. Química)..."
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => addSubjectChip(subjectChipInput)}
                  >
                    <Plus size={15} />
                    <span>Agregar</span>
                  </Button>
                </div>

                {subjectChips.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {subjectChips.map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-brand)]/40 bg-[var(--color-brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-text-primary)]"
                      >
                        <Check size={12} className="text-[var(--color-brand)]" />
                        <span>{name}</span>
                        <button
                          type="button"
                          onClick={() => removeSubjectChip(name)}
                          aria-label={`Quitar ${name}`}
                          className="ml-0.5 rounded-full p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-danger)]"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[var(--color-text-muted)]">
                    Toque rápido:
                  </span>
                  {QUICK_SUBJECT_SUGGESTIONS.filter(
                    (s) =>
                      !subjectChips.some(
                        (existing) => existing.toLowerCase() === s.toLowerCase()
                      )
                  ).map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => addSubjectChip(suggestion)}
                      className="rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
                    >
                      + {suggestion}
                    </button>
                  ))}
                </div>

                <FormError message={error} />

                <Button
                  size="lg"
                  className="w-full"
                  onClick={handleStep6Continue}
                >
                  <span>Continuar con {subjectChips.length} materias</span>
                  <ArrowRight size={16} />
                </Button>
              </div>
            </>
          )}
        </Card>
      )}

      {/* =====================================================================
          PREGUNTA 7: ¿CÓMO DIVIDE LAS NOTAS TU PROFESOR?
         ===================================================================== */}
      {step === 7 && (
        <Card
          key="q-7"
          className="space-y-6 p-6 sm:p-8 animate-[step-in_200ms_ease-out]"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToStep(6)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ArrowLeft size={14} />
              <span>Atrás</span>
            </button>
            <span className="text-xs font-semibold text-[var(--color-brand)]">
              Forma de calificar
            </span>
          </div>

          {selectedGoal !== 'focus-subject' && subjectChips.length > 1 && (
            <div className="space-y-1.5">
              <p className="text-center text-xs font-semibold text-[var(--color-text-secondary)]">
                ¿De cuál materia quieres meter notas primero?
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {subjectChips.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelectedSubjectForInitialGrades(name)}
                    className={`rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                      selectedSubjectForInitialGrades === name
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand-solid)] text-[var(--color-on-brand)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="text-center space-y-1.5">
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              ¿Cómo califica el profesor en {activeSubjectLabel}?
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Elige cómo se reparten los porcentajes del período (puedes cambiarlo después).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {CATEGORY_PRESETS.filter(
              (p) => p.id !== 'custom' && p.id !== 'saber-hacer'
            ).map((preset) => {
              const active = focusPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setFocusPresetId(preset.id);
                    goToStep(8);
                  }}
                  className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-text-primary)] shadow-xs'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 text-[var(--color-text-secondary)] hover:border-[var(--color-brand)]'
                  }`}
                >
                  <div>
                    <p className="text-base font-bold text-[var(--color-text-primary)]">
                      {preset.label}
                    </p>
                    <p className="text-xs font-semibold text-[var(--color-brand)]">
                      {preset.hint}
                    </p>
                  </div>
                  <ArrowRight size={18} className="text-[var(--color-brand)]" />
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* =====================================================================
          PREGUNTA 8: EXÁMENES DEL PERÍODO (HASTA 4+ EXÁMENES)
         ===================================================================== */}
      {step === 8 && (
        <Card
          key="q-8"
          className="space-y-6 p-6 sm:p-8 animate-[step-in_200ms_ease-out]"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToStep(7)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ArrowLeft size={14} />
              <span>Atrás</span>
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-brand)]">
              <FileCheck2 size={14} />
              <span>
                {activeSubjectLabel} · {PERIOD_ORDINAL_LABELS[currentPeriod]}
              </span>
            </span>
          </div>

          <div className="text-center space-y-1.5">
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              ¿Cuántos exámenes hace el profesor en este período?
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Elige o escribe el número exacto de exámenes del {PERIOD_ORDINAL_LABELS[currentPeriod].toLowerCase()} (sean 1, 2, 3, 4 o más) y anota los que ya presentaste.
            </p>
          </div>

          {/* Selector de cantidad de exámenes + control editable exacto */}
          <div className="flex flex-col items-center gap-3">
            <div className="flex justify-center flex-wrap gap-2">
              {EXAM_COUNT_OPTIONS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() =>
                    setGradesDraft({
                      ...gradesDraft,
                      totalExams: Math.max(cnt, gradesDraft.examGrades.length),
                    })
                  }
                  className={`min-w-[44px] rounded-xl border px-3 py-2 font-number text-sm font-extrabold transition-all ${
                    gradesDraft.totalExams === cnt
                      ? 'border-[var(--color-brand)] bg-[var(--color-brand-solid)] text-[var(--color-on-brand)] shadow-xs'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand)]'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
              <span>Cantidad exacta en el período:</span>
              <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-1">
                <button
                  type="button"
                  aria-label="Restar examen"
                  onClick={() =>
                    setGradesDraft({
                      ...gradesDraft,
                      totalExams: Math.max(
                        gradesDraft.examGrades.length,
                        gradesDraft.totalExams - 1
                      ),
                    })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                >
                  <Minus size={13} />
                </button>
                <input
                  type="number"
                  min={gradesDraft.examGrades.length}
                  max={30}
                  aria-label="Cantidad exacta de exámenes"
                  value={gradesDraft.totalExams}
                  onChange={(e) => {
                    const val = Math.max(
                      gradesDraft.examGrades.length,
                      Math.min(30, Number(e.target.value) || 0)
                    );
                    setGradesDraft({ ...gradesDraft, totalExams: val });
                  }}
                  className="w-12 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] py-0.5 text-center font-number text-xs font-extrabold text-[var(--color-text-primary)]"
                />
                <button
                  type="button"
                  aria-label="Sumar examen"
                  onClick={() =>
                    setGradesDraft({
                      ...gradesDraft,
                      totalExams: Math.min(30, gradesDraft.totalExams + 1),
                    })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>

            {gradesDraft.examGrades.length > 0 &&
              gradesDraft.totalExams > gradesDraft.examGrades.length && (
                <button
                  type="button"
                  onClick={() =>
                    setGradesDraft({
                      ...gradesDraft,
                      totalExams: gradesDraft.examGrades.length,
                    })
                  }
                  className="text-xs font-semibold text-[var(--color-brand)] underline"
                >
                  Solo son {gradesDraft.examGrades.length} en total (no faltan más exámenes)
                </button>
              )}
          </div>

          {/* Entrada rápida de notas de exámenes ya presentados */}
          {gradesDraft.totalExams > 0 && (
            <div className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/50 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--color-text-primary)]">
                  Notas de exámenes que ya presentaste:
                </span>
                <span className="font-number font-bold text-[var(--color-brand)]">
                  {gradesDraft.examGrades.length} calificados · {pendingExams} pendientes
                </span>
              </div>

              <div className="flex gap-2">
                <Input
                  type="text"
                  inputMode="decimal"
                  value={examInput}
                  onChange={(e) => setExamInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addExamGradesFromText(examInput);
                    }
                  }}
                  placeholder="Escribe tus notas (ej. 3.8 4.2) y Enter"
                  className="font-number"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => addExamGradesFromText(examInput)}
                >
                  <Plus size={14} />
                  <span>Añadir</span>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[var(--color-text-muted)]">
                  Toque rápido:
                </span>
                {shortcuts.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => addSingleExamGrade(g)}
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 font-number text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
                  >
                    +{g.toFixed(1)}
                  </button>
                ))}
              </div>

              {gradesDraft.examGrades.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {gradesDraft.examGrades.map((grade, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-brand)]/40 bg-[var(--color-brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-text-primary)]"
                    >
                      <span>Examen {idx + 1}:</span>
                      <strong className="font-number text-[var(--color-brand)]">
                        {grade.toFixed(1)}
                      </strong>
                      <button
                        type="button"
                        onClick={() => removeExamGradeAt(idx)}
                        aria-label={`Quitar Examen ${idx + 1}`}
                        className="rounded-full p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-danger)]"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <FormError message={error} />

          <Button
            size="lg"
            className="w-full"
            onClick={() => {
              if (examInput.trim()) {
                const res = parseMultipleGradesInput(examInput, config);
                if (!res.ok) {
                  setError(res.error);
                  return;
                }
                const nextExamGrades = [
                  ...gradesDraft.examGrades,
                  ...res.grades,
                ];
                setGradesDraft({
                  ...gradesDraft,
                  examGrades: nextExamGrades,
                  totalExams: Math.max(
                    gradesDraft.totalExams,
                    nextExamGrades.length
                  ),
                });
                setExamInput('');
              }
              goToStep(9);
            }}
          >
            <span>Siguiente: Tareas y Trabajos</span>
            <ArrowRight size={16} />
          </Button>
        </Card>
      )}

      {/* =====================================================================
          PREGUNTA 9: TAREAS Y TRABAJOS (HASTA 10+) + FINALIZAR
         ===================================================================== */}
      {step === 9 && (
        <Card
          key="q-9"
          className="space-y-6 p-6 sm:p-8 animate-[step-in_200ms_ease-out]"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToStep(8)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ArrowLeft size={14} />
              <span>Atrás</span>
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-brand)]">
              <ClipboardList size={14} />
              <span>Última pregunta</span>
            </span>
          </div>

          <div className="text-center space-y-1.5">
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              ¿Cuántas tareas o trabajos dejan en el período?
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Elige o escribe cuántas tareas/trabajos hace tu profesor en el {PERIOD_ORDINAL_LABELS[currentPeriod].toLowerCase()} (sean 2, 5, 7, 10 o las que sean) y anota las que ya llevas.
            </p>
          </div>

          {/* Selector de cantidad de tareas + control editable exacto */}
          <div className="flex flex-col items-center gap-3">
            <div className="flex justify-center flex-wrap gap-2">
              {TASK_COUNT_OPTIONS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() =>
                    setGradesDraft({
                      ...gradesDraft,
                      totalTasks: Math.max(cnt, gradesDraft.taskGrades.length),
                    })
                  }
                  className={`min-w-[44px] rounded-xl border px-3 py-2 font-number text-sm font-extrabold transition-all ${
                    gradesDraft.totalTasks === cnt
                      ? 'border-[var(--color-brand)] bg-[var(--color-brand-solid)] text-[var(--color-on-brand)] shadow-xs'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand)]'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
              <span>Cantidad exacta en el período:</span>
              <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-1">
                <button
                  type="button"
                  aria-label="Restar tarea"
                  onClick={() =>
                    setGradesDraft({
                      ...gradesDraft,
                      totalTasks: Math.max(
                        gradesDraft.taskGrades.length,
                        gradesDraft.totalTasks - 1
                      ),
                    })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                >
                  <Minus size={13} />
                </button>
                <input
                  type="number"
                  min={gradesDraft.taskGrades.length}
                  max={40}
                  aria-label="Cantidad exacta de tareas"
                  value={gradesDraft.totalTasks}
                  onChange={(e) => {
                    const val = Math.max(
                      gradesDraft.taskGrades.length,
                      Math.min(40, Number(e.target.value) || 0)
                    );
                    setGradesDraft({ ...gradesDraft, totalTasks: val });
                  }}
                  className="w-12 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] py-0.5 text-center font-number text-xs font-extrabold text-[var(--color-text-primary)]"
                />
                <button
                  type="button"
                  aria-label="Sumar tarea"
                  onClick={() =>
                    setGradesDraft({
                      ...gradesDraft,
                      totalTasks: Math.min(40, gradesDraft.totalTasks + 1),
                    })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>

            {gradesDraft.taskGrades.length > 0 &&
              gradesDraft.totalTasks > gradesDraft.taskGrades.length && (
                <button
                  type="button"
                  onClick={() =>
                    setGradesDraft({
                      ...gradesDraft,
                      totalTasks: gradesDraft.taskGrades.length,
                    })
                  }
                  className="text-xs font-semibold text-[var(--color-brand)] underline"
                >
                  Solo son {gradesDraft.taskGrades.length} en total (no faltan más tareas)
                </button>
              )}
          </div>

          {gradesDraft.totalTasks > 0 && (
            <div className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/50 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--color-text-primary)]">
                  Notas de tareas/trabajos que ya tienes:
                </span>
                <span className="font-number font-bold text-[var(--color-brand)]">
                  {gradesDraft.taskGrades.length} calificadas · {pendingTasks} pendientes
                </span>
              </div>

              <div className="flex gap-2">
                <Input
                  type="text"
                  inputMode="decimal"
                  value={taskInput}
                  onChange={(e) => setTaskInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTaskGradesFromText(taskInput);
                    }
                  }}
                  placeholder="Ej. 4.5 5.0 3.8 4.0 y presiona Enter"
                  className="font-number"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => addTaskGradesFromText(taskInput)}
                >
                  <Plus size={14} />
                  <span>Añadir</span>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[var(--color-text-muted)]">
                  Toque rápido:
                </span>
                {shortcuts.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => addSingleTaskGrade(g)}
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 font-number text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
                  >
                    +{g.toFixed(1)}
                  </button>
                ))}
              </div>

              {gradesDraft.taskGrades.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {gradesDraft.taskGrades.map((grade, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-brand)]/40 bg-[var(--color-brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-primary)]"
                    >
                      <span>T{idx + 1}:</span>
                      <strong className="font-number text-[var(--color-brand)]">
                        {grade.toFixed(1)}
                      </strong>
                      <button
                        type="button"
                        onClick={() => removeTaskGradeAt(idx)}
                        aria-label={`Quitar Tarea ${idx + 1}`}
                        className="rounded-full p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-danger)]"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Si el estudiante va en P2, P3 o P4, opción rápida para poner definitiva de períodos pasados */}
          {currentPeriod > 1 && (
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/40 p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-brand)]">
                <History size={14} />
                <span>
                  ¿Recuerdas cuánto sacaste en los períodos pasados en {activeSubjectLabel}? (Opcional)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Array.from({ length: currentPeriod - 1 }, (_, i) => i + 1).map(
                  (pastP) => (
                    <Field key={pastP} label={`Definitiva P${pastP}`}>
                      {(id) => (
                        <Input
                          id={id}
                          type="text"
                          inputMode="decimal"
                          value={gradesDraft.pastPeriodGrades[pastP] ?? ''}
                          onChange={(e) => {
                            setError(null);
                            setGradesDraft({
                              ...gradesDraft,
                              pastPeriodGrades: {
                                ...gradesDraft.pastPeriodGrades,
                                [pastP]: e.target.value,
                              },
                            });
                          }}
                          placeholder={`Ej. ${globalMinGrade}`}
                          className="font-number font-bold"
                        />
                      )}
                    </Field>
                  )
                )}
              </div>
            </div>
          )}

          <FormError message={error} />

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-between">
            <Button
              variant="secondary"
              disabled={submitting}
              onClick={() => handleFinishAll(false)}
            >
              Crear sin notas por ahora
            </Button>
            <Button
              size="lg"
              disabled={submitting}
              onClick={() => handleFinishAll(true)}
            >
              <Sparkles size={16} />
              <span>Ver mi diagnóstico ahora</span>
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
