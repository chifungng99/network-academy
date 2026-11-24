import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Info } from 'lucide-react';
import { dissectFrame, type DissectedField, type DissectedLayer, type EthernetFrame } from '@/engine';
import { cn } from '@/lib/cn';

const layerVar: Record<string, string> = {
  eth: 'var(--l2)',
  dot1q: 'var(--l2)',
  arp: 'var(--l2)',
  pad: 'var(--l1)',
  fcs: 'var(--l2)',
  ipv4: 'var(--l3)',
  icmp: 'var(--l3)',
  udp: 'var(--l4)',
  tcp: 'var(--l4)',
  dns: 'var(--l7)',
  http: 'var(--l7)',
  tls: 'var(--sec)',
  quic: 'var(--sec)',
  data: 'var(--l7)',
};

/**
 * Wireshark-style dissection: layered field tree with plain-English meanings, a proportional
 * header-size bar, and a hex dump that highlights the bytes of the selected field.
 */
export function PacketInspector({ frame, caption }: { frame: EthernetFrame | null; caption?: string }) {
  const d = useMemo(() => (frame ? dissectFrame(frame) : null), [frame]);
  const [selected, setSelected] = useState<DissectedField | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  if (!d) {
    return (
      <p className="p-4 text-sm text-faint">
        Select a frame in the packet list, or step the simulation to a point where a frame is being sent or
        processed.
      </p>
    );
  }

  return (
    <div className="@container flex h-full min-h-0 flex-col">
      {caption && <p className="border-b border-border px-3 py-1.5 text-xs text-muted">{caption}</p>}
      {/* Proportional header bar */}
      <div
        className="flex h-7 shrink-0 overflow-hidden border-b border-border text-[10px] font-mono"
        aria-hidden
      >
        {d.layers.map((l) => (
          <button
            type="button"
            key={l.id + l.offset}
            title={`${l.name}: ${l.length} bytes`}
            onClick={() => setSelected(null)}
            style={{
              flexGrow: l.length,
              background: `color-mix(in srgb, ${layerVar[l.id]} 22%, transparent)`,
              borderRight: `2px solid ${layerVar[l.id]}`,
            }}
            className="min-w-0 truncate px-1 text-left text-text"
          >
            {shortName(l)} {l.length}
          </button>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_auto] @3xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] @3xl:grid-rows-1">
        <div className="min-h-0 overflow-auto border-b border-border @3xl:border-r @3xl:border-b-0">
          {d.layers.map((l) => {
            const isCollapsed = collapsed[l.id] ?? (l.id === 'pad' || l.id === 'fcs');
            return (
              <div key={l.id + l.offset} className="border-b border-border/60">
                <button
                  type="button"
                  onClick={() => setCollapsed((c) => ({ ...c, [l.id]: !isCollapsed }))}
                  aria-expanded={!isCollapsed}
                  className="flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-xs hover:bg-surface-2"
                  style={{ borderLeft: `3px solid ${layerVar[l.id]}` }}
                >
                  {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                  <span className="font-semibold">{l.name}</span>
                  <span className="font-mono text-faint">· {l.length} B</span>
                  <span className="ml-auto truncate font-mono text-[11px] text-muted">{l.summary}</span>
                </button>
                {!isCollapsed && (
                  <ul className="pb-1">
                    {l.fields.map((f) => (
                      <li key={f.id}>
                        <button
                          type="button"
                          onClick={() => setSelected(f)}
                          onMouseEnter={() => setSelected(f)}
                          className={cn(
                            'grid w-full grid-cols-[8rem_1fr] gap-x-2 px-2 py-1 pl-7 text-left text-xs hover:bg-surface-2',
                            selected?.id === f.id && 'bg-accent/12',
                          )}
                        >
                          <span className="text-muted">{f.name}</span>
                          <span className="font-mono break-all">
                            {f.value}
                            {f.illustrative && (
                              <span
                                title="Example value: differs in every real capture"
                                className="ml-1.5 rounded bg-warn/15 px-1 font-sans text-[9.5px] font-semibold text-warn"
                              >
                                e.g.
                              </span>
                            )}
                            {f.bits && <span className="ml-1.5 text-faint">{f.bits}</span>}
                          </span>
                          {selected?.id === f.id && (
                            <span className="col-span-2 mt-0.5 font-sans text-[11.5px] leading-snug text-muted">
                              {f.meaning}
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
          <p className="flex gap-1.5 px-3 py-2 text-[11px] leading-snug text-faint">
            <Info size={13} className="mt-px shrink-0" />
            {d.captureLength} bytes as a capture would show them ({d.wireLength} on the wire including the
            FCS; the 8-byte preamble is never captured). Hover a field to see what it means and where its
            bytes are.
          </p>
        </div>
        <HexDump bytes={d.bytes} layers={d.layers} selected={selected} />
      </div>
    </div>
  );
}

function shortName(l: DissectedLayer) {
  return {
    eth: 'Eth',
    dot1q: '802.1Q',
    arp: 'ARP',
    ipv4: 'IPv4',
    icmp: 'ICMP',
    udp: 'UDP',
    tcp: 'TCP',
    dns: 'DNS',
    http: 'HTTP',
    tls: 'TLS',
    quic: 'QUIC',
    data: 'Data',
    pad: 'Pad',
    fcs: 'FCS',
  }[l.id];
}

function HexDump({
  bytes,
  layers,
  selected,
}: {
  bytes: number[];
  layers: DissectedLayer[];
  selected: DissectedField | null;
}) {
  const layerOf = (i: number) => layers.find((l) => i >= l.offset && i < l.offset + l.length);
  const inSel = (i: number) =>
    selected !== null && i >= selected.offset && i < selected.offset + selected.length;
  const rows = [];
  for (let o = 0; o < bytes.length; o += 16) rows.push(o);
  return (
    <div
      className="max-h-40 min-h-0 overflow-auto p-2 font-mono text-[11px] leading-[1.6] @3xl:max-h-none"
      aria-label="Hex dump"
    >
      {rows.map((o) => (
        <div key={o} className="flex gap-3 whitespace-pre">
          <span className="text-faint">{o.toString(16).padStart(4, '0')}</span>
          <span>
            {bytes.slice(o, o + 16).map((b, j) => {
              const i = o + j;
              const l = layerOf(i);
              return (
                <span
                  key={i}
                  className={cn('px-[1.5px]', inSel(i) && 'rounded-sm bg-accent text-accent-contrast')}
                  style={!inSel(i) && l ? { boxShadow: `inset 0 -2px 0 ${layerVar[l.id]}` } : undefined}
                >
                  {b.toString(16).padStart(2, '0')}
                  {j === 7 ? ' ' : ''}
                </span>
              );
            })}
          </span>
          <span className="text-faint">
            {bytes.slice(o, o + 16).map((b, j) => (
              <span key={j} className={cn(inSel(o + j) && 'text-accent')}>
                {b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.'}
              </span>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}
