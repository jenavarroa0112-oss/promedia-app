'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { trackEvent } from '@/lib/analytics/events';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Minus,
  PartyPopper,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Target,
} from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import type { YearProjectionStatus } from '@/lib/engine/types';
import {
  categoryGrade,
  effectiveMinGrade,
  periodGrade,
  periodGuaranteedClosingGrade,
  pointOfNoReturn,
  requiredGrade,
  round1,
  subjectFinalGrade,
  whatIfUniform,
} from '@/lib/engine';
import { Card } from '@/components/ui/card';
import { buttonClasses } from '@/components/ui/button';
import { Field, Select } from '@/components/ui/field';

type Mode = 'need' | 'whatif' | 'paths';

const STATUS_META: Record<
  YearProjectionStatus,
  { label: string; colorVar: string; softVar: string }
> = {
  WINNING: {
    label: 'GANANDO el año',
    colorVar: 'var(--color-success)',
    softVar: 'var(--color-success-soft)',
  },
  AT_RISK: {
    label: 'EN RIESGO',
    colorVar: 'var(--color-warning)',
    softVar: 'var(--color-warning-soft)',
  },
  HABILITABLE: {
    label: 'HABILITABLE',
    colorVar: 'var(--color-warning)',
    softVar: 'var(--color-warning-soft)',
  },
  LOSING: {
    label: 'PERDIENDO el año',
    colorVar: 'var(--color-danger)',
    softVar: 'var(--color-danger-soft)',
  },
};

export default function SimuladorPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-xs text-[var(--color-text-muted)]">Cargando simulador…</div>}>
      <SimuladorContent />
    </Suspense>
  );
}

function SimuladorContent() {
  const searchParams = useSearchParams();
  const initialSubjectParam =
    searchParams.get('subjectId') ?? searchParams.get('subject') ?? '';

  const config = useAppStore((s) => s.config);
  const onboardingProfile = useAppStore((s) => s.onboardingProfile);
  const subjects = useAppStore((s) => s.subjects);
  const categories = useAppStore((s) => s.categories);
  const evaluations = useAppStore((s) => s.evaluations);

  const [mode, setMode] = useState<Mode>('need');
  const [showSimBreakdown, setShowSimBreakdown] = useState(false);

  useEffect(() => {
    trackEvent('simulator_used', { mode });
  }, [mode]);

  // Estado Modo 1: "¿Qué necesito?"
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(initialSubjectParam);
  const effectiveSubjectId =
    subjects.some((s) => s.id === selectedSubjectId)
      ? selectedSubjectId
      : subjects[0]?.id ?? '';

  const [userPeriod, setUserPeriod] = useState<number | null>(null);
  const defaultPeriod = Math.min(
    config.currentPeriod ?? onboardingProfile.currentPeriod ?? 1,
    config.periodosPorAno
  );
  const selectedPeriod =
    userPeriod && userPeriod <= config.periodosPorAno ? userPeriod : defaultPeriod;
  const [selectedEvalId, setSelectedEvalId] = useState<string>('');

  // Estado Modo 2: "¿Y si me va así?" (100% local, cero escrituras al store)
  const [assumedRaw, setAssumedRaw] = useState<number | null>(null);
  const assumedGrade =
    assumedRaw !== null
      ? Math.max(config.scaleMin, Math.min(config.scaleMax, assumedRaw))
      : Math.min(config.scaleMax, round1(config.notaMinima + 0.5));

  const subject = subjects.find((s) => s.id === effectiveSubjectId) ?? null;
  const subjectCategories = useMemo(
    () => categories.filter((c) => c.subjectId === effectiveSubjectId),
    [categories, effectiveSubjectId]
  );
  const subjectEvaluations = useMemo(
    () => evaluations.filter((e) => e.subjectId === effectiveSubjectId),
    [evaluations, effectiveSubjectId]
  );
  const periodEvaluations = useMemo(
    () => subjectEvaluations.filter((e) => e.period === selectedPeriod),
    [subjectEvaluations, selectedPeriod]
  );
  const pendingInPeriod = useMemo(
    () => periodEvaluations.filter((e) => e.status === 'pending'),
    [periodEvaluations]
  );

  const activeEval =
    pendingInPeriod.find((e) => e.id === selectedEvalId) ?? pendingInPeriod[0] ?? null;

  // Cálculos Modo 1
  const needCalc = useMemo(() => {
    if (!subject) return null;
    const minEffective = effectiveMinGrade(subject, config);
    const pGrade = periodGrade(subjectCategories, periodEvaluations, config);
    const pGuaranteed = periodGuaranteedClosingGrade(
      subjectCategories,
      periodEvaluations
    );
    const req = requiredGrade(subjectCategories, periodEvaluations, config, subject);
    const isNoReturn =
      periodEvaluations.length > 0 &&
      pointOfNoReturn(subjectCategories, periodEvaluations, config, subject);

    // Desglose por categoría con los pesos PROPIOS de esta materia
    const categoryBreakdown = subjectCategories.map((cat) => {
      const catEvals = periodEvaluations.filter((e) => e.categoryId === cat.id);
      const current = categoryGrade(cat, catEvals);
      const pendingCount = catEvals.filter((e) => e.status === 'pending').length;
      return {
        category: cat,
        current: current !== null ? round1(current) : null,
        pendingCount,
      };
    });

    // Contexto anual: cuánto necesita en los períodos restantes para cerrar el año en minEffective
    const periodCount = config.periodosPorAno || 4;
    const weights =
      config.periodWeights && config.periodWeights.length === periodCount
        ? config.periodWeights
        : Array(periodCount).fill(100 / periodCount);
    let gradedWeightSum = 0;
    let gradedProduct = 0;
    for (let p = 1; p <= periodCount; p++) {
      const pEvals = subjectEvaluations.filter((e) => e.period === p);
      const pg = periodGrade(subjectCategories, pEvals, config);
      if (pg !== null) {
        gradedProduct += pg * weights[p - 1];
        gradedWeightSum += weights[p - 1];
      }
    }
    const remainingWeight = 100 - gradedWeightSum;
    const annualNeeded =
      remainingWeight > 0
        ? round1((minEffective * 100 - gradedProduct) / remainingWeight)
        : null;
    const currentFinal = subjectFinalGrade(
      subjectEvaluations,
      config,
      subject,
      subjectCategories
    );

    return {
      minEffective,
      pGrade: pGrade !== null ? round1(pGrade) : null,
      pGuaranteed: pGuaranteed !== null ? round1(pGuaranteed) : null,
      req,
      isNoReturn,
      categoryBreakdown,
      annualNeeded,
      currentFinal: currentFinal ? round1(currentFinal.grade) : null,
    };
  }, [subject, subjectCategories, periodEvaluations, subjectEvaluations, config]);

  // Cálculos Modo 2 (en vivo, copia en memoria)
  const whatIfResult = useMemo(
    () => whatIfUniform(evaluations, config, assumedGrade, subjects, categories),
    [evaluations, config, assumedGrade, subjects, categories]
  );

  // Cálculos Modo 3 ("Dos caminos")
  const twoPaths = useMemo(() => {
    const safeGrade = round1(config.notaMinima);
    const boldGrade = round1(Math.min(config.scaleMax, config.notaMinima + 1.0));
    return {
      safeGrade,
      boldGrade,
      safe: whatIfUniform(evaluations, config, safeGrade, subjects, categories),
      bold: whatIfUniform(evaluations, config, boldGrade, subjects, categories),
    };
  }, [evaluations, config, subjects, categories]);

  const stepAssumed = (delta: number) => {
    const next = round1(
      Math.max(config.scaleMin, Math.min(config.scaleMax, assumedGrade + delta))
    );
    setAssumedRaw(next);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header — Cascada paso 1 */}
      <div className="animate-reveal">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brand)]">
          Proyección Académica · Solo lectura (no altera tus notas reales)
        </span>
        <h1 className="mt-1 font-serif-heading text-3xl font-bold tracking-tight text-[var(--color-text-primary)] md:text-4xl">
          Simulador &ldquo;¿Qué pasa si…?&rdquo;
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Explora cuánto necesitas en tu próximo corte o cómo cerraría tu año según distintos
          escenarios.
        </p>
      </div>

      {/* Pestañas de los 3 modos — Cascada paso 2 */}
      <div
        role="tablist"
        aria-label="Modos del simulador"
        className="animate-reveal delay-1 grid grid-cols-1 gap-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-1.5 sm:grid-cols-3"
      >
        {(
          [
            { id: 'need', label: '1. ¿Qué necesito?', icon: Target },
            { id: 'whatif', label: '2. ¿Y si me va así?', icon: Sliders },
            { id: 'paths', label: '3. Dos caminos', icon: Compass },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(tab.id)}
              className={`flex items-center justify-center gap-2 rounded-[var(--radius-button)] px-4 py-2.5 text-xs font-semibold select-none transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.96] ${
                active
                  ? 'bg-[var(--color-brand-solid)] text-[var(--color-on-brand)] shadow-[var(--shadow-low)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-overlay-hover)]'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {subjects.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-14 text-center">
          <BookOpen size={28} className="mb-3 text-[var(--color-brand)]" />
          <h2 className="font-serif-heading text-xl font-bold text-[var(--color-text-primary)]">
            Agrega primero tus materias
          </h2>
          <p className="mt-1 max-w-md text-xs text-[var(--color-text-secondary)]">
            Para simular escenarios necesitamos tus materias y actividades del período.
          </p>
          <Link href="/materias" className={buttonClasses({ size: 'sm', className: 'mt-4' })}>
            Ir a Materias
          </Link>
        </Card>
      ) : (
        <div key={mode} className="animate-reveal">
          {/* MODO 1: ¿QUÉ NECESITO? */}
          {mode === 'need' && subject && needCalc && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="space-y-4 lg:col-span-5">
                <h2 className="font-sans text-base font-bold text-[var(--color-text-primary)]">
                  Selecciona qué quieres calcular
                </h2>

                <Field label="Materia">
                  {(id) => (
                    <Select
                      id={id}
                      value={effectiveSubjectId}
                      onChange={(e) => {
                        setSelectedSubjectId(e.target.value);
                        setSelectedEvalId('');
                      }}
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} (mín. {effectiveMinGrade(s, config).toFixed(1)})
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>

                <Field label="Período">
                  {(id) => (
                    <Select
                      id={id}
                      value={selectedPeriod}
                      onChange={(e) => {
                        setUserPeriod(Number(e.target.value));
                        setSelectedEvalId('');
                      }}
                    >
                      {Array.from({ length: config.periodosPorAno }, (_, i) => i + 1).map(
                        (p) => (
                          <option key={p} value={p}>
                            Período {p}
                          </option>
                        )
                      )}
                    </Select>
                  )}
                </Field>

                {pendingInPeriod.length > 0 && (
                  <Field label="Evaluación pendiente">
                    {(id) => (
                      <Select
                        id={id}
                        value={activeEval?.id ?? ''}
                        onChange={(e) => setSelectedEvalId(e.target.value)}
                      >
                        {pendingInPeriod.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.name}
                            {ev.weight !== undefined ? ` (${ev.weight}%)` : ''}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                )}

                {/* Contexto de categorías propios de esta materia */}
                <div className="space-y-2 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3 text-xs">
                  <span className="block font-semibold text-[var(--color-text-primary)]">
                    Estructura propia de {subject.name}:
                  </span>
                  <div className="space-y-1">
                    {needCalc.categoryBreakdown.map(({ category, current, pendingCount }) => (
                      <div
                        key={category.id}
                        className="flex items-center justify-between text-[var(--color-text-secondary)]"
                      >
                        <span>
                          <strong>{category.name}</strong> ({category.weight}%)
                        </span>
                        <span className="font-number">
                          {current !== null ? `Actual: ${current.toFixed(1)}` : 'Sin calificadas'}
                          {pendingCount > 0 ? ` · ${pendingCount} pend.` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              <Card className="flex flex-col justify-between space-y-5 lg:col-span-7">
                {pendingInPeriod.length === 0 && !needCalc.isNoReturn ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <PartyPopper size={32} className="mb-3 text-[var(--color-brand)]" />
                    <h3 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)]">
                      No tienes evaluaciones pendientes 🎉
                    </h3>
                    <p className="mt-1 max-w-md text-xs text-[var(--color-text-secondary)]">
                      En el Período {selectedPeriod} de {subject.name} no hay actividades
                      marcadas como pendientes. Puedes agregarlas en el detalle de la materia.
                    </p>
                    <Link
                      href={`/materias/detalle?id=${subject.id}`}
                      className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'mt-4' })}
                    >
                      Ver {subject.name}
                    </Link>
                  </div>
                ) : needCalc.isNoReturn || (needCalc.req && !needCalc.req.possible) ? (
                  <div
                    role="alert"
                    className="space-y-3 rounded-[var(--radius-card)] border border-[var(--color-border-strong)] bg-[var(--color-surface-muted)] p-5"
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-danger)]">
                      <AlertTriangle size={18} />
                      <span>⚫ Punto de no retorno en este período</span>
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--color-text-primary)]">
                      Aunque saques <strong>{config.scaleMax.toFixed(1)}</strong> en todo lo que
                      falta, <strong>{subject.name}</strong> no se puede aprobar este período
                      (mínimo requerido: {needCalc.minEffective.toFixed(1)}). Habla con tu
                      profesor(a): pregúntale por nivelaciones o planes de apoyo.
                    </p>
                  </div>
                ) : needCalc.req && needCalc.req.required !== undefined ? (
                  (() => {
                    const reqVal = Math.max(config.scaleMin, round1(needCalc.req.required));
                    const highThreshold =
                      needCalc.minEffective +
                      (config.scaleMax - needCalc.minEffective) * 0.75;
                    const ringColor =
                      reqVal <= needCalc.minEffective
                        ? 'var(--color-success)'
                        : reqVal <= highThreshold
                          ? 'var(--color-warning)'
                          : 'var(--color-danger)';
                    const difficultyNote =
                      reqVal <= needCalc.minEffective
                        ? 'Meta accesible'
                        : reqVal <= highThreshold
                          ? 'Exige buen esfuerzo'
                          : 'Muy difícil pero matemáticamente posible';

                    return (
                      <div className="flex flex-col items-center gap-6 sm:flex-row">
                        <ProgressRing
                          value={reqVal}
                          scaleMax={config.scaleMax}
                          stroke={ringColor}
                          subtitle="Nota mínima"
                        />
                        <div className="space-y-2 text-center sm:text-left">
                          <span className="inline-block rounded-full bg-[var(--color-surface-muted)] px-3 py-0.5 text-xs font-semibold text-[var(--color-text-secondary)]">
                            {difficultyNote}
                          </span>
                          <h3 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)]">
                            Necesitas al menos {reqVal.toFixed(1)} en{' '}
                            {activeEval ? activeEval.name : 'lo pendiente'}
                          </h3>
                          <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
                            Para cerrar el Período {selectedPeriod} de{' '}
                            <strong>{subject.name}</strong> en tu nota mínima (
                            {needCalc.minEffective.toFixed(1)}).
                          </p>
                          {subjectCategories.length > 1 && (
                            <p className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-2.5 text-xs text-[var(--color-text-secondary)]">
                              Según los pesos propios de <strong>{subject.name}</strong> (
                              {subjectCategories
                                .map((c) => `${c.name} ${c.weight}%`)
                                .join(' / ')}
                              ), debes promediar <strong>{reqVal.toFixed(1)}</strong> en los
                              apartados con actividades pendientes.
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })()
                ) : null}

                {/* Revelación progresiva: desglose por categorías + cierre del período + proyección anual */}
                <div className="border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-secondary)]">
                  <button
                    type="button"
                    onClick={() => setShowSimBreakdown((v) => !v)}
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-brand)] hover:underline"
                  >
                    {showSimBreakdown ? (
                      <>
                        <ChevronUp size={14} />
                        <span>Ocultar desglose técnico y proyección del año</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown size={14} />
                        <span>Ver desglose del período y proyección del año</span>
                      </>
                    )}
                  </button>

                  {showSimBreakdown && (
                    <div className="mt-3 space-y-2.5 animate-[step-in_150ms_ease-out]">
                      <div className="rounded-xl border border-[var(--color-brand)]/30 bg-[var(--color-brand-soft)]/30 p-3">
                        <span className="block font-bold text-[var(--color-text-primary)]">
                          📌 ¿Cómo quedaría {subject.name} al final del Período {selectedPeriod}?
                        </span>
                        <p className="mt-1 leading-relaxed">
                          Llevas promedio de{' '}
                          <strong className="font-number text-[var(--color-text-primary)]">
                            {needCalc.pGrade !== null ? needCalc.pGrade.toFixed(1) : '—'}
                          </strong>{' '}
                          sobre lo ya calificado. Si no sumaras más puntos en lo que falta del período,
                          tu nota definitiva del Período {selectedPeriod} cerraría hoy en{' '}
                          <strong className="font-number text-[var(--color-brand)]">
                            {needCalc.pGuaranteed !== null
                              ? needCalc.pGuaranteed.toFixed(1)
                              : '0.0'}
                          </strong>
                          {needCalc.pGrade !== null
                            ? `; y si mantienes tu ritmo actual cerrarías el período en ${needCalc.pGrade.toFixed(1)}.`
                            : '.'}
                        </p>
                      </div>

                      {needCalc.annualNeeded !== null ? (
                        <span className="block">
                          📅 <strong>Proyección de todo el Año en {subject.name}:</strong> tu acumulado
                          anual es{' '}
                          <strong>
                            {needCalc.currentFinal !== null
                              ? needCalc.currentFinal.toFixed(1)
                              : '—'}
                          </strong>
                          . En los períodos restantes del año necesitas promediar al menos{' '}
                          <strong>
                            {Math.max(config.scaleMin, needCalc.annualNeeded).toFixed(1)}
                          </strong>{' '}
                          para aprobar la materia en el año.
                        </span>
                      ) : (
                        <span className="block">
                          📅 Todos los períodos de {subject.name} ya cuentan con notas calificadas.
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* MODO 2: ¿Y SI ME VA ASÍ? */}
          {mode === 'whatif' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              <Card className="flex flex-col justify-between space-y-6 md:col-span-6">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Nota hipotética en todo lo pendiente
                  </span>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Desliza para simular qué pasaría si obtienes esta nota en todas tus
                    evaluaciones pendientes.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4">
                  <button
                    type="button"
                    onClick={() => stepAssumed(-0.1)}
                    aria-label="Disminuir 0.1"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[var(--color-border-strong)] active:scale-90 active:bg-[var(--color-overlay-pressed)] select-none"
                  >
                    <Minus size={18} />
                  </button>

                  <div className="text-center">
                    <span className="font-number text-5xl font-bold tracking-tight text-[var(--color-brand)]">
                      {assumedGrade.toFixed(1)}
                    </span>
                    <span className="text-sm font-medium text-[var(--color-text-muted)]">
                      {' '}
                      / {config.scaleMax.toFixed(1)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => stepAssumed(0.1)}
                    aria-label="Aumentar 0.1"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[var(--color-border-strong)] active:scale-90 active:bg-[var(--color-overlay-pressed)] select-none"
                  >
                    <Plus size={18} />
                  </button>
                </div>

                <div className="space-y-2">
                  <input
                    type="range"
                    min={config.scaleMin}
                    max={config.scaleMax}
                    step={0.1}
                    value={assumedGrade}
                    onChange={(e) => setAssumedRaw( parseFloat(e.target.value) )}
                    aria-label="Nota futura supuesta"
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[var(--color-border-strong)] accent-[var(--color-brand)]"
                  />
                  <div className="flex justify-between font-number text-[11px] font-medium text-[var(--color-text-muted)]">
                    <span>{config.scaleMin.toFixed(1)}</span>
                    <span>Mín: {config.notaMinima.toFixed(1)}</span>
                    <span>{config.scaleMax.toFixed(1)}</span>
                  </div>
                </div>

                <p className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  Si en todo lo que falta te sacas{' '}
                  <strong className="font-number text-[var(--color-text-primary)]">
                    {assumedGrade.toFixed(1)}
                  </strong>
                  , acabarías con promedio{' '}
                  <strong className="font-number text-[var(--color-text-primary)]">
                    {round1(whatIfResult.average).toFixed(1)}
                  </strong>{' '}
                  y <strong>{STATUS_META[whatIfResult.status].label}</strong>.
                </p>
              </Card>

              <Card className="flex flex-col justify-between space-y-5 md:col-span-6">
                <div className="flex items-center gap-5">
                  {/* Anillo en vivo SIN transición en stroke-dashoffset para seguir al pulgar sin lag */}
                  <ProgressRing
                    value={round1(whatIfResult.average)}
                    scaleMax={config.scaleMax}
                    stroke={STATUS_META[whatIfResult.status].colorVar}
                    subtitle="Promedio año"
                    instant
                  />
                  <div className="space-y-2">
                    <span
                      className="inline-block rounded-full px-3 py-0.5 text-xs font-semibold transition-colors duration-150"
                      style={{
                        backgroundColor: STATUS_META[whatIfResult.status].softVar,
                        color: STATUS_META[whatIfResult.status].colorVar,
                        border: `1px solid ${STATUS_META[whatIfResult.status].colorVar}`,
                      }}
                    >
                      {STATUS_META[whatIfResult.status].label}
                    </span>
                    <p className="text-sm leading-relaxed text-[var(--color-text-primary)]">
                      {whatIfResult.message}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-[var(--color-border)] pt-4 text-xs">
                  <div className="rounded-xl bg-[var(--color-surface-muted)] p-3">
                    <span className="text-[var(--color-text-muted)]">Materias perdidas</span>
                    <p className="mt-1 font-number text-lg font-bold text-[var(--color-text-primary)]">
                      {whatIfResult.lostSubjects.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--color-surface-muted)] p-3">
                    <span className="text-[var(--color-text-muted)]">Materias en riesgo</span>
                    <p className="mt-1 font-number text-lg font-bold text-[var(--color-text-primary)]">
                      {whatIfResult.atRiskSubjects.length}
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* MODO 3: DOS CAMINOS */}
          {mode === 'paths' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <PathCard
                title="Playa segura"
                subtitle={`Sacando la nota mínima (${twoPaths.safeGrade.toFixed(1)}) en todo lo pendiente`}
                assumed={twoPaths.safeGrade}
                scaleMax={config.scaleMax}
                projection={twoPaths.safe}
                icon={<ShieldCheck size={18} className="text-[var(--color-brand)]" />}
              />
              <PathCard
                title="Apuesta alta"
                subtitle={`Sacando ${twoPaths.boldGrade.toFixed(1)} en todo lo pendiente`}
                assumed={twoPaths.boldGrade}
                scaleMax={config.scaleMax}
                projection={twoPaths.bold}
                icon={<Sparkles size={18} className="text-[var(--color-warning)]" />}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ProgressRing({
  value,
  scaleMax,
  stroke,
  subtitle,
  instant = false,
}: {
  value: number;
  scaleMax: number;
  stroke: string;
  subtitle: string;
  instant?: boolean;
}) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const ratio = scaleMax > 0 ? Math.max(0, Math.min(1, value / scaleMax)) : 0;
  const offset = circumference * (1 - ratio);

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="10"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={
            instant
              ? 'transition-[stroke] duration-150'
              : 'transition-[stroke-dashoffset,stroke] duration-300'
          }
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-number text-2xl font-bold leading-none text-[var(--color-text-primary)]">
          {value.toFixed(1)}
        </span>
        <span className="mt-1 text-[10px] font-medium text-[var(--color-text-muted)]">
          {subtitle}
        </span>
      </div>
    </div>
  );
}

function PathCard({
  title,
  subtitle,
  assumed,
  scaleMax,
  projection,
  icon,
}: {
  title: string;
  subtitle: string;
  assumed: number;
  scaleMax: number;
  projection: ReturnType<typeof whatIfUniform>;
  icon: React.ReactNode;
}) {
  const meta = STATUS_META[projection.status];
  return (
    <Card className="flex flex-col justify-between space-y-5">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
          {icon}
          <span>{title}</span>
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">{subtitle}</p>
      </div>

      <div className="flex items-center gap-4">
        <ProgressRing
          value={round1(projection.average)}
          scaleMax={scaleMax}
          stroke={meta.colorVar}
          subtitle={`con ${assumed.toFixed(1)}`}
        />
        <div className="space-y-1.5">
          <span
            className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: meta.softVar,
              color: meta.colorVar,
              border: `1px solid ${meta.colorVar}`,
            }}
          >
            {meta.label}
          </span>
          <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
            {projection.message}
          </p>
        </div>
      </div>

      <div className="border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
        Materias perdidas: <strong>{projection.lostSubjects.length}</strong> · En riesgo:{' '}
        <strong>{projection.atRiskSubjects.length}</strong>
      </div>
    </Card>
  );
}
