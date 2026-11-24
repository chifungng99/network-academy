import { memo, useEffect, useRef } from 'react';
import type { PacketRow, Topology } from '@/engine';
import { pduVisual } from '@/components/diagram/pdu-visual';

/**
 * Ladder (sequence) diagram of every frame transmitted so far: one lifeline per device, one arrow
 * per link traversal. Shows *when* and *in what order*, where the topology shows *where*.
 */
export const SequenceView = memo(function SequenceView({
  topology,
  rows,
  currentStep,
  onSelectRow,
}: {
  topology: Topology;
  rows: PacketRow[];
  currentStep: number;
  onSelectRow(row: PacketRow): void;
}) {
  const devices = [...topology.devices].sort(
    (a, b) => a.position.x - b.position.x || a.position.y - b.position.y,
  );
  const col = new Map(devices.map((d, i) => [d.id, i]));
  const colW = 170;
  const left = 70;
  const top = 54;
  const rowH = 34;
  const width = left * 2 + colW * (devices.length - 1);
  const height = top + Math.max(rows.length, 1) * rowH + 24;
  const bottomRef = useRef<SVGGElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [rows.length]);

  return (
    <div className="h-full overflow-auto" tabIndex={0} aria-label="Sequence diagram (scrollable)">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        className="mx-auto block"
        role="img"
        aria-label="Sequence diagram of frames sent so far"
      >
        <defs>
          <marker
            id="seq-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" fill="context-stroke" />
          </marker>
        </defs>
        {devices.map((d, i) => {
          const x = left + i * colW;
          return (
            <g key={d.id}>
              <rect
                x={x - 42}
                y={8}
                width={84}
                height={26}
                rx={5}
                fill="var(--surface-2)"
                stroke="var(--border-strong)"
              />
              <text x={x} y={25} textAnchor="middle" className="fill-text text-[12px] font-semibold">
                {d.label}
              </text>
              <line
                x1={x}
                y1={34}
                x2={x}
                y2={height - 8}
                stroke="var(--border-strong)"
                strokeDasharray="3 4"
              />
            </g>
          );
        })}
        {rows.length === 0 && (
          <text x={width / 2} y={top + 20} textAnchor="middle" className="fill-faint text-[12px]">
            No frames on the wire yet.
          </text>
        )}
        {rows.map((r, i) => {
          const x1 = left + col.get(r.transmission.from.device)! * colW;
          const x2 = left + col.get(r.transmission.to.device)! * colW;
          const y = top + i * rowH + 12;
          const v = pduVisual(r.transmission.frame);
          const current = r.stepIndex === currentStep;
          return (
            <g
              key={r.no}
              ref={i === rows.length - 1 ? bottomRef : undefined}
              className="cursor-pointer"
              onClick={() => onSelectRow(r)}
              opacity={current ? 1 : 0.72}
            >
              <text x={8} y={y + 4} className="fill-faint font-mono text-[10px]">
                {r.no}
              </text>
              <line
                x1={x1}
                y1={y}
                x2={x2 + (x2 > x1 ? -4 : 4)}
                y2={y}
                stroke={v.colour}
                strokeWidth={current ? 2.6 : 1.6}
                strokeDasharray={v.delivery === 'broadcast' ? '5 3' : undefined}
                markerEnd="url(#seq-arrow)"
              />
              <text
                x={(x1 + x2) / 2}
                y={y - 5}
                textAnchor="middle"
                className="fill-muted font-mono text-[10px]"
              >
                {v.label}
                {v.delivery === 'broadcast' ? ' (broadcast)' : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
});
