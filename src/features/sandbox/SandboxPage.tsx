import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  ConnectionMode,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
  type NodeProps,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowLeftRight, Monitor, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { SimulationWorkspace } from '@/components/simulation/SimulationWorkspace';
import { Button } from '@/components/ui/primitives';
import { ExplainerFrame, Field, inputClass } from '@/components/explainers/ExplainerFrame';
import { cn } from '@/lib/cn';
import { useSettings } from '@/state/settings';
import {
  connectProblem,
  defaultModel,
  MAX_DEVICES,
  pingScenario,
  validate,
  type SandboxDevice,
  type SandboxKind,
  type SandboxModel,
} from './sandbox-model';

const STORAGE_KEY = 'network-academy:sandbox';

type DeviceNode = Node<{ device: SandboxDevice; problem: boolean }, 'device'>;

function load(): SandboxModel {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const m = JSON.parse(raw) as SandboxModel;
      if (Array.isArray(m.devices) && Array.isArray(m.links)) return m;
    }
  } catch {
    // Private mode or corrupted data: start fresh.
  }
  return defaultModel();
}

function save(m: SandboxModel) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(m));
  } catch {
    // Storage may be unavailable; the sandbox still works for this session.
  }
}

function DeviceNodeView({ data, selected }: NodeProps<DeviceNode>) {
  const d = data.device;
  const Icon = d.kind === 'host' ? Monitor : ArrowLeftRight;
  return (
    <div
      className={cn(
        'flex min-w-24 flex-col items-center gap-0.5 rounded-lg border bg-surface px-3 py-2 text-xs shadow-sm',
        selected
          ? 'border-accent ring-2 ring-accent/40'
          : data.problem
            ? 'border-warn'
            : 'border-border-strong',
      )}
    >
      <Handle type="target" position={Position.Top} className="!size-2.5 !bg-accent" />
      <Icon size={18} className={d.kind === 'host' ? 'text-l3' : 'text-l2'} aria-hidden />
      <span className="font-semibold text-text">{d.label}</span>
      {d.kind === 'host' && (
        <span className="font-mono text-[10px] text-muted">
          {d.ip}/{d.prefix}
        </span>
      )}
      <Handle type="source" position={Position.Bottom} className="!size-2.5 !bg-accent" />
    </div>
  );
}

const nodeTypes = { device: DeviceNodeView };

/** Free-build sandbox v1: hosts and switches, cabled and addressed by the learner, run on the simulation engine. */
export function SandboxPage() {
  return (
    <ReactFlowProvider>
      <Sandbox />
    </ReactFlowProvider>
  );
}

const toNode = (d: SandboxDevice, selected = false): DeviceNode => ({
  id: d.id,
  type: 'device',
  position: { x: d.x, y: d.y },
  selected,
  data: { device: d, problem: false },
});

function Sandbox() {
  const [initial] = useState(load);
  // React Flow's node objects are the source of truth for positions and selection (they also
  // carry the measured sizes React Flow needs); the sandbox model is derived from them.
  const [nodes, setNodes] = useState<DeviceNode[]>(() => initial.devices.map((d) => toNode(d)));
  const [links, setLinks] = useState(initial.links);
  const [notice, setNotice] = useState<string | null>(null);
  const [from, setFrom] = useState<string>('');
  const [to, setTo] = useState<string>('');
  const [count, setCount] = useState(2);
  const [runKey, setRunKey] = useState(0);
  const [ran, setRan] = useState<{ model: SandboxModel; from: string; to: string; count: number } | null>(
    null,
  );
  const theme = useSettings((s) => s.theme);
  const { fitView } = useReactFlow();

  const model = useMemo<SandboxModel>(
    () => ({
      devices: nodes.map((n) => ({
        ...n.data.device,
        x: Math.round(n.position.x),
        y: Math.round(n.position.y),
      })),
      links,
    }),
    [nodes, links],
  );
  useEffect(() => save(model), [model]);

  const problems = useMemo(() => validate(model), [model]);
  const problemDevices = new Set(problems.map((p) => p.device));
  const hosts = model.devices.filter((d) => d.kind === 'host');
  const selected = nodes.find((n) => n.selected)?.id ?? null;
  const sel = model.devices.find((d) => d.id === selected) ?? null;

  const shownNodes = nodes.map((n) =>
    n.data.problem === problemDevices.has(n.id)
      ? n
      : { ...n, data: { ...n.data, problem: problemDevices.has(n.id) } },
  );
  const edges: Edge[] = links.map((l) => ({ id: l.id, source: l.a, target: l.b, type: 'straight' }));

  const onNodesChange = useCallback((changes: NodeChange<DeviceNode>[]) => {
    setNodes((ns) => {
      const next = applyNodeChanges(changes, ns);
      const ids = new Set(next.map((n) => n.id));
      setLinks((ls) => ls.filter((l) => ids.has(l.a) && ids.has(l.b)));
      return next;
    });
  }, []);

  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
    setLinks((ls) =>
      applyEdgeChanges(
        changes,
        ls.map((l) => ({ id: l.id, source: l.a, target: l.b })),
      ).map((e) => ({ id: e.id, a: e.source, b: e.target })),
    );
  }, []);

  const onConnect = useCallback(
    (c: Connection) => {
      const problem = connectProblem(model, c.source, c.target);
      if (problem) {
        setNotice(problem);
        return;
      }
      setNotice(null);
      setLinks((ls) => [...ls, { id: `l${Date.now()}`, a: c.source, b: c.target }]);
    },
    [model],
  );

  const add = (kind: SandboxKind) => {
    if (model.devices.length >= MAX_DEVICES) {
      setNotice(`The sandbox holds up to ${MAX_DEVICES} devices.`);
      return;
    }
    const used = new Set(model.devices.map((d) => d.label));
    const name = (k: number) => (kind === 'host' ? `PC-${k}` : `SW${k}`);
    let i = 1;
    while (used.has(name(i))) i++;
    const usedIps = new Set(model.devices.map((d) => d.ip));
    let host = 11;
    while (usedIps.has(`192.168.50.${host}`)) host++;
    const d: SandboxDevice = {
      id: `${kind[0]}${Date.now()}`,
      kind,
      label: name(i),
      // To the right of everything already placed, on the switch row or the host row.
      x: model.devices.length ? Math.max(...model.devices.map((x) => x.x)) + 170 : 100,
      y: kind === 'switch' ? 60 : 260,
      ...(kind === 'host' ? { ip: `192.168.50.${host}`, prefix: 24 } : {}),
    };
    setNodes((ns) => [...ns.map((n) => (n.selected ? { ...n, selected: false } : n)), toNode(d, true)]);
    // Bring the new device into view once React Flow has measured it.
    setTimeout(() => void fitView({ padding: 0.3, duration: 200 }), 50);
  };

  const update = (id: string, patch: Partial<SandboxDevice>) =>
    setNodes((ns) =>
      ns.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, device: { ...n.data.device, ...patch } } } : n,
      ),
    );

  const remove = (id: string) => {
    setNodes((ns) => ns.filter((n) => n.id !== id));
    setLinks((ls) => ls.filter((l) => l.a !== id && l.b !== id));
  };

  const resetAll = () => {
    const m = defaultModel();
    setNodes(m.devices.map((d) => toNode(d)));
    setLinks(m.links);
    setRan(null);
    setNotice(null);
  };

  const run = () => {
    const src = from || hosts[0]?.id;
    const dst = to || hosts.find((h) => h.id !== src)?.ip;
    if (!src || !dst) return;
    setRan({ model, from: src, to: dst, count });
    setRunKey((k) => k + 1);
  };

  // `ran` is a new object on every Run, so the scenario (and the workspace, keyed by runKey) start fresh.
  const scenario = useMemo(() => (ran ? pingScenario(ran.model, ran.from, ran.to, ran.count) : null), [ran]);

  return (
    <div className="mx-auto max-w-6xl" data-testid="sandbox">
      <h1 className="text-2xl font-semibold tracking-tight">Sandbox</h1>
      <p className="mt-1 text-muted">
        Build your own network: add hosts and switches, drag from a device’s bottom dot to another device to
        cable them, set addresses, then send pings and watch them on the same engine as the lessons. Your
        network is saved in this browser.
      </p>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => add('host')}>
              <Plus size={14} /> Host
            </Button>
            <Button onClick={() => add('switch')}>
              <Plus size={14} /> Switch
            </Button>
            <Button variant="ghost" onClick={resetAll}>
              <RotateCcw size={14} /> Reset
            </Button>
            <span className="text-xs text-faint">Select a cable and press Backspace to remove it.</span>
          </div>
          <div
            className="h-[26rem] overflow-hidden rounded-lg border border-border"
            aria-label="Sandbox canvas"
          >
            <ReactFlow
              nodes={shownNodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              connectionMode={ConnectionMode.Loose}
              colorMode={theme}
              fitView
              fitViewOptions={{ padding: 0.3 }}
              proOptions={{ hideAttribution: false }}
            >
              <Background />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
          {notice && (
            <p className="text-sm text-warn" role="status">
              {notice}
            </p>
          )}
        </div>

        <aside className="flex flex-col gap-3">
          <ExplainerFrame title={sel ? `Configure ${sel.label}` : 'Configure'}>
            {!sel && <p className="text-sm text-muted">Select a device to configure it.</p>}
            {sel && (
              <div className="flex flex-col gap-2">
                <Field label="Name">
                  <input
                    className={inputClass}
                    value={sel.label}
                    onChange={(e) => update(sel.id, { label: e.target.value.slice(0, 16) })}
                  />
                </Field>
                {sel.kind === 'host' && (
                  <>
                    <Field label="IPv4 address">
                      <input
                        className={inputClass}
                        value={sel.ip ?? ''}
                        onChange={(e) => update(sel.id, { ip: e.target.value.trim() })}
                        spellCheck={false}
                      />
                    </Field>
                    <Field label="Prefix length (/n)">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        className={inputClass}
                        value={sel.prefix ?? ''}
                        onChange={(e) => update(sel.id, { prefix: Number(e.target.value) })}
                      />
                    </Field>
                    <Field label="Default gateway (optional)">
                      <input
                        className={inputClass}
                        value={sel.gateway ?? ''}
                        onChange={(e) => update(sel.id, { gateway: e.target.value.trim() })}
                        spellCheck={false}
                      />
                    </Field>
                  </>
                )}
                <Button variant="ghost" onClick={() => remove(sel.id)}>
                  <Trash2 size={14} /> Delete {sel.label}
                </Button>
              </div>
            )}
          </ExplainerFrame>

          <ExplainerFrame title="Send a ping">
            <div className="flex flex-col gap-2">
              <Field label="From">
                <select
                  className={inputClass}
                  value={from || hosts[0]?.id || ''}
                  onChange={(e) => setFrom(e.target.value)}
                >
                  {hosts.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="To (IPv4 address)">
                <input
                  className={inputClass}
                  value={to}
                  placeholder={hosts.find((h) => h.id !== (from || hosts[0]?.id))?.ip ?? '192.168.50.12'}
                  onChange={(e) => setTo(e.target.value.trim())}
                  spellCheck={false}
                />
              </Field>
              <Field label="Count">
                <select
                  className={inputClass}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                >
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
              <Button variant="primary" onClick={run} disabled={problems.length > 0 || hosts.length === 0}>
                <Play size={14} /> Run
              </Button>
            </div>
          </ExplainerFrame>

          {problems.length > 0 && (
            <div className="rounded-lg border border-warn/50 bg-warn/8 p-3 text-sm" role="status">
              <p className="font-medium">Fix these first:</p>
              <ul className="mt-1 list-disc pl-5 text-muted">
                {problems.map((p) => (
                  <li key={p.message}>{p.message}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {scenario && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">{scenario.title}</h2>
          <SimulationWorkspace key={runKey} scenarioId="sandbox" scenario={scenario} />
        </section>
      )}
    </div>
  );
}
