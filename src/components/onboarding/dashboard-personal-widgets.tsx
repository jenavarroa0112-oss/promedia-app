'use client';

import React from 'react';
import Link from 'next/link';
import {
  Target,
  CheckCircle2,
  Circle,
  Sparkles,
  Flame,
  Check,
  Plus,
  Calculator,
} from 'lucide-react';
import type {
  AppConfig,
  Category,
  Evaluation,
  OnboardingProfile,
  Subject,
} from '@/lib/engine/types';
import {
  effectiveMinGrade,
  periodGrade,
  periodGuaranteedClosingGrade,
  requiredGrade,
  round1,
  subjectFinalGrade,
} from '@/lib/engine';
import type { StreakSummary } from '@/lib/utils/streak';
import { Card } from '@/components/ui/card';
import { Button, buttonClasses } from '@/components/ui/button';

interface PersonalWidgetProps {
  profile: OnboardingProfile;
  config: AppConfig;
  subjects: Subject[];
  categories: Category[];
  evaluations: Evaluation[];
  activePeriod: number;
  onQuickGrade: (ev: Evaluation) => void;
}

export function DashboardPersonalWidget({
  profile,
  config,
  subjects,
  categories,
  evaluations,
  activePeriod,
  onQuickGrade,
}: PersonalWidgetProps) {
  if (!profile.completed || profile.primaryWidget === 'default') {
    return null;
  }

  // RAMA A: 'projection' -> Banner ámbar "Registra tu primera nota de P{n}"
  if (profile.primaryWidget === 'projection') {
    const targetPeriod = profile.currentPeriod ?? activePeriod;
    const hasGradedInTarget = evaluations.some(
      (e) => e.period === targetPeriod && e.status === 'graded'
    );
    if (hasGradedInTarget) return null;

    const firstPendingInTarget = evaluations.find(
      (e) => e.period === targetPeriod && e.status === 'pending'
    );

    return (
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--color-warning)]/45 bg-[var(--color-warning-soft)] p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-surface)] text-[var(--color-warning)] border border-[var(--color-warning)]/30">
            <Sparkles size={18} />
          </div>
          <div>
            <p className="text-sm font-bold text-[var(--color-text-primary)]">
              Registra tu primera nota de P{targetPeriod}
            </p>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Agrégalas en tus materias para calcular tu promedio del Período {targetPeriod} al instante.
            </p>
          </div>
        </div>

        {firstPendingInTarget ? (
          <Button size="sm" onClick={() => onQuickGrade(firstPendingInTarget)}>
            <Plus size={14} />
            <span>Registrar nota ahora</span>
          </Button>
        ) : (
          <Link href="/materias" className={buttonClasses({ size: 'sm' })}>
            <Plus size={14} />
            <span>Registrar primera nota</span>
          </Link>
        )}
      </div>
    );
  }

  // RAMA B: 'focus' -> FOCUS CARD "¿Qué necesitas para pasar {materia}?" en vivo desde el engine
  if (profile.primaryWidget === 'focus') {
    const subject =
      subjects.find((s) => s.id === profile.focusSubjectId) ?? subjects[0];
    if (!subject) return null;

    const sCats = categories.filter((c) => c.subjectId === subject.id);
    const sEvals = evaluations.filter((e) => e.subjectId === subject.id);
    const pEvals = sEvals.filter((e) => e.period === activePeriod);
    const minEff = effectiveMinGrade(subject, config);
    const currentPGrade = periodGrade(sCats, pEvals, config);
    const pGuaranteed = periodGuaranteedClosingGrade(sCats, pEvals);
    const finalRes = subjectFinalGrade(sEvals, config, subject, sCats);
    const reqRes = requiredGrade(sCats, pEvals, config, subject);
    const firstPending = pEvals.find((e) => e.status === 'pending');
    const gradedCount = pEvals.filter((e) => e.status === 'graded').length;
    const totalCount = pEvals.length;
    const progressPct = totalCount > 0 ? Math.round((gradedCount / totalCount) * 100) : 0;

    return (
      <Card className="space-y-4">
        {/* Encabezado: Squircle Icon + Nombre + Chevron */}
        <Link
          href={`/materias/detalle?id=${subject.id}`}
          className="flex items-center justify-between group transition-opacity hover:opacity-90"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-container,12px)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
              <Target size={20} strokeWidth={2.2} />
            </div>
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-brand)]">
                Materia en foco
              </span>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
                {subject.name}
              </h2>
            </div>
          </div>
          <span className="text-[var(--color-text-muted)] text-xl transition-transform group-hover:translate-x-0.5">
            ›
          </span>
        </Link>

        {/* 3 Métricas en Columnas con Separador Vertical */}
        <div className="grid grid-cols-3 divide-x divide-[var(--color-border)] text-center pt-1">
          <div className="px-1">
            <span className="block text-xl font-semibold tabular-nums text-[var(--color-text-primary)]">
              {currentPGrade !== null ? round1(currentPGrade).toFixed(1) : '—'}
            </span>
            <span className="block text-[11px] font-medium text-[var(--color-text-muted)] mt-0.5">
              Nota del período
            </span>
          </div>

          <div className="px-1">
            <span className="block text-xl font-semibold tabular-nums text-[var(--color-text-primary)]">
              {minEff.toFixed(1)}
            </span>
            <span className="block text-[11px] font-medium text-[var(--color-text-muted)] mt-0.5">
              Mínimo
            </span>
          </div>

          <div className="px-1">
            <span className="block text-xl font-semibold tabular-nums text-[var(--color-text-primary)]">
              {finalRes !== null
                ? round1(finalRes.grade).toFixed(1)
                : currentPGrade !== null
                ? round1(currentPGrade).toFixed(1)
                : '—'}
            </span>
            <span className="block text-[11px] font-medium text-[var(--color-text-muted)] mt-0.5">
              Acumulado
            </span>
          </div>
        </div>

        {/* Barra de Progreso con Porcentaje */}
        <div className="flex items-center gap-3 pt-1">
          <div className="flex-1 h-2 rounded-full bg-[var(--color-surface-muted)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--color-brand)] transition-all duration-300"
              style={{ width: `${Math.max(progressPct, 5)}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
            {progressPct}%
          </span>
        </div>

        {/* Botones de Acción (Pills Redondos) */}
        <div className="flex items-center gap-2 pt-1">
          {firstPending ? (
            <Button
              size="md"
              className="flex-1"
              onClick={() => onQuickGrade(firstPending)}
            >
              <Plus size={16} />
              <span>Registrar nota</span>
            </Button>
          ) : (
            <Link
              href={`/materias/detalle?id=${subject.id}`}
              className={buttonClasses({ size: 'md' }) + ' flex-1'}
            >
              <Plus size={16} />
              <span>Registrar nota</span>
            </Link>
          )}

          <Link
            href={`/simulador?subjectId=${subject.id}`}
            className={buttonClasses({ variant: 'secondary', size: 'md' }) + ' px-6'}
          >
            <Calculator size={16} />
            <span>Simular</span>
          </Link>
        </div>
      </Card>
    );
  }

  // RAMA C: 'setup-checklist' -> CHECKLIST DE CONFIGURACIÓN
  if (profile.primaryWidget === 'setup-checklist') {
    const totalSubjects = subjects.length;
    const subjectsWithGrades = subjects.filter((s) =>
      evaluations.some((e) => e.subjectId === s.id && e.status === 'graded')
    ).length;
    const allHaveGrades = totalSubjects > 0 && subjectsWithGrades === totalSubjects;

    return (
      <Card className="space-y-3 border-[var(--color-border-strong)]">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-brand)]">
              Progreso de configuración del año
            </span>
            <h2 className="font-sans text-base font-bold text-[var(--color-text-primary)]">
              Tu lista de despegue académico
            </h2>
          </div>
          <Link
            href="/materias"
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            <Plus size={14} />
            <span>Ir a Materias</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3.5 py-2.5 text-xs">
            {totalSubjects > 0 ? (
              <CheckCircle2 size={16} className="shrink-0 text-[var(--color-success)]" />
            ) : (
              <Circle size={16} className="shrink-0 text-[var(--color-text-muted)]" />
            )}
            <span
              className={
                totalSubjects > 0
                  ? 'font-semibold text-[var(--color-text-primary)] line-through decoration-[var(--color-success)]/60'
                  : 'text-[var(--color-text-secondary)]'
              }
            >
              Materias creadas {totalSubjects}/{Math.max(1, totalSubjects)} ✓
            </span>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3.5 py-2.5 text-xs">
            {subjectsWithGrades > 0 ? (
              <CheckCircle2 size={16} className="shrink-0 text-[var(--color-success)]" />
            ) : (
              <Circle size={16} className="shrink-0 text-[var(--color-text-muted)]" />
            )}
            <span
              className={
                allHaveGrades
                  ? 'font-semibold text-[var(--color-text-primary)] line-through decoration-[var(--color-success)]/60'
                  : 'text-[var(--color-text-secondary)]'
              }
            >
              Primeras notas {subjectsWithGrades}/{totalSubjects}
            </span>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3.5 py-2.5 text-xs">
            {subjectsWithGrades > 0 ? (
              <CheckCircle2 size={16} className="shrink-0 text-[var(--color-success)]" />
            ) : (
              <Circle size={16} className="shrink-0 text-[var(--color-text-muted)]" />
            )}
            <span
              className={
                subjectsWithGrades > 0
                  ? 'font-semibold text-[var(--color-text-primary)]'
                  : 'text-[var(--color-text-secondary)]'
              }
            >
              Proyección lista {subjectsWithGrades > 0 ? '✓' : ''}
            </span>
          </div>
        </div>
      </Card>
    );
  }

  return null;
}

export function StudyStreakCard({ streak }: { streak: StreakSummary }) {
  return (
    <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-warning-soft)] text-[var(--color-warning)] border border-[var(--color-warning)]/30">
          <Flame size={20} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
              Racha de estudio
            </h3>
            <span className="rounded-full bg-[var(--color-warning-soft)] px-2 py-0.5 font-number text-xs font-extrabold text-[var(--color-warning)] border border-[var(--color-warning)]/30">
              {streak.currentStreak}{' '}
              {streak.currentStreak === 1 ? 'día 🔥' : 'días 🔥'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
            {streak.motivationalMessage}
          </p>
        </div>
      </div>

      {/* Fila semanal de dots L M X J V S D con check ámbar */}
      <div
        className="flex items-center gap-1.5 self-start sm:self-center"
        aria-label="Actividad de los 7 días de la semana"
      >
        {streak.weekDays.map((d) => (
          <div
            key={d.dayEpoch}
            className="flex flex-col items-center gap-1"
            title={`${d.label}: ${d.completed ? 'Nota registrada' : 'Sin registro'}`}
          >
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                d.completed
                  ? 'border-[var(--color-warning)] bg-[var(--color-warning)] text-[#040a08]'
                  : d.isToday
                  ? 'border-[var(--color-brand)] bg-[var(--color-surface-muted)] text-[var(--color-text-primary)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]'
              }`}
            >
              {d.completed ? (
                <Check size={13} strokeWidth={3} />
              ) : (
                <span className="text-[10px]">{d.label}</span>
              )}
            </div>
            <span
              className={`text-[10px] font-semibold ${
                d.isToday
                  ? 'text-[var(--color-brand)]'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              {d.label}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
