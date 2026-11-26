/**
 * IPv6 routing table for routers: connected prefixes (from the interface addresses) plus static
 * routes (ipv6 route). Same rules as IPv4: longest prefix match, then administrative distance.
 * A static route is usable only if its next hop is on a connected prefix, or is a link-local
 * address with an exit interface (link-local next hops are the IOS norm and need one).
 */
import { ipv6InPrefix, ipv6Network, parseIpv6Cidr, type Ipv6 } from '../addressing/ipv6';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, InterfaceId, RouterState, V6Prefix } from '../core/types';

export interface Route6 {
  network: Ipv6;
  prefix: number;
  source: 'connected' | 'static';
  ad: number;
  nextHop?: Ipv6;
  iface: InterfaceId;
}

export function ipv6Routes(ctx: SimContext, device: DeviceSpec): Route6[] {
  return buildRoutes6(device, ctx.state<RouterState>(device.id).ipv6.onLink);
}

/** The IPv6 routing table from the device's configuration and its current on-link prefixes. */
export function buildRoutes6(device: DeviceSpec, onLink: V6Prefix[]): Route6[] {
  const connected: Route6[] = onLink.map((p) => ({
    network: p.network,
    prefix: p.prefix,
    source: 'connected',
    ad: 0,
    iface: p.iface,
  }));
  const statics: Route6[] = [];
  for (const r of device.routes6 ?? []) {
    const { address, prefix } = parseIpv6Cidr(r.to);
    let iface = r.iface;
    if (!iface) {
      if (r.via.startsWith('fe80')) continue; // a link-local next hop needs an exit interface
      iface = onLink.find((p) => ipv6InPrefix(r.via, p.network, p.prefix))?.iface;
    }
    if (!iface || device.interfaces.find((i) => i.id === iface)?.up === false) continue;
    statics.push({
      network: ipv6Network(address, prefix),
      prefix,
      source: 'static',
      ad: r.ad ?? 1,
      nextHop: r.via,
      iface,
    });
  }
  const all = [...connected, ...statics];
  // Only the best-AD routes per prefix are installed.
  return all.filter((r) => !all.some((o) => o.network === r.network && o.prefix === r.prefix && o.ad < r.ad));
}

export function lookupRoute6(routes: Route6[], dst: Ipv6): { best: Route6 | null; candidates: Route6[] } {
  const candidates = routes
    .filter((r) => ipv6InPrefix(dst, r.network, r.prefix))
    .sort((a, b) => b.prefix - a.prefix || a.ad - b.ad);
  return { best: candidates[0] ?? null, candidates };
}

export function describeRoute6(r: Route6): string {
  const code = r.source === 'connected' ? 'C' : 'S';
  return r.source === 'connected'
    ? `${code}   ${r.network}/${r.prefix} [0/0] via ${r.iface}, directly connected`
    : `${code}   ${r.network}/${r.prefix} [${r.ad}/0] via ${r.nextHop}${r.nextHop?.startsWith('fe80') ? `, ${r.iface}` : ''}`;
}
