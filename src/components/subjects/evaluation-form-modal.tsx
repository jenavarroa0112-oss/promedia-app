'use client';

import React, { useState } from 'react';
import { useAppStore } from '@/lib/stores/app-store';
import type { Category, Evaluation } from '@/lib/engine/types';
import { Modal, ModalActions } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Field, FormError, Input, Select } from '@/components/ui/field';
import { validateEvaluation } from '@/lib/validation';
import { dateInputToEpoch, epochToDateInput } from '@/lib/utils/date';
import { toast } from '@/components/ui/toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  subjectId: string;
  subjectName: string;
  categories: Category[];
  defaultPeriod: number;
  defaultCategoryId?: string;
  evaluation?: Evaluation | null;
}

export function EvaluationFormModal(props: Props) {
  if (!props.isOpen) return null;
  return <EvaluationForm {...props} />;
}

function EvaluationForm({
  isOpen,
  onClose,
  subjectId,
  subjectName,
  categories,
  defaultPeriod,
  defaultCategoryId,
  evaluation,
}: Props) {
  const config = useAppStore((s) => s.config);
  const createEvaluation = useAppStore((s) => s.createEvaluation);
  const updateEvaluation = useAppStore((s) => s.updateEvaluation);
  const isEdit = !!evaluation;

  const [name, setName] = useState(evaluation?.name ?? '');
  const [categoryId, setCategoryId] = useState(
    evaluation?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? ''
  );
  const [period, setPeriod] = useState(evaluation?.period ?? defaultPeriod);
  const [status, setStatus] = useState<'graded' | 'pending' | 'exempt'>(
    evaluation?.status ?? 'graded'
  );
  const [grade, setGrade] = useState(
    evaluation?.grade !== undefined ? String(evaluation.grade) : ''
  );
  const [weight, setWeight] = useState(
    evaluation?.weight !== undefined ? String(evaluation.weight) : ''
  );
  const [date, setDate] = useState(epochToDateInput(evaluation?.date));
  const [error, setError] = useState<string | null>(null);

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const useActivityWeights = !!selectedCategory?.useActivityWeights;
  const singleCategory = categories.length === 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const v = validateEvaluation(
      { name, categoryId, status, grade, weight, useActivityWeights },
      config
    );
    if (!v.ok) {
      setError(v.error);
      return;
    }

    const parsedDate = dateInputToEpoch(date);

    try {
      if (isEdit && evaluation) {
        await updateEvaluation({
          ...evaluation,
          categoryId: v.value.categoryId,
          period,
          name: v.value.name,
          status,
          grade: v.value.grade,
          weight: v.value.weight,
          date: parsedDate,
        });
        toast.success('Actividad actualizada');
      } else {
        await createEvaluation({
          subjectId,
          categoryId: v.value.categoryId,
          period,
          name: v.value.name,
          status,
          grade: v.value.grade,
          weight: v.value.weight,
          date: parsedDate,
        });
        toast.success('Actividad registrada');
      }
      onClose();
    } catch (err) {
      console.error(err);
      setError('No se pudo guardar la actividad.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Editar actividad' : 'Nueva actividad'}
      description={`Registra o actualiza una evaluación en ${subjectName}.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormError message={error} />

        <Field label="Nombre de la actividad *">
          {(id) => (
            <Input
              id={id}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ej. Parcial 1, Quiz módulo 3, Tareas…"
              maxLength={30}
            />
          )}
        </Field>

        <div className={singleCategory ? '' : 'grid grid-cols-2 gap-3'}>
          <Field label="Período">
            {(id) => (
              <Select
                id={id}
                value={period}
                onChange={(e) => setPeriod(Number(e.target.value))}
              >
                {Array.from({ length: config.periodosPorAno }, (_, i) => i + 1).map((p) => (
                  <option key={p} value={p}>
                    Período {p}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          {!singleCategory && (
            <Field label="Categoría *">
              {(id) => (
                <Select
                  id={id}
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.weight}%)
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
        </div>

        <fieldset>
          <legend className="mb-1.5 block text-xs font-semibold text-[var(--color-text-primary)]">
            Estado de la actividad
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'graded', label: 'Calificada' },
                { id: 'pending', label: 'Pendiente' },
                { id: 'exempt', label: 'Exenta' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                aria-pressed={status === st.id}
                onClick={() => setStatus(st.id)}
                className={`rounded-[var(--radius-control)] border py-2 text-xs font-semibold transition-colors ${
                  status === st.id
                    ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-brand-text)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </fieldset>

        {status === 'graded' && (
          <Field
            label={`Nota obtenida (escala ${config.scaleMin.toFixed(1)} – ${config.scaleMax.toFixed(1)}) *`}
          >
            {(id) => (
              <Input
                id={id}
                inputMode="decimal"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="ej. 4.5"
                className="font-number font-bold"
              />
            )}
          </Field>
        )}

        <div className={useActivityWeights ? 'grid grid-cols-2 gap-3' : ''}>
          {useActivityWeights && (
            <Field label="Peso (%) en la categoría *">
              {(id) => (
                <Input
                  id={id}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="ej. 40"
                />
              )}
            </Field>
          )}

          <Field label="Fecha (opcional)">
            {(id) => (
              <Input
                id={id}
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            )}
          </Field>
        </div>

        <ModalActions>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">
            {isEdit ? 'Guardar cambios' : 'Registrar actividad'}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
