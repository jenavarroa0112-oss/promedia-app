'use client';

import React, { useState } from 'react';
import { Divide, Edit3, Plus, Trash2 } from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import type { Category, Evaluation, Subject } from '@/lib/engine/types';
import { Card } from '@/components/ui/card';
import { Button, IconButton } from '@/components/ui/button';
import { Field, FormError, Input, Select, Toggle } from '@/components/ui/field';
import { Modal, ModalActions } from '@/components/ui/modal';
import { WeightBar } from '@/components/ui/weight-bar';
import { distributeEqually, parseWeight, validateCategoryName, weightSum } from '@/lib/validation';
import { toast } from '@/components/ui/toast';

interface Props {
  subject: Subject;
  categories: Category[];
  evaluations: Evaluation[];
}

export function CategoryManager({ subject, categories, evaluations }: Props) {
  const createCategory = useAppStore((s) => s.createCategory);
  const updateCategory = useAppStore((s) => s.updateCategory);
  const setCategoryWeights = useAppStore((s) => s.setCategoryWeights);
  const deleteCategory = useAppStore((s) => s.deleteCategory);

  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [migrateTo, setMigrateTo] = useState<string>('');

  const sum = weightSum(categories.map((c) => c.weight));

  const handleEqually = async () => {
    const shares = distributeEqually(categories.length);
    await setCategoryWeights(categories.map((c, i) => ({ id: c.id, weight: shares[i] })));
    toast.success('Pesos repartidos equitativamente');
  };

  const handleInlineWeight = async (cat: Category, raw: string) => {
    const num = Math.max(0, Math.min(100, Number(raw) || 0));
    await updateCategory({ ...cat, weight: num });
  };

  const openDelete = (cat: Category) => {
    const fallback = categories.find((c) => c.id !== cat.id);
    setMigrateTo(fallback?.id ?? '');
    setDeleting(cat);
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-sans text-base font-bold text-[var(--color-text-primary)]">
            Categorías de {subject.name}
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Estos porcentajes son propios de {subject.name}; ninguna otra materia cambia al editarlos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.length > 1 && (
            <Button variant="secondary" size="sm" onClick={handleEqually}>
              <Divide size={13} />
              Repartir equitativamente
            </Button>
          )}
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={14} />
            Añadir categoría
          </Button>
        </div>
      </div>

      <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
        <WeightBar
          segments={categories.map((c) => ({ id: c.id, name: c.name, weight: c.weight }))}
          label="Suma de categorías"
        />
      </div>

      <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-control)] border border-[var(--color-border)]">
        {categories.map((c) => {
          const count = evaluations.filter((e) => e.categoryId === c.id).length;
          return (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 bg-[var(--color-surface)] p-3.5"
            >
              <div className="min-w-[160px] flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-sans text-sm font-bold text-[var(--color-text-primary)]">
                    {c.name}
                  </span>
                  <span className="rounded-md bg-[var(--color-surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
                    {c.useActivityWeights ? 'Actividades con %' : 'Promedio simple'}
                  </span>
                </div>
                <span className="text-xs text-[var(--color-text-muted)]">
                  {count} {count === 1 ? 'actividad vinculada' : 'actividades vinculadas'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
                  <span className="sr-only">Peso de {c.name}</span>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    value={c.weight}
                    onChange={(e) => handleInlineWeight(c, e.target.value)}
                    aria-label={`Peso de ${c.name}`}
                    className="h-8 w-16 px-2 text-center font-number text-xs font-bold"
                  />
                  <span>%</span>
                </label>

                <IconButton label={`Editar ${c.name}`} onClick={() => setEditing(c)}>
                  <Edit3 size={15} />
                </IconButton>

                {categories.length > 1 && (
                  <IconButton
                    label={`Eliminar ${c.name}`}
                    tone="danger"
                    onClick={() => openDelete(c)}
                  >
                    <Trash2 size={15} />
                  </IconButton>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {(creating || editing) && (
        <CategoryDialog
          subjectId={subject.id}
          subjectName={subject.name}
          category={editing}
          defaultWeight={Math.max(0, sum.missing)}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onCreate={createCategory}
          onUpdate={updateCategory}
        />
      )}

      {deleting && (
        <Modal
          isOpen
          onClose={() => setDeleting(null)}
          title={`¿Eliminar categoría ${deleting.name}?`}
          maxWidth="md:max-w-sm"
        >
          <div className="space-y-3 text-sm text-[var(--color-text-secondary)]">
            <p>
              Las actividades registradas en <strong>{deleting.name}</strong> se moverán a la
              categoría que elijas para que no pierdas ninguna nota.
            </p>
            <Field label="Mover actividades a">
              {(id) => (
                <Select
                  id={id}
                  value={migrateTo}
                  onChange={(e) => setMigrateTo(e.target.value)}
                >
                  {categories
                    .filter((c) => c.id !== deleting.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.weight}%)
                      </option>
                    ))}
                </Select>
              )}
            </Field>
          </div>
          <ModalActions>
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                await deleteCategory(deleting.id, migrateTo || undefined);
                toast.success(`Categoría ${deleting.name} eliminada`);
                setDeleting(null);
              }}
            >
              Eliminar y mover notas
            </Button>
          </ModalActions>
        </Modal>
      )}
    </Card>
  );
}

function CategoryDialog({
  subjectId,
  subjectName,
  category,
  defaultWeight,
  onClose,
  onCreate,
  onUpdate,
}: {
  subjectId: string;
  subjectName: string;
  category: Category | null;
  defaultWeight: number;
  onClose: () => void;
  onCreate: (data: Omit<Category, 'id' | 'createdAt'>) => Promise<Category>;
  onUpdate: (category: Category) => Promise<void>;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [weight, setWeight] = useState(String(category?.weight ?? defaultWeight));
  const [useActivityWeights, setUseActivityWeights] = useState(
    category?.useActivityWeights ?? false
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const n = validateCategoryName(name);
    if (!n.ok) return setError(n.error);
    const w = parseWeight(weight, 'El porcentaje');
    if (!w.ok) return setError(w.error);

    if (category) {
      await onUpdate({ ...category, name: n.value, weight: w.value, useActivityWeights });
      toast.success('Categoría actualizada');
    } else {
      await onCreate({ subjectId, name: n.value, weight: w.value, useActivityWeights });
      toast.success('Categoría creada');
    }
    onClose();
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={category ? 'Editar categoría' : 'Nueva categoría'}
      description={`Define el apartado de calificación en ${subjectName}.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormError message={error} />

        <Field label="Nombre de la categoría * (máx. 20)">
          {(id) => (
            <Input
              id={id}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ej. Saber, Hacer, Ser, Laboratorios…"
              maxLength={20}
            />
          )}
        </Field>

        <Field label="Porcentaje dentro de la materia (%) *">
          {(id) => (
            <Input
              id={id}
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-28 font-number font-bold"
            />
          )}
        </Field>

        <Toggle
          checked={useActivityWeights}
          onChange={setUseActivityWeights}
          label="Ponderar actividades con porcentaje"
          description="Actívalo si dentro de esta categoría cada actividad tiene su propio peso (ej. Parcial 40%, Quices 30%, Tareas 30%). Si está desactivado, se promedian igual."
        />

        <ModalActions>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">{category ? 'Guardar cambios' : 'Añadir categoría'}</Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
