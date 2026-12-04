import { describe, expect, it } from 'vitest';
import { ccnaV2 } from '@/content/objectives';
import { objectiveStatus, trackBlueprint, trackerSummary } from '@/lib/tracker';
import type { MasteryStatus } from '@/state/mastery';

const acc = (correct: number, total: number) => ({ correct, total, rate: correct / total, lastAt: 0 });
const lessons = (...s: MasteryStatus[]) => s.map((status, i) => ({ key: `m/${i}`, status }));
const status = (ls: ReturnType<typeof lessons>, a?: ReturnType<typeof acc>) =>
  objectiveStatus({
    lessons: ls,
    practised: ls.filter((l) => l.status === 'practised' || l.status === 'mastered').length,
    accuracy: a,
  });

describe('objective status rules', () => {
  it('not started, then learning as soon as anything happens', () => {
    expect(status(lessons('not-started', 'not-started'))).toBe('not-started');
    expect(status(lessons('in-progress', 'not-started'))).toBe('learning');
    expect(status(lessons('not-started'), acc(1, 1))).toBe('learning');
  });

  it('practised once half its lessons are practised or mastered', () => {
    expect(status(lessons('practised', 'not-started'))).toBe('practised');
    expect(status(lessons('mastered', 'in-progress', 'not-started'))).toBe('learning');
  });

  it('strong needs most lessons done and good accuracy over enough answers', () => {
    expect(status(lessons('practised', 'mastered'), acc(5, 5))).toBe('strong');
    expect(status(lessons('practised', 'mastered'), acc(4, 4))).toBe('practised'); // too few answers
    expect(status(lessons('practised', 'mastered', 'not-started'), acc(9, 10))).toBe('practised'); // 67% done
  });

  it('low accuracy overrides progress', () => {
    expect(status(lessons('mastered', 'mastered'), acc(1, 4))).toBe('needs-work');
    expect(status(lessons('mastered', 'mastered'), acc(1, 2))).toBe('practised'); // not enough answers
  });
});

describe('tracking a blueprint', () => {
  const domains = trackBlueprint(ccnaV2, {
    lessonObjectives: { 'a/x': ['ccna2:3.1'], 'a/y': ['ccna2:3.1', 'ccna2:3.2'], 'a/z': ['ccna2:4.7.a'] },
    status: (k) => (k === 'a/x' ? 'practised' : k === 'a/z' ? 'in-progress' : 'not-started'),
    accuracy: new Map([
      ['ccna2:3.2', acc(1, 4)],
      ['ccna2:4.7.a', acc(2, 2)],
    ]),
    labObjectives: { L07: ['ccna2:3.1', 'ccna2:3.2'], L13: ['ccna2:4.7'] },
  });
  const find = (id: string) => domains.flatMap((d) => d.objectives).find((o) => o.id === id)!;

  it('finds each objective’s lessons, labs and pooled accuracy, including sub-objectives', () => {
    expect(find('ccna2:3.1')).toMatchObject({ practised: 1, labs: ['L07'], status: 'practised' });
    expect(find('ccna2:3.1').lessons.map((l) => l.key)).toEqual(['a/x', 'a/y']);
    expect(find('ccna2:3.2').status).toBe('needs-work');
    expect(find('ccna2:4.7')).toMatchObject({ labs: ['L13'], status: 'learning' });
    expect(find('ccna2:4.7').accuracy).toMatchObject({ correct: 2, total: 2 });
    expect(find('ccna2:1.1').status).toBe('not-started');
  });

  it('counts statuses per domain and summarises the exam', () => {
    const d3 = domains.find((d) => d.id === '3')!;
    expect(d3.counts).toMatchObject({ practised: 1, 'needs-work': 1, 'not-started': 2 });
    expect(trackerSummary(domains)).toMatchObject({ total: 29, onTrack: 1, needsWork: 1, started: 3 });
  });
});
