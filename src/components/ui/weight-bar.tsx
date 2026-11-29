import React from 'react';
import { weightSum } from '@/lib/validation';

/**
 * Barra de suma de pesos: verde si suma 100, ámbar con faltante/exceso.
 * Se usa para categorías de una materia y para actividades ponderadas.
 */
export function WeightBar({
  segments,
  label = 'Distribución de pesos',
}: {
  segments: { id: string; name: string; weight: number }[];
  label?: string;
}) {
  const sum = weightSum(segments.map((s) => s.weight));
  const color = sum.complete ? 'var(--color-success)' : 'var(--color-warning)';
  const status = sum.complete
    ? 'Completo'
    : sum.over
      ? `Sobran ${Math.abs(sum.missing)}%`
      : `Faltan ${sum.missing}%`;

  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[var(--color-text-secondary)]">{label}</span>
        <span className="font-number font-bold" style={{ color }}>
          {sum.total}% · {status}
        </span>
      </div>
      <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--color-border)]">
        {segments.map((s, i) => (
          <div
            key={s.id}
            title={`${s.name}: ${s.weight}%`}
            className="h-full transition-[width] duration-200 first:rounded-l-full last:rounded-r-full"
            style={{
              width: `${Math.min(100, Math.max(0, s.weight))}%`,
              backgroundColor: color,
              opacity: 1 - (i % 3) * 0.22,
            }}
          />
        ))}
      </div>
    </div>
  );
}
