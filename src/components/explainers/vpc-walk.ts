/**
 * A packet's journey through a cloud network, for the VPC packet walk.
 *
 * One VPC (10.0.0.0/16) with a public subnet (a web server with a public IP, and a NAT gateway) and a
 * private subnet (an app server), peered with a second VPC (10.1.0.0/16), and joined to an on-premises
 * network (172.16.0.0/16) by a site-to-site VPN. AWS names are used; the lesson gives Azure's.
 *
 * The walk follows the request and then the reply, checking at each point what a cloud network checks:
 *   - route tables (per subnet, longest prefix match);
 *   - network ACLs (per subnet, STATELESS: the reply must be allowed explicitly, ephemeral ports and all);
 *   - security groups (per instance, STATEFUL: a reply to an allowed connection is allowed automatically);
 *   - the internet gateway's 1:1 public-IP mapping and the NAT gateway's many-to-one translation.
 * The settings switch off one piece of configuration at a time, to show what breaks and where.
 */

export interface WalkSettings {
  /** Public subnet's route table: 0.0.0.0/0 → internet gateway. */
  publicDefault: boolean;
  /** Private subnet's route table: 0.0.0.0/0 → NAT gateway. */
  privateDefault: boolean;
  /** Private subnet's route table: 10.1.0.0/16 → peering connection. */
  privateToPeer: boolean;
  /** web-sg: allow TCP 443 inbound from anywhere. */
  httpsRule: boolean;
  /** Private subnet's NACL: allow inbound TCP 1024–65535 (return traffic). */
  ephemeral: boolean;
  /** The site-to-site VPN tunnel is up. */
  vpnUp: boolean;
}

export const DEFAULT_SETTINGS: WalkSettings = {
  publicDefault: true,
  privateDefault: true,
  privateToPeer: true,
  httpsRule: true,
  ephemeral: true,
  vpnUp: true,
};

export const SETTING_LABELS: Record<keyof WalkSettings, string> = {
  publicDefault: 'Public route table: 0.0.0.0/0 → internet gateway',
  privateDefault: 'Private route table: 0.0.0.0/0 → NAT gateway',
  privateToPeer: 'Private route table: 10.1.0.0/16 → peering connection',
  httpsRule: 'web-sg: allow TCP 443 from 0.0.0.0/0',
  ephemeral: 'Private subnet NACL: allow inbound TCP 1024–65535',
  vpnUp: 'Site-to-site VPN tunnel up',
};

type Place = 'public' | 'private' | 'peer' | 'onprem' | 'internet';
type Sg = 'web-sg' | 'app-sg' | 'analytics-sg';

interface Host {
  id: string;
  label: string;
  ip: string;
  place: Place;
  sg?: Sg;
  /** Internet gateway 1:1 mapping. */
  publicIp?: string;
}

export const HOSTS: Host[] = [
  {
    id: 'web',
    label: 'Web server',
    ip: '10.0.1.10',
    place: 'public',
    sg: 'web-sg',
    publicIp: '203.0.113.10',
  },
  { id: 'app', label: 'App server', ip: '10.0.2.20', place: 'private', sg: 'app-sg' },
  {
    id: 'analytics',
    label: 'Analytics server (peered VPC)',
    ip: '10.1.0.40',
    place: 'peer',
    sg: 'analytics-sg',
  },
  { id: 'admin', label: 'Admin PC (on premises)', ip: '172.16.5.5', place: 'onprem' },
  { id: 'client', label: 'Internet client', ip: '198.51.100.7', place: 'internet' },
  { id: 'updates', label: 'Update server (internet)', ip: '192.0.2.80', place: 'internet' },
];

const NAT_PUBLIC = '203.0.113.50';
const EPHEMERAL = 49152;

export interface Flow {
  id: string;
  label: string;
  from: string;
  /** Address the client sends to (a public IP for internet-to-cloud flows). */
  to: string;
  port: number;
}

export const FLOWS: Flow[] = [
  {
    id: 'client-web',
    label: 'Internet client → web server (HTTPS)',
    from: 'client',
    to: '203.0.113.10',
    port: 443,
  },
  { id: 'web-app', label: 'Web server → app server (TCP 8080)', from: 'web', to: '10.0.2.20', port: 8080 },
  {
    id: 'app-updates',
    label: 'App server → update server on the internet (HTTPS)',
    from: 'app',
    to: '192.0.2.80',
    port: 443,
  },
  {
    id: 'client-app',
    label: 'Internet client → app server (TCP 8080)',
    from: 'client',
    to: '10.0.2.20',
    port: 8080,
  },
  {
    id: 'analytics-app',
    label: 'Peered VPC’s analytics server → app server (TCP 8080)',
    from: 'analytics',
    to: '10.0.2.20',
    port: 8080,
  },
  {
    id: 'admin-web',
    label: 'On-premises admin → web server (SSH)',
    from: 'admin',
    to: '10.0.1.10',
    port: 22,
  },
];

export interface WalkStep {
  leg: 'request' | 'reply';
  where: string;
  text: string;
  ok: boolean;
}

export interface WalkResult {
  steps: WalkStep[];
  /** 'ok', or which leg failed. */
  outcome: 'ok' | 'request' | 'reply';
}

interface Packet {
  src: string;
  dst: string;
  sport: number;
  dport: number;
}

// --- addressing helpers ---

const toInt = (ip: string) => ip.split('.').reduce((n, o) => n * 256 + Number(o), 0);
function inPrefix(ip: string, cidr: string): boolean {
  const [net, len] = cidr.split('/') as [string, string];
  const bits = Number(len);
  if (bits === 0) return true;
  const size = 2 ** (32 - bits);
  return Math.floor(toInt(ip) / size) === Math.floor(toInt(net) / size);
}
const isPrivate = (ip: string) =>
  inPrefix(ip, '10.0.0.0/8') || inPrefix(ip, '172.16.0.0/12') || inPrefix(ip, '192.168.0.0/16');
const hostByIp = (ip: string) => HOSTS.find((h) => h.ip === ip);
const show = (p: Packet) => `${p.src}:${p.sport} → ${p.dst}:${p.dport}`;

type Target = 'local' | 'igw' | 'nat' | 'pcx' | 'vgw';
interface Route {
  dest: string;
  target: Target;
}

function routeTable(place: 'public' | 'private', s: WalkSettings): Route[] {
  const routes: Route[] = [{ dest: '10.0.0.0/16', target: 'local' }];
  if (place === 'public') {
    if (s.publicDefault) routes.push({ dest: '0.0.0.0/0', target: 'igw' });
    routes.push({ dest: '172.16.0.0/16', target: 'vgw' });
  } else {
    if (s.privateDefault) routes.push({ dest: '0.0.0.0/0', target: 'nat' });
    if (s.privateToPeer) routes.push({ dest: '10.1.0.0/16', target: 'pcx' });
    routes.push({ dest: '172.16.0.0/16', target: 'vgw' });
  }
  return routes;
}

function lookup(routes: Route[], ip: string): Route | undefined {
  return routes
    .filter((r) => inPrefix(ip, r.dest))
    .sort((a, b) => Number(b.dest.split('/')[1]) - Number(a.dest.split('/')[1]))[0];
}

const TARGET_NAME: Record<Target, string> = {
  local: 'local (inside the VPC)',
  igw: 'the internet gateway',
  nat: 'the NAT gateway',
  pcx: 'the peering connection',
  vgw: 'the VPN gateway',
};

/** Security group inbound rules: does this (non-reply) packet match? */
function sgAllows(sg: Sg, p: Packet, s: WalkSettings): { ok: boolean; rule: string } {
  const src = hostByIp(p.src);
  if (sg === 'web-sg') {
    if (p.dport === 443 && s.httpsRule) return { ok: true, rule: 'TCP 443 from 0.0.0.0/0' };
    if (p.dport === 22 && inPrefix(p.src, '172.16.0.0/16'))
      return { ok: true, rule: 'TCP 22 from 172.16.0.0/16' };
  }
  if (sg === 'app-sg' && p.dport === 8080) {
    if (src?.sg === 'web-sg') return { ok: true, rule: 'TCP 8080 from web-sg (a security-group reference)' };
    if (inPrefix(p.src, '10.1.0.0/16')) return { ok: true, rule: 'TCP 8080 from 10.1.0.0/16' };
  }
  return { ok: false, rule: '' };
}

/** The private subnet's NACL (the public subnet keeps the default allow-all NACL). Inbound only — outbound allows all. */
function privateNaclIn(p: Packet, s: WalkSettings): { ok: boolean; text: string } {
  if (p.dport === 8080 && inPrefix(p.src, '10.0.0.0/8'))
    return { ok: true, text: 'rule 100 allows TCP 8080 from 10.0.0.0/8' };
  if (p.dport >= 1024 && s.ephemeral)
    return { ok: true, text: 'rule 110 allows TCP 1024–65535 (return traffic)' };
  return {
    ok: false,
    text: `no rule allows TCP ${p.dport} from ${p.src} — the final rule (*) denies it. NACLs are stateless: they don’t know this is a reply`,
  };
}

/**
 * Carry a packet from `from` towards p.dst. Returns the steps, and the packet as delivered (addresses
 * may have been translated) with the receiving host — or null if it was dropped.
 */
function carry(
  p0: Packet,
  from: Host,
  leg: WalkStep['leg'],
  s: WalkSettings,
): { steps: WalkStep[]; delivered: { p: Packet; host: Host } | null } {
  const steps: WalkStep[] = [];
  const step = (where: string, text: string, ok = true) => steps.push({ leg, where, text, ok });
  const fail = (where: string, text: string) => {
    step(where, text, false);
    return { steps, delivered: null };
  };
  const reply = leg === 'reply';
  let p = { ...p0 };

  // Leaving the source.
  if (from.sg)
    step(
      from.sg,
      reply
        ? 'Outbound: allowed — security groups are stateful, so the reply to an allowed connection is let out automatically.'
        : 'Outbound: allowed (the default rule allows all outbound traffic).',
    );
  if (from.place === 'public' || from.place === 'private')
    step(`${from.place} subnet NACL`, 'Outbound: rule 100 allows all traffic out.');

  // Into VPC A by address, through the destination subnet's NACL and the host's security group.
  const arriveVpcA = (via: string) => {
    const host = hostByIp(p.dst);
    if (!host || (host.place !== 'public' && host.place !== 'private'))
      return fail(via, `Nothing in the VPC has the address ${p.dst}.`);
    if (host.place === 'private') {
      const n = privateNaclIn(p, s);
      if (!n.ok) return fail('private subnet NACL', `Inbound: ${n.text}. Dropped.`);
      step('private subnet NACL', `Inbound: ${n.text}.`);
    } else {
      step('public subnet NACL', 'Inbound: the default NACL allows all traffic.');
    }
    if (reply) {
      step(host.sg!, 'Inbound: allowed — the security group remembers the connection this reply belongs to.');
    } else {
      const r = sgAllows(host.sg!, p, s);
      if (!r.ok)
        return fail(
          host.sg!,
          `Inbound: no rule allows TCP ${p.dport} from ${p.src}. Security groups deny anything not allowed — dropped.`,
        );
      step(host.sg!, `Inbound: allowed by ${r.rule}.`);
    }
    step(host.label, `Delivered: ${show(p)}.`);
    return { steps, delivered: { p, host } };
  };

  const toInternet = (where: string) => {
    const host = hostByIp(p.dst);
    if (!host || host.place !== 'internet') return fail(where, `${p.dst} isn’t on the internet — dropped.`);
    step(host.label, `Delivered across the internet: ${show(p)}.`);
    return { steps, delivered: { p, host } };
  };

  // Routing from a subnet in VPC A.
  const routeFrom = (place: 'public' | 'private', fromIp: string) => {
    const where = `${place} route table`;
    const r = lookup(routeTable(place, s), p.dst);
    if (!r) return fail(where, `No route matches ${p.dst}. Dropped.`);
    step(where, `${p.dst} matches ${r.dest} → ${TARGET_NAME[r.target]}.`);
    switch (r.target) {
      case 'local':
        return arriveVpcA('VPC router');
      case 'igw': {
        const h = hostByIp(fromIp);
        const pub = h?.publicIp ?? (fromIp === NAT_PUBLIC ? NAT_PUBLIC : undefined);
        if (!pub)
          return fail(
            'internet gateway',
            `${fromIp} has no public IP, so the internet gateway has nothing to translate it to. Dropped.`,
          );
        if (h?.publicIp) {
          step('internet gateway', `Translates the source ${fromIp} to its public IP ${pub} (one-to-one).`);
          p = { ...p, src: pub };
        }
        return toInternet('internet gateway');
      }
      case 'nat': {
        if (isPrivate(p.dst))
          return fail(
            'NAT gateway',
            `${p.dst} is a private address; the NAT gateway only reaches the internet. Dropped — the specific route for it is missing.`,
          );
        step(
          'NAT gateway',
          `Translates ${p.src}:${p.sport} to ${NAT_PUBLIC}:${p.sport} and remembers the mapping.`,
        );
        p = { ...p, src: NAT_PUBLIC };
        const up = lookup(routeTable('public', s), p.dst);
        if (!up || up.target !== 'igw')
          return fail(
            'public route table',
            'The NAT gateway sits in the public subnet, whose route table has no route to the internet gateway. Dropped.',
          );
        step('public route table', `${p.dst} matches 0.0.0.0/0 → the internet gateway.`);
        return toInternet('internet gateway');
      }
      case 'pcx': {
        const host = hostByIp(p.dst);
        if (!host || host.place !== 'peer')
          return fail('peering connection', `Nothing in the peered VPC has ${p.dst}.`);
        step('peered VPC', 'Arrives in VPC 10.1.0.0/16; its default NACL allows it.');
        if (!reply) return fail(host.sg!, 'Inbound: no rule allows it. Dropped.');
        step(host.sg!, 'Inbound: allowed as the reply to a connection it opened.');
        step(host.label, `Delivered: ${show(p)}.`);
        return { steps, delivered: { p, host } };
      }
      case 'vgw': {
        if (!s.vpnUp) return fail('VPN gateway', 'The tunnel to on premises is down. Dropped.');
        step('VPN gateway', 'Encrypts the packet into the IPsec tunnel to the on-premises router.');
        const host = hostByIp(p.dst);
        if (!host) return fail('on-premises router', `Nothing on premises has ${p.dst}.`);
        step(host.label, `Delivered: ${show(p)}.`);
        return { steps, delivered: { p, host } };
      }
    }
  };

  switch (from.place) {
    case 'public':
    case 'private':
      return routeFrom(from.place, p.src);
    case 'peer': {
      step('peered VPC route table', `${p.dst} matches 10.0.0.0/16 → the peering connection.`);
      return arriveVpcA('peering connection');
    }
    case 'onprem': {
      step('on-premises router', `${p.dst} matches 10.0.0.0/16 → the VPN tunnel.`);
      if (!s.vpnUp) return fail('VPN tunnel', 'The tunnel is down, so there is no path to the VPC. Dropped.');
      step('VPN gateway', 'Decrypts the packet out of the tunnel into the VPC.');
      return arriveVpcA('VPN gateway');
    }
    case 'internet': {
      if (isPrivate(p.dst))
        return fail(
          'internet',
          `${p.dst} is a private (RFC 1918) address. It isn’t routable on the internet, and the app server has no public IP — so nothing on the internet can reach it directly.`,
        );
      if (p.dst === NAT_PUBLIC) {
        step('internet gateway', `Passes ${show(p)} to the NAT gateway that owns ${NAT_PUBLIC}.`);
        const back = HOSTS.find((h) => h.id === 'app')!;
        step(
          'NAT gateway',
          `Matches the mapping it recorded: translates the destination back to ${back.ip}.`,
        );
        p = { ...p, dst: back.ip };
        step('public route table', `${p.dst} matches 10.0.0.0/16 → local.`);
        return arriveVpcA('VPC router');
      }
      const target = HOSTS.find((h) => h.publicIp === p.dst);
      if (!target) return fail('internet', `Nothing answers at ${p.dst}.`);
      step('internet gateway', `Translates the destination ${p.dst} to ${target.ip} (one-to-one).`);
      p = { ...p, dst: target.ip };
      return arriveVpcA('internet gateway');
    }
  }
}

export function walk(flowId: string, s: WalkSettings): WalkResult {
  const flow = FLOWS.find((f) => f.id === flowId)!;
  const client = HOSTS.find((h) => h.id === flow.from)!;
  const req: Packet = { src: client.ip, dst: flow.to, sport: EPHEMERAL, dport: flow.port };
  const there = carry(req, client, 'request', s);
  if (!there.delivered) return { steps: there.steps, outcome: 'request' };
  // The reply retraces the connection with the addresses and ports swapped, as the server saw them.
  const { p, host } = there.delivered;
  const back = carry({ src: p.dst, dst: p.src, sport: p.dport, dport: p.sport }, host, 'reply', s);
  return { steps: [...there.steps, ...back.steps], outcome: back.delivered ? 'ok' : 'reply' };
}
