/**
 * The consulting casebook (specification §11.3). Each case is a fictional client engagement: a brief,
 * artefacts to review (configs, rulebases, exports, scan results, a draft report), and the model
 * findings an experienced consultant would raise, each tied to the lines that evidence it.
 * Decoys are lines that look alarming but aren't findings, so false positives can be explained.
 */

export type Severity = 'High' | 'Medium' | 'Low';

interface ArtefactBase {
  id: string;
  title: string;
  /** What the artefact is and where it came from. */
  description: string;
}

/** A text artefact (a config, a report draft), reviewed line by line. */
export interface TextArtefact extends ArtefactBase {
  kind: 'text';
  lines: string[];
}

/** A table artefact (a rulebase, an export, scan results), reviewed row by row. */
export interface TableArtefact extends ArtefactBase {
  kind: 'table';
  columns: string[];
  rows: string[][];
}

export type Artefact = TextArtefact | TableArtefact;

/** Lines (text, 1-based) or rows (table, 1-based) of one artefact. */
export interface EvidenceRef {
  artefact: string;
  lines: number[];
}

export interface ModelFinding {
  id: string;
  title: string;
  severity: Severity;
  /** Flagging any of these lines counts as finding it. */
  evidence: EvidenceRef[];
  observation: string;
  risk: string;
  recommendation: string;
  /** Control references, e.g. "ISO/IEC 27001:2022 A.8.22". */
  frameworks: string[];
}

export interface Decoy {
  evidence: EvidenceRef;
  /** Why this isn't a finding. */
  why: string;
}

export interface Case {
  id: string;
  number: number;
  title: string;
  /** One line for the casebook list. */
  summary: string;
  client: string;
  /** The engagement: what the client asked and what you've been given. */
  brief: string;
  scope: string[];
  /** What to do, in this case's terms. */
  task: string;
  artefacts: Artefact[];
  findings: ModelFinding[];
  decoys: Decoy[];
  /** The lesson to take away, shown with the results. */
  takeaway: string;
  /** Lessons this case draws on ("module/topic"). */
  topics: string[];
}

/** A flag the learner placed: "artefactId:line". */
export const flagKey = (artefact: string, line: number) => `${artefact}:${line}`;

export interface CaseResult {
  found: string[];
  missed: string[];
  /** Flags that match no finding; `why` is set when it's a known decoy. */
  falsePositives: { key: string; why?: string }[];
  /** found / findings, 0–1. */
  score: number;
}

/** Scores a review: a finding counts as found if any of its evidence lines is flagged. */
export function scoreCase(c: Case, flags: Iterable<string>): CaseResult {
  const flagged = new Set(flags);
  const keysOf = (refs: EvidenceRef[]) => refs.flatMap((r) => r.lines.map((l) => flagKey(r.artefact, l)));
  const found: string[] = [];
  const missed: string[] = [];
  const explained = new Set<string>();
  for (const f of c.findings) {
    const keys = keysOf(f.evidence);
    keys.forEach((k) => explained.add(k));
    (keys.some((k) => flagged.has(k)) ? found : missed).push(f.id);
  }
  const decoyWhy = new Map<string, string>();
  for (const d of c.decoys)
    for (const l of d.evidence.lines) decoyWhy.set(flagKey(d.evidence.artefact, l), d.why);
  const falsePositives = [...flagged]
    .filter((k) => !explained.has(k))
    .sort()
    .map((key) => ({ key, why: decoyWhy.get(key) || undefined }));
  return { found, missed, falsePositives, score: c.findings.length ? found.length / c.findings.length : 0 };
}

/**
 * The 1-based line of `text` in `lines` (exact match after trimming), or of the nth match.
 * Case files reference evidence by text so line numbers can't drift; it throws if `text` is missing.
 */
export function ln(lines: string[], text: string, nth = 1): number {
  let seen = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]!.trim() === text.trim() && ++seen === nth) return i + 1;
  }
  throw new Error(`Line not found: "${text}" (#${nth})`);
}

/** The 1-based row whose first cell is `first`. */
export function row(rows: string[][], first: string): number {
  const i = rows.findIndex((r) => r[0] === first);
  if (i < 0) throw new Error(`Row not found: "${first}"`);
  return i + 1;
}
