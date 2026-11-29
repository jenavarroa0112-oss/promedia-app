'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Edit2,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import type { Subject } from '@/lib/engine/types';
import {
  periodGrade,
  periodGuaranteedClosingGrade,
  pointOfNoReturn,
  requiredGrade,
  round1,
  subjectFinalGrade,
  trafficLight,
} from '@/lib/engine';
import { Card } from '@/components/ui/card';
import { Button, IconButton } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/modal';
import { TrafficLightChip } from '@/components/traffic-light';
import { SubjectFormModal } from '@/components/subjects/subject-form-modal';
import { toast } from '@/components/ui/toast';
import { AdBanner } from '@/components/ad-banner';

export default function MateriasPage() {
  const subjects = useAppStore((s) => s.subjects);
  const categories = useAppStore((s) => s.categories);
  const evaluations = useAppStore((s) => s.evaluations);
  const config = useAppStore((s) => s.config);
  const onboardingProfile = useAppStore((s) => s.onboardingProfile);
  const deleteSubject = useAppStore((s) => s.deleteSubject);

  const activePeriod = Math.min(
    config.currentPeriod ?? onboardingProfile.currentPeriod ?? 1,
    config.periodosPorAno
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);
  const [expandedSubjectIds, setExpandedSubjectIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (subjectId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedSubjectIds((prev) => ({ ...prev, [subjectId]: !prev[subjectId] }));
  };

  const enriched = useMemo(() => {
    return subjects.map((subject) => {
      const subjectCats = categories.filter((c) => c.subjectId === subject.id);
      const subjectEvals = evaluations.filter((e) => e.subjectId === subject.id);
      const pEvals = subjectEvals.filter((e) => e.period === activePeriod);
      const pGrade = periodGrade(subjectCats, pEvals, config);
      const pGuaranteed = periodGuaranteedClosingGrade(subjectCats, pEvals);
      const pReq = requiredGrade(subjectCats, pEvals, config, subject);
      const pPendingCount = pEvals.filter((e) => e.status === 'pending').length;

      const finalRes = subjectFinalGrade(subjectEvals, config, subject, subjectCats);
      const noReturnInActive =
        pEvals.length > 0 && pointOfNoReturn(subjectCats, pEvals, config, subject);
      const status =
        pGrade !== null || noReturnInActive
          ? trafficLight(pGrade, config, subject, noReturnInActive)
          : finalRes !== null
            ? trafficLight(finalRes.grade, config, subject, false)
            : null;

      return {
        subject,
        subjectCats,
        subjectEvals,
        periodGrade: pGrade !== null ? round1(pGrade) : null,
        periodGuaranteed: pGuaranteed !== null ? round1(pGuaranteed) : null,
        periodRequired: pReq?.required !== undefined ? round1(pReq.required) : null,
        pPendingCount,
        finalGrade: finalRes ? round1(finalRes.grade) : null,
        provisional: finalRes?.provisional ?? true,
        status,
      };
    });
  }, [subjects, categories, evaluations, config, activePeriod]);

  const openCreate = () => {
    setEditingSubject(null);
    setIsModalOpen(true);
  };

  const openEdit = (subject: Subject, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingSubject(subject);
    setIsModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="animate-reveal flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brand)]">
            Año Escolar {config.schoolYear} · Plan Académico
          </span>
          <h1 className="mt-1 font-serif-heading text-3xl font-bold tracking-tight text-[var(--color-text-primary)] md:text-4xl">
            Tus Materias
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Administra tus asignaturas, intensidades horarias, categorías y notas
          </p>
        </div>

        <Button onClick={openCreate}>
          <Plus size={16} strokeWidth={2.4} />
          <span>Nueva materia</span>
        </Button>
      </div>

      {enriched.length === 0 ? (
        <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <svg
            viewBox="0 0 120 96"
            className="mb-4 h-24 w-28"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="16"
              y="18"
              width="72"
              height="60"
              rx="10"
              fill="var(--color-surface-muted)"
              stroke="var(--color-border-strong)"
              strokeWidth="2"
            />
            <path
              d="M30 36H74M30 48H62M30 60H50"
              stroke="var(--color-brand)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle
              cx="84"
              cy="64"
              r="18"
              fill="var(--color-brand-soft)"
              stroke="var(--color-brand)"
              strokeWidth="2"
            />
            <path
              d="M78 64L82.5 68.5L91 59.5"
              stroke="var(--color-brand)"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <h2 className="font-sans text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Agrega tus materias y descubre si vas ganando el año
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)]">
            Registra tus asignaturas del colegio para llevar tus evaluaciones por categoría,
            simular cuánto necesitas y controlar tu semáforo académico.
          </p>
          <Button onClick={openCreate} className="mt-6">
            <Plus size={16} strokeWidth={2.4} />
            <span>Agrega tu primera materia</span>
          </Button>
        </Card>
      ) : (
        <div className="animate-reveal delay-1 grid grid-cols-1 gap-4 md:grid-cols-2">
          {enriched.map(
            ({
              subject,
              subjectCats,
              subjectEvals,
              periodGrade: pGrade,
              periodGuaranteed,
              periodRequired,
              pPendingCount,
              finalGrade,
              status,
            }) => (
              <Link
                key={subject.id}
                href={`/materias/detalle?id=${subject.id}`}
                className="group block"
              >
                <Card
                  isClickable
                  className="flex h-full flex-col justify-between space-y-4 group-hover:border-[var(--color-border-strong)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/10 font-bold"
                        style={{
                          backgroundColor: subject.color
                            ? `${subject.color}20`
                            : 'var(--color-surface-muted)',
                          color: subject.color || 'var(--color-brand)',
                        }}
                      >
                        <BookOpen size={20} />
                      </div>
                      <div>
                        <h2 className="font-sans text-base font-bold text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-brand)]">
                          {subject.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                          {pPendingCount === 0
                            ? pGrade !== null
                              ? `Período ${activePeriod} cerrado con ${pGrade.toFixed(1)}`
                              : `Sin notas registradas en el Período ${activePeriod}`
                            : periodRequired !== null && periodRequired <= config.scaleMin
                              ? `Aseguraste pasar el Período ${activePeriod}`
                              : periodRequired !== null
                                ? `Necesitas ${periodRequired.toFixed(1)} en las ${pPendingCount} pendientes para pasar P${activePeriod}`
                                : `${pPendingCount} actividades pendientes en P${activePeriod}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {status && (
                        <TrafficLightChip
                          status={status}
                          label={
                            pGrade !== null
                              ? `${pGrade.toFixed(1)}`
                              : finalGrade !== null
                                ? `${finalGrade.toFixed(1)}`
                                : '—'
                          }
                          showEmoji
                        />
                      )}
                      <IconButton
                        label={`Editar ${subject.name}`}
                        onClick={(e) => openEdit(subject, e)}
                      >
                        <Edit2 size={15} />
                      </IconButton>
                      <IconButton
                        label={`Eliminar ${subject.name}`}
                        tone="danger"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSubjectToDelete(subject);
                        }}
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </div>

                  {/* Desglose desplegable bajo demanda */}
                  {expandedSubjectIds[subject.id] && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="grid grid-cols-2 gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 p-3 text-xs animate-[step-in_150ms_ease-out]"
                    >
                      <div>
                        <span className="block text-[11px] font-semibold text-[var(--color-text-muted)]">
                          Cierre asegurado hoy (P{activePeriod})
                        </span>
                        <strong className="mt-0.5 block font-number text-sm font-extrabold text-[var(--color-text-primary)]">
                          {periodGuaranteed !== null ? periodGuaranteed.toFixed(1) : '—'}{' '}
                          <span className="text-[11px] font-normal text-[var(--color-text-muted)]">
                            / {config.scaleMax.toFixed(1)}
                          </span>
                        </strong>
                        <span className="mt-0.5 block text-[11px] text-[var(--color-text-muted)]">
                          {subject.intensity}{' '}
                          {subject.intensity === 1 ? 'hora/sem' : 'horas/sem'}
                          {subject.notaMinima !== undefined
                            ? ` · Mín. ${subject.notaMinima.toFixed(1)}`
                            : ''}
                        </span>
                      </div>

                      <div className="border-l border-[var(--color-border)] pl-2.5">
                        <span className="block text-[11px] font-semibold text-[var(--color-text-muted)]">
                          Promedio del Año
                        </span>
                        <strong className="mt-0.5 block font-number text-sm font-extrabold text-[var(--color-text-primary)]">
                          {finalGrade !== null ? finalGrade.toFixed(1) : '—'}{' '}
                          <span className="text-[11px] font-normal text-[var(--color-text-muted)]">
                            / {config.scaleMax.toFixed(1)}
                          </span>
                        </strong>
                        <span className="mt-0.5 block text-[11px] text-[var(--color-text-muted)]">
                          {subjectCats.map((c) => `${c.name} ${c.weight}%`).join(' · ')}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-2.5 text-xs">
                    <button
                      type="button"
                      onClick={(e) => toggleExpand(subject.id, e)}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-brand)]"
                    >
                      {expandedSubjectIds[subject.id] ? (
                        <>
                          <ChevronUp size={13} />
                          <span>Ocultar desglose</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown size={13} />
                          <span>Ver desglose</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1 font-semibold text-[var(--color-brand)] transition-transform group-hover:translate-x-0.5">
                      <span>Entrar a la materia</span>
                      <ChevronRight size={14} />
                    </div>
                  </div>
                </Card>
              </Link>
            )
          )}
        </div>
      )}

      {/* Banner publicitario Free (desaparece en Pro) */}
      <AdBanner placement="materias-footer" />

      <SubjectFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        subject={editingSubject}
      />

      <ConfirmModal
        isOpen={!!subjectToDelete}
        onClose={() => setSubjectToDelete(null)}
        onConfirm={async () => {
          if (subjectToDelete) {
            const deletedName = subjectToDelete.name;
            await deleteSubject(subjectToDelete.id);
            toast.success(`${deletedName} eliminada`);
            setSubjectToDelete(null);
          }
        }}
        title={`¿Eliminar ${subjectToDelete?.name}?`}
        description="Esta acción no se puede deshacer. Se borrarán también sus categorías y evaluaciones."
        confirmLabel="Eliminar materia"
        isDestructive
      />
    </div>
  );
}
