import { describe, expect, it } from 'vitest';
import { cases, flagKey, getCase, scoreCase, type Case } from '@/content/casebook';
import { lessonIndex } from '@/content/lessons';

const size = (c: Case, id: string) => {
  const a = c.artefacts.find((x) => x.id === id);
  if (!a) return 0;
  return a.kind === 'text' ? a.lines.length : a.rows.length;
};

describe('casebook content', () => {
  it('has the eight cases from the specification, numbered in order, with unique ids', () => {
    expect(cases.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(new Set(cases.map((c) => c.id)).size).toBe(8);
  });

  for (const c of cases) {
    describe(`${c.number}. ${c.title}`, () => {
      it('every piece of evidence points at a real artefact line or row', () => {
        const refs = [...c.findings.flatMap((f) => f.evidence), ...c.decoys.map((d) => d.evidence)];
        for (const r of refs) {
          const n = size(c, r.artefact);
          expect(n, `${c.id}: artefact ${r.artefact}`).toBeGreaterThan(0);
          for (const l of r.lines) expect(l >= 1 && l <= n, `${c.id}: ${r.artefact}:${l}`).toBe(true);
        }
      });

      it('no line is both a finding and a decoy', () => {
        const findingKeys = new Set(
          c.findings.flatMap((f) => f.evidence.flatMap((r) => r.lines.map((l) => flagKey(r.artefact, l)))),
        );
        for (const d of c.decoys)
          for (const l of d.evidence.lines)
            expect(
              findingKeys.has(flagKey(d.evidence.artefact, l)),
              `${c.id}: ${d.evidence.artefact}:${l}`,
            ).toBe(false);
      });

      it('findings are complete report entries, with unique ids', () => {
        expect(c.findings.length).toBeGreaterThanOrEqual(3);
        expect(new Set(c.findings.map((f) => f.id)).size).toBe(c.findings.length);
        for (const f of c.findings) {
          expect(f.evidence.length, f.id).toBeGreaterThan(0);
          for (const field of [f.title, f.observation, f.risk, f.recommendation])
            expect(field.length, f.id).toBeGreaterThan(20);
        }
        expect(c.decoys.length).toBeGreaterThanOrEqual(2);
      });

      it('links to lessons that exist', () => {
        for (const t of c.topics) expect(lessonIndex[t], `${c.id}: ${t}`).toBeDefined();
      });

      it('flagging one line of every finding finds them all, with no false positives', () => {
        const flags = c.findings.map((f) => flagKey(f.evidence[0]!.artefact, f.evidence[0]!.lines[0]!));
        const r = scoreCase(c, flags);
        expect(r.missed).toEqual([]);
        expect(r.falsePositives).toEqual([]);
        expect(r.score).toBe(1);
      });
    });
  }
});

describe('scoring a review', () => {
  const c = getCase('were-segmented')!;

  it('counts a finding as found when any of its evidence lines is flagged', () => {
    const anyAny = c.findings.find((f) => f.id === 'any-any')!;
    const last = anyAny.evidence.at(-1)!;
    const r = scoreCase(c, [flagKey(last.artefact, last.lines.at(-1)!)]);
    expect(r.found).toEqual(['any-any']);
    expect(r.missed).toHaveLength(c.findings.length - 1);
    expect(r.score).toBeCloseTo(1 / c.findings.length);
  });

  it('explains a flagged decoy, and reports other stray flags without an explanation', () => {
    const decoy = c.decoys[0]!;
    const decoyKey = flagKey(decoy.evidence.artefact, decoy.evidence.lines[0]!);
    const stray = flagKey('core', 1); // "hostname CORE1"
    const r = scoreCase(c, [decoyKey, stray]);
    expect(r.found).toEqual([]);
    expect(r.falsePositives).toEqual(
      [
        { key: decoyKey, why: decoy.why },
        { key: stray, why: undefined },
      ].sort((a, b) => a.key.localeCompare(b.key)),
    );
  });

  it('an empty review finds nothing', () => {
    expect(scoreCase(c, [])).toMatchObject({ found: [], falsePositives: [], score: 0 });
  });
});

describe('consultant lens index', () => {
  it('lists exactly the lessons that contain a Consultant Lens panel', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { consultantLensLessons } = await import('@/content/consultant-lens');
    const root = join(__dirname, '../../src/content/modules');
    const found: string[] = [];
    for (const mod of readdirSync(root).sort())
      for (const f of readdirSync(join(root, mod)).sort())
        if (f.endsWith('.mdx') && readFileSync(join(root, mod, f), 'utf8').includes('<ConsultantLens'))
          found.push(`${mod}/${f.slice(0, -4)}`);
    expect([...consultantLensLessons].sort()).toEqual(found.sort());
  });
});
