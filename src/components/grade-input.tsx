'use client';

import React, { useState } from 'react';
import { Check, Ban, RotateCcw } from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import type { Evaluation } from '@/lib/engine/types';
import { Button } from '@/components/ui/button';
import { FormError, Input } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { normalizeDecimal, parseGrade, quickGrades } from '@/lib/validation';

interface GradeInputProps {
  evaluation: Evaluation;
  subjectName?: string;
  categoryName?: string;
  onDone?: () => void;
}

/**
 * Componente del Golden Path (Sesión 05): registrar una nota en < 10 segundos.
 * - inputMode="decimal" con soporte de coma ("3,5" → 3.5) y validación en vivo.
 * - 5 botones rápidos derivados de AppConfig (no hardcodeados).
 * - Tocar un botón rápido o presionar Enter guarda al instante (optimista) y muestra toast con Deshacer.
 * - Acción "No presenté / no cuenta" para marcar como exenta (con confirmación inline si ya tenía nota)
 *   y opción de revertir a pendiente.
 */
export function GradeInput({
  evaluation,
  subjectName,
  categoryName,
  onDone,
}: GradeInputProps) {
  const config = useAppStore((s) => s.config);
  const setEvaluationResult = useAppStore((s) => s.setEvaluationResult);

  const [raw, setRaw] = useState(
    evaluation.status === 'graded' && evaluation.grade !== undefined
      ? String(evaluation.grade)
      : ''
  );
  const [confirmExempt, setConfirmExempt] = useState(false);

  const shortcuts = quickGrades(config);
  const trimmed = normalizeDecimal(raw);
  const liveValidation = trimmed === '' ? null : parseGrade(raw, config);
  const liveError = liveValidation && !liveValidation.ok ? liveValidation.error : null;

  const snapshot = {
    status: evaluation.status,
    grade: evaluation.grade,
  };

  const restorePrevious = () => {
    if (snapshot.status === 'graded' && snapshot.grade !== undefined) {
      void setEvaluationResult(evaluation.id, { status: 'graded', grade: snapshot.grade });
    } else if (snapshot.status === 'exempt') {
      void setEvaluationResult(evaluation.id, { status: 'exempt' });
    } else {
      void setEvaluationResult(evaluation.id, { status: 'pending' });
    }
  };

  const saveGrade = (value: number) => {
    onDone?.();
    void setEvaluationResult(evaluation.id, { status: 'graded', grade: value })
      .then(() => {
        toast.success(`Nota guardada (${value.toFixed(1)}) ✓`, {
          label: 'Deshacer',
          onClick: restorePrevious,
        });
      })
      .catch(() => {
        toast.error('No se pudo guardar la nota.');
      });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseGrade(raw, config);
    if (!parsed.ok) return;
    saveGrade(parsed.value);
  };

  const handleQuickPick = (val: number) => {
    setRaw(val.toFixed(1));
    saveGrade(val);
  };

  const markExempt = () => {
    if (evaluation.status === 'graded' && evaluation.grade !== undefined && !confirmExempt) {
      setConfirmExempt(true);
      return;
    }
    onDone?.();
    void setEvaluationResult(evaluation.id, { status: 'exempt' }).then(() => {
      toast.success('Marcada como exenta', {
        label: 'Deshacer',
        onClick: restorePrevious,
      });
    });
  };

  const revertToPending = () => {
    onDone?.();
    void setEvaluationResult(evaluation.id, { status: 'pending' }).then(() => {
      toast.success('Devuelta a pendiente');
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {(subjectName || categoryName) && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
          {subjectName && (
            <span className="font-semibold text-[var(--color-text-primary)]">{subjectName}</span>
          )}
          {categoryName && <span>· {categoryName}</span>}
          <span>· Período {evaluation.period}</span>
        </div>
      )}

      <div>
        <label
          htmlFor={`grade-input-${evaluation.id}`}
          className="mb-1.5 block text-xs font-semibold text-[var(--color-text-secondary)]"
        >
          Nota ({config.scaleMin.toFixed(1)} – {config.scaleMax.toFixed(1)})
        </label>
        <Input
          id={`grade-input-${evaluation.id}`}
          type="text"
          inputMode="decimal"
          pattern="[0-9]+([.,][0-9]{1,2})?"
          autoComplete="off"
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setConfirmExempt(false);
          }}
          invalid={!!liveError}
          placeholder={`ej. ${config.notaMinima.toFixed(1)}`}
          className="h-14 text-center font-number text-2xl font-bold tracking-tight"
        />
      </div>

      <FormError message={liveError} />

      <div>
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          Toque rápido (llena y guarda)
        </span>
        <div className="grid grid-cols-5 gap-2">
          {shortcuts.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => handleQuickPick(val)}
              className="flex min-h-[44px] items-center justify-center rounded-[var(--radius-button)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] font-number text-sm font-bold text-[var(--color-text-primary)] transition-[border-color,background-color,transform] duration-150 hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] hover:text-[var(--color-brand-text)] active:scale-[0.95]"
            >
              {val.toFixed(1)}
            </button>
          ))}
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        block
        disabled={!liveValidation || !liveValidation.ok}
        className="min-h-[46px]"
      >
        <Check size={18} />
        Guardar nota
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-xs">
        {confirmExempt ? (
          <div className="flex w-full items-center justify-between gap-2 rounded-[var(--radius-control)] bg-[var(--color-warning-soft)] px-3 py-2 text-[var(--color-warning)]">
            <span>Tenía nota {evaluation.grade?.toFixed(1)}. ¿Marcar como exenta?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmExempt(false)}
                className="font-semibold underline"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={markExempt}
                className="rounded-md bg-[var(--color-warning)] px-2 py-0.5 font-bold text-black"
              >
                Confirmar
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={markExempt}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:underline"
            >
              <Ban size={13} />
              No presenté / no cuenta (exenta)
            </button>

            {evaluation.status !== 'pending' && (
              <button
                type="button"
                onClick={revertToPending}
                className="inline-flex items-center gap-1 font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:underline"
              >
                <RotateCcw size={12} />
                Dejar pendiente
              </button>
            )}
          </>
        )}
      </div>
    </form>
  );
}

/** Modal/hoja inferior que envuelve GradeInput para abrirlo desde cualquier lista. */
export function QuickGradeModal({
  evaluation,
  subjectName,
  categoryName,
  onClose,
}: {
  evaluation: Evaluation | null;
  subjectName?: string;
  categoryName?: string;
  onClose: () => void;
}) {
  if (!evaluation) return null;
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={evaluation.name}
      description="Escribe tu nota o elige un valor rápido."
      maxWidth="md:max-w-sm"
    >
      <GradeInput
        evaluation={evaluation}
        subjectName={subjectName}
        categoryName={categoryName}
        onDone={onClose}
      />
    </Modal>
  );
}
