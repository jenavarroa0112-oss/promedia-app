'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  PartyPopper,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import type { Evaluation, TrafficLightStatus, YearProjectionStatus } from '@/lib/engine/types';
import {
  cumulativeAverage,
  periodAverage,
  periodGrade,
  periodGuaranteedClosingGrade,
  pointOfNoReturn,
  projectYear,
  requiredGrade,
  round1,
  subjectFinalGrade,
  trafficLight,
} from '@/lib/engine';
import { Card } from '@/components/ui/card';
import { buttonClasses } from '@/components/ui/button';
import { TrafficLightChip } from '@/components/traffic-light';
import { QuickGradeModal } from '@/components/grade-input';
import { PwaInstallBanner } from '@/components/pwa-install-banner';
import { AdBanner } from '@/components/ad-banner';
import { OnboardingFlow } from '@/components/onboarding/onboarding-flow';
import {
  DashboardPersonalWidget,
  StudyStreakCard,
} from '@/components/onboarding/dashboard-personal-widgets';
import { computeStreakSummary } from '@/lib/utils/streak';

/** Renders the projection message with "Prioriza: X" highlighted in bold brand color. */
function ProjectionMessage({ message }: { message: string }) {
  const priorizaIdx = message.indexOf('Prioriza:');
  if (priorizaIdx === -1) return <>{message}</>;
  const before = message.slice(0, priorizaIdx);
  const after = message.slice(priorizaIdx);
  return (
    <>
      {before}
      <strong className="font-semibold text-[var(--color-brand-text)]">{after}</strong>
    </>
  );
}

const PROJECTION_HEADING: Record<
  YearProjectionStatus,
  { title: string; badge: string; toneVar: string; softVar: string }
> = {
  WINNING: {
    title: 'Vas ganando el año',
    badge: 'Ganando el año',
    toneVar: 'var(--color-success)',
    softVar: 'var(--color-success-soft)',
  },
  AT_RISK: {
    title: 'Vas justo',
    badge: 'En riesgo',
    toneVar: 'var(--color-warning)',
    softVar: 'var(--color-warning-soft)',
  },
  HABILITABLE: {
    title: 'En camino por habilitación',
    badge: 'Habilitable',
    toneVar: 'var(--color-warning)',
    softVar: 'var(--color-warning-soft)',
  },
  LOSING: {
    title: 'En riesgo de perder',
    badge: 'En peligro alto',
    toneVar: 'var(--color-danger)',
    softVar: 'var(--color-danger-soft)',
  },
};

const SEVERITY_ORDER: Record<TrafficLightStatus | 'empty', number> = {
  black: 0,
  red: 1,
  yellow: 2,
  green: 3,
  empty: 4,
};

export default function HomePage() {
  const config = useAppStore((s) => s.config);
  const subjects = useAppStore((s) => s.subjects);
  const categories = useAppStore((s) => s.categories);
  const evaluations = useAppStore((s) => s.evaluations);
  const subjectUsage = useAppStore((s) => s.subjectUsage);
  const onboardingProfile = useAppStore((s) => s.onboardingProfile);
  const hydrated = useAppStore((s) => s.hydrated);

  // Período activo: respeta primero el período actual configurado por el estudiante
  const defaultActivePeriod = useMemo(() => {
    const configured = config.currentPeriod ?? onboardingProfile.currentPeriod;
    if (configured && configured >= 1 && configured <= config.periodosPorAno) {
      return configured;
    }
    let last = 1;
    for (let p = 1; p <= config.periodosPorAno; p++) {
      if (evaluations.some((e) => e.period === p && e.status === 'graded')) {
        last = p;
      }
    }
    return Math.min(last, config.periodosPorAno);
  }, [
    evaluations,
    config.periodosPorAno,
    config.currentPeriod,
    onboardingProfile.currentPeriod,
  ]);

  const [selectedPeriod, setSelectedPeriod] = useState<number | null>(null);
  const activePeriod =
    selectedPeriod && selectedPeriod <= config.periodosPorAno
      ? selectedPeriod
      : defaultActivePeriod;

  const [quickEval, setQuickEval] = useState<Evaluation | null>(null);
  const [expandedRowIds, setExpandedRowIds] = useState<Record<string, boolean>>({});
  const [showYearStats, setShowYearStats] = useState(false);

  const toggleRowExpand = (subjectId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedRowIds((prev) => ({ ...prev, [subjectId]: !prev[subjectId] }));
  };

  // Cálculos derivados del engine (jamás se guardan en el store)
  const dashboard = useMemo(() => {
    const periodNumbers = Array.from({ length: config.periodosPorAno }, (_, i) => i + 1);
    const gradedEvals = evaluations.filter(
      (e) => e.status === 'graded' && typeof e.grade === 'number'
    );
    const hasAnyGrades = gradedEvals.length > 0;

    const projection = projectYear(subjects, evaluations, config, categories);
    const cumAvg = cumulativeAverage(subjects, evaluations, config, categories);

    const periodAverages = periodNumbers.map((p) => {
      const avg = periodAverage(p, subjects, evaluations, config, categories);
      return { period: p, average: avg !== null ? round1(avg) : null };
    });

    const periodsWithGrades = periodAverages.filter((p) => p.average !== null).length;
    const yearCompletionPct = Math.round((periodsWithGrades / config.periodosPorAno) * 100);

    // Materias con su estado en el período seleccionado, ordenadas por gravedad
    const subjectRows = subjects
      .map((subject) => {
        const sCats = categories.filter((c) => c.subjectId === subject.id);
        const sEvals = evaluations.filter((e) => e.subjectId === subject.id);
        const pEvals = sEvals.filter((e) => e.period === activePeriod);

        const pGrade = periodGrade(sCats, pEvals, config);
        const pGuaranteed = periodGuaranteedClosingGrade(sCats, pEvals);
        const pReq = requiredGrade(sCats, pEvals, config, subject);
        const finalRes = subjectFinalGrade(sEvals, config, subject, sCats);
        const isNoReturn =
          pEvals.length > 0 && pointOfNoReturn(sCats, pEvals, config, subject);

        const status: TrafficLightStatus | 'empty' =
          pGrade === null && !isNoReturn
            ? 'empty'
            : trafficLight(pGrade, config, subject, isNoReturn);

        return {
          subject,
          periodGrade: pGrade !== null ? round1(pGrade) : null,
          periodGuaranteed: pGuaranteed !== null ? round1(pGuaranteed) : null,
          periodRequired: pReq?.required !== undefined ? round1(pReq.required) : null,
          finalGrade: finalRes ? round1(finalRes.grade) : null,
          provisional: finalRes?.provisional ?? true,
          isNoReturn,
          status,
          pendingInPeriod: pEvals.filter((e) => e.status === 'pending').length,
        };
      })
      .sort((a, b) => SEVERITY_ORDER[a.status] - SEVERITY_ORDER[b.status]);

    // Evaluaciones pendientes: prioriza materias más usadas en esta sesión, luego más recientes
    const subjectById = new Map(subjects.map((s) => [s.id, s]));
    const categoryById = new Map(categories.map((c) => [c.id, c]));
    const pendingList = evaluations
      .filter((e) => e.status === 'pending' && subjectById.has(e.subjectId))
      .sort((a, b) => {
        const usageDiff = (subjectUsage[b.subjectId] ?? 0) - (subjectUsage[a.subjectId] ?? 0);
        if (usageDiff !== 0) return usageDiff;
        return b.createdAt - a.createdAt;
      })
      .slice(0, 5)
      .map((ev) => ({
        evaluation: ev,
        subject: subjectById.get(ev.subjectId)!,
        category: categoryById.get(ev.categoryId),
      }));

    return {
      hasAnyGrades,
      gradedCount: gradedEvals.length,
      projection,
      cumAvg: cumAvg !== null ? round1(cumAvg) : null,
      periodAverages,
      yearCompletionPct,
      subjectRows,
      pendingList,
      totalPending: evaluations.filter((e) => e.status === 'pending').length,
    };
  }, [subjects, categories, evaluations, config, activePeriod, subjectUsage]);

  const heroMeta = PROJECTION_HEADING[dashboard.projection.status];
  const focusSubject =
    dashboard.projection.lostSubjects[0] ?? dashboard.projection.atRiskSubjects[0];
  const simulatorHref = focusSubject
    ? `/simulador?subjectId=${focusSubject.id}`
    : '/simulador';

  // Anillo SVG
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const ratio =
    dashboard.cumAvg !== null && config.scaleMax > 0
      ? Math.max(0, Math.min(1, dashboard.cumAvg / config.scaleMax))
      : 0;
  const dashOffset = circumference * (1 - ratio);

  const quickSubject = quickEval
    ? subjects.find((s) => s.id === quickEval.subjectId)?.name
    : undefined;
  const quickCategory = quickEval
    ? categories.find((c) => c.id === quickEval.categoryId)?.name
    : undefined;

  const streakSummary = useMemo(
    () => computeStreakSummary(config.streakLog),
    [config.streakLog]
  );

  const greetingName = config.studentName || onboardingProfile.name;

  // Mostrar Onboarding interactivo ramificado solo la primera vez (cuando no hay materias ni se ha completado)
  if (hydrated && !onboardingProfile.completed && subjects.length === 0) {
    return <OnboardingFlow />;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Encabezado con saludo — Entrada inmediata */}
      <div className="animate-reveal flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-brand)]">
            Año Escolar {config.schoolYear} · Período {activePeriod} de {config.periodosPorAno}
          </span>
          <h1 className="mt-0.5 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] md:text-4xl">
            {greetingName ? `Hola, ${greetingName}` : 'Tu progreso, en perspectiva'}
          </h1>
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">
            Tu progreso académico
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href={simulatorHref} className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
            <Calculator size={15} className="text-[var(--color-brand)]" />
            <span>¿Y si me saco X?</span>
          </Link>
          <Link href="/materias" className={buttonClasses({ variant: 'primary', size: 'sm' })}>
            <Plus size={15} />
            <span>Materias</span>
          </Link>
        </div>
      </div>

      {/* 1. HERO DE PROYECCIÓN — Cascada paso 1 */}
      <div className="animate-reveal delay-1">
        {!dashboard.hasAnyGrades ? (
          <Card className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-brand-text)]">
                <Sparkles size={13} />
                Empieza tu año escolar
              </span>
              <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
                {subjects.length === 0
                  ? 'Agrega tus materias y descubre si vas ganando el año'
                  : 'Registra tus primeras notas y descubre si vas ganando el año'}
              </h2>
              <p className="max-w-xl text-sm text-[var(--color-text-secondary)]">
                Promedia calculará tu promedio ponderado, el semáforo de cada materia y si vas
                ganando el año según las reglas de tu colegio.
              </p>
            </div>
            <Link href="/materias" className={buttonClasses({ size: 'md' })}>
              <BookOpen size={16} />
              <span>{subjects.length === 0 ? 'Agregar mis materias' : 'Ir a mis materias'}</span>
            </Link>
          </Card>
        ) : (
          <Card className="flex flex-col gap-5">
            <div className="flex items-center gap-5">
              {/* Anillo de progreso SVG */}
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke="var(--color-border)"
                    strokeWidth="11"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke={heroMeta.toneVar}
                    strokeWidth="11"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-[stroke-dashoffset,stroke] duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-number text-3xl font-extrabold leading-none text-[var(--color-text-primary)] tracking-tight">
                    {dashboard.cumAvg !== null ? dashboard.cumAvg.toFixed(1) : '—'}
                  </span>
                  <span className="mt-0.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
                    / {config.scaleMax.toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 flex-1">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold"
                  style={{
                    backgroundColor: heroMeta.softVar,
                    color: heroMeta.toneVar,
                  }}
                >
                  {heroMeta.badge}
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                  {heroMeta.title}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  <ProjectionMessage message={dashboard.projection.message} />
                </p>
              </div>
            </div>

            {/* Botón full width tipo pill: Simular mi promedio */}
            <Link
              href={simulatorHref}
              className={buttonClasses({ variant: 'primary', size: 'lg', block: true })}
            >
              <Calculator size={18} />
              <span className="font-bold">Simular mi promedio</span>
            </Link>
          </Card>
        )}
      </div>

      {/* WIDGET PERSONALIZADO (MATERIA EN FOCO / CHECKLIST) — Cascada paso 2 */}
      <div className="animate-reveal delay-2">
        <DashboardPersonalWidget
          profile={onboardingProfile}
          config={config}
          subjects={subjects}
          categories={categories}
          evaluations={evaluations}
          activePeriod={activePeriod}
          onQuickGrade={(ev) => setQuickEval(ev)}
        />
      </div>

      {/* 2. EVALUACIONES PENDIENTES — Cascada paso 2 */}
      <div className="animate-reveal delay-2 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-[var(--color-text-primary)]">
            Evaluaciones pendientes
          </h2>
          {dashboard.totalPending > 0 && (
            <Link
              href="/materias"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand)] hover:underline"
            >
              <span>Ver todas ({dashboard.totalPending})</span>
              <ArrowRight size={13} />
            </Link>
          )}
        </div>

        <Card className="p-0 overflow-hidden">
          {dashboard.pendingList.length === 0 ? (
            <div className="flex items-center gap-3.5 p-4 bg-[var(--color-brand-soft)]/50">
              <CheckCircle2 size={22} className="shrink-0 text-[var(--color-brand)]" />
              <div>
                <span className="block text-sm font-semibold text-[var(--color-text-primary)]">
                  Todo al día
                </span>
                <span className="block text-xs text-[var(--color-text-muted)]">
                  No tienes evaluaciones pendientes por calificar.
                </span>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {dashboard.pendingList.map(({ evaluation, subject, category }) => (
                <div
                  key={evaluation.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--color-overlay-hover)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: subject.color || 'var(--color-brand)' }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-[var(--color-text-primary)]">
                        {evaluation.name}
                      </span>
                      <span className="block text-[11px] text-[var(--color-text-muted)]">
                        {subject.name}
                        {category && category.name !== 'Notas' ? ` · ${category.name}` : ''} · P{evaluation.period}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickEval(evaluation)}
                    className="shrink-0 inline-flex items-center justify-center h-7 px-3 text-xs font-semibold rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand-text)] hover:brightness-105 active:scale-95 transition-all"
                  >
                    Calificar
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* 3. LISTA DE MATERIAS CON REVELACIÓN PROGRESIVA (2 columnas en desktop, ordenadas por gravedad) — Cascada paso 3 */}
      <div className="animate-reveal delay-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-sans text-lg font-semibold text-[var(--color-text-primary)]">
              Tus materias · Período {activePeriod}
            </h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Ordenadas por prioridad de atención
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Períodos del año"
              className="inline-flex items-center gap-1 rounded-full border border-black/[0.06] dark:border-white/[0.08] bg-[var(--color-surface-muted)] p-1"
            >
              {dashboard.periodAverages.map(({ period }) => {
                const isSelected = activePeriod === period;
                return (
                  <button
                    key={period}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedPeriod(period)}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold select-none transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-90 ${
                      isSelected
                        ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs font-bold scale-100'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    P{period}
                  </button>
                );
              })}
            </div>

            <Link
              href="/materias"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand)] hover:underline"
            >
              <span>Gestionar</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {dashboard.subjectRows.length === 0 ? (
          <Card className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm text-[var(--color-text-secondary)]">
              Aún no has creado materias para este año escolar.
            </p>
            <Link href="/materias" className={buttonClasses({ size: 'sm', className: 'mt-3' })}>
              <Plus size={14} />
              <span>Crear primera materia</span>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {dashboard.subjectRows.map(
              ({
                subject,
                periodGrade: pGrade,
                periodGuaranteed,
                periodRequired,
                finalGrade,
                isNoReturn,
                status,
                pendingInPeriod,
              }) => {
                const isExpanded = !!expandedRowIds[subject.id];
                return (
                  <Link
                    key={subject.id}
                    href={`/materias/detalle?id=${subject.id}`}
                    className="group block"
                  >
                    <Card
                      isClickable
                      className="flex h-full flex-col justify-between gap-3 group-hover:border-[var(--color-border-strong)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/10 font-bold"
                            style={{
                              backgroundColor: subject.color
                                ? `${subject.color}20`
                                : 'var(--color-surface-muted)',
                              color: subject.color || 'var(--color-brand)',
                            }}
                          >
                            <BookOpen size={18} />
                          </div>
                          <div>
                            <h3 className="font-sans text-sm font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-brand)]">
                              {subject.name}
                            </h3>
                            <span className="mt-0.5 block text-xs text-[var(--color-text-secondary)]">
                              {isNoReturn
                                ? `Punto de no retorno en P${activePeriod}`
                                : pendingInPeriod > 0 && periodRequired !== null
                                  ? periodRequired <= config.scaleMin
                                    ? `Aseguraste pasar el Período ${activePeriod}`
                                    : (<>Necesitas <strong className="font-number font-bold text-[var(--color-text-primary)]">{periodRequired.toFixed(1)}</strong> en las {pendingInPeriod} pendientes</>)
                                  : pGrade !== null
                                    ? (<>Período {activePeriod} cerrado en <strong className="font-number font-bold text-[var(--color-text-primary)]">{pGrade.toFixed(1)}</strong></>)
                                    : `Sin actividades calificadas en P${activePeriod}`}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          {status === 'empty' ? (
                            <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-muted)]">
                              Sin notas
                            </span>
                          ) : (
                            <TrafficLightChip
                              status={status}
                              label={
                                pGrade !== null ? `${pGrade.toFixed(1)}` : '—'
                              }
                              showEmoji
                              showDescription
                            />
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="grid grid-cols-2 gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 p-3 text-xs animate-[step-in_150ms_ease-out]"
                        >
                          <div>
                            <span className="block text-[11px] font-semibold text-[var(--color-text-muted)]">
                              Cierre asegurado hoy (P{activePeriod})
                            </span>
                            <strong className="mt-0.5 block font-number text-sm font-bold text-[var(--color-text-primary)]">
                              {periodGuaranteed !== null
                                ? periodGuaranteed.toFixed(1)
                                : '—'}{' '}
                              <span className="text-[11px] font-normal text-[var(--color-text-muted)]">
                                / {config.scaleMax.toFixed(1)}
                              </span>
                            </strong>
                          </div>
                          <div className="border-l border-[var(--color-border)] pl-2.5">
                            <span className="block text-[11px] font-semibold text-[var(--color-text-muted)]">
                              Promedio del Año
                            </span>
                            <strong className="mt-0.5 block font-number text-sm font-bold text-[var(--color-text-primary)]">
                              {finalGrade !== null ? finalGrade.toFixed(1) : '—'}{' '}
                              <span className="text-[11px] font-normal text-[var(--color-text-muted)]">
                                / {config.scaleMax.toFixed(1)}
                              </span>
                            </strong>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-2 text-[11px]">
                        <button
                          type="button"
                          onClick={(e) => toggleRowExpand(subject.id, e)}
                          className="inline-flex items-center gap-1 font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-brand)]"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp size={12} />
                              <span>Ocultar desglose</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown size={12} />
                              <span>Ver desglose</span>
                            </>
                          )}
                        </button>
                        <span className="font-semibold text-[var(--color-brand)]">
                          Ver notas →
                        </span>
                      </div>
                    </Card>
                  </Link>
                );
              }
            )}
          </div>
        )}
      </div>

      {/* 4. DESPLEGABLE DE GRÁFICAS Y ESTADÍSTICAS DEL AÑO (revelación progresiva) */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setShowYearStats((v) => !v)}
          className="flex w-full items-center justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-left text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-brand)] hover:text-[var(--color-text-primary)]"
        >
          <span className="flex items-center gap-2">
            <TrendingUp size={16} className="text-[var(--color-brand)]" />
            <span>
              {showYearStats
                ? 'Ocultar estadísticas y racha de estudio'
                : `Ver estadísticas del año y racha de estudio (${streakSummary.currentStreak} 🔥)`}
            </span>
          </span>
          {showYearStats ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {showYearStats && (
          <div className="space-y-4 animate-[step-in_150ms_ease-out]">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <MiniStat
                icon={<BookOpen size={18} className="text-[var(--color-brand)]" />}
                value={String(subjects.length)}
                label="Materias"
              />
              <MiniStat
                icon={<CheckCircle2 size={18} className="text-[var(--color-success)]" />}
                value={String(dashboard.gradedCount)}
                label="Notas registradas"
              />
              <MiniStat
                icon={<Flame size={18} className="text-[var(--color-warning)]" />}
                value={`${streakSummary.currentStreak} ${
                  streakSummary.currentStreak === 1 ? 'día' : 'días'
                }`}
                label="Racha 🔥"
              />
              <MiniStat
                icon={<TrendingUp size={18} className="text-[var(--color-info)]" />}
                value={`${dashboard.yearCompletionPct}%`}
                label="Año completado"
              />
            </div>

            <StudyStreakCard streak={streakSummary} />
          </div>
        )}
      </div>

      {/* Tip de instalación PWA (descartable) */}
      <PwaInstallBanner />

      {/* Banner publicitario Free (desaparece en Pro) */}
      <AdBanner placement="dashboard-footer" />

      <QuickGradeModal
        evaluation={quickEval}
        subjectName={quickSubject}
        categoryName={quickCategory}
        onClose={() => setQuickEval(null)}
      />
    </div>
  );
}

function MiniStat({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <Card className="flex items-center gap-3 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]">
        {icon}
      </div>
      <div>
        <span className="block font-number text-xl font-bold leading-none text-[var(--color-text-primary)]">
          {value}
        </span>
        <span className="mt-1 block text-xs text-[var(--color-text-muted)]">{label}</span>
      </div>
    </Card>
  );
}
