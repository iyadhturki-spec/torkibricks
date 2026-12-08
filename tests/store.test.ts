import { memoryStorage } from '@/data/storage.types';
import { OBSERVATION_CODES, summarise } from '@/domain/observations';
import type { Consent } from '@/domain/types';
import { createAppStore, hasConsent } from '@/state/store';

const consent = (): Consent => ({ guardianName: 'Parent', scopes: ['sessions', 'observations', 'reports'], version: 'test', givenAt: '2026-12-08T00:00:00Z' });

function seeded(withConsent = true) {
  const storage = memoryStorage();
  const useApp = createAppStore(storage);
  const api = useApp.getState();
  const ids = ['Sami', 'Noor', 'Zayd'].map((nickname, i) => api.addLearner({ nickname, avatar: (['red', 'blue', 'yellow'] as const)[i], ageBand: '6-8', consent: withConsent ? consent() : null }).id);
  const group = api.addGroup({ name: 'Tuesday club', learnerIds: ids });
  return { storage, useApp, ids, group };
}

describe('App store', () => {
  it('will not start a session until every learner has guardian consent', () => {
    const { useApp, group, ids } = seeded(false);
    expect(useApp.getState().startSession(group.id, 'tower')).toBeNull();
    for (const id of ids) useApp.getState().updateLearner(id, { consent: consent() });
    expect(useApp.getState().learners.every(hasConsent)).toBe(true);
    expect(useApp.getState().startSession(group.id, 'tower')).not.toBeNull();
  });

  it('treats withdrawn consent as no consent', () => {
    const { useApp, ids, group } = seeded();
    useApp.getState().updateLearner(ids[0], { consent: { ...consent(), withdrawnAt: '2026-12-09T00:00:00Z' } });
    expect(useApp.getState().startSession(group.id, 'tower')).toBeNull();
  });

  it('logs observations against the running session and can undo the last one', () => {
    const { useApp, ids, group } = seeded();
    useApp.getState().startSession(group.id, 'tower');
    const code = OBSERVATION_CODES[0];
    useApp.getState().logObservation({ learnerId: ids[0], code: code.code, domain: code.domain, prompt: 'independent' });
    useApp.getState().logObservation({ learnerId: ids[0], code: code.code, domain: code.domain, prompt: 'handOverHand' });
    expect(useApp.getState().observations).toHaveLength(2);
    const summary = summarise(useApp.getState().observations).find((s) => s.domain === code.domain)!;
    expect(summary.count).toBe(2);
    expect(summary.independence).toBeCloseTo(0.5);
    useApp.getState().undoLastObservation();
    expect(useApp.getState().observations).toHaveLength(1);
  });

  it('finishing a session files it and clears the active one', () => {
    const { useApp, group } = seeded();
    useApp.getState().startSession(group.id, 'tower');
    useApp.getState().finishSession();
    expect(useApp.getState().activeSession).toBeNull();
    expect(useApp.getState().sessions).toHaveLength(1);
    expect(useApp.getState().sessions[0].endedAt).toBeTruthy();
  });

  it('withdrawing consent deletes the learner and every record about them', () => {
    const { useApp, ids, group } = seeded();
    useApp.getState().startSession(group.id, 'tower');
    const code = OBSERVATION_CODES[3];
    useApp.getState().logObservation({ learnerId: ids[1], code: code.code, domain: code.domain, prompt: 'peer' });
    useApp.getState().saveEvaluation(ids[1], { tookTurns: 'often' });
    useApp.getState().finishSession();
    useApp.getState().removeLearner(ids[1]);
    const state = useApp.getState();
    expect(state.learners.map((l) => l.id)).not.toContain(ids[1]);
    expect(state.observations).toHaveLength(0);
    expect(state.evaluations).toHaveLength(0);
    expect(JSON.stringify(state.sessions)).not.toContain(ids[1]);
    // a group of two is no longer a valid group
    expect(state.groups).toHaveLength(0);
  });

  it('saves to storage and loads again on the next launch', async () => {
    const { storage, useApp, ids } = seeded();
    useApp.getState().setLanguage('ar');
    const next = createAppStore(storage);
    expect(next.getState().hydrated).toBe(false);
    await next.getState().hydrate();
    expect(next.getState().hydrated).toBe(true);
    expect(next.getState().learners.map((l) => l.id)).toEqual(ids);
    expect(next.getState().settings.language).toBe('ar');
    expect(next.getState().unlocked).toBe(false);
  });

  it('erasing everything leaves no personal data behind', async () => {
    const { storage, useApp } = seeded();
    await useApp.getState().eraseEverything();
    expect(useApp.getState().learners).toHaveLength(0);
    expect(await storage.get('state.v1')).not.toContain('Sami');
  });
});
