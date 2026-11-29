import { describe, it, expect } from 'vitest';
import { sum } from '@/lib/utils/math';

describe('Smoke test - Cimientos', () => {
  it('valida que la función sum(a, b) devuelve 2 con (1, 1)', () => {
    expect(sum(1, 1)).toBe(2);
  });
});
