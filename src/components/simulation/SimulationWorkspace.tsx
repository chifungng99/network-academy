import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Compass, Download, ListChecks } from 'lucide-react';
import {
  buildPcapng,
  packetRows,
  runScenario,
  type EthernetFrame,
  type PacketRow,
  type ScenarioDef,
  type ScenarioRun,
} from '@/engine';
import { TopologyCanvas } from '@/components/diagram/TopologyCanvas';
import { ZoomFrame } from '@/components/diagram/ZoomFrame';
import { Button, Panel, Tabs } from '@/components/ui/primitives';
import { getScenario } from '@/scenarios';
import { useProgress } from '@/state/progress';
import { useSettings } from '@/state/settings';
import { useReducedMotion } from '@/lib/use-reduced-motion';
import { cn } from '@/lib/cn';
import { downloadFile } from '@/lib/download';
import { playCue } from '@/lib/sound';
import { readingTimeMs, speak, speechAvailable, stopSpeaking } from '@/lib/speech';
import { AnimationControls } from './AnimationControls';
import { DeviceInspector } from './DeviceInspector';
import { LayersView } from './LayersView';
import { PacketInspector } from './PacketInspector';
import { PacketList } from './PacketList';
import { PlaybackController, usePlayback } from './playback';
import { SequenceView } from './SequenceView';
import { StepPanel } from './StepPanel';

export type DiagramView = 'topology' | 'sequence' | 'layers';

/**
 * The simulation centrepiece: topology/sequence views, step explanation with prediction
 * checkpoints, playback controls, packet list, packet inspector and device tables — all views of
 * one engine trace.
 */
export function SimulationWorkspace({
  scenarioId,
  topicKey,
  keyMoments: keyMomentsDefault = false,
  view: initialView = 'topology',
  scenario: scenarioDef,
}: {
  scenarioId: string;
  /** Run this scenario instead of looking `scenarioId` up in the registry (used by the sandbox). */
  scenario?: ScenarioDef;
  topicKey?: string;
  /** Start in "key moments" mode (only narrated steps are played). */
  keyMoments?: boolean;
  /** Which diagram view to open with. */
  view?: DiagramView;
}) {
  const scenario = scenarioDef ?? getScenario(scenarioId);
  const [variantId, setVariantId] = useState<string | null>(null);
  const run = useMemo(() => runScenario(scenario, variantId), [scenario, variantId]);
  const rows = useMemo(() => packetRows(run.trace), [run]);

  const speed = useSettings((s) => s.speed);
  const setSpeed = useSettings((s) => s.setSpeed);
  const completeSimulation = useProgress((s) => s.completeSimulation);
  const answerCheckpoint = useProgress((s) => s.answerCheckpoint);
  const reducedMotion = useReducedMotion();
  const [keyMoments, setKeyMoments] = useState(keyMomentsDefault);
  const keySteps = useMemo(() => [...run.narration.keys()], [run]);

  const controller = useMemo(
    () =>
      new PlaybackController({
        steps: run.trace.steps,
        checkpoints: run.checkpoints,
        speed,
        keySteps,
        keyMoments,
        onCheckpointAnswered: (cp, _chosen, correct) => {
          playCue(correct ? 'correct' : 'wrong');
          answerCheckpoint(`${scenarioId}${variantId ? `~${variantId}` : ''}`, cp.checkpoint.id, correct);
        },
        // Completing the default scenario (with its checkpoints) counts towards the topic.
        onComplete: () => {
          if (topicKey && !variantId) completeSimulation(topicKey, scenarioId);
        },
      }),
    // Speed is applied separately below: recreating the controller would reset playback.
    [run],
  );
  useEffect(() => () => controller.destroy(), [controller]);
  useEffect(() => controller.setSpeed(speed), [controller, speed]);
  useEffect(() => controller.setKeyMoments(keyMoments), [controller, keyMoments]);

  const index = usePlayback(controller, (s) => s.index);
  const progress = usePlayback(controller, (s) => s.progress);
  const playing = usePlayback(controller, (s) => s.playing);
  const checkpoint = usePlayback(controller, (s) => s.checkpoint);
  const completed = usePlayback(controller, (s) => s.completed);

  // A soft cue when a prediction appears.
  const pendingCheckpoint =
    checkpoint && checkpoint.chosen === undefined ? checkpoint.cp.checkpoint.id : null;
  useEffect(() => {
    if (pendingCheckpoint) playCue('checkpoint');
  }, [pendingCheckpoint]);

  // Guided mode: play the key moments, holding on each narrated one long enough to read it (or
  // while it is read aloud), then carry on. Predictions still stop playback as usual.
  const readAloud = useSettings((s) => s.readAloud);
  const [guided, setGuided] = useState(false);
  const hold = useRef<{ index: number; timer: number | null; cancelled: boolean } | null>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const cancelHold = useCallback(() => {
    if (!hold.current) return;
    hold.current.cancelled = true;
    if (hold.current.timer !== null) window.clearTimeout(hold.current.timer);
    hold.current = null;
    stopSpeaking();
  }, []);
  useEffect(() => {
    if (guided) setKeyMoments(true);
    else cancelHold();
  }, [guided, cancelHold]);
  const settled = progress >= 1;
  useEffect(() => {
    if (!guided || !settled || !playingRef.current || hold.current?.index === index) return;
    const n = run.narration.get(index);
    if (!n) return;
    cancelHold();
    controller.pause();
    const h: { index: number; timer: number | null; cancelled: boolean } = {
      index,
      timer: null,
      cancelled: false,
    };
    hold.current = h;
    const resume = () => {
      if (!h.cancelled && hold.current === h) {
        hold.current = null;
        controller.play();
      }
    };
    if (readAloud && speechAvailable()) void speak(`${n.title}. ${n.body}`).then(resume);
    else h.timer = window.setTimeout(resume, readingTimeMs(`${n.title} ${n.body}`));
  }, [guided, settled, index, run, controller, readAloud, cancelHold]);
  useEffect(() => () => cancelHold(), [cancelHold]);

  const step = index >= 0 ? run.trace.steps[index] : undefined;
  const world = step?.state ?? run.trace.initial;
  const visibleRows = useMemo(() => rows.filter((r) => r.stepIndex <= index), [rows, index]);

  const [view, setView] = useState<DiagramView>(initialView);
  const [bottom, setBottom] = useState<'packet' | 'device'>('packet');
  const [pinnedRow, setPinnedRow] = useState<PacketRow | null>(null);
  const [pinnedDevice, setPinnedDevice] = useState<string | null>(null);
  const [showAssumptions, setShowAssumptions] = useState(false);

  // Reset selections when the scenario variant changes.
  useEffect(() => {
    setPinnedRow(null);
    setPinnedDevice(null);
  }, [run]);

  const followFrame: EthernetFrame | null = step?.frame ?? step?.transmissions?.[0]?.frame ?? null;
  const inspected = pinnedRow ? pinnedRow.transmission.frame : followFrame;
  const inspectedCaption = pinnedRow
    ? `Frame ${pinnedRow.no} · seen on ${pinnedRow.where}`
    : followFrame
      ? `Current step’s frame`
      : undefined;
  const deviceId = pinnedDevice ?? step?.device ?? run.trace.topology.devices[0]!.id;

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select, textarea')) return;
      if (e.key === ' ') {
        e.preventDefault();
        cancelHold();
        controller.toggle();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        controller.stepForward();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        controller.stepBack();
      } else if (e.key === 'r' || e.key === 'R') {
        controller.reset();
      }
    },
    [controller, cancelHold],
  );

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      className="not-prose @container my-6 flex flex-col gap-2 rounded-xl border border-border bg-canvas p-2 outline-none focus-visible:ring-2 focus-visible:ring-accent"
      // A labelled region, so screen readers announce it (and its keys) and can jump to it. It takes
      // Space and the arrow keys itself, so it handles keys despite not being a form control.
      role="region"
      tabIndex={0}
      onKeyDown={onKey}
      aria-label={`Simulation: ${scenario.title}. Space to play, arrow keys to step.`}
      data-testid="simulation"
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-1">
        <Tabs<DiagramView>
          label="Diagram view"
          value={view}
          onChange={setView}
          items={[
            { id: 'topology', label: 'Topology' },
            { id: 'sequence', label: 'Sequence' },
            { id: 'layers', label: 'Layers' },
          ]}
        />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {(scenario.variants?.length ?? 0) > 0 && (
            <>
              <label htmlFor={`variant-${scenarioId}`} className="text-xs text-muted">
                What if…
              </label>
              <select
                id={`variant-${scenarioId}`}
                value={variantId ?? ''}
                onChange={(e) => setVariantId(e.target.value || null)}
                className="max-w-[16rem] rounded border border-border bg-surface-2 px-2 py-1 text-xs"
              >
                <option value="">{scenario.defaultLabel ?? 'Default: everything starts empty'}</option>
                {scenario.variants?.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </>
          )}
          <button
            type="button"
            aria-pressed={guided}
            onClick={() => {
              const on = !guided;
              setGuided(on);
              if (on) {
                cancelHold();
                controller.play();
              }
            }}
            title="Plays the key moments and pauses on each one long enough to read it — or reads it aloud, if Read aloud is on."
            className={cn(
              'inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors',
              guided
                ? 'border-accent bg-accent/12 text-accent'
                : 'border-border bg-surface-2 text-muted hover:border-border-strong hover:text-text',
            )}
          >
            <Compass size={14} /> Guided
          </button>
          <label
            className="flex items-center gap-1.5 text-xs text-muted"
            title="Play only the narrated moments. Everything in between still happens and appears in the packet list."
          >
            <input
              type="checkbox"
              checked={keyMoments}
              onChange={(e) => setKeyMoments(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            Key moments only
          </label>
          <Button
            variant="secondary"
            onClick={() => setShowAssumptions((s) => !s)}
            aria-expanded={showAssumptions}
            className="text-xs"
          >
            <ListChecks size={14} /> Assumptions
          </Button>
        </div>
      </div>

      <ChapterTrack run={run} index={index} onJump={(i) => controller.seek(i)} />

      {showAssumptions && (
        <div className="rounded-lg border border-border bg-surface p-3 text-sm">
          <p className="mb-1.5 text-2xs font-semibold tracking-[0.08em] text-muted uppercase">
            Assumptions used in this simulation
          </p>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            {run.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Diagram + step panel */}
      <div className="grid gap-2 @[60rem]:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface/40">
          <div
            className={
              view === 'layers'
                ? 'relative min-h-56 @[60rem]:aspect-[800/460]'
                : 'canvas-grid relative aspect-[800/460] min-h-56'
            }
          >
            {view === 'topology' ? (
              <ZoomFrame
                width={800}
                height={460}
                label="Network diagram"
                reducedMotion={reducedMotion}
                focus={step ? run.trace.topology.devices.find((d) => d.id === step.device)?.position : null}
              >
                <TopologyCanvas
                  topology={run.trace.topology}
                  step={step}
                  progress={progress}
                  reducedMotion={reducedMotion}
                  selectedDevice={pinnedDevice}
                  onSelectDevice={(id) => {
                    setPinnedDevice(id);
                    setBottom('device');
                  }}
                />
              </ZoomFrame>
            ) : view === 'layers' ? (
              <div className="@[60rem]:absolute @[60rem]:inset-0">
                <LayersView
                  topology={run.trace.topology}
                  step={step}
                  progress={reducedMotion ? 1 : progress}
                />
              </div>
            ) : (
              <SequenceView
                topology={run.trace.topology}
                rows={visibleRows}
                currentStep={index}
                onSelectRow={(r) => {
                  setPinnedRow(r);
                  setBottom('packet');
                }}
              />
            )}
          </div>
          {view !== 'layers' && <Legend />}
        </div>
        <Panel
          className="max-h-[32rem] @[60rem]:h-0 @[60rem]:max-h-none @[60rem]:min-h-full"
          bodyClassName="overflow-auto"
        >
          <StepPanel
            run={run}
            step={step}
            total={run.trace.steps.length}
            checkpoint={checkpoint}
            completed={completed}
            onAnswer={(id) => controller.answer(id)}
            onContinue={() => controller.continueAfterCheckpoint()}
          />
        </Panel>
      </div>

      <AnimationControls
        index={index}
        total={run.trace.steps.length}
        playing={playing}
        speed={speed}
        blocked={checkpoint !== null}
        checkpointSteps={run.checkpoints.map((c) => c.stepIndex)}
        onToggle={() => {
          cancelHold();
          controller.toggle();
        }}
        onBack={() => controller.stepBack()}
        onForward={() => controller.stepForward()}
        onSeek={(i) => controller.seek(i)}
        onReset={() => controller.reset()}
        onSpeed={setSpeed}
      />

      {/* Packet list + inspectors */}
      <div className="grid gap-2 @[48rem]:grid-cols-2">
        <Panel
          title="Packet list — every frame on every link"
          className="h-72 @[48rem]:h-[26rem]"
          actions={
            <button
              type="button"
              disabled={visibleRows.length === 0}
              onClick={() => {
                const topo = run.trace.topology;
                const names = Object.fromEntries(
                  topo.links.map((l) => [
                    l.id,
                    `${l.id}: ${l.a.device} ${l.a.iface} – ${l.b.device} ${l.b.iface}`,
                  ]),
                );
                const bytes = buildPcapng(
                  visibleRows.map((r) => ({
                    time: r.time,
                    frame: r.transmission.frame,
                    link: r.transmission.link,
                  })),
                  names,
                  {
                    comments: visibleRows.map(
                      (r) => `Step ${r.stepIndex + 1}: ${run.trace.steps[r.stepIndex]?.summary ?? ''}`,
                    ),
                  },
                );
                downloadFile(
                  bytes,
                  `${scenarioId}${variantId ? `-${variantId}` : ''}.pcapng`,
                  'application/octet-stream',
                );
              }}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-2xs text-muted hover:bg-surface-2 hover:text-text disabled:opacity-40"
              title="Save the frames so far as a capture file you can open in Wireshark"
            >
              <Download size={13} aria-hidden="true" /> .pcapng
            </button>
          }
        >
          <PacketList
            rows={visibleRows}
            currentStep={index}
            selectedNo={pinnedRow?.no ?? null}
            onSelect={(r) => {
              setPinnedRow(r);
              setBottom('packet');
            }}
          />
        </Panel>
        <Panel
          className="h-[30rem] @[48rem]:h-[26rem]"
          titleAs="div"
          title={
            <Tabs<'packet' | 'device'>
              label="Inspector"
              value={bottom}
              onChange={setBottom}
              items={[
                { id: 'packet', label: 'Packet inspector' },
                { id: 'device', label: 'Device tables' },
              ]}
            />
          }
          actions={
            bottom === 'packet' && pinnedRow ? (
              <Button variant="ghost" className="text-xs" onClick={() => setPinnedRow(null)}>
                Follow simulation
              </Button>
            ) : bottom === 'device' && pinnedDevice ? (
              <Button variant="ghost" className="text-xs" onClick={() => setPinnedDevice(null)}>
                Follow simulation
              </Button>
            ) : null
          }
        >
          {bottom === 'packet' ? (
            <PacketInspector
              key={inspected ? JSON.stringify(inspected) : 'none'}
              frame={inspected}
              caption={inspectedCaption}
            />
          ) : (
            <DeviceInspector
              topology={run.trace.topology}
              world={world}
              deviceId={deviceId}
              changes={step?.changes ?? []}
              nowMs={step?.time ?? 0}
              onSelect={setPinnedDevice}
            />
          )}
        </Panel>
      </div>
    </div>
  );
}

function Legend() {
  const item = (colour: string, label: string, dashed = false) => (
    <span className="flex items-center gap-1">
      <span
        className="inline-block h-2.5 w-4 rounded-sm border-2"
        style={{
          borderColor: colour,
          borderStyle: dashed ? 'dashed' : 'solid',
          background: `color-mix(in srgb, ${colour} 25%, transparent)`,
        }}
      />
      {label}
    </span>
  );
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border bg-surface px-3 py-1.5 text-2xs text-muted">
      {item('var(--l2)', 'Layer 2 (ARP)')}
      {item('var(--l3)', 'Layer 3 (IP/ICMP)')}
      {item('var(--text-muted)', 'Broadcast / flooded', true)}
      <span className="ml-auto text-faint">Click a device to see its tables</span>
    </div>
  );
}

/**
 * The narrated moments as a track of chapters: the story of the run at a glance. Jumping forward
 * still stops at any unanswered prediction on the way (the controller enforces it).
 */
function ChapterTrack({ run, index, onJump }: { run: ScenarioRun; index: number; onJump(i: number): void }) {
  const chapters = [...run.narration.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([stepIndex, n]) => ({ stepIndex, title: n.title }));
  if (chapters.length < 2) return null;
  const current = chapters.reduce((c, ch, i) => (ch.stepIndex <= index ? i : c), -1);
  return (
    <ol aria-label="Chapters" className="flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
      {chapters.map((ch, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={ch.stepIndex} className="shrink-0">
            <button
              type="button"
              onClick={() => onJump(ch.stepIndex)}
              aria-current={now ? 'step' : undefined}
              title={ch.title}
              className={cn(
                'flex max-w-[13rem] items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors',
                now && 'border-accent bg-accent/12 font-medium text-text',
                done && 'border-ok/40 bg-ok/8 text-muted hover:text-text',
                !now &&
                  !done &&
                  'border-border bg-surface text-muted hover:border-border-strong hover:text-text',
              )}
            >
              <span
                aria-hidden="true"
                className={cn('font-mono text-2xs', now ? 'text-accent' : done ? 'text-ok' : 'text-faint')}
              >
                {done ? '✓' : String(i + 1).padStart(2, '0')}
              </span>
              <span className="truncate">{ch.title}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
