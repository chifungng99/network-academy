import { beforeEach, describe, expect, it } from 'vitest';
import { DAY_MS } from './mastery';
import { migrateProgress, PROGRESS_SCHEMA_VERSION, useProgress } from './progress';

const key = '05-ethernet-arp/arp';
const t0 = Date.UTC(2026, 10, 23);

describe('progress store', () => {
  beforeEach(() => useProgress.getState().reset());

  it('records opening, simulations, checkpoints and attempts', () => {
    const s = useProgress.getState();
    s.openTopic('05-ethernet-arp', 'arp', t0);
    s.openTopic('05-ethernet-arp', 'arp', t0 + 1000); // first open time is kept
    s.completeSimulation(key, 'arp-local');
    s.completeSimulation(key, 'arp-local');
    s.answerCheckpoint('arp-local', 'sw1-broadcast', false, t0);
    s.answerCheckpoint('arp-local', 'sw1-broadcast', true, t0 + 5); // first answer is kept
    s.submitCheck(key, 0.9, [{ questionId: 'q', correct: true, tags: ['arp'] }], t0);

    const p = useProgress.getState();
    expect(p.topics[key]!.openedAt).toBe(t0);
    expect(p.topics[key]!.simsCompleted).toEqual(['arp-local']);
    expect(p.checkpoints['arp-local:sw1-broadcast']).toEqual({ correct: false, at: t0 });
    expect(p.topics[key]!.nextReviewAt).toBe(t0 + 3 * DAY_MS);
    expect(p.lastVisited).toEqual({ moduleId: '05-ethernet-arp', topicId: 'arp', at: t0 + 1000 });
  });

  it('round-trips through export and import', () => {
    useProgress.getState().completeSimulation(key, 'arp-local');
    const json = useProgress.getState().exportData();
    expect(JSON.parse(json)).toMatchObject({
      app: 'network-academy',
      schemaVersion: PROGRESS_SCHEMA_VERSION,
    });
    useProgress.getState().reset();
    expect(useProgress.getState().topics).toEqual({});
    expect(useProgress.getState().importData(json)).toEqual({ ok: true });
    expect(useProgress.getState().topics[key]!.simsCompleted).toEqual(['arp-local']);
  });

  it('rejects files that are not exports, or from a newer version', () => {
    const s = useProgress.getState();
    expect(s.importData('not json')).toMatchObject({ ok: false });
    expect(s.importData('{"app":"something-else"}')).toMatchObject({ ok: false });
    expect(
      s.importData(JSON.stringify({ app: 'network-academy', schemaVersion: 99, data: { topics: {} } })),
    ).toMatchObject({ ok: false, error: expect.stringMatching(/newer/) });
  });

  it('persists to localStorage', () => {
    useProgress.getState().completeSimulation(key, 'arp-local');
    const stored = JSON.parse(localStorage.getItem('network-academy:progress')!);
    expect(stored.version).toBe(PROGRESS_SCHEMA_VERSION);
    expect(stored.state.topics[key].simsCompleted).toEqual(['arp-local']);
  });

  it('records module assessment attempts and exports them', () => {
    const attempt = {
      at: t0,
      score: 0.85,
      topicScores: {},
      passed: true,
      belowFloor: [],
      questionIds: ['a'],
    };
    useProgress.getState().submitAssessment('02-models', attempt);
    useProgress.getState().submitAssessment('02-models', { ...attempt, at: t0 + 1 });
    expect(useProgress.getState().assessments['02-models']).toHaveLength(2);
    const json = useProgress.getState().exportData();
    useProgress.getState().reset();
    expect(useProgress.getState().importData(json)).toEqual({ ok: true });
    expect(useProgress.getState().assessments['02-models']![0]!.score).toBe(0.85);
  });

  it('migrates schema 1 data (no assessments) to schema 2', () => {
    const v1 = { topics: { [key]: { simsCompleted: [], attempts: [], reviewStage: 0 } }, checkpoints: {} };
    const migrated = migrateProgress(v1, 1);
    expect(migrated.assessments).toEqual({});
    expect(migrated.topics[key]).toBeDefined();
    expect(PROGRESS_SCHEMA_VERSION).toBe(5);
  });

  it('migrates schema 2 data to schema 3, rebuilding active days from stored timestamps', () => {
    const day = (d: number) => new Date(2026, 10, d, 12).getTime();
    const v2 = {
      topics: {
        'a/b': {
          openedAt: day(27),
          simsCompleted: [],
          attempts: [{ at: day(28), score: 1, results: [], counted: true }],
          reviewStage: 0,
        },
      },
      checkpoints: { 's:c': { correct: true, at: day(28) } },
      assessments: {},
      labs: { L01: { completedAt: day(29) } },
    };
    const migrated = migrateProgress(v2, 2);
    expect(migrated.activeDays).toEqual(['2026-11-27', '2026-11-28', '2026-11-29']);
    expect(migrateProgress({ ...v2, activeDays: ['2026-11-30'] }, 3).activeDays).toEqual(['2026-11-30']);
  });

  it('migrates schema 3 data to schema 4, adding casebook reviews and keeping the rest', () => {
    const v3 = { topics: {}, checkpoints: {}, assessments: {}, labs: {}, activeDays: ['2026-12-01'] };
    const migrated = migrateProgress(v3, 3);
    expect(migrated.cases).toEqual({});
    expect(migrated.activeDays).toEqual(['2026-12-01']);
    const review = { at: 1, found: ['a'], missed: [], falsePositives: 0, score: 1 };
    expect(migrateProgress({ ...v3, cases: { c: [review] } }, 4).cases).toEqual({ c: [review] });
  });

  it('migrates schema 4 data to schema 5, adding mock exams', () => {
    const v4 = { topics: {}, checkpoints: {}, assessments: {}, labs: {}, activeDays: [], cases: {} };
    expect(migrateProgress(v4, 4).mocks).toEqual({});
  });

  it('records mock exams and exports them', () => {
    const at = new Date(2026, 11, 5, 12).getTime();
    const mock = {
      at,
      length: 'quick' as const,
      questions: 20,
      allowed: 1440,
      used: 900,
      timedOut: false,
      score: 0.8,
      domainScores: { '1': { correct: 4, total: 5 } },
      objectiveScores: { 'ccna2:1.1': { correct: 1, total: 1 } },
    };
    useProgress.getState().submitMock('ccna2', mock);
    expect(useProgress.getState().mocks['ccna2']).toHaveLength(1);
    expect(JSON.parse(useProgress.getState().exportData()).data.mocks['ccna2'][0].score).toBe(0.8);
  });

  it('records casebook reviews and exports them', () => {
    const at = new Date(2026, 11, 4, 12).getTime();
    useProgress
      .getState()
      .submitCase('were-segmented', { at, found: ['any-any'], missed: ['x'], falsePositives: 1, score: 0.5 });
    expect(useProgress.getState().cases['were-segmented']).toHaveLength(1);
    expect(useProgress.getState().activeDays).toContain('2026-12-04');
    const exported = JSON.parse(useProgress.getState().exportData());
    expect(exported.data.cases['were-segmented'][0].score).toBe(0.5);
  });

  it('records an active day when learning happens', () => {
    useProgress.getState().openTopic('03-ipv4', 'binary', new Date(2026, 10, 30, 9).getTime());
    expect(useProgress.getState().activeDays).toContain('2026-11-30');
  });
});
