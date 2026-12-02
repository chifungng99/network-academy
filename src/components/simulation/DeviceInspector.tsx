import { Ipv6Tables } from './Ipv6Tables';
import { OspfTables } from './OspfTables';
import { useState, type ReactNode } from 'react';
import { terminalCommands } from './terminal';
import {
  aclEntryText,
  aclHeading,
  FACT_LINE,
  specFacts,
  ruleText,
  seqOf,
  SYSLOG_SEVERITY,
  describeRoute,
  formatPortId,
  parseCidr,
  routeCode,
  prefixToMask,
  toCiscoMac,
  toWindowsMac,
  type DeviceSpec,
  type HostState,
  type StateChange,
  type RouterState,
  type SwitchState,
  type Topology,
  type WorldState,
} from '@/engine';
import { cn } from '@/lib/cn';

/**
 * Shows a device's live tables at the current step, formatted the way the real tools show them
 * (Windows `arp -a`, Cisco `show mac address-table`), with rows changed by this step highlighted.
 */
export function DeviceInspector({
  topology,
  world,
  deviceId,
  changes,
  nowMs = 0,
  onSelect,
}: {
  topology: Topology;
  world: WorldState;
  deviceId: string;
  changes: StateChange[];
  /** Simulation time of the current step (ARP ages in the Terminal view). */
  nowMs?: number;
  onSelect(id: string): void;
}) {
  const device = topology.devices.find((d) => d.id === deviceId) ?? topology.devices[0]!;
  const state = world[device.id]!;
  const mine = changes.filter((c) => c.device === device.id);
  const [view, setView] = useState<'tables' | 'terminal'>(readView);
  const choose = (v: 'tables' | 'terminal') => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* storage unavailable: the choice lasts for this page only */
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className="flex shrink-0 flex-wrap gap-1 border-b border-border p-1.5"
        role="tablist"
        aria-label="Device"
      >
        {topology.devices.map((d) => (
          <button
            key={d.id}
            type="button"
            role="tab"
            aria-selected={d.id === device.id}
            onClick={() => onSelect(d.id)}
            className={cn(
              'rounded px-2 py-0.5 text-xs font-medium',
              d.id === device.id
                ? 'bg-accent text-accent-contrast'
                : 'bg-surface-2 text-muted hover:text-text',
            )}
          >
            {d.label}
            {changes.some((c) => c.device === d.id) && (
              <span
                className="ml-1 inline-block size-1.5 rounded-full bg-warn align-middle"
                aria-label="changed"
              />
            )}
          </button>
        ))}
      </div>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-2 py-1">
        <span className="truncate text-2xs text-faint">{device.model}</span>
        <div role="group" aria-label="Device view" className="flex rounded-md border border-border p-0.5">
          {(['tables', 'terminal'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => choose(v)}
              className={cn(
                'rounded px-2 py-0.5 text-2xs font-medium',
                view === v ? 'bg-surface-3 text-text' : 'text-muted hover:text-text',
              )}
            >
              {v === 'tables' ? 'Tables' : 'Terminal'}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3 text-xs" tabIndex={0}>
        {view === 'terminal' ? (
          <TerminalView key={device.id} topology={topology} device={device} state={state} nowMs={nowMs} />
        ) : state.kind === 'switch' ? (
          <SwitchView topology={topology} device={device} state={state} changes={mine} />
        ) : state.kind === 'router' ? (
          <RouterView topology={topology} device={device} state={state} changes={mine} />
        ) : (
          <HostView device={device} state={state} changes={mine} />
        )}
      </div>
    </div>
  );
}

/** Interface error counters, shown only once a port has counted an error. */
function ErrorCounters({
  device,
  state,
  changes,
}: {
  device: DeviceSpec;
  state: WorldState[string];
  changes: StateChange[];
}) {
  const rows = Object.entries(state.ifErrors ?? {});
  if (!rows.length) return null;
  return (
    <Section
      title="Interface errors"
      hint={
        state.kind === 'host'
          ? 'Get-NetAdapterStatistics'
          : `${device.label}# show interfaces counters errors`
      }
    >
      <table className="w-full font-mono">
        <thead className="text-left text-faint">
          <tr>
            <th className="py-0.5 pr-3 font-normal">Interface</th>
            <th className="py-0.5 pr-3 font-normal">CRC (input errors)</th>
            <th className="py-0.5 font-normal">Late collisions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([id, e]) => {
            const ch = changes.find((c) => c.table === 'counters' && c.key === id);
            return (
              <tr key={id} className={cn(ch && 'bg-changed')}>
                <td className="py-0.5 pr-3">{id}</td>
                <td className={cn('py-0.5 pr-3', e.crc > 0 && 'text-warn')}>{e.crc}</td>
                <td className={cn('py-0.5', e.lateCollisions > 0 && 'text-warn')}>
                  {e.lateCollisions}
                  {ch && <ChangeTag op={ch.op} />}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Section>
  );
}

const VIEW_KEY = 'na.deviceView';
function readView(): 'tables' | 'terminal' {
  try {
    return localStorage.getItem(VIEW_KEY) === 'terminal' ? 'terminal' : 'tables';
  } catch {
    return 'tables';
  }
}

/** The device's state as command output: pick a command, read what the real device would print. */
function TerminalView({
  topology,
  device,
  state,
  nowMs,
}: {
  topology: Topology;
  device: DeviceSpec;
  state: WorldState[string];
  nowMs: number;
}) {
  const commands = terminalCommands(topology, device, state, nowMs);
  const [picked, setPicked] = useState(0);
  const cmd = commands[Math.min(picked, commands.length - 1)]!;
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1" role="group" aria-label={`Commands on ${device.label}`}>
        {commands.map((c, i) => (
          <button
            key={c.command}
            type="button"
            aria-pressed={c === cmd}
            onClick={() => setPicked(i)}
            title={c.command}
            className={cn(
              'max-w-full truncate rounded border px-1.5 py-0.5 font-mono text-2xs',
              c === cmd
                ? 'border-accent bg-accent/10 text-text'
                : 'border-border text-muted hover:border-border-strong hover:text-text',
            )}
          >
            {c.command.length > 40 ? `${c.command.split(' ')[0]} …` : c.command}
          </button>
        ))}
      </div>
      <pre
        className="overflow-x-auto rounded-md bg-canvas p-2.5 font-mono text-2xs leading-relaxed whitespace-pre text-text"
        aria-label={`Output of ${cmd.command}`}
      >
        <span className="text-ok">{cmd.prompt}</span> {cmd.command}
        {'\n'}
        {cmd.output}
      </pre>
      {cmd.note && <p className="mt-1.5 text-2xs text-faint">{cmd.note}</p>}
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="mb-4 last:mb-0">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <h4 className="text-2xs font-semibold tracking-[0.08em] text-muted uppercase">{title}</h4>
        {hint && <span className="font-mono text-2xs text-faint">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

const opLabel: Record<StateChange['op'], string> = {
  add: 'new',
  update: 'changed',
  refresh: 'refreshed',
  remove: 'removed',
};

function ChangeTag({ op }: { op: StateChange['op'] }) {
  return (
    <span
      className={cn(
        'ml-2 rounded px-1 font-sans text-2xs font-semibold uppercase',
        op === 'refresh' ? 'bg-surface-3 text-muted' : 'bg-warn/20 text-warn',
      )}
    >
      {opLabel[op]}
    </span>
  );
}

function HostView({
  device,
  state,
  changes,
}: {
  device: DeviceSpec;
  state: HostState;
  changes: StateChange[];
}) {
  const ifc = device.interfaces[0]!;
  const lease = ifc.dhcp ? state.dhcp?.lease : undefined;
  const cidr = lease ? { address: lease.ip, prefix: lease.prefix } : ifc.ip ? parseCidr(ifc.ip) : null;
  const gateway = ifc.dhcp
    ? lease && lease.gateway !== '0.0.0.0'
      ? lease.gateway
      : undefined
    : device.gateway;
  const dns = ifc.dhcp ? (lease && lease.dns !== '0.0.0.0' ? lease.dns : undefined) : device.dns;
  const arpChange = (ip: string) => changes.find((c) => c.table === 'arp' && c.key === ip);
  const hasV4 = device.interfaces.some((i) => i.ip || i.dhcp);
  return (
    <>
      <Ipv6Tables device={device} v6={state.ipv6} changes={changes} Section={Section} />
      {hasV4 && (
        <>
          <Section title="IP configuration" hint="ipconfig /all">
            <dl className="grid grid-cols-[8.5rem_1fr] gap-y-0.5 font-mono">
              <dt className="font-sans text-muted">Physical address</dt>
              <dd>{toWindowsMac(ifc.mac)}</dd>
              <dt className="font-sans text-muted">IPv4 address</dt>
              <dd>{cidr?.address ?? '—'}</dd>
              <dt className="font-sans text-muted">Subnet mask</dt>
              <dd>{cidr ? prefixToMask(cidr.prefix) : '—'}</dd>
              <dt className="font-sans text-muted">Default gateway</dt>
              <dd>{gateway ?? '—'}</dd>
              {dns && (
                <>
                  <dt className="font-sans text-muted">DNS server</dt>
                  <dd>{dns}</dd>
                </>
              )}
              {ifc.dhcp && (
                <>
                  <dt className="font-sans text-muted">DHCP enabled</dt>
                  <dd className={cn(changes.some((c) => c.table === 'dhcp') && 'bg-changed')}>
                    Yes —{' '}
                    {state.dhcp?.state === 'BOUND'
                      ? `lease from ${lease!.server}, ${Math.round(lease!.leaseSeconds / 3600)} h`
                      : state.dhcp?.state === 'APIPA'
                        ? 'no server answered: autoconfiguration (APIPA) address'
                        : state.dhcp
                          ? `in progress (${state.dhcp.state})`
                          : 'not started'}
                  </dd>
                </>
              )}
              <dt className="font-sans text-muted">Link</dt>
              <dd className={ifc.up === false ? 'text-bad' : 'text-ok'}>
                {ifc.up === false
                  ? 'Media disconnected'
                  : `Up — ${(ifc.speedMbps ?? 1000) >= 1000 ? `${(ifc.speedMbps ?? 1000) / 1000} Gb/s` : `${ifc.speedMbps} Mb/s`}, ${ifc.duplex ?? 'full'} duplex`}
              </dd>
            </dl>
          </Section>
          <Section title="ARP cache" hint="arp -a">
            {state.arp.length === 0 ? (
              <p className="text-faint">Empty — no dynamic entries.</p>
            ) : (
              <table className="w-full font-mono">
                <thead className="text-left text-faint">
                  <tr>
                    <th className="py-0.5 pr-3 font-normal">Internet Address</th>
                    <th className="py-0.5 pr-3 font-normal">Physical Address</th>
                    <th className="py-0.5 font-normal">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {state.arp.map((e) => {
                    const c = arpChange(e.ip);
                    return (
                      <tr key={e.ip} className={cn(c && c.op !== 'refresh' && 'bg-changed')}>
                        <td className="py-0.5 pr-3">{e.ip}</td>
                        <td className="py-0.5 pr-3">{toWindowsMac(e.mac)}</td>
                        <td className="py-0.5">
                          {e.type}
                          {c && <ChangeTag op={c.op} />}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Section>
        </>
      )}
      <ErrorCounters device={device} state={state} changes={changes} />
      {state.pending.length > 0 && (
        <Section title="Waiting for ARP">
          <ul className="font-mono">
            {state.pending.map((p, i) => (
              <li key={i}>
                packet to {p.frame.payload.kind === 'ipv4' ? p.frame.payload.dst : '?'} — next hop {p.nextHop}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {(device.services?.length ?? 0) > 0 && (
        <Section title="Services">
          <ul className="space-y-0.5 font-mono">
            {device.services!.map((sv, i) => (
              <li key={i}>
                {sv.type === 'http'
                  ? `HTTP server — listening on TCP ${sv.port}`
                  : sv.type === 'https'
                    ? `HTTPS server for ${sv.site} — TCP ${sv.port} (TLS 1.3, HTTP/2)${sv.http3 ? ` and UDP ${sv.port} (QUIC, HTTP/3)` : ''}`
                    : sv.type === 'tcp-listener'
                      ? `${sv.name} — listening on TCP ${sv.port}`
                      : sv.type === 'nms'
                        ? 'Network management station — syslog (UDP 514), SNMP traps (UDP 162) and NetFlow (UDP 2055)'
                        : sv.type === 'ids'
                          ? `IDS sensor — inspects every frame mirrored to it${sv.siem ? `; alerts go to ${sv.siem} as syslog` : ''}`
                          : sv.type === 'dhcp-server'
                            ? `DHCP server — UDP 67 (${sv.scopes.length} scope${sv.scopes.length === 1 ? '' : 's'}: ${sv.scopes.map((x) => x.network).join(', ')})`
                            : sv.type === 'tcp-sink'
                              ? `File receiver — listening on TCP ${sv.port} (receive buffer ${sv.bufferBytes ?? 65535} bytes)`
                              : sv.type === 'dns-recursive'
                                ? 'Recursive DNS resolver — UDP 53'
                                : `Authoritative DNS for “${sv.zone || '.'}” — UDP 53 (${sv.records.length} records)`}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {(state.leases ?? []).length > 0 && (
        <Section title="DHCP leases" hint="Get-DhcpServerv4Lease">
          <table className={cn('w-full font-mono', changes.some((c) => c.table === 'dhcp') && 'bg-changed')}>
            <thead className="text-left text-faint">
              <tr>
                <th className="py-0.5 pr-3 font-normal">IP address</th>
                <th className="py-0.5 pr-3 font-normal">Client MAC</th>
                <th className="py-0.5 pr-3 font-normal">State</th>
                <th className="py-0.5 font-normal">Lease</th>
              </tr>
            </thead>
            <tbody>
              {state.leases!.map((l) => (
                <tr key={l.ip}>
                  <td className="py-0.5 pr-3">{l.ip}</td>
                  <td className="py-0.5 pr-3">{toWindowsMac(l.mac)}</td>
                  <td className="py-0.5 pr-3">
                    {l.state === 'bound' ? 'Active' : 'Offered'}
                    {l.reserved ? ' (reservation)' : ''}
                  </td>
                  <td className="py-0.5">{Math.round(l.leaseSeconds / 3600)} h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}
      {(state.flows ?? []).length > 0 && (
        <Section title="TCP transfer" hint="ss -ti (Linux)">
          {state.flows!.map((f) => (
            <dl
              key={`${f.localPort}-${f.remoteIp}`}
              className={cn(
                'mb-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 font-mono',
                changes.some((c) => c.table === 'tcp-flow') && 'bg-changed',
              )}
            >
              <dt className="text-faint">Connection</dt>
              <dd>
                :{f.localPort} ↔ {f.remoteIp}:{f.remotePort} — {f.state} ({f.role})
              </dd>
              {f.role === 'sender' ? (
                <>
                  <dt className="text-faint">Acknowledged</dt>
                  <dd>
                    {f.sndUna.toLocaleString('en-GB')} / {f.total.toLocaleString('en-GB')} bytes
                  </dd>
                  <dt className="text-faint">In flight</dt>
                  <dd>{(f.sndNxt - f.sndUna).toLocaleString('en-GB')} bytes</dd>
                  <dt className="text-faint">cwnd</dt>
                  <dd>
                    {f.cwnd.toLocaleString('en-GB')} bytes ({Math.round((f.cwnd / f.mss) * 10) / 10} MSS)
                  </dd>
                  <dt className="text-faint">ssthresh</dt>
                  <dd>{f.ssthresh.toLocaleString('en-GB')} bytes</dd>
                  <dt className="text-faint">Receiver window</dt>
                  <dd>{f.rwnd.toLocaleString('en-GB')} bytes</dd>
                  <dt className="text-faint">Retransmissions</dt>
                  <dd>{f.retransmissions}</dd>
                </>
              ) : (
                <>
                  <dt className="text-faint">Received in order</dt>
                  <dd>{f.delivered.toLocaleString('en-GB')} bytes</dd>
                  <dt className="text-faint">Buffer</dt>
                  <dd>
                    {f.buffered.toLocaleString('en-GB')} / {f.bufferSize.toLocaleString('en-GB')} bytes
                    (window {(f.bufferSize - f.buffered).toLocaleString('en-GB')})
                  </dd>
                  <dt className="text-faint">Held out of order</dt>
                  <dd>
                    {f.ooo.length} segment{f.ooo.length === 1 ? '' : 's'}
                  </dd>
                </>
              )}
            </dl>
          ))}
        </Section>
      )}
      {state.tcp.length > 0 && (
        <Section title="TCP connections" hint="netstat -an">
          <table className="w-full font-mono">
            <thead className="text-left text-faint">
              <tr>
                <th className="py-0.5 pr-3 font-normal">Local</th>
                <th className="py-0.5 pr-3 font-normal">Foreign</th>
                <th className="py-0.5 font-normal">State</th>
              </tr>
            </thead>
            <tbody>
              {state.tcp.map((c) => {
                const ch = changes.find(
                  (x) => x.table === 'tcp' && x.key === `${c.localPort}↔${c.remoteIp}:${c.remotePort}`,
                );
                return (
                  <tr key={`${c.localPort}-${c.remoteIp}-${c.remotePort}`} className={cn(ch && 'bg-changed')}>
                    <td className="py-0.5 pr-3">
                      {cidr?.address}:{c.localPort}
                    </td>
                    <td className="py-0.5 pr-3">
                      {c.remoteIp}:{c.remotePort}
                    </td>
                    <td className="py-0.5">{c.state.replace('-', '_')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Section>
      )}
      {state.dnsCache.length > 0 && (
        <Section title="DNS cache" hint="ipconfig /displaydns">
          <table className="w-full font-mono">
            <thead className="text-left text-faint">
              <tr>
                <th className="py-0.5 pr-3 font-normal">Name</th>
                <th className="py-0.5 pr-3 font-normal">Type</th>
                <th className="py-0.5 pr-3 font-normal">Data</th>
                <th className="py-0.5 font-normal">TTL</th>
              </tr>
            </thead>
            <tbody>
              {state.dnsCache.map((e) => {
                const ch = changes.find((x) => x.table === 'dns' && x.key === `${e.name} ${e.type}`);
                return (
                  <tr
                    key={`${e.name}-${e.type}-${e.data}`}
                    className={cn(ch && ch.op !== 'refresh' && 'bg-changed')}
                  >
                    <td className="py-0.5 pr-3 break-all">{e.name || '.'}</td>
                    <td className="py-0.5 pr-3">{e.type}</td>
                    <td className="py-0.5 pr-3 break-all">{e.data}</td>
                    <td className="py-0.5">{e.ttl}s</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Section>
      )}
      <Section title="Console">
        <pre className="min-h-8 rounded bg-canvas p-2 font-mono text-2xs whitespace-pre-wrap text-text">
          {state.console.length ? (
            state.console.join('\n')
          ) : (
            <span className="text-faint">(no output yet)</span>
          )}
        </pre>
      </Section>
    </>
  );
}

function SwitchView({
  topology,
  device,
  state,
  changes,
}: {
  topology: Topology;
  device: DeviceSpec;
  state: SwitchState;
  changes: StateChange[];
}) {
  const macChange = (mac: string) => changes.find((c) => c.table === 'mac' && c.key === mac);
  return (
    <>
      <Section title="MAC address table" hint={`${device.label}# show mac address-table`}>
        <table className="w-full font-mono">
          <thead className="text-left text-faint">
            <tr>
              <th className="py-0.5 pr-3 font-normal">Vlan</th>
              <th className="py-0.5 pr-3 font-normal">Mac Address</th>
              <th className="py-0.5 pr-3 font-normal">Type</th>
              <th className="py-0.5 font-normal">Ports</th>
            </tr>
          </thead>
          <tbody>
            {state.macTable.length === 0 && (
              <tr>
                <td colSpan={4} className="py-1 font-sans text-faint">
                  Empty — the switch hasn’t seen any frames yet.
                </td>
              </tr>
            )}
            {state.macTable.map((e) => {
              const c = macChange(e.mac);
              return (
                <tr key={`${e.vlan}-${e.mac}`} className={cn(c && c.op !== 'refresh' && 'bg-changed')}>
                  <td className="py-0.5 pr-3">{e.vlan}</td>
                  <td className="py-0.5 pr-3">{toCiscoMac(e.mac)}</td>
                  <td className="py-0.5 pr-3">{e.type.toUpperCase()}</td>
                  <td className="py-0.5">
                    {e.port}
                    {c && <ChangeTag op={c.op} />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-1 text-faint">Total Mac Addresses for this criterion: {state.macTable.length}</p>
      </Section>
      <Section title="Ports" hint={`${device.label}# show interfaces status`}>
        <table className="w-full font-mono">
          <thead className="text-left text-faint">
            <tr>
              <th className="py-0.5 pr-3 font-normal">Port</th>
              <th className="py-0.5 pr-3 font-normal">Status</th>
              <th className="py-0.5 pr-3 font-normal">Vlan</th>
              <th className="py-0.5 pr-3 font-normal">Duplex</th>
              <th className="py-0.5 font-normal">Speed</th>
            </tr>
          </thead>
          <tbody>
            {device.interfaces.map((i) => {
              const err = state.errDisabled.includes(i.id);
              const st = err ? 'err-disabled' : portStatus(topology, device.id, i.id, i.up);
              return (
                <tr key={i.id} className={cn(err && 'bg-changed')}>
                  <td className="py-0.5 pr-3">{i.id}</td>
                  <td
                    className={cn(
                      'py-0.5 pr-3',
                      st === 'connected' ? 'text-ok' : err ? 'text-bad' : 'text-faint',
                    )}
                  >
                    {st}
                  </td>
                  <td className="py-0.5 pr-3">{i.mode === 'trunk' ? 'trunk' : (i.vlan ?? 1)}</td>
                  <td className={cn('py-0.5 pr-3', i.duplex === 'half' && 'text-warn')}>
                    a-{i.duplex ?? 'full'}
                  </td>
                  <td className="py-0.5">a-{i.speedMbps ?? 1000}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>
      <ErrorCounters device={device} state={state} changes={changes} />
      {device.interfaces.some((i) => i.mode === 'trunk') && (
        <Section title="Trunks" hint={`${device.label}# show interfaces trunk`}>
          <table className="w-full font-mono">
            <thead className="text-left text-faint">
              <tr>
                <th className="py-0.5 pr-3 font-normal">Port</th>
                <th className="py-0.5 pr-3 font-normal">Encapsulation</th>
                <th className="py-0.5 pr-3 font-normal">Native vlan</th>
                <th className="py-0.5 font-normal">Vlans allowed</th>
              </tr>
            </thead>
            <tbody>
              {device.interfaces
                .filter((i) => i.mode === 'trunk')
                .map((i) => (
                  <tr key={i.id}>
                    <td className="py-0.5 pr-3">{i.id}</td>
                    <td className="py-0.5 pr-3">802.1q</td>
                    <td className="py-0.5 pr-3">{i.nativeVlan ?? 1}</td>
                    <td className="py-0.5">{i.allowedVlans ? i.allowedVlans.join(',') : '1-4094'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Section>
      )}
      {device.stp && (
        <Section title="Spanning tree" hint={`${device.label}# show spanning-tree`}>
          <SpanningTree state={state} changed={changes.some((c) => c.table === 'stp')} />
        </Section>
      )}
      {device.dhcpSnooping && (
        <Section title="DHCP snooping bindings" hint={`${device.label}# show ip dhcp snooping binding`}>
          <p className="mb-1 font-mono text-faint">
            Trusted: {device.dhcpSnooping.trusted.join(', ')} · Dynamic ARP Inspection:{' '}
            {device.dai ? `on (trusted: ${device.dai.trusted.join(', ')})` : 'off'}
          </p>
          {state.dhcpBindings?.length ? (
            <table className="w-full font-mono">
              <thead className="text-left text-faint">
                <tr>
                  <th className="py-0.5 pr-2 font-normal">IP address</th>
                  <th className="py-0.5 pr-2 font-normal">MAC address</th>
                  <th className="py-0.5 pr-2 font-normal">VLAN</th>
                  <th className="py-0.5 font-normal">Interface</th>
                </tr>
              </thead>
              <tbody>
                {state.dhcpBindings.map((b) => {
                  const ch = changes.find((c) => c.table === 'binding' && c.key === b.mac);
                  return (
                    <tr key={b.mac} className={cn(ch && 'bg-changed')}>
                      <td className="py-0.5 pr-2">{b.ip}</td>
                      <td className="py-0.5 pr-2">{toCiscoMac(b.mac)}</td>
                      <td className="py-0.5 pr-2">{b.vlan}</td>
                      <td className="py-0.5">{b.port}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="text-faint">
              No bindings yet — they’re learned from DHCP Acks arriving on a trusted port.
            </p>
          )}
        </Section>
      )}
      {device.interfaces.some((i) => i.portSecurity) && (
        <Section title="Port security" hint={`${device.label}# show port-security`}>
          <table className="w-full font-mono">
            <thead className="text-left text-faint">
              <tr>
                <th className="py-0.5 pr-3 font-normal">Port</th>
                <th className="py-0.5 pr-3 font-normal">Max</th>
                <th className="py-0.5 pr-3 font-normal">Secure MACs</th>
                <th className="py-0.5 pr-3 font-normal">Violations</th>
                <th className="py-0.5 font-normal">Action</th>
              </tr>
            </thead>
            <tbody>
              {device.interfaces
                .filter((i) => i.portSecurity)
                .map((i) => (
                  <tr
                    key={i.id}
                    className={cn(changes.some((c) => c.table === 'port-security') && 'bg-changed')}
                  >
                    <td className="py-0.5 pr-3">{i.id}</td>
                    <td className="py-0.5 pr-3">{i.portSecurity!.maximum ?? 1}</td>
                    <td className="py-0.5 pr-3">
                      {(state.secureMacs[i.id] ?? []).map(toCiscoMac).join(', ') || '—'}
                      {i.portSecurity!.sticky && (state.secureMacs[i.id] ?? []).length > 0 && ' (sticky)'}
                    </td>
                    <td className="py-0.5 pr-3">{state.violations[i.id] ?? 0}</td>
                    <td className="py-0.5">{i.portSecurity!.violation ?? 'shutdown'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Section>
      )}
    </>
  );
}

function natMode(n: NonNullable<DeviceSpec['nat']>): string {
  const parts = [];
  if (n.staticNat?.length) parts.push(`static NAT for ${n.staticNat.map((m) => m.insideIp).join(', ')}`);
  if (n.pool)
    parts.push(
      `${n.pool.overload ? 'PAT on pool' : 'dynamic NAT from pool'} ${n.pool.name} (${n.pool.addresses.join(', ')})`,
    );
  else parts.push('PAT on the outside interface address');
  if (n.staticTcp?.length)
    parts.push(`${n.staticTcp.length} port forward${n.staticTcp.length > 1 ? 's' : ''}`);
  return parts.join(' · ');
}

const ROLE: Record<string, string> = { root: 'Root', designated: 'Desg', alternate: 'Altn', backup: 'Back' };
const STS: Record<string, string> = {
  blocking: 'BLK',
  discarding: 'BLK',
  listening: 'LIS',
  learning: 'LRN',
  forwarding: 'FWD',
};

/** `show spanning-tree vlan 1`, in the IOS layout. */
function SpanningTree({ state, changed }: { state: SwitchState; changed: boolean }) {
  const st = state.stp;
  if (!st) return <p className="text-muted">Not running yet (the switch hasn't started).</p>;
  const isRoot = !st.rootPort;
  const prio = st.bridgeId.priority;
  return (
    <div className={cn('font-mono', changed && 'bg-changed')}>
      <pre className="mb-2 text-2xs leading-snug whitespace-pre-wrap">
        {`VLAN0001
  Spanning tree enabled protocol ${st.mode === 'rapid-pvst' ? 'rstp' : 'ieee'}
  Root ID    Priority    ${st.rootId.priority}
             Address     ${toCiscoMac(st.rootId.mac)}
${isRoot ? '             This bridge is the root' : `             Cost        ${st.rootCost}\n             Port        ${st.rootPort}`}
  Bridge ID  Priority    ${prio}  (priority ${prio - 1} sys-id-ext 1)
             Address     ${toCiscoMac(st.bridgeId.mac)}`}
      </pre>
      <table className="w-full">
        <thead className="text-left text-faint">
          <tr>
            <th className="py-0.5 pr-3 font-normal">Interface</th>
            <th className="py-0.5 pr-3 font-normal">Role</th>
            <th className="py-0.5 pr-3 font-normal">Sts</th>
            <th className="py-0.5 pr-3 font-normal">Cost</th>
            <th className="py-0.5 pr-3 font-normal">Prio.Nbr</th>
            <th className="py-0.5 font-normal">Type</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(st.ports).map(([id, p]) => (
            <tr key={id}>
              <td className="py-0.5 pr-3">{id}</td>
              <td className="py-0.5 pr-3">{ROLE[p.role]}</td>
              <td className="py-0.5 pr-3">{p.rootInconsistent ? 'BKN*' : STS[p.state]}</td>
              <td className="py-0.5 pr-3">{p.cost}</td>
              <td className="py-0.5 pr-3">{formatPortId(p.portId)}</td>
              <td className="py-0.5">{p.rootInconsistent ? 'P2p *ROOT_Inc' : p.edge ? 'P2p Edge' : 'P2p'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Cisco-style port status: "connected" needs a cable and an active device at the other end. */
function portStatus(
  topology: Topology,
  deviceId: string,
  ifaceId: string,
  adminUp?: boolean,
): 'connected' | 'notconnect' | 'disabled' {
  if (adminUp === false) return 'disabled';
  const link = topology.links.find(
    (l) =>
      (l.a.device === deviceId && l.a.iface === ifaceId) ||
      (l.b.device === deviceId && l.b.iface === ifaceId),
  );
  if (!link) return 'notconnect';
  const far = link.a.device === deviceId && link.a.iface === ifaceId ? link.b : link.a;
  const farIface = topology.devices
    .find((d) => d.id === far.device)
    ?.interfaces.find((i) => i.id === far.iface);
  return farIface?.up === false ? 'notconnect' : 'connected';
}

function RouterView({
  topology,
  device,
  state,
  changes,
}: {
  topology: Topology;
  device: DeviceSpec;
  state: RouterState;
  changes: StateChange[];
}) {
  const arpChange = (ip: string) => changes.find((c) => c.table === 'arp' && c.key === ip);
  const hasDefault = state.routes.find((r) => r.prefix === 0);
  return (
    <>
      <Ipv6Tables device={device} v6={state.ipv6} changes={changes} Section={Section} />
      <Section title="Interfaces" hint={`${device.label}# show ip interface brief`}>
        <table className="w-full font-mono">
          <thead className="text-left text-faint">
            <tr>
              <th className="py-0.5 pr-3 font-normal">Interface</th>
              <th className="py-0.5 pr-3 font-normal">IP-Address</th>
              <th className="py-0.5 pr-3 font-normal">Status</th>
              <th className="py-0.5 font-normal">Protocol</th>
            </tr>
          </thead>
          <tbody>
            {device.interfaces.map((i) => {
              const st = portStatus(topology, device.id, i.id, i.up);
              const up = st === 'connected';
              return (
                <tr key={i.id}>
                  <td className="py-0.5 pr-3">{i.id}</td>
                  <td className="py-0.5 pr-3">{i.ip ? parseCidr(i.ip).address : 'unassigned'}</td>
                  <td className={cn('py-0.5 pr-3', up ? 'text-ok' : 'text-bad')}>
                    {i.up === false ? 'administratively down' : up ? 'up' : 'down'}
                  </td>
                  <td className={cn('py-0.5', up ? 'text-ok' : 'text-bad')}>{up ? 'up' : 'down'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>
      {state.ospf && <OspfTables device={device} ospf={state.ospf} changes={changes} Section={Section} />}
      {device.interfaces.some((i) => i.hsrp) && (
        <Section title="HSRP" hint={`${device.label}# show standby brief`}>
          <table className={cn('w-full font-mono', changes.some((c) => c.table === 'hsrp') && 'bg-changed')}>
            <thead className="text-left text-faint">
              <tr>
                <th className="py-0.5 pr-3 font-normal">Interface</th>
                <th className="py-0.5 pr-3 font-normal">Grp</th>
                <th className="py-0.5 pr-3 font-normal">Pri</th>
                <th className="py-0.5 pr-3 font-normal">P</th>
                <th className="py-0.5 pr-3 font-normal">State</th>
                <th className="py-0.5 pr-3 font-normal">Active</th>
                <th className="py-0.5 pr-3 font-normal">Standby</th>
                <th className="py-0.5 font-normal">Virtual IP</th>
              </tr>
            </thead>
            <tbody>
              {device.interfaces
                .filter((i) => i.hsrp)
                .map((i) => {
                  const h = state.hsrp?.[i.id];
                  const st = h?.state ?? 'Init';
                  const peer = (s: string) => h?.peers.find((p) => p.state === s)?.ip ?? 'unknown';
                  return (
                    <tr key={i.id}>
                      <td className="py-0.5 pr-3">{i.id}</td>
                      <td className="py-0.5 pr-3">{i.hsrp!.group}</td>
                      <td className="py-0.5 pr-3">{i.hsrp!.priority ?? 100}</td>
                      <td className="py-0.5 pr-3">{i.hsrp!.preempt ? 'P' : ''}</td>
                      <td className="py-0.5 pr-3">{st}</td>
                      <td className="py-0.5 pr-3">{st === 'Active' ? 'local' : peer('active')}</td>
                      <td className="py-0.5 pr-3">{st === 'Standby' ? 'local' : peer('standby')}</td>
                      <td className="py-0.5">{i.hsrp!.vip}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </Section>
      )}
      <Section title="Routing table" hint={`${device.label}# show ip route`}>
        <p className="mb-1 font-mono text-faint">
          Codes: C - connected, L - local, S - static, O - OSPF, D - EIGRP, R - RIP, B - BGP, * - candidate
          default
        </p>
        <p className="mb-1.5 font-mono text-faint">
          Gateway of last resort is{' '}
          {hasDefault ? `${hasDefault.nextHop ?? '0.0.0.0'} to network 0.0.0.0` : 'not set'}
        </p>
        <ul className="space-y-0.5 font-mono">
          {state.routes.map((r) => (
            <li
              key={`${r.source}-${r.network}/${r.prefix}-${r.nextHop ?? ''}`}
              className="whitespace-pre-wrap"
            >
              <span className="inline-block w-7 font-semibold text-l3">{routeCode(r)}</span>
              {r.network}/{r.prefix}
              <span className="text-muted"> {describeRoute(r).split(`${r.network}/${r.prefix} `)[1]}</span>
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-faint">
          [AD/metric]: administrative distance (trust in the route's source) / metric (cost). Lookups use the
          longest matching prefix first.
        </p>
      </Section>
      {device.netflow && (
        <Section title="NetFlow cache" hint={`${device.label}# show flow monitor MON cache`}>
          <p className="mb-1 font-mono text-faint">
            Exporting to {device.netflow.collector} (UDP 2055) every{' '}
            {(device.netflow.exportIntervalMs ?? 5000) / 1000} s · {state.flowSeq ?? 0} export
            {(state.flowSeq ?? 0) === 1 ? '' : 's'} sent
          </p>
          {state.flows?.length ? (
            <table className="w-full font-mono">
              <thead className="text-left text-faint">
                <tr>
                  <th className="py-0.5 pr-2 font-normal">Source</th>
                  <th className="py-0.5 pr-2 font-normal">Destination</th>
                  <th className="py-0.5 pr-2 font-normal">Pr</th>
                  <th className="py-0.5 pr-2 font-normal">Pkts</th>
                  <th className="py-0.5 font-normal">Flags</th>
                </tr>
              </thead>
              <tbody>
                {state.flows.map((f) => (
                  <tr key={`${f.src}:${f.srcPort}-${f.dst}:${f.dstPort}-${f.protocol}-${f.inputIf}`}>
                    <td className="py-0.5 pr-2">
                      {f.src}
                      {f.srcPort ? `:${f.srcPort}` : ''}
                    </td>
                    <td className="py-0.5 pr-2">
                      {f.dst}
                      {f.dstPort && f.protocol !== 1 ? `:${f.dstPort}` : ''}
                    </td>
                    <td className="py-0.5 pr-2">{f.protocol}</td>
                    <td className="py-0.5 pr-2">{f.packets}</td>
                    <td className="py-0.5">
                      {f.protocol === 6
                        ? [
                            f.tcpFlags & 2 && 'S',
                            f.tcpFlags & 16 && 'A',
                            f.tcpFlags & 1 && 'F',
                            f.tcpFlags & 4 && 'R',
                          ]
                            .filter(Boolean)
                            .join('')
                        : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-faint">The cache is empty — no traffic since the last export.</p>
          )}
        </Section>
      )}
      {device.ipsec && (
        <Section title="IPsec VPN" hint={`${device.label}# show crypto ikev2 sa · show crypto ipsec sa`}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 font-mono">
            <dt className="text-faint">Peer</dt>
            <dd>
              {device.ipsec.peer} (via {device.ipsec.iface})
            </dd>
            <dt className="text-faint">Protects</dt>
            <dd>
              {device.ipsec.local} ↔ {device.ipsec.remote}
            </dd>
            <dt className="text-faint">IKEv2 SA</dt>
            <dd>
              {(() => {
                const s = state.ipsec;
                if (!s || s.state === 'idle') return 'none — waiting for interesting traffic';
                if (s.state === 'established') return `READY (${s.role})`;
                if (s.state === 'failed') return `failed: ${s.failure}`;
                return `negotiating (${s.state})`;
              })()}
            </dd>
            {state.ipsec?.proposal && (
              <>
                <dt className="text-faint">Algorithms</dt>
                <dd>
                  {state.ipsec.proposal.encryption}
                  {state.ipsec.proposal.integrity ? `, ${state.ipsec.proposal.integrity}` : ''}, PRF{' '}
                  {state.ipsec.proposal.prf}, DH group {state.ipsec.proposal.dh}
                </dd>
              </>
            )}
            {state.ipsec?.state === 'established' && (
              <>
                <dt className="text-faint">ESP SPIs</dt>
                <dd>
                  in 0x{state.ipsec.spiIn?.toString(16)} · out 0x{state.ipsec.spiOut?.toString(16)}
                </dd>
                <dt className="text-faint">Packets</dt>
                <dd>
                  #pkts encaps: {state.ipsec.encaps}, #pkts decaps: {state.ipsec.decaps}
                </dd>
              </>
            )}
          </dl>
        </Section>
      )}
      {device.firewall && (
        <Section
          title="Zone-based firewall"
          hint={`${device.label}# show zone security · show policy-firewall sessions`}
        >
          <p className="mb-1 font-mono text-faint">
            {Object.entries(device.firewall.zones)
              .map(([i, z]) => `${i}: ${z}`)
              .join(' · ')}
          </p>
          <ul className="mb-2 space-y-0.5 font-mono">
            {device.firewall.rules.map((r, i) => (
              <li key={i}>
                <span className="text-muted">
                  {r.from} → {r.to}:
                </span>{' '}
                {ruleText(r)}
              </li>
            ))}
            <li className="text-faint">Any other zone pair, or no matching rule: drop</li>
          </ul>
          {state.fwSessions?.length ? (
            <table className="w-full font-mono">
              <thead className="text-left text-faint">
                <tr>
                  <th className="py-0.5 pr-2 font-normal">Pro</th>
                  <th className="py-0.5 pr-2 font-normal">Initiator</th>
                  <th className="py-0.5 pr-2 font-normal">Responder</th>
                  <th className="py-0.5 pr-2 font-normal">Zones</th>
                  <th className="py-0.5 font-normal">State</th>
                </tr>
              </thead>
              <tbody>
                {state.fwSessions.map((x) => {
                  const key = `${x.initiator} ↔ ${x.responder}`;
                  const ch = changes.find((c) => c.table === 'session' && c.key === key);
                  return (
                    <tr key={key} className={cn(ch && 'bg-changed')}>
                      <td className="py-0.5 pr-2">{x.proto}</td>
                      <td className="py-0.5 pr-2">{x.initiator}</td>
                      <td className="py-0.5 pr-2">{x.responder}</td>
                      <td className="py-0.5 pr-2">{x.zones}</td>
                      <td className="py-0.5">{x.state}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="text-faint">No sessions yet.</p>
          )}
        </Section>
      )}
      {device.acls?.length ? (
        <Section title="Access lists" hint={`${device.label}# show access-lists`}>
          <pre className="rounded bg-canvas p-2 font-mono text-2xs whitespace-pre-wrap text-text">
            {device.acls
              .map((acl) =>
                [
                  aclHeading(acl),
                  ...acl.entries.map((e, i) => {
                    const n = state.aclHits?.[acl.name]?.[i] ?? 0;
                    return `    ${seqOf(acl, i)} ${aclEntryText(acl, e)}${n ? ` (${n} match${n === 1 ? '' : 'es'})` : ''}`;
                  }),
                ].join('\n'),
              )
              .join('\n')}
          </pre>
          <p className="mt-1.5 font-mono text-faint">
            {device.interfaces
              .filter((i) => i.accessGroup?.in || i.accessGroup?.out)
              .map(
                (i) =>
                  `${i.id}: ${[i.accessGroup?.in && `inbound ${i.accessGroup.in}`, i.accessGroup?.out && `outbound ${i.accessGroup.out}`].filter(Boolean).join(', ')}`,
              )
              .join(' · ') || 'Not applied to any interface'}
          </p>
          <p className="mt-1 text-faint">
            Every list ends with an invisible “deny any”, which isn’t shown and isn’t counted.
          </p>
        </Section>
      ) : null}
      {device.mgmt && (
        <Section
          title="Running configuration (managed lines)"
          hint={`${device.label}# show running-config | include logging|ntp|transport`}
        >
          <pre className="rounded bg-canvas p-2 font-mono text-2xs whitespace-pre-wrap text-text">
            {Object.entries(state.runningConfig ?? specFacts(device))
              .map(([k, v]) => FACT_LINE[k]?.(v) ?? `${k} ${v}`)
              .join('\n')}
          </pre>
          {changes.some((c) => c.table === 'config') && (
            <p className="mt-1 text-faint">
              Changed in this step:{' '}
              {changes
                .filter((c) => c.table === 'config')
                .map((c) => c.key)
                .join(', ')}
            </p>
          )}
        </Section>
      )}
      {(device.logging || device.snmp) && (
        <Section title="Logging" hint={`${device.label}# show logging`}>
          <p className="mb-1 font-mono text-faint">
            Trap logging: level {SYSLOG_SEVERITY[device.logging?.trapLevel ?? 6]}
            {device.logging?.host ? `, host ${device.logging.host} (udp port 514)` : ', no logging host'}
            {device.snmp ? ` · SNMP traps to ${device.snmp.trapHost}` : ''}
          </p>
          <pre className="min-h-8 rounded bg-canvas p-2 font-mono text-2xs whitespace-pre-wrap text-text">
            {state.log?.length ? (
              state.log.join('\n')
            ) : (
              <span className="text-faint">(log buffer empty)</span>
            )}
          </pre>
        </Section>
      )}
      {device.nat && (
        <Section title="NAT translations" hint={`${device.label}# show ip nat translations`}>
          <p className="mb-1 text-faint">{natMode(device.nat)}</p>
          {state.nat.length === 0 ? (
            <p className="text-faint">
              No translations yet. Inside {device.nat.inside.join(', ')} → outside {device.nat.outside}.
            </p>
          ) : (
            <table className="w-full font-mono">
              <thead className="text-left text-faint">
                <tr>
                  <th className="py-0.5 pr-2 font-normal">Pro</th>
                  <th className="py-0.5 pr-2 font-normal">Inside global</th>
                  <th className="py-0.5 pr-2 font-normal">Inside local</th>
                  <th className="py-0.5 font-normal">Outside</th>
                </tr>
              </thead>
              <tbody>
                {state.nat.map((e) => {
                  const ch = changes.find((x) => x.table === 'nat' && x.key === e.insideGlobal);
                  return (
                    <tr key={`${e.proto}-${e.insideGlobal}`} className={cn(ch && 'bg-changed')}>
                      <td className="py-0.5 pr-2">{e.proto === 'ip' ? '---' : e.proto}</td>
                      <td className="py-0.5 pr-2">{e.insideGlobal}</td>
                      <td className="py-0.5 pr-2">{e.insideLocal}</td>
                      <td className="py-0.5">{e.outside}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Section>
      )}
      <Section title="ARP table" hint={`${device.label}# show ip arp`}>
        <table className="w-full font-mono">
          <thead className="text-left text-faint">
            <tr>
              <th className="py-0.5 pr-3 font-normal">Address</th>
              <th className="py-0.5 pr-3 font-normal">Age</th>
              <th className="py-0.5 pr-3 font-normal">Hardware Addr</th>
              <th className="py-0.5 font-normal">Interface</th>
            </tr>
          </thead>
          <tbody>
            {device.interfaces
              .filter((i) => i.ip)
              .map((i) => (
                <tr key={`own-${i.id}`} className="text-muted">
                  <td className="py-0.5 pr-3">{parseCidr(i.ip!).address}</td>
                  <td className="py-0.5 pr-3">-</td>
                  <td className="py-0.5 pr-3">{toCiscoMac(i.mac)}</td>
                  <td className="py-0.5">{i.id}</td>
                </tr>
              ))}
            {state.arp.map((e) => {
              const c = arpChange(e.ip);
              return (
                <tr key={e.ip} className={cn(c && c.op !== 'refresh' && 'bg-changed')}>
                  <td className="py-0.5 pr-3">{e.ip}</td>
                  <td className="py-0.5 pr-3">0</td>
                  <td className="py-0.5 pr-3">{toCiscoMac(e.mac)}</td>
                  <td className="py-0.5">
                    {e.iface}
                    {c && <ChangeTag op={c.op} />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-1 text-faint">Age “-” marks the router’s own interface addresses.</p>
      </Section>
    </>
  );
}
