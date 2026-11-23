import type { DeviceKind } from '@/engine';

/**
 * Original schematic device icons, drawn top-down in the style of enterprise network diagrams.
 * Centred on (0,0). Colours come from CSS variables so they follow the theme.
 */
export function DeviceIcon({ kind }: { kind: DeviceKind }) {
  switch (kind) {
    case 'switch':
      return (
        <g>
          <rect
            x={-40}
            y={-20}
            width={80}
            height={40}
            rx={7}
            fill="var(--surface-2)"
            stroke="var(--l2)"
            strokeWidth={2}
          />
          {/* opposing arrows: the conventional "switch" symbol */}
          <g stroke="var(--l2)" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-22 -7 H18 M12 -12 L18 -7 L12 -2" />
            <path d="M22 7 H-18 M-12 2 L-18 7 L-12 12" />
          </g>
        </g>
      );
    case 'router':
      return (
        <g>
          <circle r={26} fill="var(--surface-2)" stroke="var(--l3)" strokeWidth={2} />
          <g stroke="var(--l3)" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-14 0 H-4 M14 0 H4 M0 -14 V-4 M0 14 V4" />
            <path d="M-10 -4 L-14 0 L-10 4 M10 -4 L14 0 L10 4 M-4 -10 L0 -14 L4 -10 M-4 10 L0 14 L4 10" />
          </g>
        </g>
      );
    case 'server':
      return (
        <g>
          <rect
            x={-20}
            y={-28}
            width={40}
            height={56}
            rx={4}
            fill="var(--surface-2)"
            stroke="var(--l7)"
            strokeWidth={2}
          />
          {[-16, -2, 12].map((y) => (
            <g key={y}>
              <rect
                x={-13}
                y={y}
                width={26}
                height={9}
                rx={2}
                fill="none"
                stroke="var(--l7)"
                strokeWidth={1.4}
              />
              <circle cx={8} cy={y + 4.5} r={1.6} fill="var(--l7)" />
            </g>
          ))}
        </g>
      );
    case 'host':
    default:
      return (
        <g>
          <rect
            x={-26}
            y={-24}
            width={52}
            height={34}
            rx={4}
            fill="var(--surface-2)"
            stroke="var(--text-muted)"
            strokeWidth={2}
          />
          <rect
            x={-21}
            y={-19}
            width={42}
            height={24}
            rx={2}
            fill="color-mix(in srgb, var(--accent) 12%, transparent)"
          />
          <path
            d="M-8 10 L-11 20 H11 L8 10"
            fill="var(--surface-2)"
            stroke="var(--text-muted)"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </g>
      );
  }
}
