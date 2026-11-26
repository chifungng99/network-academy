/**
 * Routing table construction and lookup, following Cisco IOS conventions:
 *   - Every configured interface address installs a CONNECTED route for its subnet (AD 0) and a
 *     LOCAL /32 route for the address itself. Interfaces that are down install nothing.
 *   - A static route is installed only if it is usable: its exit interface is up, or its next hop
 *     resolves — recursively, through other routes in the table — to a connected subnet.
 *   - For each prefix only the routes with the lowest administrative distance are installed (the
 *     RIB). A floating static route (higher AD) stays out until the better route disappears.
 *   - Lookup: longest prefix match first. AD only ever compares routes to the *same* prefix — a /24
 *     from any source beats a /16, whatever their ADs. Equal routes: the lowest metric, then the first.
 */
import { ipToInt, networkAddress, parseCidr, prefixToMaskInt, type Ipv4 } from '../addressing/ipv4';
import type { DeviceSpec, Route, RouteSource, StaticRouteSpec } from '../core/types';

export const AD_CONNECTED = 0;
export const AD_STATIC = 1;

/** Default administrative distances (Cisco IOS). */
export const DEFAULT_AD: Record<RouteSource, number> = {
  connected: 0,
  local: 0,
  static: 1,
  bgp: 20, // eBGP
  eigrp: 90,
  ospf: 110,
  rip: 120,
};

const CODE: Record<RouteSource, string> = {
  connected: 'C',
  local: 'L',
  static: 'S',
  ospf: 'O',
  eigrp: 'D',
  rip: 'R',
  bgp: 'B',
};

export function routeCode(r: Route): string {
  return CODE[r.source] + (r.network === '0.0.0.0' && r.prefix === 0 && r.source !== 'connected' ? '*' : '');
}

const fmt = (r: Pick<Route, 'network' | 'prefix'>) => `${r.network}/${r.prefix}`;

/** Longest-prefix match over a set of routes (no AD logic). */
function covering(routes: Route[], dst: Ipv4): Route | undefined {
  const d = ipToInt(dst);
  return routes
    .filter((r) => r.source !== 'local' && (d & prefixToMaskInt(r.prefix)) >>> 0 === ipToInt(r.network))
    .sort((a, b) => b.prefix - a.prefix || a.ad - b.ad)[0];
}

/** Resolves a next hop through the table until a connected route: returns the exit and the on-link gateway. */
function resolve(routes: Route[], via: Ipv4, depth = 0): { iface: string; gateway: Ipv4 } | null {
  if (depth > 8) return null;
  const r = covering(routes, via);
  if (!r) return null;
  if (r.source === 'connected') return { iface: r.iface, gateway: via };
  if (!r.nextHop) return { iface: r.iface, gateway: via }; // exit-interface static: treat as on-link
  return resolve(routes, r.nextHop, depth + 1);
}

/** Every route the router knows about, before the best-AD selection (candidates for the RIB). */
export function candidateRoutes(device: DeviceSpec): { installed: Route[]; rejected: Route[] } {
  const connected: Route[] = [];
  for (const i of device.interfaces) {
    if (!i.ip || i.up === false) continue;
    const { address, prefix } = parseCidr(i.ip);
    connected.push({
      network: networkAddress(address, prefix),
      prefix,
      source: 'connected',
      ad: AD_CONNECTED,
      metric: 0,
      iface: i.id,
    });
    connected.push({
      network: address,
      prefix: 32,
      source: 'local',
      ad: AD_CONNECTED,
      metric: 0,
      iface: i.id,
    });
  }
  const specs = device.routes ?? [];
  let table = rib(connected);
  let others: Route[] = [];
  // Recursive next hops may depend on other static routes, so resolve until nothing changes.
  for (let pass = 0; pass < specs.length + 1; pass++) {
    const resolved = specs.map((s) => toRoute(device, table, s)).filter((r): r is Route => r !== null);
    const next = rib([...connected, ...resolved]);
    others = [...connected, ...resolved];
    if (next.length === table.length && next.every((r, i) => same(r, table[i]!))) break;
    table = next;
  }
  const installed = table;
  const rejected = others.filter((r) => !installed.some((x) => same(x, r)));
  return { installed, rejected };
}

function same(a: Route, b: Route) {
  return (
    a.network === b.network &&
    a.prefix === b.prefix &&
    a.source === b.source &&
    a.nextHop === b.nextHop &&
    a.iface === b.iface &&
    a.ad === b.ad
  );
}

function toRoute(device: DeviceSpec, table: Route[], s: StaticRouteSpec): Route | null {
  const { address, prefix } = parseCidr(s.to);
  const source: RouteSource = s.learned?.protocol ?? 'static';
  const base = {
    network: networkAddress(address, prefix),
    prefix,
    source,
    ad: s.ad ?? DEFAULT_AD[source],
    metric: s.learned?.metric ?? 0,
  };
  if (s.iface) {
    const ifc = device.interfaces.find((i) => i.id === s.iface);
    if (!ifc || ifc.up === false || !ifc.ip) return null;
    return { ...base, iface: s.iface, nextHop: s.via, gateway: s.via, ifaceConfigured: true };
  }
  if (!s.via) return null;
  // A route's own prefix can't be used to reach its next hop.
  const usable = table.filter((r) => !(r.network === base.network && r.prefix === base.prefix));
  const res = resolve(usable, s.via);
  if (!res) return null; // next hop not resolvable: IOS does not install the route
  return { ...base, nextHop: s.via, iface: res.iface, gateway: res.gateway };
}

/** Keeps, per prefix, only the routes with the lowest administrative distance. */
function rib(routes: Route[]): Route[] {
  const best = new Map<string, number>();
  for (const r of routes) {
    const k = fmt(r);
    best.set(k, Math.min(best.get(k) ?? Infinity, r.ad));
  }
  return sortRoutes(routes.filter((r) => r.ad === best.get(fmt(r))));
}

export function buildRoutes(device: DeviceSpec): Route[] {
  return candidateRoutes(device).installed;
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
      `there are ${sameLength.length} equal routes to ${fmt(best)}; this model uses the first (real routers load-share across them)`,
    );
  return { candidates, best, why: `${parts.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()) };
}

/** The address a packet is framed for: the route's on-link gateway, or the destination itself. */
export function forwardingAddress(r: Route, dst: Ipv4): Ipv4 {
  return r.gateway ?? (r.source === 'connected' || r.source === 'local' ? dst : (r.nextHop ?? dst));
}

/** IOS-style one-line description of a route, e.g. "S* 0.0.0.0/0 [1/0] via 10.0.0.2". */
export function describeRoute(r: Route): string {
  const code = routeCode(r);
  if (r.source === 'connected' || r.source === 'local')
    return `${code} ${fmt(r)} is directly connected, ${r.iface}`;
  if (!r.nextHop) return `${code} ${fmt(r)} is directly connected, ${r.iface}`;
  // IOS lists the exit interface for learned routes and for statics configured with one.
  const showIface = r.source !== 'static' || r.ifaceConfigured;
  return `${code} ${fmt(r)} [${r.ad}/${r.metric}] via ${r.nextHop}${showIface ? `, ${r.iface}` : ''}`;
}

/** Whether a destination is covered by a connected (or local) route. */
export function isConnected(r: Route) {
  return r.source === 'connected' || r.source === 'local';
}
