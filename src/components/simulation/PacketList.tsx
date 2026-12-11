import { memo, useEffect, useRef } from 'react';
import { formatSimTime, type PacketRow } from '@/engine';
import { cn } from '@/lib/cn';
import { scrollToEnd } from '@/lib/scroll';

const protoColour: Record<string, string> = {
  ARP: 'text-l2',
  ICMP: 'text-l3',
  UDP: 'text-l4',
  IPv4: 'text-l3',
};

/** Wireshark-style list of every frame seen on any link so far. */
export const PacketList = memo(function PacketList({
  rows,
  currentStep,
  selectedNo,
  onSelect,
}: {
  rows: PacketRow[];
  currentStep: number;
  selectedNo: number | null;
  onSelect(row: PacketRow): void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  // Follow new frames by scrolling this box only. scrollIntoView would also scroll the page.
  useEffect(() => scrollToEnd(boxRef.current), [rows.length]);

  return (
    <div ref={boxRef} className="h-full overflow-auto" tabIndex={0} aria-label="Packet list (scrollable)">
      <table className="w-full border-collapse font-mono text-2xs">
        <thead className="sticky top-0 z-10 bg-surface-2 text-left text-faint">
          <tr>
            <th className="px-2 py-1.5 font-medium">No.</th>
            <th className="px-2 py-1.5 font-medium">Time</th>
            <th className="px-2 py-1.5 font-medium">Seen on</th>
            <th className="px-2 py-1.5 font-medium">Source</th>
            <th className="px-2 py-1.5 font-medium">Destination</th>
            <th className="px-2 py-1.5 font-medium">Proto</th>
            <th className="px-2 py-1.5 font-medium">Len</th>
            <th className="px-2 py-1.5 font-medium">Info</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={8} className="px-2 py-4 font-sans text-faint">
                No frames on the wire yet. Press play or step forward.
              </td>
            </tr>
          )}
          {rows.map((r) => (
            <tr
              key={r.no}
              onClick={() => onSelect(r)}
              onKeyDown={(e) => e.key === 'Enter' && onSelect(r)}
              tabIndex={0}
              aria-selected={selectedNo === r.no}
              className={cn(
                'cursor-pointer border-b border-border/60 whitespace-nowrap hover:bg-surface-2',
                selectedNo === r.no && 'bg-accent/15 hover:bg-accent/20',
                r.stepIndex === currentStep && selectedNo !== r.no && 'bg-changed',
              )}
            >
              <td className="px-2 py-1 text-faint">{r.no}</td>
              <td className="px-2 py-1 text-faint">{formatSimTime(r.time)}</td>
              <td className="px-2 py-1 font-sans text-muted">{r.where}</td>
              <td className="px-2 py-1">{r.source}</td>
              <td className="px-2 py-1">{r.destination}</td>
              <td className={cn('px-2 py-1 font-semibold', protoColour[r.protocol])}>{r.protocol}</td>
              <td className="px-2 py-1 text-faint">{r.length}</td>
              <td className="px-2 py-1">{r.info}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
