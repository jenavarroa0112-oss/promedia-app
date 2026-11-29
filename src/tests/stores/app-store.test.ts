import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useAppStore } from '@/lib/stores/app-store';
import { DexieAcademicRepository, PromediaDatabase } from '@/lib/repositories/dexie-repository';

describe('useAppStore (Zustand + Dexie)', () => {
  let db: PromediaDatabase;
  let repo: DexieAcademicRepository;

  beforeEach(async () => {
    db = new PromediaDatabase(`test-store-db-${crypto.randomUUID()}`);
    repo = new DexieAcademicRepository(db);
    await useAppStore.getState().hydrate(repo);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await db.delete();
  });

  it('hidrata con valores por defecto', () => {
    const s = useAppStore.getState();
    expect(s.hydrated).toBe(true);
    expect(s.config.id).toBe('app-config');
    expect(s.subjects).toEqual([]);
    expect(s.proState.isPro).toBe(false);
  });

  it('createSubject persiste y genera "Notas" 100% por defecto', async () => {
    const created = await useAppStore.getState().createSubject({ name: 'Matemáticas', intensity: 4 });
    const s = useAppStore.getState();
    expect(s.subjects.map((x) => x.id)).toEqual([created.id]);
    expect(s.categories).toHaveLength(1);
    expect(s.categories[0]).toMatchObject({ name: 'Notas', weight: 100 });
    expect(await repo.getSubjects()).toHaveLength(1);
  });

  it('createSubject con preset crea exactamente esas categorías', async () => {
    const created = await useAppStore.getState().createSubject({ name: 'Inglés', intensity: 3 }, [
      { name: 'Saber', weight: 50 },
      { name: 'Hacer', weight: 30 },
      { name: 'Ser', weight: 20 },
    ]);
    const cats = useAppStore.getState().categories.filter((c) => c.subjectId === created.id);
    expect(cats.map((c) => [c.name, c.weight])).toEqual([
      ['Saber', 50],
      ['Hacer', 30],
      ['Ser', 20],
    ]);
  });

  it('pesos de categorías independientes por materia', async () => {
    const st = useAppStore.getState();
    const ingles = await st.createSubject({ name: 'Inglés', intensity: 3 }, [
      { name: 'Saber', weight: 50 },
      { name: 'Hacer', weight: 30 },
      { name: 'Ser', weight: 20 },
    ]);
    const edf = await st.createSubject({ name: 'Ed. Física', intensity: 2 }, [
      { name: 'Saber', weight: 50 },
      { name: 'Hacer', weight: 30 },
      { name: 'Ser', weight: 20 },
    ]);
    const edfCats = useAppStore.getState().categories.filter((c) => c.subjectId === edf.id);
    await useAppStore.getState().setCategoryWeights([
      { id: edfCats[0].id, weight: 30 },
      { id: edfCats[1].id, weight: 50 },
    ]);
    const weightsOf = (id: string) =>
      useAppStore.getState().categories.filter((c) => c.subjectId === id).map((c) => c.weight);
    expect(weightsOf(ingles.id)).toEqual([50, 30, 20]);
    expect(weightsOf(edf.id)).toEqual([30, 50, 20]);
  });

  it('createEvaluation genera id/createdAt en el store y persiste', async () => {
    const st = useAppStore.getState();
    const subj = await st.createSubject({ name: 'Química', intensity: 2 });
    const cat = useAppStore.getState().categories[0];
    const ev = await useAppStore.getState().createEvaluation({
      subjectId: subj.id,
      categoryId: cat.id,
      period: 1,
      name: 'Taller 1',
      status: 'pending',
    });
    expect(ev.id).toBeTruthy();
    expect(ev.createdAt).toBeGreaterThan(0);
    expect(await repo.getEvaluations(subj.id)).toHaveLength(1);
  });

  it('setEvaluationResult actualiza en memoria ANTES de Dexie y cuenta el uso de la materia', async () => {
    const st = useAppStore.getState();
    const subj = await st.createSubject({ name: 'Física', intensity: 2 });
    const cat = useAppStore.getState().categories[0];
    const ev = await useAppStore.getState().createEvaluation({
      subjectId: subj.id,
      categoryId: cat.id,
      period: 1,
      name: 'Parcial',
      status: 'pending',
    });

    const promise = useAppStore.getState().setEvaluationResult(ev.id, { status: 'graded', grade: 4.2 });
    // Sin await: la UI ya ve la nota (optimista)
    expect(useAppStore.getState().evaluations[0]).toMatchObject({ status: 'graded', grade: 4.2 });
    await promise;
    expect((await repo.getEvaluations(subj.id))[0].grade).toBe(4.2);
    expect(useAppStore.getState().subjectUsage[subj.id]).toBe(1);
  });

  it('revierte el cambio optimista si la persistencia falla', async () => {
    const st = useAppStore.getState();
    const subj = await st.createSubject({ name: 'Arte', intensity: 1 });
    const cat = useAppStore.getState().categories[0];
    const ev = await useAppStore.getState().createEvaluation({
      subjectId: subj.id,
      categoryId: cat.id,
      period: 1,
      name: 'Dibujo',
      status: 'pending',
    });
    vi.spyOn(repo, 'upsertEvaluation').mockRejectedValueOnce(new Error('disk full'));
    await expect(
      useAppStore.getState().setEvaluationResult(ev.id, { status: 'graded', grade: 5 })
    ).rejects.toThrow('disk full');
    expect(useAppStore.getState().evaluations[0].status).toBe('pending');
  });

  it('deleteSubject elimina en cascada en store y repositorio', async () => {
    const st = useAppStore.getState();
    const s = await st.createSubject({ name: 'Química', intensity: 2 });
    const cat = useAppStore.getState().categories[0];
    await useAppStore.getState().createEvaluation({
      subjectId: s.id,
      categoryId: cat.id,
      period: 1,
      name: 'Taller',
      status: 'graded',
      grade: 4,
    });
    await useAppStore.getState().deleteSubject(s.id);
    const after = useAppStore.getState();
    expect(after.subjects).toHaveLength(0);
    expect(after.categories).toHaveLength(0);
    expect(after.evaluations).toHaveLength(0);
    expect(await repo.getEvaluations(s.id)).toHaveLength(0);
  });

  it('persiste ProState en IndexedDB y actualiza el store (Sesión 10)', async () => {
    expect(useAppStore.getState().proState.isPro).toBe(false);
    await useAppStore.getState().setPro({
      id: 'pro-state',
      isPro: true,
      unlockedVia: 'simulated',
      unlockedAt: 1730000000000,
    });
    expect(useAppStore.getState().proState.isPro).toBe(true);
    const persisted = await repo.getProState();
    expect(persisted.isPro).toBe(true);
    expect(persisted.unlockedVia).toBe('simulated');
  });

  it('persiste OnboardingProfile y actualiza streakLog al calificar (Sesión 12)', async () => {
    await useAppStore.getState().saveOnboardingProfile({
      id: 'onboarding-profile',
      completed: true,
      name: 'Juan',
      goal: 'focus-subject',
      primaryWidget: 'focus',
      completedAt: 1730000000000,
    });
    expect(useAppStore.getState().onboardingProfile.completed).toBe(true);
    expect((await repo.getOnboardingProfile()).goal).toBe('focus-subject');

    const s = await useAppStore.getState().createSubject({ name: 'Física', intensity: 1 });
    const cat = useAppStore.getState().categories[0];
    const ev = await useAppStore.getState().createEvaluation({
      subjectId: s.id,
      categoryId: cat.id,
      period: 1,
      name: 'Quiz 1',
      status: 'pending',
    });

    await useAppStore.getState().setEvaluationResult(ev.id, { status: 'graded', grade: 4.5 });
    expect(useAppStore.getState().config.streakLog?.length).toBe(1);
  });
});
