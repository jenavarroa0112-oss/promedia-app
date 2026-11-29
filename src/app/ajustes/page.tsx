'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  AlertTriangle,
  Bug,
  Crown,
  Divide,
  Download,
  Flame,
  Lock,
  Palette,
  Scale,
  ShieldAlert,
  Sliders,
  Trash2,
  Upload,
  User,
  Wrench,
} from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import type { AppConfig, Category, Evaluation, Subject } from '@/lib/engine/types';
import { addLocalDays, toLocalMidnight } from '@/lib/utils/streak';
import { Card } from '@/components/ui/card';
import { Button, buttonClasses } from '@/components/ui/button';
import { Field, FormError, Input, Select, Toggle } from '@/components/ui/field';
import { Modal, ModalActions } from '@/components/ui/modal';
import { WeightBar } from '@/components/ui/weight-bar';
import { ThemeSelector } from '@/components/theme-selector';
import { distributeEqually, normalizeDecimal } from '@/lib/validation';
import { toast } from '@/components/ui/toast';

interface BackupPayload {
  version: number;
  exportedAt: string;
  config?: AppConfig;
  subjects: Subject[];
  categories: Category[];
  evaluations: Evaluation[];
}

export default function AjustesPage() {
  const config = useAppStore((s) => s.config);
  const subjects = useAppStore((s) => s.subjects);
  const categories = useAppStore((s) => s.categories);
  const evaluations = useAppStore((s) => s.evaluations);
  const saveConfig = useAppStore((s) => s.saveConfig);
  const importBackup = useAppStore((s) => s.importBackup);
  const resetAll = useAppStore((s) => s.resetAll);
  const proState = useAppStore((s) => s.proState);
  const setPro = useAppStore((s) => s.setPro);
  const saveOnboardingProfile = useAppStore((s) => s.saveOnboardingProfile);
  const isPro = proState.isPro;

  // Developer unlock (5 toques rápidos en el logo de Ajustes)
  const [devUnlocked, setDevUnlocked] = useState(false);
  const tapTimestampsRef = useRef<number[]>([]);

  const handleLogoTap = () => {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 2000);
    recent.push(now);
    tapTimestampsRef.current = recent;
    if (recent.length >= 5 && !devUnlocked) {
      setDevUnlocked(true);
      toast.info('Modo desarrollador desbloqueado 🛠️');
    }
  };

  const [scaleError, setScaleError] = useState<string | null>(null);
  const [confirmThreePeriods, setConfirmThreePeriods] = useState(false);

  // Import state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<BackupPayload | null>(null);
  const [importNote, setImportNote] = useState<string | null>(null);

  // Reset state
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  const patchConfig = async (patch: Partial<AppConfig>) => {
    const next: AppConfig = { ...config, ...patch, id: 'app-config' };
    await saveConfig(next);
  };

  // Verificar si alguna nota existente queda fuera de la escala actual
  const outOfRangeCount = evaluations.filter(
    (e) =>
      e.status === 'graded' &&
      typeof e.grade === 'number' &&
      (e.grade < config.scaleMin || e.grade > config.scaleMax)
  ).length;

  const evalsInP4 = evaluations.filter((e) => e.period === 4).length;

  const handlePeriodCountChange = async (target: 3 | 4) => {
    if (target === config.periodosPorAno) return;
    if (target === 3 && evalsInP4 > 0) {
      setConfirmThreePeriods(true);
      return;
    }
    await applyPeriodCount(target);
  };

  const applyPeriodCount = async (target: 3 | 4) => {
    const weights = target === 3 ? [30, 40, 30] : distributeEqually(target);
    await patchConfig({ periodosPorAno: target, periodWeights: weights });
    setConfirmThreePeriods(false);
    toast.success(`Año configurado a ${target} períodos`);
  };

  const handleScaleChange = async (
    field: 'scaleMin' | 'scaleMax' | 'notaMinima',
    raw: string
  ) => {
    setScaleError(null);
    const val = Number(normalizeDecimal(raw));
    if (Number.isNaN(val)) {
      setScaleError('Ingresa un valor numérico válido.');
      return;
    }

    const nextMin = field === 'scaleMin' ? val : config.scaleMin;
    const nextMax = field === 'scaleMax' ? val : config.scaleMax;
    const nextPass = field === 'notaMinima' ? val : config.notaMinima;

    if (nextMin < 0 || nextMax <= nextMin) {
      setScaleError('El máximo de la escala debe ser mayor que el mínimo.');
      return;
    }
    if (nextPass <= nextMin || nextPass > nextMax) {
      setScaleError(
        `La nota mínima debe ser mayor que ${nextMin.toFixed(1)} y menor o igual a ${nextMax.toFixed(1)}.`
      );
      return;
    }

    await patchConfig({ [field]: val });
  };

  const handlePeriodWeightChange = async (idx: number, raw: string) => {
    const num = Math.max(0, Math.min(100, Number(raw) || 0));
    const current =
      config.periodWeights.length === config.periodosPorAno
        ? [...config.periodWeights]
        : distributeEqually(config.periodosPorAno);
    current[idx] = num;
    await patchConfig({ periodWeights: current });
  };

  const handleEquallyPeriods = async () => {
    await patchConfig({ periodWeights: distributeEqually(config.periodosPorAno) });
    toast.success('Pesos de períodos repartidos equitativamente');
  };

  // Export JSON
  const handleExport = () => {
    const dateStr = new Date().toISOString().slice(0, 10);
    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      config,
      subjects,
      categories,
      evaluations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `promedia-backup-${config.schoolYear}-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Copia de seguridad descargada');
  };

  // Import JSON
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('El archivo es demasiado grande (máximo 5 MB).');
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<BackupPayload>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !Array.isArray(parsed.subjects) ||
        !Array.isArray(parsed.categories) ||
        !Array.isArray(parsed.evaluations)
      ) {
        toast.error('Archivo inválido: faltan materias, categorías o evaluaciones.');
        return;
      }

      const validSubjects = parsed.subjects.every(
        (s) =>
          s &&
          typeof s.id === 'string' &&
          typeof s.name === 'string' &&
          s.name.trim().length > 0 &&
          typeof s.intensity === 'number' &&
          Number.isFinite(s.intensity)
      );
      const validCategories = parsed.categories.every(
        (c) =>
          c &&
          typeof c.id === 'string' &&
          typeof c.subjectId === 'string' &&
          typeof c.name === 'string' &&
          typeof c.weight === 'number' &&
          Number.isFinite(c.weight)
      );
      const validEvaluations = parsed.evaluations.every(
        (ev) =>
          ev &&
          typeof ev.id === 'string' &&
          typeof ev.subjectId === 'string' &&
          typeof ev.categoryId === 'string' &&
          typeof ev.period === 'number' &&
          typeof ev.name === 'string' &&
          (ev.status === 'pending' || ev.status === 'graded' || ev.status === 'exempt')
      );

      if (!validSubjects || !validCategories || !validEvaluations) {
        toast.error(
          'El archivo JSON tiene registros corruptos o incompletos y no puede importarse.'
        );
        return;
      }

      let note: string | null = null;
      let importedConfig = parsed.config ? { ...config, ...parsed.config } : { ...config };
      const pCount = importedConfig.periodosPorAno || 4;
      if (
        !Array.isArray(importedConfig.periodWeights) ||
        importedConfig.periodWeights.length !== pCount
      ) {
        importedConfig = {
          ...importedConfig,
          periodWeights: distributeEqually(pCount),
        };
        note = `Los pesos de período fueron normalizados automáticamente para ${pCount} períodos.`;
      } else {
        const sum = importedConfig.periodWeights.reduce((a, b) => a + b, 0);
        if (Math.abs(sum - 100) > 0.01 && sum > 0) {
          importedConfig = {
            ...importedConfig,
            periodWeights: importedConfig.periodWeights.map((w) =>
              Math.round((w / sum) * 100)
            ),
          };
          note = 'Los pesos de período se renormalizaron proporcionalmente para sumar 100%.';
        }
      }

      setImportNote(note);
      setPendingImport({
        version: 1,
        exportedAt: parsed.exportedAt ?? new Date().toISOString(),
        config: importedConfig,
        subjects: parsed.subjects,
        categories: parsed.categories,
        evaluations: parsed.evaluations,
      });
    } catch {
      toast.error('No se pudo leer el archivo JSON.');
    }
  };

  const periodWeights =
    config.periodWeights.length === config.periodosPorAno
      ? config.periodWeights
      : distributeEqually(config.periodosPorAno);

  const lossThreshold =
    config.reglaConteo === 'desde'
      ? config.maxMateriasPerdidas
      : config.maxMateriasPerdidas + 1;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLogoTap}
              title="Logo Promedia"
              className="flex h-8 w-8 items-center justify-center rounded-lg overflow-hidden select-none active:scale-95 transition-transform shadow-xs"
            >
              <Image
                src="/icons/icon-192.png"
                alt="Logo Promedia"
                width={32}
                height={32}
                className="h-8 w-8 rounded-lg"
              />
            </button>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brand)]">
              Personalización y Reglas del PEI
            </span>
            {isPro && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-status-yellow-bg)] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-status-yellow-text)] border border-[var(--color-status-yellow-border)]">
                <Crown size={12} strokeWidth={2.5} />
                PRO
              </span>
            )}
          </div>
          <h1 className="mt-1 font-serif-heading text-3xl font-bold tracking-tight text-[var(--color-text-primary)] md:text-4xl">
            Ajustes del Año Escolar
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Adapta Promedia a las normas del manual de convivencia de tu colegio y respalda tus
            datos.
          </p>
        </div>

        <Link
          href="/pro"
          className={buttonClasses({
            variant: isPro ? 'secondary' : 'primary',
            size: 'sm',
          })}
        >
          <Crown size={14} />
          <span>{isPro ? 'Ver mi Pro ✓' : 'Quitar anuncios · $2.99'}</span>
        </Link>
      </div>

      {devUnlocked && (
        <Card className="border-dashed border-[var(--color-warning)] bg-[var(--color-warning-soft)]/30 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--color-warning)]">
              <Wrench size={15} />
              <span>Developer Tools</span>
            </div>
            <span className="text-[11px] text-[var(--color-text-muted)]">
              Estado actual: {isPro ? 'PRO (simulado)' : 'FREE'}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--color-text-secondary)]">
              Reinicia el estado de compra Pro para volver a probar el flujo freemium y los banners sin borrar tus materias.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await setPro({
                  id: 'pro-state',
                  isPro: false,
                  unlockedVia: null,
                  unlockedAt: undefined,
                });
                toast.info('Developer: estado Pro restablecido a Free');
              }}
            >
              Developer: reset Pro state
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                const prev = config.streakLog ?? [];
                const today = toLocalMidnight(Date.now());
                const earliest =
                  prev.length > 0 ? Math.min(...prev) : addLocalDays(today, 1);
                const nextDay = addLocalDays(earliest, -1);
                const nextLog = Array.from(new Set([...prev, today, nextDay])).sort(
                  (a, b) => a - b
                );
                await patchConfig({ streakLog: nextLog });
                toast.info(`Developer: racha simulada (${nextLog.length} días) 🔥`);
              }}
            >
              <Flame size={14} />
              <span>Simular +1 día racha</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await saveOnboardingProfile({
                  id: 'onboarding-profile',
                  completed: false,
                  goal: null,
                  primaryWidget: 'default',
                });
                toast.info('Developer: Onboarding reactivado (borra materias o ve a Inicio)');
              }}
            >
              Reabrir Onboarding
            </Button>
          </div>
        </Card>
      )}

      {/* 1. PERFIL */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
          <User size={17} className="text-[var(--color-brand)]" />
          <h2>1. Perfil del estudiante</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Tu nombre (opcional, máx. 30)"
            hint="Se muestra en el saludo de inicio."
          >
            {(id) => (
              <Input
                id={id}
                maxLength={30}
                value={config.studentName ?? ''}
                onChange={(e) => patchConfig({ studentName: e.target.value.slice(0, 30) })}
                placeholder="ej. Juan Esteban"
              />
            )}
          </Field>

          <Field label="Año escolar">
            {(id) => (
              <Select
                id={id}
                value={config.schoolYear}
                onChange={(e) => patchConfig({ schoolYear: Number(e.target.value) })}
              >
                {[2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
                  <option key={yr} value={yr}>
                    Año escolar {yr}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
      </Card>

      {/* 2. CALIFICACIONES Y ESCALA */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
          <Scale size={17} className="text-[var(--color-brand)]" />
          <h2>2. Escala de calificaciones y períodos</h2>
        </div>

        <FormError message={scaleError} />

        {outOfRangeCount > 0 && (
          <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-[var(--color-warning)]/40 bg-[var(--color-warning-soft)] p-3 text-xs text-[var(--color-warning)]">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
            <span>
              Tienes {outOfRangeCount}{' '}
              {outOfRangeCount === 1 ? 'nota registrada' : 'notas registradas'} fuera del
              rango actual ({config.scaleMin.toFixed(1)} – {config.scaleMax.toFixed(1)}). No se
              han borrado, pero te recomendamos revisarlas.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Nota mínima de la escala">
            {(id) => (
              <Input
                id={id}
                type="number"
                step="0.1"
                defaultValue={config.scaleMin}
                onBlur={(e) => handleScaleChange('scaleMin', e.target.value)}
                className="font-number font-bold"
              />
            )}
          </Field>

          <Field label="Nota máxima de la escala">
            {(id) => (
              <Input
                id={id}
                type="number"
                step="0.1"
                defaultValue={config.scaleMax}
                onBlur={(e) => handleScaleChange('scaleMax', e.target.value)}
                className="font-number font-bold"
              />
            )}
          </Field>

          <Field
            label="Nota mínima aprobatoria GLOBAL"
            hint="La mayoría de colegios usa 3.0. Cada materia puede definir su propio mínimo si exige más (ej. 3.5 en Inglés)."
          >
            {(id) => (
              <Input
                id={id}
                type="number"
                step="0.1"
                defaultValue={config.notaMinima}
                onBlur={(e) => handleScaleChange('notaMinima', e.target.value)}
                className="font-number font-bold"
              />
            )}
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-[var(--color-border)] pt-4 sm:grid-cols-2">
          <div>
            <span className="mb-2 block text-xs font-semibold text-[var(--color-text-primary)]">
              Número de períodos en el año
            </span>
            <div className="inline-flex gap-2">
              {([3, 4] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={config.periodosPorAno === n}
                  onClick={() => handlePeriodCountChange(n)}
                  className={`rounded-[var(--radius-button)] border px-4 py-2 text-xs font-bold transition-colors ${
                    config.periodosPorAno === n
                      ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-brand-text)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]'
                  }`}
                >
                  {n} períodos
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-[var(--color-text-primary)]">
              Período actual en curso
            </span>
            <div className="inline-flex flex-wrap gap-2">
              {Array.from({ length: config.periodosPorAno }, (_, i) => i + 1).map((p) => {
                const active = (config.currentPeriod ?? 1) === p;
                return (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      patchConfig({ currentPeriod: p });
                      toast.success(`Período actual actualizado a Período ${p}`);
                    }}
                    className={`rounded-[var(--radius-button)] border px-3.5 py-2 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand-solid)] text-[var(--color-on-brand)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    P{p}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* 3. REGLAS DEL AÑO */}
      <Card className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
            <Sliders size={17} className="text-[var(--color-brand)]" />
            <h2>3. Reglas de aprobación del año y pesos de períodos</h2>
          </div>

          <Button variant="secondary" size="sm" onClick={handleEquallyPeriods}>
            <Divide size={13} />
            Repartir equitativamente
          </Button>
        </div>

        <p className="text-xs text-[var(--color-text-secondary)]">
          Algunos colegios ponderan los períodos de forma distinta (ej. 20% / 25% / 25% / 30%).
          Revisa el manual de convivencia.
        </p>

        <div className="space-y-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3.5">
          <WeightBar
            segments={periodWeights.map((w, i) => ({
              id: `p-${i + 1}`,
              name: `Período ${i + 1}`,
              weight: w,
            }))}
            label="Suma de pesos de períodos"
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {periodWeights.map((w, idx) => (
              <Field key={idx} label={`Período ${idx + 1} (%)`}>
                {(id) => (
                  <Input
                    id={id}
                    type="number"
                    min={0}
                    max={100}
                    value={w}
                    onChange={(e) => handlePeriodWeightChange(idx, e.target.value)}
                    className="bg-[var(--color-surface)] text-center font-number font-bold"
                  />
                )}
              </Field>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Límite de materias perdidas (0 – 10)">
            {(id) => (
              <Input
                id={id}
                type="number"
                min={0}
                max={10}
                value={config.maxMateriasPerdidas}
                onChange={(e) =>
                  patchConfig({
                    maxMateriasPerdidas: Math.max(
                      0,
                      Math.min(10, parseInt(e.target.value, 10) || 0)
                    ),
                  })
                }
                className="font-number font-bold"
              />
            )}
          </Field>

          <Field label="Pierde el año si reprueba">
            {(id) => (
              <Select
                id={id}
                value={config.reglaConteo}
                onChange={(e) =>
                  patchConfig({ reglaConteo: e.target.value as 'masDe' | 'desde' })
                }
              >
                <option value="masDe">
                  Más de {config.maxMateriasPerdidas} materias ({lossThreshold} o más)
                </option>
                <option value="desde">
                  {config.maxMateriasPerdidas} o más materias
                </option>
              </Select>
            )}
          </Field>

          <Field label="Promedio mínimo anual exigido">
            {(id) => (
              <Input
                id={id}
                type="number"
                step="0.1"
                min={config.scaleMin}
                max={config.scaleMax}
                value={config.minPromedioAnual}
                onChange={(e) =>
                  patchConfig({
                    minPromedioAnual: Number(normalizeDecimal(e.target.value)) || 0,
                  })
                }
                className="font-number font-bold"
              />
            )}
          </Field>

          <Field label="Nota mínima en habilitación">
            {(id) => (
              <Input
                id={id}
                type="number"
                step="0.1"
                min={config.scaleMin}
                max={config.scaleMax}
                value={config.notaHabilitacion}
                onChange={(e) =>
                  patchConfig({
                    notaHabilitacion: Number(normalizeDecimal(e.target.value)) || 0,
                  })
                }
                className="font-number font-bold"
              />
            )}
          </Field>
        </div>

        <Toggle
          checked={config.habilitacionesActivas}
          onChange={(v) => patchConfig({ habilitacionesActivas: v })}
          label="Mi colegio ofrece habilitaciones"
          description="Si está activo, al superar el límite de materias la proyección mostrará HABILITABLE en lugar de PIERDE EL AÑO."
        />

        {/* Vista previa en vivo */}
        <div className="rounded-[var(--radius-control)] border border-[var(--color-brand)]/40 bg-[var(--color-brand-soft)] p-3 text-xs text-[var(--color-brand-text)]">
          <strong>Con tu configuración actual:</strong> entras en{' '}
          {config.habilitacionesActivas ? 'habilitación' : 'pérdida del año'} si repruebas{' '}
          <strong>{lossThreshold} o más materias</strong> (de {subjects.length} registradas) o
          si tu promedio anual queda bajo{' '}
          <strong>{config.minPromedioAnual.toFixed(1)}</strong>.
        </div>
      </Card>

      {/* 4. APARIENCIA */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
          <Palette size={17} className="text-[var(--color-brand)]" />
          <h2>4. Apariencia visual</h2>
        </div>
        <ThemeSelector />
      </Card>

      {/* 5. DATOS (EXPORT / IMPORT / RESET) */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
          <ShieldAlert size={17} className="text-[var(--color-brand)]" />
          <h2>5. Tus datos locales y copias de seguridad</h2>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Tus notas viven únicamente en este dispositivo. Descarga una copia JSON para
          guardarlas o llevarlas a otro navegador, incluidos los pesos de categorías propios de
          cada materia.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" size="sm" onClick={handleExport}>
            <Download size={14} />
            Exportar backup (.json)
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={14} />
            Importar backup
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              setResetConfirmText('');
              setIsResetOpen(true);
            }}
          >
            <Trash2 size={14} />
            Borrar todos los datos
          </Button>
        </div>
      </Card>

      {/* 6. PRIVACIDAD, SOPORTE BETA Y VERSIÓN (Sesiones 12 y 13) */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
            <Lock size={17} className="text-[var(--color-brand)]" />
            <h2>6. Privacidad y soporte de la Beta</h2>
          </div>
          <span className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-text-muted)]">
            Versión 0.1.0-beta
          </span>
        </div>

        <Toggle
          checked={config.analyticsEnabled !== false}
          onChange={(enabled) => {
            patchConfig({ analyticsEnabled: enabled });
            toast.info(
              enabled
                ? 'Medición anónima activada'
                : 'Medición anónima desactivada'
            );
          }}
          label="Ayuda a mejorar Promedia (anónimo)"
          description="Envía únicamente conteos de uso anónimos para mejorar la app. Tus notas y nombres jamás salen de tu dispositivo."
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3">
          <Link
            href="/privacidad"
            className="text-xs font-semibold text-[var(--color-brand)] underline hover:opacity-90"
          >
            Leer Política de Privacidad completa →
          </Link>

          <a
            href={`mailto:soporte.promedia@gmail.com?subject=${encodeURIComponent(
              'Reporte Beta Promedia v0.1.0-beta'
            )}&body=${encodeURIComponent(
              `Versión: 0.1.0-beta\nAño escolar: ${config.schoolYear} (${config.periodosPorAno} períodos)\nMaterias registradas: ${subjects.length}\n\n¿Qué pasó?:\n\n¿Qué esperabas que pasara?:\n`
            )}`}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            <Bug size={14} />
            <span>Reportar un problema</span>
          </a>
        </div>
      </Card>

      {/* Confirmación de cambio 4 → 3 períodos */}
      <Modal
        isOpen={confirmThreePeriods}
        onClose={() => setConfirmThreePeriods(false)}
        title="¿Cambiar de 4 a 3 períodos?"
        maxWidth="md:max-w-sm"
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          Tienes <strong>{evalsInP4}</strong>{' '}
          {evalsInP4 === 1 ? 'evaluación registrada' : 'evaluaciones registradas'} en el
          Período 4. Al pasar a 3 períodos no se tendrán en cuenta en los cálculos, pero se
          conservarán archivadas por si vuelves a activar 4 períodos.
        </p>
        <ModalActions>
          <Button variant="secondary" onClick={() => setConfirmThreePeriods(false)}>
            Cancelar
          </Button>
          <Button onClick={() => applyPeriodCount(3)}>Confirmar 3 períodos</Button>
        </ModalActions>
      </Modal>

      {/* Confirmación de importación de backup */}
      {pendingImport && (
        <Modal
          isOpen
          onClose={() => setPendingImport(null)}
          title="Confirmar restauración de copia"
          maxWidth="md:max-w-sm"
        >
          <div className="space-y-3 text-sm text-[var(--color-text-secondary)]">
            <p>
              ¿Importar <strong>{pendingImport.subjects.length}</strong> materias,{' '}
              <strong>{pendingImport.categories.length}</strong> categorías y{' '}
              <strong>{pendingImport.evaluations.length}</strong> evaluaciones? Esto
              reemplazará tus datos actuales.
            </p>
            {importNote && (
              <div className="rounded-lg bg-[var(--color-warning-soft)] p-2.5 text-xs text-[var(--color-warning)]">
                {importNote}
              </div>
            )}
          </div>
          <ModalActions>
            <Button variant="secondary" onClick={() => setPendingImport(null)}>
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                await importBackup(pendingImport);
                setPendingImport(null);
                toast.success('Copia de seguridad restaurada');
              }}
            >
              Restaurar datos
            </Button>
          </ModalActions>
        </Modal>
      )}

      {/* Doble confirmación para borrar todo */}
      <Modal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        title="Borrar todos los datos"
        maxWidth="md:max-w-sm"
      >
        <div className="space-y-3 text-sm text-[var(--color-text-secondary)]">
          <p>
            Esta acción eliminará todas tus materias, categorías y evaluaciones de este
            dispositivo. Para confirmar, escribe <strong>Promedia</strong> abajo:
          </p>
          <Input
            value={resetConfirmText}
            onChange={(e) => setResetConfirmText(e.target.value)}
            placeholder="Escribe Promedia"
          />
        </div>
        <ModalActions>
          <Button variant="secondary" onClick={() => setIsResetOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            disabled={resetConfirmText.trim() !== 'Promedia'}
            onClick={async () => {
              await resetAll();
              setIsResetOpen(false);
              toast.success('Datos restablecidos a cero');
            }}
          >
            Borrar todo definitivamente
          </Button>
        </ModalActions>
      </Modal>
    </div>
  );
}
