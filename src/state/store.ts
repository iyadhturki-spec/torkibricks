import { create, type StoreApi, type UseBoundStore } from 'zustand';

import { newId, nowIso } from '@/data/id';
import type { KeyValueStorage } from '@/data/storage.types';
import { getChallenge } from '@/domain/challenges';
import * as S from '@/domain/session';
import {
  DEFAULT_SENSORY,
  type AgeBand,
  type AvatarColor,
  type Consent,
  type Domain,
  type Evaluation,
  type Group,
  type Learner,
  type Level,
  type Observation,
  type PromptLevel,
  type Rating,
  type SensoryProfile,
  type Session,
} from '@/domain/types';

export type Language = 'en' | 'ar';

export interface Settings {
  language: Language | null;
  /** Show colour and size word tiles under each build step. */
  wordHelp: boolean;
}

export interface Persisted {
  version: 1;
  settings: Settings;
  learners: Learner[];
  groups: Group[];
  sessions: Session[];
  observations: Observation[];
  evaluations: Evaluation[];
  activeSession: Session | null;
}

export interface AppState extends Persisted {
  hydrated: boolean;
  /** Facilitator area unlocked with the PIN, for this app launch only. */
  unlocked: boolean;

  hydrate(): Promise<void>;
  setUnlocked(value: boolean): void;
  setLanguage(language: Language): void;
  setWordHelp(value: boolean): void;

  addLearner(input: { nickname: string; avatar: AvatarColor; ageBand: AgeBand; consent: Consent | null }): Learner;
  updateLearner(id: string, patch: Partial<Omit<Learner, 'id' | 'createdAt'>>): void;
  setSensory(id: string, patch: Partial<SensoryProfile>): void;
  setLevel(id: string, level: Level): void;
  /** Withdrawing consent deletes the learner and every record about them. */
  removeLearner(id: string): void;

  addGroup(input: { name: string; learnerIds: string[] }): Group;
  removeGroup(id: string): void;

  startSession(groupId: string, challengeId: string): Session | null;
  updateSession(fn: (s: Session) => Session): void;
  logObservation(input: { learnerId: string; code: string; domain: Domain; prompt: PromptLevel }): void;
  undoLastObservation(): void;
  saveEvaluation(learnerId: string, ratings: Record<string, Rating>, note?: string): void;
  finishSession(): void;
  discardSession(): void;

  eraseEverything(): Promise<void>;
}

const STATE_KEY = 'state.v1';

const EMPTY: Persisted = {
  version: 1,
  settings: { language: null, wordHelp: false },
  learners: [],
  groups: [],
  sessions: [],
  observations: [],
  evaluations: [],
  activeSession: null,
};

function pick(state: AppState): Persisted {
  const { version, settings, learners, groups, sessions, observations, evaluations, activeSession } = state;
  return { version, settings, learners, groups, sessions, observations, evaluations, activeSession };
}

/** Learners may take part only with recorded guardian consent that has not been withdrawn. */
export function hasConsent(learner: Learner): boolean {
  return Boolean(learner.consent && !learner.consent.withdrawnAt);
}

export function createAppStore(storage: KeyValueStorage): UseBoundStore<StoreApi<AppState>> {
  return create<AppState>((set, get) => {
    const save = () => {
      void storage.set(STATE_KEY, JSON.stringify(pick(get())));
    };
    const commit = (patch: Partial<AppState>) => {
      set(patch);
      save();
    };

    return {
      ...EMPTY,
      hydrated: false,
      unlocked: false,

      async hydrate() {
        try {
          const raw = await storage.get(STATE_KEY);
          if (raw) {
            const data = JSON.parse(raw) as Partial<Persisted>;
            set({ ...EMPTY, ...data, settings: { ...EMPTY.settings, ...data.settings } });
          }
        } catch {
          // A corrupt record should never brick the app; start clean in memory and keep the
          // stored copy untouched until the next successful save.
        }
        set({ hydrated: true });
      },

      setUnlocked: (value) => set({ unlocked: value }),
      setLanguage: (language) => commit({ settings: { ...get().settings, language } }),
      setWordHelp: (wordHelp) => commit({ settings: { ...get().settings, wordHelp } }),

      addLearner({ nickname, avatar, ageBand, consent }) {
        const learner: Learner = {
          id: newId('l'),
          nickname: nickname.trim(),
          avatar,
          ageBand,
          sensory: DEFAULT_SENSORY,
          consent,
          level: 'helper',
          createdAt: nowIso(),
        };
        commit({ learners: [...get().learners, learner] });
        return learner;
      },

      updateLearner(id, patch) {
        commit({ learners: get().learners.map((l) => (l.id === id ? { ...l, ...patch } : l)) });
      },

      setSensory(id, patch) {
        commit({
          learners: get().learners.map((l) => (l.id === id ? { ...l, sensory: { ...l.sensory, ...patch } } : l)),
        });
      },

      setLevel(id, level) {
        commit({ learners: get().learners.map((l) => (l.id === id ? { ...l, level } : l)) });
      },

      removeLearner(id) {
        const state = get();
        commit({
          learners: state.learners.filter((l) => l.id !== id),
          groups: state.groups
            .map((g) => ({ ...g, learnerIds: g.learnerIds.filter((x) => x !== id) }))
            .filter((g) => g.learnerIds.length >= 3),
          observations: state.observations.filter((o) => o.learnerId !== id),
          evaluations: state.evaluations.filter((e) => e.learnerId !== id),
          sessions: state.sessions.map((s) => ({
            ...s,
            learnerIds: s.learnerIds.filter((x) => x !== id),
            assignments: s.assignments.filter((a) => a.learnerId !== id),
            moods: Object.fromEntries(Object.entries(s.moods).filter(([k]) => k !== id)),
            locks: Object.fromEntries(Object.entries(s.locks).filter(([k]) => k !== id)),
          })),
          activeSession: state.activeSession?.learnerIds.includes(id) ? null : state.activeSession,
        });
      },

      addGroup({ name, learnerIds }) {
        const group: Group = {
          id: newId('g'),
          name: name.trim(),
          learnerIds,
          rotation: 'bySteps',
          createdAt: nowIso(),
        };
        commit({ groups: [...get().groups, group] });
        return group;
      },

      removeGroup(id) {
        commit({ groups: get().groups.filter((g) => g.id !== id) });
      },

      startSession(groupId, challengeId) {
        const state = get();
        const group = state.groups.find((g) => g.id === groupId);
        if (!group || !getChallenge(challengeId)) return null;
        const learners = group.learnerIds
          .map((id) => state.learners.find((l) => l.id === id))
          .filter((l): l is Learner => Boolean(l));
        if (learners.length < 3 || !learners.every(hasConsent)) return null;
        const session = S.createSession({
          id: newId('s'),
          groupId,
          challengeId,
          learnerIds: learners.map((l) => l.id),
          now: nowIso(),
        });
        commit({ activeSession: session });
        return session;
      },

      updateSession(fn) {
        const current = get().activeSession;
        if (!current) return;
        commit({ activeSession: fn(current) });
      },

      logObservation({ learnerId, code, domain, prompt }) {
        const session = get().activeSession;
        if (!session) return;
        const observation: Observation = {
          id: newId('o'),
          sessionId: session.id,
          learnerId,
          code,
          domain,
          prompt,
          round: session.round,
          at: nowIso(),
        };
        commit({ observations: [...get().observations, observation] });
      },

      undoLastObservation() {
        const session = get().activeSession;
        if (!session) return;
        const all = get().observations;
        const index = all.map((o) => o.sessionId).lastIndexOf(session.id);
        if (index < 0) return;
        commit({ observations: all.filter((_, i) => i !== index) });
      },

      saveEvaluation(learnerId, ratings, note) {
        const session = get().activeSession;
        if (!session) return;
        const others = get().evaluations.filter(
          (e) => !(e.sessionId === session.id && e.learnerId === learnerId),
        );
        commit({
          evaluations: [...others, { sessionId: session.id, learnerId, ratings, note, at: nowIso() }],
        });
      },

      finishSession() {
        const session = get().activeSession;
        if (!session) return;
        commit({
          sessions: [...get().sessions, S.endSession(session, nowIso())],
          activeSession: null,
        });
      },

      discardSession() {
        const session = get().activeSession;
        if (!session) return;
        commit({
          activeSession: null,
          observations: get().observations.filter((o) => o.sessionId !== session.id),
          evaluations: get().evaluations.filter((e) => e.sessionId !== session.id),
        });
      },

      async eraseEverything() {
        set({ ...EMPTY, settings: { ...EMPTY.settings, language: get().settings.language } });
        await storage.remove(STATE_KEY);
        save();
      },
    };
  });
}
