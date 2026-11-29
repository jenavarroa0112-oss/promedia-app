'use client';

import React, { useState } from 'react';
import { Plus, Sliders, Trash2 } from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import type { Subject } from '@/lib/engine/types';
import { Modal, ModalActions } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Field, FormError, Input, Toggle } from '@/components/ui/field';
import { WeightBar } from '@/components/ui/weight-bar';
import {
  CATEGORY_PRESETS,
  type CategoryPresetId,
  DEFAULT_SUBJECT_COLOR,
  SUBJECT_COLORS,
} from '@/lib/constants/subject-colors';
import { validateCategorySet, validateSubject, type CategoryDraft } from '@/lib/validation';
import { toast } from '@/components/ui/toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Si viene, edita; si no, crea. */
  subject?: Subject | null;
}

const presetCategories = (id: CategoryPresetId) =>
  CATEGORY_PRESETS.find((p) => p.id === id)!.categories.map((c) => ({ ...c }));

/** Monta el formulario solo cuando está abierto: el estado se reinicia en cada apertura. */
export function SubjectFormModal(props: Props) {
  if (!props.isOpen) return null;
  return <SubjectForm {...props} />;
}

function SubjectForm({ isOpen, onClose, subject }: Props) {
  const config = useAppStore((s) => s.config);
  const createSubject = useAppStore((s) => s.createSubject);
  const updateSubject = useAppStore((s) => s.updateSubject);
  const isEdit = !!subject;

  const [name, setName] = useState(subject?.name ?? '');
  const [intensity, setIntensity] = useState(String(subject?.intensity ?? 1));
  const [color, setColor] = useState(subject?.color ?? DEFAULT_SUBJECT_COLOR);
  const [notaMinima, setNotaMinima] = useState(subject?.notaMinima?.toString() ?? '');
  const [preset, setPreset] = useState<CategoryPresetId>('saber-hacer-ser');
  const [cats, setCats] = useState<CategoryDraft[]>(presetCategories('saber-hacer-ser'));
  const [activityWeights, setActivityWeights] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const choosePreset = (id: CategoryPresetId) => {
    setPreset(id);
    setCats(presetCategories(id));
  };

  const updateCat = (i: number, patch: Partial<CategoryDraft>) =>
    setCats((prev) => prev.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const v = validateSubject({ name, intensity, notaMinima }, config);
    if (!v.ok) return setError(v.error);

    setSaving(true);
    try {
      if (isEdit && subject) {
        await updateSubject({ ...subject, ...v.value, color, notaMinima: v.value.notaMinima });
        toast.success('Materia actualizada');
      } else {
        const set = validateCategorySet(cats);
        if (!set.ok) {
          setSaving(false);
          return setError(set.error);
        }
        const categories =
          preset === 'none'
            ? [{ name: 'Notas', weight: 100, useActivityWeights: activityWeights }]
            : set.value;
        await createSubject({ ...v.value, color }, categories);
        toast.success(`${v.value.name} creada`);
      }
      onClose();
    } catch (err) {
      console.error(err);
      setError('No se pudo guardar la materia. Intenta de nuevo.');
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Editar materia' : 'Nueva materia'}
      description={isEdit ? 'Modifica los datos generales de esta materia.' : 'Registra una asignatura de tu año escolar.'}
      maxWidth="md:max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormError message={error} />

        <Field label="Nombre de la materia *">
          {(id) => (
            <Input
              id={id}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ej. Matemáticas, Inglés, Química…"
              maxLength={40}
            />
          )}
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Intensidad horaria (h/semana)">
            {(id) => (
              <Input
                id={id}
                type="number"
                inputMode="numeric"
                min={1}
                max={40}
                value={intensity}
                onChange={(e) => setIntensity(e.target.value)}
              />
            )}
          </Field>
          <Field
            label="Nota mínima (opcional)"
            hint="Solo si tu colegio exige un mínimo distinto en esta área (ej. 3.5 en Inglés)."
          >
            {(id) => (
              <Input
                id={id}
                inputMode="decimal"
                value={notaMinima}
                onChange={(e) => setNotaMinima(e.target.value)}
                placeholder={`Usa la global (${config.notaMinima.toFixed(1)})`}
              />
            )}
          </Field>
        </div>

        <fieldset>
          <legend className="mb-2 block text-xs font-semibold text-[var(--color-text-primary)]">
            Color de identificación
          </legend>
          <div className="flex flex-wrap gap-2">
            {SUBJECT_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setColor(c.hex)}
                aria-label={c.name}
                aria-pressed={color === c.hex}
                title={c.name}
                className={`h-7 w-7 rounded-full transition-transform duration-150 ${
                  color === c.hex
                    ? 'scale-110 ring-2 ring-[var(--color-focus)] ring-offset-2 ring-offset-[var(--color-surface)]'
                    : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </fieldset>

        {!isEdit && (
          <div className="space-y-3 border-t border-[var(--color-border)] pt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-primary)]">
              <Sliders size={14} className="text-[var(--color-brand)]" />
              Estructura de evaluación
            </div>
            <p className="text-[11px] text-[var(--color-text-secondary)]">
              Los porcentajes son propios de esta materia: cambiarlos aquí no afecta a otras.
            </p>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CATEGORY_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={preset === p.id}
                  onClick={() => choosePreset(p.id)}
                  className={`flex flex-col items-center rounded-[var(--radius-control)] border p-2 text-center transition-colors ${
                    preset === p.id
                      ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-brand-text)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
                  }`}
                >
                  <span className="text-xs font-semibold">{p.label}</span>
                  <span className="text-[10px] opacity-80">{p.hint}</span>
                </button>
              ))}
            </div>

            {preset === 'none' ? (
              <Toggle
                checked={activityWeights}
                onChange={setActivityWeights}
                label="Mis notas tienen porcentaje"
                description="Actívalo si cada actividad vale distinto (ej. Parcial 40%, Quices 30%, Tareas 30%). Si no, todas pesan igual."
              />
            ) : (
              <div className="space-y-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
                <WeightBar segments={cats.map((c, i) => ({ id: String(i), name: c.name, weight: c.weight }))} label="Apartados" />
                {cats.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      aria-label={`Nombre del apartado ${i + 1}`}
                      value={c.name}
                      maxLength={20}
                      onChange={(e) => updateCat(i, { name: e.target.value })}
                      className="h-9 flex-1 bg-[var(--color-surface)] text-xs"
                    />
                    <Input
                      aria-label={`Porcentaje de ${c.name}`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100}
                      value={c.weight}
                      onChange={(e) => updateCat(i, { weight: Number(e.target.value) || 0 })}
                      className="h-9 w-16 bg-[var(--color-surface)] text-center text-xs"
                    />
                    <span className="text-xs text-[var(--color-text-muted)]">%</span>
                    {cats.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Quitar ${c.name}`}
                        onClick={() => setCats((prev) => prev.filter((_, idx) => idx !== i))}
                        className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-danger)]"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setCats((prev) => [...prev, { name: `Apartado ${prev.length + 1}`, weight: 0 }])}
                  className="flex items-center gap-1 text-xs font-semibold text-[var(--color-brand)] hover:underline"
                >
                  <Plus size={13} /> Añadir apartado
                </button>
              </div>
            )}
          </div>
        )}

        <ModalActions>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={saving}>
            {isEdit ? 'Guardar cambios' : 'Crear materia'}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
