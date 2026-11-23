import { describe, expect, it } from 'vitest';
import {
  DAY_MS,
  emptyTopicProgress,
  recordAttempt,
  topicStatus,
  weakAreas,
  type TopicProgress,
} from './mastery';

const req = { simulations: ['arp-local'], hasCheck: true };
const t0 = Date.UTC(2026, 10, 23);
const opened = (): TopicProgress => ({ ...emptyTopicProgress(), openedAt: t0 });
const withSim = (p: TopicProgress): TopicProgress => ({ ...p, simsCompleted: ['arp-local'] });

describe('topic mastery', () => {
  it('opening a lesson is never mastery', () => {
    expect(topicStatus(req, undefined, t0)).toBe('not-started');
    expect(topicStatus(req, opened(), t0)).toBe('in-progress');
  });

  it('passing the check without completing the simulation is still in progress', () => {
    const p = recordAttempt(opened(), 1, [], t0);
    expect(topicStatus(req, p, t0)).toBe('in-progress');
  });

  it('a failed first attempt does not start the review schedule', () => {
    const p = recordAttempt(withSim(opened()), 0.6, [], t0);
    expect(p.firstPassedAt).toBeUndefined();
    expect(topicStatus(req, p, t0)).toBe('in-progress');
  });

  it('simulation + pass = practised, not mastered', () => {
    const p = recordAttempt(withSim(opened()), 0.8, [], t0);
    expect(topicStatus(req, p, t0)).toBe('practised');
    expect(p.nextReviewAt).toBe(t0 + 3 * DAY_MS);
  });

  it('retaking early does not count as a re-check', () => {
    let p = recordAttempt(withSim(opened()), 0.9, [], t0);
    p = recordAttempt(p, 1, [], t0 + 1 * DAY_MS);
    expect(topicStatus(req, p, t0 + 1 * DAY_MS)).toBe('practised');
    expect(p.masteredAt).toBeUndefined();
  });

  it('a pass after 3+ days = mastered, with the next review in 7 days', () => {
    let p = recordAttempt(withSim(opened()), 0.9, [], t0);
    const t1 = t0 + 3 * DAY_MS;
    p = recordAttempt(p, 0.85, [], t1);
    expect(topicStatus(req, p, t1)).toBe('mastered');
    expect(p.nextReviewAt).toBe(t1 + 7 * DAY_MS);
    expect(p.attempts.at(-1)!.counted).toBe(true);
  });

  it('mastery decays to needs-review when the re-check is overdue', () => {
    let p = recordAttempt(withSim(opened()), 0.9, [], t0);
    p = recordAttempt(p, 0.9, [], t0 + 3 * DAY_MS);
    expect(topicStatus(req, p, t0 + 9 * DAY_MS)).toBe('mastered');
    expect(topicStatus(req, p, t0 + 11 * DAY_MS)).toBe('needs-review');
  });

  it('failing after mastery = needs review, due immediately', () => {
    let p = recordAttempt(withSim(opened()), 0.9, [], t0);
    p = recordAttempt(p, 0.9, [], t0 + 3 * DAY_MS);
    const t2 = t0 + 4 * DAY_MS;
    p = recordAttempt(p, 0.5, [], t2);
    expect(topicStatus(req, p, t2)).toBe('needs-review');
    expect(p.nextReviewAt).toBe(t2);
    // Passing again (now due) restores mastery.
    p = recordAttempt(p, 1, [], t2 + 1000);
    expect(topicStatus(req, p, t2 + 1000)).toBe('mastered');
  });
});

describe('mastery cannot be rushed', () => {
  it('fail-then-pass within 3 days of the first pass does not grant mastery', () => {
    let p = recordAttempt(withSim(opened()), 0.9, [], t0);
    p = recordAttempt(p, 0.4, [], t0 + DAY_MS);
    p = recordAttempt(p, 1, [], t0 + DAY_MS + 1000);
    expect(p.masteredAt).toBeUndefined();
    expect(p.nextReviewAt).toBe(t0 + 3 * DAY_MS);
    expect(topicStatus(req, p, t0 + 2 * DAY_MS)).toBe('practised');
  });
});

describe('weak areas', () => {
  it('surfaces tags with high error rates', () => {
    const p: TopicProgress = {
      ...emptyTopicProgress(),
      attempts: [
        {
          at: t0,
          score: 0.5,
          counted: false,
          results: [
            { questionId: 'a', correct: false, tags: ['arp'] },
            { questionId: 'b', correct: false, tags: ['arp', 'switching'] },
            { questionId: 'c', correct: true, tags: ['switching'] },
            { questionId: 'd', correct: true, tags: ['ethernet'] },
            { questionId: 'e', correct: true, tags: ['ethernet'] },
          ],
        },
      ],
    };
    const w = weakAreas({ t: p });
    expect(w.map((x) => x.tag)).toEqual(['arp', 'switching']);
    expect(w[0]!.rate).toBe(1);
  });
});
