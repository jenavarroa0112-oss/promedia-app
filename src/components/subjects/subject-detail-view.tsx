'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  HelpCircle,
  Layers,
  Minus,
  Plus,
  Sliders,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import type { Category, Evaluation } from '@/lib/engine/types';
import {
  categoryGrade,
  effectiveMinGrade,
  periodGrade,
  periodGuaranteedClosingGrade,
  pointOfNoReturn,
  requiredGrade,
  round1,
  subjectFinalGrade,
  trafficLight,
} from '@/lib/engine';
import { Card } from '@/components/ui/card';
import { Button, buttonClasses, IconButton } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/modal';
import { WeightBar } from '@/components/ui/weight-bar';
import { TrafficLightChip } from '@/components/traffic-light';
import { EvaluationFormModal } from '@/components/subjects/evaluation-form-modal';
import { BulkGradesModal } from '@/components/subjects/bulk-grades-modal';
import { CategoryManager } from '@/components/subjects/category-manager';
import { QuickGradeModal } from '@/components/grade-input';
import { formatShortDate } from '@/lib/utils/date';
import { weightSum } from '@/lib/validation';
import { toast } from '@/components/ui/toast';

export function SubjectDetailView({ explicitId }: { explicitId?: string }) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-xs text-[var(--color-text-muted)]">
          Cargando materia…
        </div>
      }
    >
      <SubjectDetailContent explicitId={explicitId} />
    </Suspense>
  );
}

function SubjectDetailContent({ explicitId }: { explicitId?: string }) {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const id =
    explicitId ||
    searchParams.get('id') ||
    (typeof params?.id === 'string' && params.id !== 'detalle' ? params.id : '') ||
    '';

  const subjects = useAppStore((s) => s.subjects);
  const categories = useAppStore((s) => s.categories);
  const evaluations = useAppStore((s) => s.evaluations);
  const config = useAppStore((s) => s.config);
  const onboardingProfile = useAppStore((s) => s.onboardingProfile);
  const createEvaluation = useAppStore((s) => s.createEvaluation);
  const deleteEvaluation = useAppStore((s) => s.deleteEvaluation);

  const subject = subjects.find((s) => s.id === id);

  const [activeTab, setActiveTab] = useState<'evaluaciones' | 'categorias'>('evaluaciones');
  const [userPeriod, setUserPeriod] = useState<number | null>(null);
  const defaultPeriod = Math.min(
    config.currentPeriod ?? onboardingProfile.currentPeriod ?? 1,
    config.periodosPorAno
  );
  const selectedPeriod =
    userPeriod && userPeriod <= config.periodosPorAno ? userPeriod : defaultPeriod;

  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [defaultCatId, setDefaultCatId] = useState<string | undefined>(undefined);
  const [editingEval, setEditingEval] = useState<Evaluation | null>(null);
  const [evalToDelete, setEvalToDelete] = useState<Evaluation | null>(null);
  const [quickEval, setQuickEval] = useState<Evaluation | null>(null);
  const [showAdvancedBreakdown, setShowAdvancedBreakdown] = useState(false);
  const [editingCountCatId, setEditingCountCatId] = useState<string | null>(null);

  const subjectCategories = useMemo(
    () => categories.filter((c) => c.subjectId === id),
    [categories, id]
  );
  const subjectEvaluations = useMemo(
    () => evaluations.filter((e) => e.subjectId === id),
    [evaluations, id]
  );
  const periodEvaluations = useMemo(
    () => subjectEvaluations.filter((e) => e.period === selectedPeriod),
    [subjectEvaluations, selectedPeriod]
  );

  const metrics = useMemo(() => {
    if (!subject) return null;
    const pGrade = periodGrade(subjectCategories, periodEvaluations, config);
    const pGuaranteed = periodGuaranteedClosingGrade(
      subjectCategories,
      periodEvaluations
    );
    const finalRes = subjectFinalGrade(subjectEvaluations, config, subject, subjectCategories);
    const isNoReturn =
      periodEvaluations.length > 0 &&
      pointOfNoReturn(subjectCategories, periodEvaluations, config, subject);
    const pStatus = trafficLight(pGrade, config, subject, isNoReturn);
    const req = requiredGrade(subjectCategories, periodEvaluations, config, subject);
    const minEffective = effectiveMinGrade(subject, config);
    const pendingInPeriod = periodEvaluations.filter((e) => e.status === 'pending').length;
    const gradedInPeriod = periodEvaluations.filter((e) => e.status === 'graded').length;
    return {
      pGrade: pGrade !== null ? round1(pGrade) : null,
      pGuaranteed: pGuaranteed !== null ? round1(pGuaranteed) : null,
      finalGrade: finalRes ? round1(finalRes.grade) : null,
      provisional: finalRes?.provisional ?? true,
      isNoReturn,
      pStatus,
      required: req?.required !== undefined ? round1(req.required) : null,
      minEffective,
      pendingInPeriod,
      gradedInPeriod,
    };
  }, [subject, subjectCategories, periodEvaluations, subjectEvaluations, config]);

  if (!subject || !metrics) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]">
          <BookOpen size={28} />
        </div>
        <h1 className="font-serif-heading text-2xl font-bold text-[var(--color-text-primary)]">
          Materia no encontrada
        </h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          La asignatura que intentas ver no existe o fue eliminada.
        </p>
        <Link href="/materias" className={buttonClasses({ className: 'mt-6' })}>
          <ArrowLeft size={14} />
          <span>Volver a Materias</span>
        </Link>
      </div>
    );
  }

  const totalCatWeight = weightSum(subjectCategories.map((c) => c.weight));

  const openCreateEval = (catId?: string) => {
    setEditingEval(null);
    setDefaultCatId(catId ?? subjectCategories[0]?.id);
    setIsEvalModalOpen(true);
  };

  const openEditEval = (ev: Evaluation) => {
    setEditingEval(ev);
    setDefaultCatId(ev.categoryId);
    setIsEvalModalOpen(true);
  };

  const handleSetCategoryEvalCount = async (
    category: Category,
    targetCount: number
  ) => {
    const catEvals = periodEvaluations.filter((e) => e.categoryId === category.id);
    const gradedOrExempt = catEvals.filter((e) => e.status !== 'pending');
    const pendingList = catEvals.filter((e) => e.status === 'pending');

    const safeTarget = Math.max(
      gradedOrExempt.length,
      Math.min(40, Math.round(targetCount))
    );
    const currentTotal = catEvals.length;

    if (safeTarget === currentTotal) return;

    const basePrefix = /examen|eval|parcial/i.test(category.name)
      ? 'Examen'
      : /tarea|trabajo|hacer/i.test(category.name)
        ? 'Tarea / Trabajo'
        : category.name;

    if (safeTarget > currentTotal) {
      const toAdd = safeTarget - currentTotal;
      for (let i = 0; i < toAdd; i++) {
        await createEvaluation({
          subjectId: subject.id,
          categoryId: category.id,
          period: selectedPeriod,
          name: `${basePrefix} ${currentTotal + i + 1}`,
          status: 'pending',
        });
      }
      toast.success(
        `Ahora hay ${safeTarget} actividades en ${category.name} (P${selectedPeriod})`
      );
    } else {
      const toRemoveCount = currentTotal - safeTarget;
      const toRemove = pendingList.slice(-toRemoveCount);
      for (const ev of toRemove) {
        await deleteEvaluation(ev.id);
      }
      toast.success(
        `Ajustado a ${safeTarget} actividades en ${category.name} (P${selectedPeriod})`
      );
    }
  };

  const quickEvalCategory = quickEval
    ? subjectCategories.find((c) => c.id === quickEval.categoryId)?.name
    : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/materias"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-brand)]"
        >
          <ArrowLeft size={14} />
          <span>Volver a materias</span>
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-black/10 font-bold"
              style={{
                backgroundColor: subject.color
                  ? `${subject.color}20`
                  : 'var(--color-surface-muted)',
                color: subject.color || 'var(--color-brand)',
              }}
            >
              <BookOpen size={24} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif-heading text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
                  {subject.name}
                </h1>
                <span className="rounded-md bg-[var(--color-brand-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--color-brand-text)]">
                  Mínimo: {metrics.minEffective.toFixed(1)}
                  {subject.notaMinima === undefined ? ' (global)' : ' (propio)'}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                <span className="flex items-center gap-1">
                  <Clock size={12} />
                  {subject.intensity}{' '}
                  {subject.intensity === 1 ? 'hora semanal' : 'horas semanales'}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Layers size={12} />
                  {subjectCategories.length}{' '}
                  {subjectCategories.length === 1 ? 'categoría' : 'categorías'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => setIsBulkModalOpen(true)}>
              <Layers size={15} />
              <span>Cargar exámenes y tareas (lote)</span>
            </Button>
            <Button onClick={() => openCreateEval()}>
              <Plus size={15} strokeWidth={2.4} />
              <span>Nueva evaluación</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Resumen académico con Revelación Progresiva (1 dato primordial + desglose desplegable) */}
      <Card className="space-y-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Nota Período {selectedPeriod}
            </span>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <div className="flex items-baseline gap-1.5">
                <span className="font-number text-4xl font-bold tracking-tight text-[var(--color-text-primary)]">
                  {metrics.pGrade !== null ? metrics.pGrade.toFixed(1) : '—'}
                </span>
                <span className="text-sm text-[var(--color-text-muted)]">
                  / {config.scaleMax.toFixed(1)}
                </span>
              </div>
              {(metrics.pGrade !== null || metrics.isNoReturn) && (
                <TrafficLightChip status={metrics.pStatus} showEmoji showDescription />
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/75 px-4 py-3 sm:max-w-md">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--color-brand)]">
              Diagnóstico del Período {selectedPeriod}
            </span>
            <p className="mt-0.5 text-sm font-semibold text-[var(--color-text-primary)]">
              {metrics.isNoReturn
                ? 'Punto de no retorno en este período'
                : metrics.required !== null
                  ? metrics.required <= config.scaleMin
                    ? `Aseguraste aprobar el Período ${selectedPeriod}`
                    : `Para pasar P${selectedPeriod} en ${metrics.minEffective.toFixed(1)} necesitas ${metrics.required.toFixed(1)} en las ${metrics.pendingInPeriod} pendientes`
                  : metrics.pGrade !== null
                    ? metrics.pGrade >= metrics.minEffective
                      ? `Período ${selectedPeriod} cerrado y aprobado con ${metrics.pGrade.toFixed(1)}`
                      : `Período ${selectedPeriod} cerrado en ${metrics.pGrade.toFixed(1)}`
                    : 'Registra tus primeras notas en este período'}
            </p>
          </div>
        </div>

        {/* Botón de Revelación Progresiva */}
        <div className="border-t border-[var(--color-border)] pt-3">
          <button
            type="button"
            onClick={() => setShowAdvancedBreakdown((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-brand)] hover:underline"
          >
            {showAdvancedBreakdown ? (
              <>
                <ChevronUp size={14} />
                <span>Ocultar desglose avanzado y acumulado del año</span>
              </>
            ) : (
              <>
                <ChevronDown size={14} />
                <span>Ver desglose completo (cierre del período y promedio del año)</span>
              </>
            )}
          </button>

          {showAdvancedBreakdown && (
            <div className="mt-3 grid grid-cols-1 gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 p-4 sm:grid-cols-3 animate-[step-in_150ms_ease-out]">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Cierre asegurado hoy (P{selectedPeriod})
                </span>
                <p className="mt-0.5 font-number text-xl font-bold text-[var(--color-text-primary)]">
                  {metrics.pendingInPeriod === 0
                    ? metrics.pGrade !== null
                      ? metrics.pGrade.toFixed(1)
                      : '—'
                    : metrics.pGuaranteed !== null
                      ? metrics.pGuaranteed.toFixed(1)
                      : '0.0'}{' '}
                  <span className="text-xs font-normal text-[var(--color-text-muted)]">
                    / {config.scaleMax.toFixed(1)}
                  </span>
                </p>
                <p className="text-[11px] text-[var(--color-text-secondary)]">
                  {metrics.pendingInPeriod === 0
                    ? 'Nota definitiva del período (sin pendientes)'
                    : `Si sacaras 0.0 en las ${metrics.pendingInPeriod} pendientes`}
                </p>
              </div>

              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Promedio del Año {metrics.provisional ? '(provisional)' : '(final)'}
                </span>
                <p className="mt-0.5 font-number text-xl font-bold text-[var(--color-text-primary)]">
                  {metrics.finalGrade !== null ? metrics.finalGrade.toFixed(1) : '—'}{' '}
                  <span className="text-xs font-normal text-[var(--color-text-muted)]">
                    / {config.scaleMax.toFixed(1)}
                  </span>
                </p>
                <p className="text-[11px] text-[var(--color-text-secondary)]">
                  Ponderando todos los períodos del año
                </p>
              </div>

              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Actividades en P{selectedPeriod}
                </span>
                <p className="mt-0.5 font-number text-xl font-bold text-[var(--color-text-primary)]">
                  {metrics.gradedInPeriod} calificadas · {metrics.pendingInPeriod} pend.
                </p>
                <p className="text-[11px] text-[var(--color-text-secondary)]">
                  Nota mínima para aprobar: {metrics.minEffective.toFixed(1)}
                </p>
              </div>
            </div>
          )}
        </div>
      </Card>

      {metrics.isNoReturn && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[var(--radius-card)] border border-[var(--color-danger)]/50 bg-[var(--color-danger-soft)] p-4 text-sm text-[var(--color-danger)]"
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">⚫ Punto de no retorno en el Período {selectedPeriod}</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              Aunque saques {config.scaleMax.toFixed(1)} en todo lo que falta, este período no se
              puede aprobar. Habla con tu profesor(a).
            </p>
          </div>
        </div>
      )}

      {/* Tabs Evaluaciones / Categorías */}
      <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('evaluaciones')}
          className={`flex items-center gap-2 rounded-t-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'evaluaciones'
              ? 'border-b-2 border-[var(--color-brand)] bg-[var(--color-surface-muted)] text-[var(--color-brand)]'
              : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
          }`}
        >
          <span>Evaluaciones por Período</span>
          <span className="rounded-full bg-[var(--color-surface)] px-1.5 py-0.5 text-[10px] font-bold">
            {subjectEvaluations.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('categorias')}
          className={`flex items-center gap-2 rounded-t-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'categorias'
              ? 'border-b-2 border-[var(--color-brand)] bg-[var(--color-surface-muted)] text-[var(--color-brand)]'
              : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
          }`}
        >
          <Sliders size={13} />
          <span>Categorías</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
              totalCatWeight.complete
                ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                : 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]'
            }`}
          >
            {totalCatWeight.total}%
          </span>
        </button>
      </div>

      {activeTab === 'evaluaciones' ? (
        <div className="flex flex-col gap-6">
          {/* Selector de período */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="mr-1 text-xs font-semibold text-[var(--color-text-secondary)]">
              Período:
            </span>
            {Array.from({ length: config.periodosPorAno }, (_, i) => i + 1).map((p) => {
              const isSelected = selectedPeriod === p;
              const countInP = subjectEvaluations.filter((e) => e.period === p).length;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setUserPeriod(p)}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-[var(--color-brand-solid)] text-[var(--color-on-brand)]'
                      : 'border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
                  }`}
                >
                  <span>Período {p}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      isSelected
                        ? 'bg-black/20 text-[var(--color-on-brand)]'
                        : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                    }`}
                  >
                    {countInP}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Evaluaciones agrupadas por categoría */}
          <div className="space-y-6">
            {subjectCategories.map((category) => {
              const categoryEvals = periodEvaluations.filter(
                (e) => e.categoryId === category.id
              );
              const catAvg = categoryGrade(category, categoryEvals);
              const activeEvals = categoryEvals.filter((e) => e.status !== 'exempt');

              return (
                <Card key={category.id} className="overflow-hidden p-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface-muted)] px-5 py-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-sans text-sm font-bold text-[var(--color-text-primary)]">
                        {category.name} · {category.weight}%
                      </span>
                      {catAvg !== null && (
                        <span className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 font-number text-xs font-bold text-[var(--color-brand)]">
                          Promedio: {round1(catAvg).toFixed(1)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {editingCountCatId === category.id ? (
                        <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
                          <span>Cantidad:</span>
                          <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-brand)] bg-[var(--color-surface)] p-0.5">
                            <button
                              type="button"
                              aria-label={`Restar actividad en ${category.name}`}
                              disabled={
                                categoryEvals.filter((e) => e.status === 'pending').length === 0
                              }
                              onClick={() =>
                                handleSetCategoryEvalCount(
                                  category,
                                  categoryEvals.length - 1
                                )
                              }
                              className="flex h-6 w-6 items-center justify-center rounded text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)] disabled:opacity-40"
                            >
                              <Minus size={12} />
                            </button>
                            <input
                              type="number"
                              min={categoryEvals.filter((e) => e.status !== 'pending').length}
                              max={40}
                              aria-label={`Cantidad de actividades en ${category.name}`}
                              value={categoryEvals.length}
                              onChange={(e) =>
                                handleSetCategoryEvalCount(
                                  category,
                                  Number(e.target.value) || 0
                                )
                              }
                              className="w-10 rounded bg-transparent text-center font-number text-xs font-extrabold text-[var(--color-text-primary)]"
                            />
                            <button
                              type="button"
                              aria-label={`Sumar actividad en ${category.name}`}
                              onClick={() =>
                                handleSetCategoryEvalCount(
                                  category,
                                  categoryEvals.length + 1
                                )
                              }
                              className="flex h-6 w-6 items-center justify-center rounded text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditingCountCatId(null)}
                            className="text-xs font-bold text-[var(--color-brand)] underline"
                          >
                            Listo
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingCountCatId(category.id)}
                          className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
                        >
                          {categoryEvals.length}{' '}
                          {categoryEvals.length === 1 ? 'nota' : 'notas'} · Cambiar cantidad
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openCreateEval(category.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand)] hover:underline"
                      >
                        <Plus size={13} />
                        <span>Añadir</span>
                      </button>
                    </div>
                  </div>

                  {category.useActivityWeights && activeEvals.length > 0 && (
                    <div className="border-b border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-2.5">
                      <WeightBar
                        segments={activeEvals.map((e) => ({
                          id: e.id,
                          name: e.name,
                          weight: e.weight ?? 0,
                        }))}
                        label={`Pesos de actividades en ${category.name}`}
                      />
                    </div>
                  )}

                  {categoryEvals.length === 0 ? (
                    <div className="p-5 text-center text-xs text-[var(--color-text-muted)]">
                      No hay actividades en {category.name} para el Período {selectedPeriod}.
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--color-border)]">
                      {categoryEvals.map((ev) => (
                        <div
                          key={ev.id}
                          className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-[var(--color-surface-muted)]/50"
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5">
                              {ev.status === 'graded' ? (
                                <CheckCircle2 size={16} className="text-[var(--color-success)]" />
                              ) : ev.status === 'pending' ? (
                                <AlertCircle size={16} className="text-[var(--color-warning)]" />
                              ) : (
                                <HelpCircle size={16} className="text-[var(--color-text-muted)]" />
                              )}
                            </div>
                            <div>
                              <h3 className="font-sans text-sm font-bold text-[var(--color-text-primary)]">
                                {ev.name}
                              </h3>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                                {ev.date && (
                                  <span className="flex items-center gap-1">
                                    <Calendar size={11} />
                                    {formatShortDate(ev.date)}
                                  </span>
                                )}
                                {category.useActivityWeights && ev.weight !== undefined && (
                                  <span>Peso: {ev.weight}%</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setQuickEval(ev)}
                              title="Calificar rápido"
                              className="rounded-lg px-2.5 py-1 text-right transition-colors hover:bg-[var(--color-surface-muted)] active:scale-[0.97]"
                            >
                              {ev.status === 'graded' ? (
                                <div className="flex items-baseline gap-1">
                                  <span className="font-number text-base font-bold text-[var(--color-text-primary)]">
                                    {ev.grade !== undefined ? ev.grade.toFixed(1) : '-'}
                                  </span>
                                  <span className="text-xs text-[var(--color-text-muted)]">
                                    / {config.scaleMax.toFixed(1)}
                                  </span>
                                </div>
                              ) : ev.status === 'pending' ? (
                                <span className="rounded-md bg-[var(--color-warning-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-warning)]">
                                  Calificar →
                                </span>
                              ) : (
                                <span className="rounded-md bg-[var(--color-surface-muted)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text-muted)]">
                                  Exenta
                                </span>
                              )}
                            </button>

                            <div className="flex items-center gap-1">
                              <IconButton
                                label={`Editar ${ev.name}`}
                                onClick={() => openEditEval(ev)}
                              >
                                <Edit3 size={14} />
                              </IconButton>
                              <IconButton
                                label={`Eliminar ${ev.name}`}
                                tone="danger"
                                onClick={() => setEvalToDelete(ev)}
                              >
                                <Trash2 size={14} />
                              </IconButton>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      ) : (
        <CategoryManager
          subject={subject}
          categories={subjectCategories}
          evaluations={subjectEvaluations}
        />
      )}

      <EvaluationFormModal
        isOpen={isEvalModalOpen}
        onClose={() => setIsEvalModalOpen(false)}
        subjectId={subject.id}
        subjectName={subject.name}
        categories={subjectCategories}
        defaultPeriod={selectedPeriod}
        defaultCategoryId={defaultCatId}
        evaluation={editingEval}
      />

      <BulkGradesModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        subjectId={subject.id}
        subjectName={subject.name}
        period={selectedPeriod}
        categories={subjectCategories}
      />

      <QuickGradeModal
        evaluation={quickEval}
        subjectName={subject.name}
        categoryName={quickEvalCategory}
        onClose={() => setQuickEval(null)}
      />

      <ConfirmModal
        isOpen={!!evalToDelete}
        onClose={() => setEvalToDelete(null)}
        onConfirm={async () => {
          if (evalToDelete) {
            await deleteEvaluation(evalToDelete.id);
            toast.success('Actividad eliminada');
            setEvalToDelete(null);
          }
        }}
        title={`¿Eliminar actividad ${evalToDelete?.name}?`}
        description="Esta actividad y su calificación serán eliminadas."
        confirmLabel="Eliminar actividad"
        isDestructive
      />
    </div>
  );
}
