'use client';

import React, { useState } from 'react';
import { Plus, Minus, X, FileCheck2, ClipboardList, History } from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import type { AppConfig, Category } from '@/lib/engine/types';
import { Modal, ModalActions } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Field, FormError, Input, Select } from '@/components/ui/field';
import { parseGrade, quickGrades } from '@/lib/validation';
import { toast } from '@/components/ui/toast';

export interface BulkGradesDraft {
  totalExams: number;
  examGrades: number[];
  totalTasks: number;
  taskGrades: number[];
  /** Notas definitivas de períodos anteriores: { 1: 3.8, 2: 4.2 } */
  pastPeriodGrades: Record<number, string>;
}

/**
 * Parsea una cadena con una o varias notas separadas por espacio, punto y coma o salto de línea.
 * Soporta coma decimal ("4,5 3,8 5,0") o lista separada por comas cuando son enteros/puntos ("4.5, 3.8, 5.0").
 */
export function parseMultipleGradesInput(
  raw: string,
  config: Pick<AppConfig, 'scaleMin' | 'scaleMax'>
): { ok: true; grades: number[] } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, grades: [] };

  // Si contiene espacios, punto y coma o saltos de línea, dividimos por ellos (permitiendo "3,8" como coma decimal).
  // Si NO contiene espacios pero tiene comas y puntos decimales (ej. "4.5,3.8"), dividimos por coma.
  const tokens = /[\s;|]+/.test(trimmed)
    ? trimmed.split(/[\s;|]+/).filter(Boolean)
    : trimmed.includes(',') && trimmed.includes('.')
      ? trimmed.split(',').map((t) => t.trim()).filter(Boolean)
      : [trimmed];

  const grades: number[] = [];
  for (const token of tokens) {
    const parsed = parseGrade(token, config);
    if (!parsed.ok) {
      return { ok: false, error: `"${token}": ${parsed.error}` };
    }
    grades.push(parsed.value);
  }
  return { ok: true, grades };
}

interface PeriodGradesCollectorProps {
  config: AppConfig;
  activePeriod: number;
  draft: BulkGradesDraft;
  onChange: (next: BulkGradesDraft) => void;
  showPastPeriods?: boolean;
  error?: string | null;
  onError?: (err: string | null) => void;
}

const EXAM_COUNT_OPTIONS = [0, 1, 2, 3, 4, 5, 6];
const TASK_COUNT_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12];

export function PeriodGradesCollector({
  config,
  activePeriod,
  draft,
  onChange,
  showPastPeriods = true,
  error,
  onError,
}: PeriodGradesCollectorProps) {
  const [examInput, setExamInput] = useState('');
  const [taskInput, setTaskInput] = useState('');
  const shortcuts = quickGrades(config);

  const addExamGradesFromText = (raw: string) => {
    const res = parseMultipleGradesInput(raw, config);
    if (!res.ok) {
      onError?.(res.error);
      return;
    }
    if (res.grades.length === 0) return;
    onError?.(null);
    const nextExamGrades = [...draft.examGrades, ...res.grades];
    const nextTotalExams = Math.max(draft.totalExams, nextExamGrades.length);
    onChange({
      ...draft,
      examGrades: nextExamGrades,
      totalExams: nextTotalExams,
    });
    setExamInput('');
  };

  const addSingleExamGrade = (val: number) => {
    onError?.(null);
    const nextExamGrades = [...draft.examGrades, val];
    onChange({
      ...draft,
      examGrades: nextExamGrades,
      totalExams: Math.max(draft.totalExams, nextExamGrades.length),
    });
  };

  const removeExamGradeAt = (idx: number) => {
    const nextExamGrades = draft.examGrades.filter((_, i) => i !== idx);
    onChange({ ...draft, examGrades: nextExamGrades });
  };

  const addTaskGradesFromText = (raw: string) => {
    const res = parseMultipleGradesInput(raw, config);
    if (!res.ok) {
      onError?.(res.error);
      return;
    }
    if (res.grades.length === 0) return;
    onError?.(null);
    const nextTaskGrades = [...draft.taskGrades, ...res.grades];
    const nextTotalTasks = Math.max(draft.totalTasks, nextTaskGrades.length);
    onChange({
      ...draft,
      taskGrades: nextTaskGrades,
      totalTasks: nextTotalTasks,
    });
    setTaskInput('');
  };

  const addSingleTaskGrade = (val: number) => {
    onError?.(null);
    const nextTaskGrades = [...draft.taskGrades, val];
    onChange({
      ...draft,
      taskGrades: nextTaskGrades,
      totalTasks: Math.max(draft.totalTasks, nextTaskGrades.length),
    });
  };

  const removeTaskGradeAt = (idx: number) => {
    const nextTaskGrades = draft.taskGrades.filter((_, i) => i !== idx);
    onChange({ ...draft, taskGrades: nextTaskGrades });
  };

  const pendingExams = Math.max(0, draft.totalExams - draft.examGrades.length);
  const pendingTasks = Math.max(0, draft.totalTasks - draft.taskGrades.length);

  return (
    <div className="space-y-5">
      {/* 1. PERÍODOS ANTERIORES (si activePeriod > 1) */}
      {showPastPeriods && activePeriod > 1 && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--color-brand)]">
            <History size={15} />
            <span>
              Notas definitivas de períodos pasados (P1
              {activePeriod > 2 ? ` a P${activePeriod - 1}` : ''}) · Opcional
            </span>
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Como ya vas en el <strong>Período {activePeriod}</strong>, si escribes tu nota final de los períodos anteriores calcularemos tu acumulado anual real desde hoy.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: activePeriod - 1 }, (_, i) => i + 1).map(
              (pastP) => (
                <Field key={pastP} label={`Definitiva Período ${pastP}`}>
                  {(id) => (
                    <Input
                      id={id}
                      type="text"
                      inputMode="decimal"
                      value={draft.pastPeriodGrades[pastP] ?? ''}
                      onChange={(e) => {
                        onError?.(null);
                        onChange({
                          ...draft,
                          pastPeriodGrades: {
                            ...draft.pastPeriodGrades,
                            [pastP]: e.target.value,
                          },
                        });
                      }}
                      placeholder={`Ej. ${config.notaMinima.toFixed(1)}`}
                      className="font-number font-bold"
                    />
                  )}
                </Field>
              )
            )}
          </div>
        </div>
      )}

      {/* 2. EXÁMENES / EVALUACIONES DEL PERÍODO ACTUAL */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileCheck2 size={17} className="text-[var(--color-brand)]" />
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
              Exámenes del Período {activePeriod}
            </h3>
          </div>
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            {draft.examGrades.length} calificados · {pendingExams} pendientes
          </span>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-[var(--color-text-secondary)]">
            ¿Cuántos exámenes hace el profesor en este período? (puedes elegir o escribir cualquier número)
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {EXAM_COUNT_OPTIONS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      totalExams: Math.max(cnt, draft.examGrades.length),
                    })
                  }
                  className={`min-w-[36px] rounded-lg border px-2.5 py-1.5 font-number text-xs font-bold transition-colors ${
                    draft.totalExams === cnt
                      ? 'border-[var(--color-brand)] bg-[var(--color-brand-solid)] text-[var(--color-on-brand)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand)]/50'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-1">
              <button
                type="button"
                aria-label="Restar examen"
                onClick={() =>
                  onChange({
                    ...draft,
                    totalExams: Math.max(
                      draft.examGrades.length,
                      draft.totalExams - 1
                    ),
                  })
                }
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
              >
                <Minus size={13} />
              </button>
              <input
                type="number"
                min={draft.examGrades.length}
                max={30}
                aria-label="Cantidad exacta de exámenes"
                value={draft.totalExams}
                onChange={(e) => {
                  const val = Math.max(
                    draft.examGrades.length,
                    Math.min(30, Number(e.target.value) || 0)
                  );
                  onChange({ ...draft, totalExams: val });
                }}
                className="w-12 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] py-0.5 text-center font-number text-xs font-extrabold text-[var(--color-text-primary)]"
              />
              <button
                type="button"
                aria-label="Sumar examen"
                onClick={() =>
                  onChange({
                    ...draft,
                    totalExams: Math.min(30, draft.totalExams + 1),
                  })
                }
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
          {draft.examGrades.length > 0 && draft.totalExams > draft.examGrades.length && (
            <button
              type="button"
              onClick={() =>
                onChange({ ...draft, totalExams: draft.examGrades.length })
              }
              className="text-[11px] font-semibold text-[var(--color-brand)] underline"
            >
              Solo son {draft.examGrades.length} (no faltan más exámenes por presentar)
            </button>
          )}
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-[var(--color-text-secondary)]">
            Agrega las notas de los exámenes que <strong>ya presentaste</strong> (escribe una o varias separadas por espacio y presiona Enter):
          </label>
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
              placeholder="Ej. 3.8  4.2 (o escribe una y Enter)"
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

          {/* Atajos rápidos de 1 toque */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[var(--color-text-muted)]">
              Toque rápido:
            </span>
            {shortcuts.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => addSingleExamGrade(g)}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 font-number text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
              >
                +{g.toFixed(1)}
              </button>
            ))}
          </div>

          {/* Chips de exámenes registrados */}
          {draft.examGrades.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {draft.examGrades.map((grade, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-brand)]/40 bg-[var(--color-brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-primary)]"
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
      </div>

      {/* 3. TAREAS, TRABAJOS Y TALLERES DEL PERÍODO ACTUAL */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardList size={17} className="text-[var(--color-brand)]" />
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
              Tareas, Trabajos y Quices del Período {activePeriod}
            </h3>
          </div>
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            {draft.taskGrades.length} calificadas · {pendingTasks} pendientes
          </span>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-[var(--color-text-secondary)]">
            ¿Cuántas tareas o trabajos saca el profesor en el período? (elige o edita el número exacto)
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {TASK_COUNT_OPTIONS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      totalTasks: Math.max(cnt, draft.taskGrades.length),
                    })
                  }
                  className={`min-w-[36px] rounded-lg border px-2.5 py-1.5 font-number text-xs font-bold transition-colors ${
                    draft.totalTasks === cnt
                      ? 'border-[var(--color-brand)] bg-[var(--color-brand-solid)] text-[var(--color-on-brand)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand)]/50'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-1">
              <button
                type="button"
                aria-label="Restar tarea"
                onClick={() =>
                  onChange({
                    ...draft,
                    totalTasks: Math.max(
                      draft.taskGrades.length,
                      draft.totalTasks - 1
                    ),
                  })
                }
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
              >
                <Minus size={13} />
              </button>
              <input
                type="number"
                min={draft.taskGrades.length}
                max={40}
                aria-label="Cantidad exacta de tareas"
                value={draft.totalTasks}
                onChange={(e) => {
                  const val = Math.max(
                    draft.taskGrades.length,
                    Math.min(40, Number(e.target.value) || 0)
                  );
                  onChange({ ...draft, totalTasks: val });
                }}
                className="w-12 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] py-0.5 text-center font-number text-xs font-extrabold text-[var(--color-text-primary)]"
              />
              <button
                type="button"
                aria-label="Sumar tarea"
                onClick={() =>
                  onChange({
                    ...draft,
                    totalTasks: Math.min(40, draft.totalTasks + 1),
                  })
                }
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
          {draft.taskGrades.length > 0 && draft.totalTasks > draft.taskGrades.length && (
            <button
              type="button"
              onClick={() =>
                onChange({ ...draft, totalTasks: draft.taskGrades.length })
              }
              className="text-[11px] font-semibold text-[var(--color-brand)] underline"
            >
              Solo son {draft.taskGrades.length} (no faltan más tareas por entregar)
            </button>
          )}
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-[var(--color-text-secondary)]">
            Escribe o pega todas las notas de tareas/trabajos que <strong>ya tienes</strong> (puedes pegar varias seguidas separadas por espacio):
          </label>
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
              placeholder="Ej. 4.5  4.0  5.0  3.8  4.2"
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

          {/* Atajos rápidos de 1 toque */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[var(--color-text-muted)]">
              Toque rápido:
            </span>
            {shortcuts.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => addSingleTaskGrade(g)}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 font-number text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
              >
                +{g.toFixed(1)}
              </button>
            ))}
          </div>

          {/* Chips de tareas registradas */}
          {draft.taskGrades.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {draft.taskGrades.map((grade, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-brand)]/40 bg-[var(--color-brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-primary)]"
                >
                  <span>Tarea {idx + 1}:</span>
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
      </div>

      <FormError message={error ?? null} />
    </div>
  );
}

interface BulkGradesModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjectId: string;
  subjectName: string;
  period: number;
  categories: Category[];
}

export function BulkGradesModal({
  isOpen,
  onClose,
  subjectId,
  subjectName,
  period,
  categories,
}: BulkGradesModalProps) {
  const config = useAppStore((s) => s.config);
  const createEvaluation = useAppStore((s) => s.createEvaluation);

  const [examCatId, setExamCatId] = useState<string>('');
  const [taskCatId, setTaskCatId] = useState<string>('');
  const [draft, setDraft] = useState<BulkGradesDraft>({
    totalExams: 2,
    examGrades: [],
    totalTasks: 5,
    taskGrades: [],
    pastPeriodGrades: {},
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  // Selección inteligente por defecto de categorías para Exámenes y Tareas
  const defaultExamCat =
    categories.find((c) => /examen|eval|saber|parcial/i.test(c.name)) ??
    categories[0];
  const defaultTaskCat =
    categories.find((c) => /tarea|trabajo|hacer|taller/i.test(c.name)) ??
    categories[Math.min(1, categories.length - 1)] ??
    categories[0];

  const effectiveExamCatId =
    categories.some((c) => c.id === examCatId)
      ? examCatId
      : defaultExamCat?.id ?? '';
  const effectiveTaskCatId =
    categories.some((c) => c.id === taskCatId)
      ? taskCatId
      : defaultTaskCat?.id ?? '';

  const handleSaveBulk = async () => {
    setError(null);
    if (!effectiveExamCatId || !effectiveTaskCatId) {
      setError('La materia necesita al menos una categoría.');
      return;
    }

    // Validar notas de períodos pasados si las llenó
    const pastEntries: { period: number; grade: number }[] = [];
    for (const [pStr, rawVal] of Object.entries(draft.pastPeriodGrades)) {
      if (rawVal.trim() !== '') {
        const parsed = parseGrade(rawVal, config);
        if (!parsed.ok) {
          setError(`Período ${pStr}: ${parsed.error}`);
          return;
        }
        pastEntries.push({ period: Number(pStr), grade: parsed.value });
      }
    }

    const totalToCreate =
      Math.max(draft.totalExams, draft.examGrades.length) +
      Math.max(draft.totalTasks, draft.taskGrades.length) +
      pastEntries.length;

    if (totalToCreate === 0) {
      setError('Agrega al menos 1 examen o tarea para guardar.');
      return;
    }

    setSaving(true);

    // 1. Guardar definitivas de períodos anteriores
    for (const past of pastEntries) {
      await createEvaluation({
        subjectId,
        categoryId: effectiveExamCatId,
        period: past.period,
        name: `Definitiva P${past.period}`,
        status: 'graded',
        grade: past.grade,
      });
    }

    // 2. Guardar exámenes (calificados + pendientes restantes)
    const examCount = Math.max(draft.totalExams, draft.examGrades.length);
    for (let i = 0; i < examCount; i++) {
      const grade = draft.examGrades[i];
      await createEvaluation({
        subjectId,
        categoryId: effectiveExamCatId,
        period,
        name: `Examen ${i + 1}`,
        status: grade !== undefined ? 'graded' : 'pending',
        grade,
      });
    }

    // 3. Guardar tareas/trabajos (calificados + pendientes restantes)
    const taskCount = Math.max(draft.totalTasks, draft.taskGrades.length);
    for (let i = 0; i < taskCount; i++) {
      const grade = draft.taskGrades[i];
      await createEvaluation({
        subjectId,
        categoryId: effectiveTaskCatId,
        period,
        name: `Tarea / Trabajo ${i + 1}`,
        status: grade !== undefined ? 'graded' : 'pending',
        grade,
      });
    }

    setSaving(false);
    toast.success(
      `Se registraron ${examCount} exámenes y ${taskCount} tareas en ${subjectName}`
    );
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Carga rápida de notas · ${subjectName} (P${period})`}
      maxWidth="md:max-w-xl"
    >
      <div className="space-y-4">
        <p className="text-xs text-[var(--color-text-secondary)]">
          Registra de una sola vez todos los exámenes (hasta 4 o más) y tareas/trabajos (hasta 10 o más) que hace tu profesor en el <strong>Período {period}</strong>.
        </p>

        {categories.length > 1 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
            <Field label="Categoría para Exámenes">
              {(id) => (
                <Select
                  id={id}
                  value={effectiveExamCatId}
                  onChange={(e) => setExamCatId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.weight}%)
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <Field label="Categoría para Tareas y Trabajos">
              {(id) => (
                <Select
                  id={id}
                  value={effectiveTaskCatId}
                  onChange={(e) => setTaskCatId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.weight}%)
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        )}

        <PeriodGradesCollector
          config={config}
          activePeriod={period}
          draft={draft}
          onChange={setDraft}
          showPastPeriods={period > 1}
          error={error}
          onError={setError}
        />

        <ModalActions>
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={saving} onClick={handleSaveBulk}>
            Guardar todo en {subjectName}
          </Button>
        </ModalActions>
      </div>
    </Modal>
  );
}
