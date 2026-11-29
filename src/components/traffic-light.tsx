'use client';

import React, { useEffect, useRef } from 'react';
import type { TrafficLightStatus } from '@/lib/engine/types';

export type { TrafficLightStatus };

interface TrafficLightChipProps {
  status: TrafficLightStatus;
  label?: string | number;
  showEmoji?: boolean;
  showDescription?: boolean;
  className?: string;
}

const statusConfig: Record<
  TrafficLightStatus,
  {
    bgVar: string;
    textVar: string;
    borderVar: string;
    description: string;
  }
> = {
  green: {
    bgVar: 'var(--color-success-soft)',
    textVar: 'var(--color-success)',
    borderVar: 'transparent',
    description: 'Vas bien',
  },
  yellow: {
    bgVar: 'var(--color-warning-soft)',
    textVar: 'var(--color-warning)',
    borderVar: 'transparent',
    description: 'En riesgo',
  },
  red: {
    bgVar: 'var(--color-danger-soft)',
    textVar: 'var(--color-danger)',
    borderVar: 'transparent',
    description: 'Peligro alto',
  },
  black: {
    bgVar: 'var(--color-surface-muted)',
    textVar: 'var(--color-text-secondary)',
    borderVar: 'transparent',
    description: 'Punto de no retorno',
  },
};

export function TrafficLightChip({
  status,
  label,
  showEmoji = false,
  showDescription = false,
  className = '',
}: TrafficLightChipProps) {
  const cfg = statusConfig[status] || statusConfig.green;
  const chipRef = useRef<HTMLSpanElement>(null);
  const prevStatusRef = useRef<TrafficLightStatus>(status);

  useEffect(() => {
    if (prevStatusRef.current !== status) {
      prevStatusRef.current = status;
      const el = chipRef.current;
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (el && typeof el.animate === 'function' && !reducedMotion) {
        el.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(1.04)' },
            { transform: 'scale(1)' },
          ],
          { duration: 200, easing: 'ease-out' }
        );
      }
    }
  }, [status]);

  return (
    <span
      ref={chipRef}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide transition-colors duration-200 ${className}`}
      style={{
        backgroundColor: cfg.bgVar,
        color: cfg.textVar,
      }}
      aria-label={`${cfg.description}${label !== undefined ? ` (${label})` : ''}`}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-200"
        style={{ backgroundColor: cfg.textVar }}
      />
      {label !== undefined && (
        <span className="font-number text-xs font-bold leading-none">{label}</span>
      )}
      {showDescription && <span className="text-xs font-medium">{cfg.description}</span>}
    </span>
  );
}
