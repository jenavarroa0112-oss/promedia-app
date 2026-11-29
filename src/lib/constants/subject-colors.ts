/**
 * Paleta de 8 colores para identificar materias.
 * Regla de marca: sin morado ni azul (design.md + decisión del dueño).
 */
export const SUBJECT_COLORS = [
  { name: 'Esmeralda', hex: '#10B981' },
  { name: 'Jade', hex: '#059669' },
  { name: 'Turquesa', hex: '#14B8A6' },
  { name: 'Lima', hex: '#84CC16' },
  { name: 'Ámbar', hex: '#F59E0B' },
  { name: 'Naranja', hex: '#F97316' },
  { name: 'Coral', hex: '#F43F5E' },
  { name: 'Arena', hex: '#A8A29E' },
] as const;

export const DEFAULT_SUBJECT_COLOR = SUBJECT_COLORS[0].hex;

/** Presets de categorías: SOLO atajos editables, nunca fijos (Sesión 04 §5). */
export type CategoryPresetId =
  | 'none'
  | 'examenes-tareas'
  | 'saber-hacer-ser'
  | 'saber-hacer'
  | 'custom';

export const CATEGORY_PRESETS: {
  id: CategoryPresetId;
  label: string;
  hint: string;
  categories: { name: string; weight: number }[];
}[] = [
  {
    id: 'saber-hacer-ser',
    label: 'Saber/Hacer/Ser',
    hint: '50/30/20',
    categories: [
      { name: 'Saber', weight: 50 },
      { name: 'Hacer', weight: 30 },
      { name: 'Ser', weight: 20 },
    ],
  },
  {
    id: 'examenes-tareas',
    label: 'Exámenes + Tareas',
    hint: '40/60',
    categories: [
      { name: 'Exámenes', weight: 40 },
      { name: 'Tareas y Trabajos', weight: 60 },
    ],
  },
  {
    id: 'saber-hacer',
    label: 'Saber/Hacer',
    hint: '60/40',
    categories: [
      { name: 'Saber', weight: 60 },
      { name: 'Hacer', weight: 40 },
    ],
  },
  { id: 'none', label: 'Sin categorías', hint: 'Notas 100%', categories: [{ name: 'Notas', weight: 100 }] },
  {
    id: 'custom',
    label: 'Personalizado',
    hint: 'Tú eliges',
    categories: [
      { name: 'Apartado 1', weight: 50 },
      { name: 'Apartado 2', weight: 50 },
    ],
  },
];
