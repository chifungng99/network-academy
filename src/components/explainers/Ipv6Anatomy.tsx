import { useMemo, useState } from 'react';
import {
  classifyIpv6,
  eui64Iid,
  expandIpv6,
  isValidIpv6,
  linkLocalFrom,
  multicastMac,
  normaliseIpv6,
  parseIpv6,
  solicitedNode,
  isValidMac,
  parseMac,
} from '@/engine';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field, Stat, inputClass } from './ExplainerFrame';

const KIND_LABEL: Record<string, string> = {
  unspecified: 'Unspecified (::)',
  loopback: 'Loopback (::1)',
  'link-local': 'Link-local (fe80::/10)',
  'unique-local': 'Unique local (fc00::/7)',
  multicast: 'Multicast (ff00::/8)',
  documentation: 'Global unicast — documentation prefix 2001:db8::/32',
  'global-unicast': 'Global unicast (2000::/3)',
  'ipv4-mapped': 'IPv4-mapped (::ffff:0:0/96)',
  other: 'Reserved / other',
};

/** Splits an address into its parts and derives everything that follows from it. */
export function Ipv6Anatomy() {
  const [text, setText] = useState('2001:db8:10:0:21a:a0ff:fe10:a');
  const [mac, setMac] = useState('00:1a:a0:10:00:0a');
  const valid = isValidIpv6(text);
  const info = useMemo(() => {
    if (!valid) return null;
    const bytes = parseIpv6(text);
    const groups = expandIpv6(text).split(':');
    const kind = classifyIpv6(text);
    const iid = bytes.slice(8);
    const eui = iid[3] === 0xff && iid[4] === 0xfe;
    const fromMac = eui
      ? [iid[0]! ^ 0x02, iid[1]!, iid[2]!, iid[5]!, iid[6]!, iid[7]!]
          .map((b) => b.toString(16).padStart(2, '0'))
          .join(':')
      : null;
    return { groups, kind, eui, fromMac, canonical: normaliseIpv6(text) };
  }, [text, valid]);
  const macOk = isValidMac(mac);
  const linkLocal = macOk ? linkLocalFrom(eui64Iid(parseMac(mac))) : null;

  return (
    <ExplainerFrame
      title="IPv6 address anatomy"
      hint="Type an address — or a MAC to see its EUI-64"
      testId="ipv6-anatomy"
    >
      <Field label="IPv6 address">
        <input
          className={inputClass}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={!valid}
          spellCheck={false}
        />
      </Field>
      {info && (
        <>
          <div className="mt-3 flex flex-wrap gap-1 font-mono text-sm" aria-label="The eight 16-bit groups">
            {info.groups.map((g, i) => (
              <span
                key={i}
                className={cn(
                  'rounded border px-1.5 py-0.5',
                  info.kind === 'multicast'
                    ? 'border-l7/60 bg-l7/10'
                    : i < 3
                      ? 'border-l3/60 bg-l3/10'
                      : i === 3
                        ? 'border-l4/60 bg-l4/10'
                        : 'border-l2/60 bg-l2/10',
                )}
              >
                {g}
              </span>
            ))}
          </div>
          {info.kind !== 'multicast' && (
            <p className="mt-1 text-xs text-muted">
              <span className="text-l3">■</span> global routing prefix (first 48 bits, from your ISP or RIR) ·{' '}
              <span className="text-l4">■</span> subnet ID (16 bits: 65,536 /64 subnets per /48) ·{' '}
              <span className="text-l2">■</span> interface ID (64 bits)
            </p>
          )}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Stat label="Type" value={KIND_LABEL[info.kind] ?? info.kind} mono={false} />
            <Stat label="Standard form (RFC 5952)" value={info.canonical} emphasis />
            {info.kind !== 'multicast' && (
              <Stat label="Solicited-node group" value={solicitedNode(info.canonical)} />
            )}
            <Stat
              label={info.kind === 'multicast' ? 'Multicast MAC' : 'Its solicited-node MAC'}
              value={multicastMac(info.kind === 'multicast' ? info.canonical : solicitedNode(info.canonical))}
            />
            {info.kind !== 'multicast' && (
              <Stat
                label="Interface ID"
                value={
                  info.eui
                    ? `Modified EUI-64 — from MAC ${info.fromMac}`
                    : 'Not EUI-64 (random, manual or DHCPv6)'
                }
                mono={false}
              />
            )}
          </div>
        </>
      )}
      {!valid && <p className="mt-2 text-sm text-warn">Not a valid IPv6 address.</p>}

      <div className="mt-5 border-t border-border pt-3">
        <Field label="MAC address → modified EUI-64 link-local address">
          <input
            className={inputClass}
            value={mac}
            onChange={(e) => setMac(e.target.value)}
            aria-invalid={!macOk}
            spellCheck={false}
          />
        </Field>
        {macOk && linkLocal && (
          <ol className="mt-2 list-decimal space-y-0.5 pl-5 font-mono text-xs text-muted">
            <li>
              Split the MAC in half: {parseMac(mac).slice(0, 8)} | {parseMac(mac).slice(9)}
            </li>
            <li>Insert ff:fe in the middle</li>
            <li>
              Flip the 7th bit (U/L) of the first byte: {parseMac(mac).slice(0, 2)} →{' '}
              {(parseInt(parseMac(mac).slice(0, 2), 16) ^ 2).toString(16).padStart(2, '0')}
            </li>
            <li>
              Add fe80::/64 → <span className="text-text">{linkLocal}</span>
            </li>
          </ol>
        )}
      </div>
    </ExplainerFrame>
  );
}
