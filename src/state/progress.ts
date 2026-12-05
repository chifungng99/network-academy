/**
 * Learner progress, persisted to localStorage (no accounts, no server). The schema is versioned so
 * future releases can migrate old data; export/import lets learners back it up or move devices.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AssessmentAttempt } from './assessment';
import { addActiveDay } from '@/lib/streak';
import { emptyTopicProgress, recordAttempt, type QuestionResult, type TopicProgress } from './mastery';

export const PROGRESS_SCHEMA_VERSION = 5;
const STORAGE_KEY = 'network-academy:progress';

export interface CheckpointAnswer {
  correct: boolean;
  at: number;
}

/** One review of a casebook case. */
export interface CaseAttempt {
  at: number;
  found: string[];
  missed: string[];
  falsePositives: number;
  /** found / findings, 0–1. */
  score: number;
}

/** One timed mock exam. */
export interface MockAttempt {
  at: number;
  length: 'quick' | 'half' | 'full';
  questions: number;
  /** Time allowed and used, in seconds. */
  allowed: number;
  used: number;
  /** True when time ran out and the exam was submitted automatically. */
  timedOut: boolean;
  score: number;
  domainScores: Record<string, { correct: number; total: number }>;
  objectiveScores: Record<string, { correct: number; total: number }>;
}

export interface ProgressData {
  topics: Record<string, TopicProgress>;
  /** `${scenarioId}:${checkpointId}` → first answer. */
  checkpoints: Record<string, CheckpointAnswer>;
  /** Module id → assessment attempts, oldest first. (Added in schema 2.) */
  assessments: Record<string, AssessmentAttempt[]>;
  /** Lab id → when the learner marked it done. (Added in schema 2.) */
  labs: Record<string, { completedAt: number }>;
  lastVisited?: { moduleId: string; topicId: string; at: number };
  /** Local dates (YYYY-MM-DD) with learning activity, for the study streak. (Added in schema 3.) */
  activeDays: string[];
  /** Casebook case id → reviews, oldest first. (Added in schema 4.) */
  cases: Record<string, CaseAttempt[]>;
  /** Exam (blueprint id) → mock exams, oldest first. (Added in schema 5.) */
  mocks: Record<string, MockAttempt[]>;
}

interface ProgressActions {
  openTopic(moduleId: string, topicId: string, now?: number): void;
  completeSimulation(topicKey: string, scenarioId: string): void;
  answerCheckpoint(scenarioId: string, checkpointId: string, correct: boolean, now?: number): void;
  submitCheck(topicKey: string, score: number, results: QuestionResult[], now?: number): void;
  submitAssessment(moduleId: string, attempt: AssessmentAttempt): void;
  setLabDone(labId: string, done: boolean, now?: number): void;
  submitCase(caseId: string, attempt: CaseAttempt): void;
  submitMock(exam: string, attempt: MockAttempt): void;
  reset(): void;
  importData(json: string): { ok: true } | { ok: false; error: string };
  exportData(): string;
}

const initial = (): ProgressData => ({
  topics: {},
  checkpoints: {},
  assessments: {},
  labs: {},
  activeDays: [],
  cases: {},
  mocks: {},
});

export const topicKey = (moduleId: string, topicId: string) => `${moduleId}/${topicId}`;

export const useProgress = create<ProgressData & ProgressActions>()(
  persist(
    (set, get) => {
      const updateTopic = (key: string, fn: (p: TopicProgress) => TopicProgress) =>
        set((s) => ({ topics: { ...s.topics, [key]: fn(s.topics[key] ?? emptyTopicProgress()) } }));
      const markActive = (now: number) => {
        const days = get().activeDays ?? [];
        const next = addActiveDay(days, now);
        if (next !== days) set({ activeDays: next });
      };

      return {
        ...initial(),
        openTopic(moduleId, topicId, now = Date.now()) {
          updateTopic(topicKey(moduleId, topicId), (p) => (p.openedAt ? p : { ...p, openedAt: now }));
          set({ lastVisited: { moduleId, topicId, at: now } });
          markActive(now);
        },
        completeSimulation(key, scenarioId) {
          updateTopic(key, (p) =>
            p.simsCompleted.includes(scenarioId)
              ? p
              : { ...p, simsCompleted: [...p.simsCompleted, scenarioId] },
          );
          markActive(Date.now());
        },
        answerCheckpoint(scenarioId, checkpointId, correct, now = Date.now()) {
          const k = `${scenarioId}:${checkpointId}`;
          if (get().checkpoints[k]) return; // first answer is the honest one
          set((s) => ({ checkpoints: { ...s.checkpoints, [k]: { correct, at: now } } }));
          markActive(now);
        },
        submitCheck(key, score, results, now = Date.now()) {
          updateTopic(key, (p) => recordAttempt(p, score, results, now));
          markActive(now);
        },
        setLabDone(labId, done, now = Date.now()) {
          set((s) => {
            const labs = { ...s.labs };
            if (done) labs[labId] = { completedAt: now };
            else delete labs[labId];
            return { labs };
          });
          if (done) markActive(now);
        },
        submitAssessment(moduleId, attempt) {
          set((s) => ({
            assessments: { ...s.assessments, [moduleId]: [...(s.assessments[moduleId] ?? []), attempt] },
          }));
          markActive(attempt.at);
        },
        submitCase(caseId, attempt) {
          set((s) => ({ cases: { ...s.cases, [caseId]: [...(s.cases?.[caseId] ?? []), attempt] } }));
          markActive(attempt.at);
        },
        submitMock(exam, attempt) {
          set((s) => ({ mocks: { ...s.mocks, [exam]: [...(s.mocks?.[exam] ?? []), attempt] } }));
          markActive(attempt.at);
        },
        reset() {
          set(initial());
        },
        exportData() {
          const { topics, checkpoints, assessments, labs, lastVisited, activeDays, cases, mocks } = get();
          return JSON.stringify(
            {
              app: 'network-academy',
              schemaVersion: PROGRESS_SCHEMA_VERSION,
              exportedAt: new Date().toISOString(),
              data: { topics, checkpoints, assessments, labs, lastVisited, activeDays, cases, mocks },
            },
            null,
            2,
          );
        },
        importData(json) {
          try {
            const parsed = JSON.parse(json);
            if (
              parsed?.app !== 'network-academy' ||
              typeof parsed.schemaVersion !== 'number' ||
              !parsed.data?.topics
            ) {
              return { ok: false, error: 'This file is not a Network Academy progress export.' };
            }
            if (parsed.schemaVersion > PROGRESS_SCHEMA_VERSION) {
              return { ok: false, error: 'This export comes from a newer version of Network Academy.' };
            }
            set(migrateProgress(parsed.data, parsed.schemaVersion));
            return { ok: true };
          } catch {
            return { ok: false, error: 'Could not read the file as JSON.' };
          }
        },
      };
    },
    {
      name: STORAGE_KEY,
      version: PROGRESS_SCHEMA_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        topics: s.topics,
        checkpoints: s.checkpoints,
        assessments: s.assessments,
        labs: s.labs,
        lastVisited: s.lastVisited,
        activeDays: s.activeDays,
        cases: s.cases,
        mocks: s.mocks,
      }),
      migrate: (persisted, version) => migrateProgress(persisted, version),
    },
  ),
);

/** Upgrades stored progress from older schema versions. Exported for tests. */
export function migrateProgress(persisted: unknown, version: number): ProgressData {
  const old = (persisted ?? {}) as Partial<ProgressData>;
  // v1 → v2: module assessments and lab completion were added.
  const data: ProgressData = {
    topics: old.topics ?? {},
    checkpoints: old.checkpoints ?? {},
    assessments: version >= 2 ? (old.assessments ?? {}) : {},
    labs: version >= 2 ? (old.labs ?? {}) : {},
    lastVisited: old.lastVisited,
    activeDays: [],
    // v3 → v4: casebook reviews.
    cases: version >= 4 ? (old.cases ?? {}) : {},
    // v4 → v5: mock exams.
    mocks: version >= 5 ? (old.mocks ?? {}) : {},
  };
  // v2 → v3: the study streak. Rebuild the active days from every timestamp already stored.
  if (version >= 3 && Array.isArray(old.activeDays)) {
    data.activeDays = old.activeDays.filter((d) => typeof d === 'string');
  } else {
    const stamps: number[] = [];
    for (const t of Object.values(data.topics)) {
      if (t.openedAt) stamps.push(t.openedAt);
      for (const a of t.attempts ?? []) stamps.push(a.at);
    }
    for (const c of Object.values(data.checkpoints)) stamps.push(c.at);
    for (const list of Object.values(data.assessments)) for (const a of list) stamps.push(a.at);
    for (const l of Object.values(data.labs)) stamps.push(l.completedAt);
    for (const list of Object.values(data.cases)) for (const a of list) stamps.push(a.at);
    for (const list of Object.values(data.mocks)) for (const a of list) stamps.push(a.at);
    if (data.lastVisited) stamps.push(data.lastVisited.at);
    data.activeDays = stamps.reduce<string[]>((days, t) => addActiveDay(days, t), []);
  }
  return data;
}
