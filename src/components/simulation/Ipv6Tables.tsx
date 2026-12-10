import type { ReactNode } from 'react';
import { buildRoutes6, type DeviceSpec, type Ipv6State, type StateChange } from '@/engine';
import { cn } from '@/lib/cn';

/** IPv6 views of a device's state: addresses, default routers, neighbor cache (and routes, on routers). */
export function Ipv6Tables({
  device,
  v6,
  changes,
  Section,
}: {
  device: DeviceSpec;
  v6: Ipv6State;
  changes: StateChange[];
  Section: (p: { title: string; hint?: string; children: ReactNode }) => ReactNode;
}) {
  if (!device.interfaces.some((i) => i.ipv6)) return null;
  const router = device.kind === 'router';
  const changed = (table: StateChange['table'], key: string) =>
    changes.some((c) => c.table === table && c.key === key);
  const origin = { 'link-local': 'Link-local', slaac: 'SLAAC', static: 'Manual' } as const;
  return (
    <>
      <Section
        title="IPv6 addresses"
        hint={router ? `${device.label}# show ipv6 interface brief` : 'ipconfig /all'}
      >
        {v6.addresses.length === 0 ? (
          <p className="text-faint">None yet: IPv6 hasn’t come up on this interface.</p>
        ) : (
          <table className="w-full font-mono">
            <thead className="text-left text-faint">
              <tr>
                {router && <th className="py-0.5 pr-3 font-normal">Interface</th>}
                <th className="py-0.5 pr-3 font-normal">Address</th>
                <th className="py-0.5 pr-3 font-normal">Origin</th>
                <th className="py-0.5 font-normal">State</th>
              </tr>
            </thead>
            <tbody>
              {v6.addresses.map((a) => (
                <tr
                  key={`${a.iface}-${a.address}`}
                  className={cn(changed('ipv6-addr', a.address) && 'bg-changed')}
                >
                  {router && <td className="py-0.5 pr-3">{a.iface}</td>}
                  <td className="py-0.5 pr-3 break-all">
                    {a.address}
                    {a.origin !== 'link-local' && `/${a.prefix}`}
                  </td>
                  <td className="py-0.5 pr-3">{origin[a.origin]}</td>
                  <td
                    className={cn(
                      'py-0.5',
                      a.state === 'duplicate' ? 'text-bad' : a.state === 'tentative' ? 'text-warn' : '',
                    )}
                  >
                    {a.state[0]!.toUpperCase() + a.state.slice(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
      {!router && (
        <Section title="IPv6 default routers" hint="netsh interface ipv6 show route">
          {v6.routers.length === 0 ? (
            <p className="text-faint">None: no Router Advertisement received yet.</p>
          ) : (
            <ul className="font-mono">
              {v6.routers.map((r) => (
                <li key={r.address} className={cn(changed('ipv6-router', r.address) && 'bg-changed')}>
                  ::/0 via {r.address} {r.lifetime ? `(lifetime ${r.lifetime}s)` : '(static)'}
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}
      {router && (
        <Section title="IPv6 routes" hint={`${device.label}# show ipv6 route`}>
          <ul className="font-mono">
            {buildRoutes6(device, v6.onLink).map((r) => (
              <li key={`${r.source}-${r.network}/${r.prefix}-${r.nextHop ?? ''}`}>
                {r.source === 'connected'
                  ? `C ${r.network}/${r.prefix} is directly connected, ${r.iface}`
                  : `S ${r.network}/${r.prefix} [${r.ad}/0] via ${r.nextHop}${r.nextHop?.startsWith('fe80') ? `, ${r.iface}` : ''}`}
              </li>
            ))}
            {v6.addresses
              .filter((a) => a.origin === 'static')
              .map((a) => (
                <li key={`L-${a.address}`}>
                  L {a.address}/128 receive, {a.iface}
                </li>
              ))}
          </ul>
        </Section>
      )}
      <Section
        title="Neighbor cache"
        hint={router ? `${device.label}# show ipv6 neighbors` : 'netsh interface ipv6 show neighbors'}
      >
        {v6.neighbors.length === 0 ? (
          <p className="text-faint">Empty.</p>
        ) : (
          <table className="w-full font-mono">
            <thead className="text-left text-faint">
              <tr>
                <th className="py-0.5 pr-3 font-normal">IPv6 address</th>
                <th className="py-0.5 pr-3 font-normal">Link-layer address</th>
                <th className="py-0.5 font-normal">State</th>
              </tr>
            </thead>
            <tbody>
              {v6.neighbors.map((n) => (
                <tr key={`${n.iface}-${n.ip}`} className={cn(changed('ndp', n.ip) && 'bg-changed')}>
                  <td className="py-0.5 pr-3 break-all">{n.ip}</td>
                  <td className="py-0.5 pr-3">{n.mac ?? 'unknown'}</td>
                  <td className="py-0.5">
                    {n.state}
                    {n.isRouter && ' (router)'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </>
  );
}
