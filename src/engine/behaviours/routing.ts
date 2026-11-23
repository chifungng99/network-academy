/**
 * Routing table construction and lookup, following Cisco IOS conventions:
 *   - Every configured interface address installs a CONNECTED route for its subnet (AD 0) and a
 *     LOCAL /32 route for the address itself.
 *   - A static route is installed only if its next hop is reachable through a connected route
 *     (IOS resolves the next hop recursively; an unresolvable static route stays out of the table).
 *   - Lookup: longest prefix match first. Among routes to the *same* prefix, the lowest
 *     administrative distance wins, then the lowest metric. (AD only ever compares routes to the
 *     same prefix — a /24 learned by any protocol beats a /16, whatever their ADs.)
 */
import { inSubnet, ipToInt, networkAddress, parseCidr, prefixToMaskInt, type Ipv4 } from '../addressing/ipv4';
import type { DeviceSpec, Route } from '../core/types';

export const AD_CONNECTED = 0;
export const AD_STATIC = 1;

export function buildRoutes(device: DeviceSpec): Route[] {
  const routes: Route[] = [];
  for (const i of device.interfaces) {
    if (!i.ip || i.up === false) continue;
    const { address, prefix } = parseCidr(i.ip);
    routes.push({
      network: networkAddress(address, prefix),
      prefix,
      source: 'connected',
      ad: AD_CONNECTED,
      metric: 0,
      iface: i.id,
    });
    routes.push({ network: address, prefix: 32, source: 'local', ad: AD_CONNECTED, metric: 0, iface: i.id });
  }
  for (const r of device.routes ?? []) {
    const { address, prefix } = parseCidr(r.to);
    const exit = routes.find(
      (c) => c.source === 'connected' && inSubnet(r.via, { address: c.network, prefix: c.prefix }),
    );
    if (!exit) continue; // next hop not resolvable: IOS does not install the route
    routes.push({
      network: networkAddress(address, prefix),
      prefix,
      source: 'static',
      ad: r.ad ?? AD_STATIC,
      metric: 0,
      nextHop: r.via,
      iface: exit.iface,
    });
  }
  return sortRoutes(routes);
}

/** Display order: by network address, then prefix length (as `show ip route` groups them). */
export function sortRoutes(routes: Route[]): Route[] {
  return [...routes].sort(
    (a, b) => ipToInt(a.network) - ipToInt(b.network) || a.prefix - b.prefix || a.ad - b.ad,
  );
}

export interface LookupResult {
  /** All routes whose prefix contains the destination, best first. */
  candidates: Route[];
  best: Route | null;
  /** Human explanation of why `best` won. */
  why: string;
}

const fmt = (r: Route) => `${r.network}/${r.prefix}`;

export function lookupRoute(routes: Route[], dst: Ipv4): LookupResult {
  const d = ipToInt(dst);
  const candidates = routes
    .filter((r) => (d & prefixToMaskInt(r.prefix)) >>> 0 === ipToInt(r.network))
    .sort((a, b) => b.prefix - a.prefix || a.ad - b.ad || a.metric - b.metric);
  const best = candidates[0] ?? null;
  if (!best)
    return {
      candidates,
      best,
      why: `No route in the table contains ${dst}, and there is no default route (0.0.0.0/0).`,
    };
  if (candidates.length === 1)
    return { candidates, best, why: `Only one route contains ${dst}: ${fmt(best)}.` };
  const sameLength = candidates.filter((c) => c.prefix === best.prefix);
  const others = candidates.filter((c) => c.prefix < best.prefix).map(fmt);
  const parts: string[] = [];
  if (others.length)
    parts.push(`${fmt(best)} is the longest (most specific) match, so it beats ${others.join(', ')}`);
  if (sameLength.length > 1)
    parts.push(
      `among the ${sameLength.length} routes to ${fmt(best)}, the one with the lowest administrative distance (${best.ad}) wins`,
    );
  return { candidates, best, why: `${parts.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()) };
}

/** IOS-style one-line description of a route, e.g. "S 0.0.0.0/0 [1/0] via 10.0.0.2". */
export function describeRoute(r: Route): string {
  const code =
    r.source === 'connected'
      ? 'C'
      : r.source === 'local'
        ? 'L'
        : r.network === '0.0.0.0' && r.prefix === 0
          ? 'S*'
          : 'S';
  if (r.source === 'static') return `${code} ${fmt(r)} [${r.ad}/${r.metric}] via ${r.nextHop}`;
  return `${code} ${fmt(r)} is directly connected, ${r.iface}`;
}
