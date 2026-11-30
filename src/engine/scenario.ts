/**
 * Scenarios: a topology + starting state + user actions, plus the teaching layer (narration,
 * prediction checkpoints, what-if variants, assumptions).
 *
 * Narration and checkpoints attach to trace steps by MATCHING step properties, never by step
 * number. If engine behaviour changes so that a matcher no longer finds its step, the scenario
 * integrity tests fail instead of the UI silently describing the wrong event.
 */
import type { InitialStateOverrides, ScheduledAction } from './core/simulator';
import { simulate } from './core/simulator';
import type { DeviceId, StepKind, Topology, Trace, TraceStep } from './core/types';
import { hostBehaviour } from './devices/host';
import { routerBehaviour } from './devices/router';
import { switchBehaviour } from './devices/switch';
import { pduLabel, type PduLabel } from './pdu/types';

export const defaultBehaviours = {
  host: hostBehaviour,
  server: hostBehaviour,
  switch: switchBehaviour,
  router: routerBehaviour,
};

export interface StepMatcher {
  kind?: StepKind | StepKind[];
  device?: DeviceId;
  pdu?: PduLabel;
  rule?: string;
  /** 1-based: which of the matching steps (default: first). */
  nth?: number;
}

export interface Narration {
  match: StepMatcher;
  title: string;
  /** Teaching text. Plain text; blank lines separate paragraphs. */
  body: string;
  /** Only use in these runs ('default' = no variant). Variant-specific entries take priority. */
  variants?: string[];
  /** Never use in these runs (for text that would be untrue there). */
  exceptVariants?: string[];
}

/** Whether a narration entry applies to the given run ('default' when no variant is selected). */
export function narrationApplies(n: Narration, runId: string): boolean {
  if (n.variants && !n.variants.includes(runId)) return false;
  if (n.exceptVariants?.includes(runId)) return false;
  return true;
}

export interface CheckpointOption {
  id: string;
  label: string;
}

export interface Checkpoint {
  id: string;
  /** The simulation pauses *before* revealing this step. */
  match: StepMatcher;
  prompt: string;
  options: CheckpointOption[];
  /**
   * Derives the correct option from the actual trace step (and, for diagnosis questions, the whole
   * trace), so the answer can never drift from the engine.
   */
  answer: (step: TraceStep, trace: Trace) => string;
  explanation: string;
  /** Only ask in these runs ('default' = no variant). */
  variants?: string[];
  /** Never ask in these runs (when the question's premise would be false there). */
  exceptVariants?: string[];
}

export interface Variant {
  id: string;
  label: string;
  description: string;
  initial?: InitialStateOverrides;
  patchTopology?: (t: Topology) => Topology;
  actions?: ScheduledAction[];
  /** Extra assumptions specific to this variant. */
  assumptions?: string[];
}

export interface ScenarioDef {
  id: string;
  title: string;
  summary: string;
  topology: Topology;
  actions: ScheduledAction[];
  initial?: InitialStateOverrides;
  assumptions: string[];
  narration: Narration[];
  checkpoints: Checkpoint[];
  variants?: Variant[];
  /** Label for the default run in the what-if menu (default: "Default: everything starts empty"). */
  defaultLabel?: string;
  seed?: number;
  /** Step limit for the run (default 500). With `stopAtLimit`, the run ends gracefully there (loops). */
  maxSteps?: number;
  stopAtLimit?: boolean;
  /** End of the run in ms (for scenarios with periodic protocol messages). */
  untilMs?: number;
}

export function defineScenario(def: ScenarioDef): ScenarioDef {
  return def;
}

export interface ResolvedCheckpoint {
  checkpoint: Checkpoint;
  stepIndex: number;
  correct: string;
}

export interface ScenarioRun {
  scenario: ScenarioDef;
  variant: Variant | null;
  trace: Trace;
  assumptions: string[];
  /** Narration keyed by step index. */
  narration: Map<number, Narration>;
  checkpoints: ResolvedCheckpoint[];
}

export function stepMatches(step: TraceStep, m: StepMatcher): boolean {
  if (m.kind && !(Array.isArray(m.kind) ? m.kind.includes(step.kind) : m.kind === step.kind)) return false;
  if (m.device && m.device !== step.device) return false;
  if (m.rule && m.rule !== step.decision?.rule) return false;
  if (m.pdu && (!step.frame || pduLabel(step.frame) !== m.pdu)) return false;
  return true;
}

export function findStep(trace: Trace, m: StepMatcher): TraceStep | undefined {
  const all = trace.steps.filter((s) => stepMatches(s, m));
  return all[(m.nth ?? 1) - 1];
}

export function runScenario(def: ScenarioDef, variantId?: string | null): ScenarioRun {
  const variant = variantId ? (def.variants?.find((v) => v.id === variantId) ?? null) : null;
  if (variantId && !variant) throw new Error(`Scenario ${def.id} has no variant "${variantId}"`);
  const topology = variant?.patchTopology ? variant.patchTopology(def.topology) : def.topology;
  const trace = simulate(topology, {
    actions: variant?.actions ?? def.actions,
    initial: variant?.initial ?? def.initial,
    seed: def.seed ?? 7,
    behaviours: defaultBehaviours,
    maxSteps: def.maxSteps,
    untilMs: def.untilMs,
    onStepLimit: def.stopAtLimit ? 'stop' : 'throw',
  });

  const narration = new Map<number, Narration>();
  const runId = variant?.id ?? 'default';
  // Variant-specific narration first, so it wins over general entries for the same step.
  const applicable = def.narration
    .filter((n) => narrationApplies(n, runId))
    .sort((a, b) => Number(Boolean(b.variants)) - Number(Boolean(a.variants)));
  for (const n of applicable) {
    const step = findStep(trace, n.match);
    if (step && !narration.has(step.index)) narration.set(step.index, n);
  }
  const checkpoints: ResolvedCheckpoint[] = [];
  for (const c of def.checkpoints) {
    if ((c.variants && !c.variants.includes(runId)) || c.exceptVariants?.includes(runId)) continue;
    const step = findStep(trace, c.match);
    if (step) checkpoints.push({ checkpoint: c, stepIndex: step.index, correct: c.answer(step, trace) });
  }
  checkpoints.sort((a, b) => a.stepIndex - b.stepIndex);

  return {
    scenario: def,
    variant,
    trace,
    assumptions: [...def.assumptions, ...(variant?.assumptions ?? [])],
    narration,
    checkpoints,
  };
}
