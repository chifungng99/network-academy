import { useMemo, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import {
  classfulClass,
  classifyIpv4,
  intToIp,
  ipToInt,
  isValidIpv4,
  isValidMask,
  maskToPrefix,
  prefixToMask,
  subnetInfo,
} from '@/engine';
import { Button } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field, inputClass, Stat } from './ExplainerFrame';

/**
 * Subnet calculator and bit-level IP explorer. Change the address, the prefix or the mask, or click
 * individual address bits, and watch the network/host split and every derived value update.
 */
export function SubnetExplorer({ initial = '192.168.10.77/26' }: { initial?: string }) {
  const [initIp, initPrefix] = initial.split('/');
  const [ipText, setIpText] = useState(initIp ?? '192.168.10.77');
  const [prefix, setPrefix] = useState(Number(initPrefix ?? 24));
  const [maskText, setMaskText] = useState(prefixToMask(Number(initPrefix ?? 24)));
  const ipValid = isValidIpv4(ipText);
  const [lastValidIp, setLastValidIp] = useState(ipText);
  const ip = ipValid ? ipText : lastValidIp;

  const info = useMemo(() => subnetInfo(ip, prefix), [ip, prefix]);
  const ipBits = ipToInt(ip).toString(2).padStart(32, '0');
  const maskBits = ipToInt(prefixToMask(prefix)).toString(2).padStart(32, '0');
  const netBits = ipToInt(info.network).toString(2).padStart(32, '0');
  const category = classifyIpv4(ip);

  const setP = (p: number) => {
    const c = Math.max(0, Math.min(32, p));
    setPrefix(c);
    setMaskText(prefixToMask(c));
  };
  const onIp = (v: string) => {
    setIpText(v);
    if (isValidIpv4(v)) setLastValidIp(v);
  };
  const onMask = (v: string) => {
    setMaskText(v);
    if (isValidMask(v)) setPrefix(maskToPrefix(v));
  };
  const toggleBit = (i: number) => {
    const n = ipToInt(ip) ^ (1 << (31 - i));
    onIp(intToIp(n >>> 0));
  };

  return (
    <ExplainerFrame
      title="Subnet explorer"
      hint="Edit any field, or click a bit of the address to flip it"
      testId="subnet-explorer"
    >
      <div className="flex flex-wrap items-end gap-3">
        <Field label="IPv4 address">
          <input
            className={cn(inputClass, 'w-44')}
            value={ipText}
            onChange={(e) => onIp(e.target.value)}
            aria-invalid={!ipValid}
            spellCheck={false}
          />
        </Field>
        <Field label="Prefix length">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              className="px-1.5"
              onClick={() => setP(prefix - 1)}
              aria-label="Shorter prefix"
            >
              <Minus size={14} />
            </Button>
            <input
              type="number"
              min={0}
              max={32}
              className={cn(inputClass, 'w-16 text-center')}
              value={prefix}
              onChange={(e) => setP(Number(e.target.value))}
              aria-label="Prefix length"
            />
            <Button
              variant="ghost"
              className="px-1.5"
              onClick={() => setP(prefix + 1)}
              aria-label="Longer prefix"
            >
              <Plus size={14} />
            </Button>
          </div>
        </Field>
        <Field label="Subnet mask">
          <input
            className={cn(inputClass, 'w-44')}
            value={maskText}
            onChange={(e) => onMask(e.target.value)}
            aria-invalid={!isValidMask(maskText)}
            spellCheck={false}
          />
        </Field>
        <input
          type="range"
          min={0}
          max={32}
          value={prefix}
          onChange={(e) => setP(Number(e.target.value))}
          className="min-w-40 flex-1 accent-[var(--accent)]"
          aria-label="Prefix length slider"
        />
      </div>
      {!ipValid && (
        <p className="mt-2 text-xs text-bad">
          “{ipText}” is not a valid IPv4 address — showing {lastValidIp}.
        </p>
      )}
      {!isValidMask(maskText) && (
        <p className="mt-2 text-xs text-bad">
          “{maskText}” is not a valid mask: a mask must be a run of 1s followed by a run of 0s.
        </p>
      )}

      {/* Bit view */}
      <div className="mt-4 overflow-x-auto" tabIndex={0}>
        <div className="inline-grid min-w-full grid-cols-[4.5rem_1fr] gap-x-3 gap-y-1.5 font-mono text-xs">
          <BitRow label="Address" bits={ipBits} prefix={prefix} onToggle={toggleBit} dotted={ip} />
          <BitRow label="Mask" bits={maskBits} prefix={prefix} dotted={prefixToMask(prefix)} faint />
          <BitRow label="AND → net" bits={netBits} prefix={prefix} dotted={info.network} />
        </div>
      </div>
      <p className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-l3/30 ring-1 ring-l3" /> network bits ({prefix})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-warn/25 ring-1 ring-warn" /> host bits ({32 - prefix})
        </span>
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        <Stat label="Network address" value={`${info.network}/${prefix}`} emphasis />
        <Stat label="Broadcast address" value={info.broadcast ?? '— (none)'} />
        <Stat label="First usable host" value={info.firstHost} />
        <Stat label="Last usable host" value={info.lastHost} />
        <Stat label="Usable hosts" value={info.usableHosts.toLocaleString()} />
        <Stat label="Total addresses" value={`${info.totalAddresses.toLocaleString()} (2^${32 - prefix})`} />
        <Stat label="Wildcard mask" value={info.wildcard} />
        <Stat
          label="Address type"
          value={`${category.label}${category.rfc && !category.label.includes(category.rfc) ? ` · ${category.rfc}` : ''}`}
          mono={false}
        />
      </div>
      <p className="mt-3 text-xs text-muted">
        {info.note ??
          `Hosts on this subnet can reach each other directly; anything outside ${info.network}/${prefix} needs a router. Historical class: ${classfulClass(ip)} (classful addressing was replaced by CIDR in 1993).`}
      </p>
    </ExplainerFrame>
  );
}

function BitRow({
  label,
  bits,
  prefix,
  dotted,
  onToggle,
  faint,
}: {
  label: string;
  bits: string;
  prefix: number;
  dotted: string;
  onToggle?: (i: number) => void;
  faint?: boolean;
}) {
  const octets = [0, 1, 2, 3].map((o) => bits.slice(o * 8, o * 8 + 8));
  const dottedParts = dotted.split('.');
  return (
    <>
      <span className="self-center text-faint">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        {octets.map((oct, o) => (
          <div key={o} className="flex flex-col items-center">
            <div className="flex gap-px">
              {oct.split('').map((b, j) => {
                const i = o * 8 + j;
                const isNet = i < prefix;
                const Tag = onToggle ? 'button' : 'span';
                return (
                  <Tag
                    key={j}
                    {...(onToggle
                      ? {
                          type: 'button' as const,
                          onClick: () => onToggle(i),
                          'aria-label': `Bit ${i + 1}: ${b}. Click to flip.`,
                        }
                      : {})}
                    className={cn(
                      'grid h-6 w-4 place-items-center rounded-[3px] ring-1',
                      isNet ? 'bg-l3/20 ring-l3/60' : 'bg-warn/15 ring-warn/50',
                      faint && 'opacity-70',
                      i === prefix - 1 && 'mr-0.5',
                      onToggle && 'cursor-pointer hover:ring-2',
                    )}
                  >
                    {b}
                  </Tag>
                );
              })}
            </div>
            <span className="mt-0.5 text-[10px] text-muted">{dottedParts[o]}</span>
          </div>
        ))}
      </div>
    </>
  );
}
