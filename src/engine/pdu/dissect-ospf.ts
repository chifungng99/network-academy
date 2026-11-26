/**
 * OSPFv2 (RFC 2328 Appendix A) serialisation and dissection. The packet checksum is the internet
 * checksum over the whole packet (authentication type 0); each LSA carries a Fletcher checksum
 * (ISO 8473 / RFC 2328 §12.1.7) over everything except its age.
 */
import { ipToBytes } from '../addressing/ipv4';
import { internetChecksum } from './checksum';
import type { FieldWriter } from './dissect-ipv6';
import { OSPF_TYPE_NAME, type Lsa, type LsaHeader, type OspfPacket } from './types';

const u16 = (n: number) => [(n >>> 8) & 0xff, n & 0xff];
const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const hex = (n: number, w: number) => `0x${(n >>> 0).toString(16).padStart(w, '0')}`;

/**
 * Fletcher checksum (ISO 8473 Annex C, as used by RFC 2328 §12.1.7) of `data`, with the two
 * checksum bytes at `offset` (0-based) treated as zero while summing.
 */
export function fletcher(data: number[], offset: number): number {
  const buf = [...data];
  buf[offset] = 0;
  buf[offset + 1] = 0;
  let c0 = 0;
  let c1 = 0;
  for (const b of buf) {
    c0 = (c0 + b) % 255;
    c1 = (c1 + c0) % 255;
  }
  const n = offset + 1; // 1-based position of the first checksum byte
  const L = buf.length;
  const mod = (v: number) => ((v % 255) + 255) % 255;
  let x = mod((L - n) * c0 - c1);
  let y = mod(-(L - n + 1) * c0 + c1);
  if (x === 0) x = 255;
  if (y === 0) y = 255;
  return (x << 8) | y;
}

/** True if a buffer (checksum included) passes the Fletcher check: both running sums end at 0. */
export function fletcherValid(data: number[]): boolean {
  let c0 = 0;
  let c1 = 0;
  for (const b of data) {
    c0 = (c0 + b) % 255;
    c1 = (c1 + c0) % 255;
  }
  return c0 === 0 && c1 === 0;
}

function lsaBody(l: Lsa): number[] {
  if (l.type === 1) {
    const links = l.links.flatMap((k) => [
      ...ipToBytes(k.linkId),
      ...ipToBytes(k.linkData),
      { p2p: 1, transit: 2, stub: 3 }[k.type],
      0,
      ...u16(k.metric),
    ]);
    return [0, 0, ...u16(l.links.length), ...links];
  }
  return [...ipToBytes(l.mask), ...l.attached.flatMap(ipToBytes)];
}

function headerBytes(h: LsaHeader, length: number, checksum: number): number[] {
  return [
    ...u16(h.age),
    0x22, // options: E bit (external routing) + DC
    h.type,
    ...ipToBytes(h.lsId),
    ...ipToBytes(h.advRouter),
    ...u32(h.seq),
    ...u16(checksum),
    ...u16(length),
  ];
}

/** Full LSA bytes, with its Fletcher checksum. */
export function lsaBytes(l: Lsa): number[] {
  const body = lsaBody(l);
  const length = 20 + body.length;
  const draft = [...headerBytes(l, length, 0), ...body];
  const sum = fletcher(draft.slice(2), 14);
  return [...headerBytes(l, length, sum), ...body];
}

/** The header of an LSA as summarised in DBD and LSAck packets, with its real checksum and length. */
export function summarise(l: Lsa): LsaHeader {
  const b = lsaBytes(l);
  return {
    type: l.type,
    lsId: l.lsId,
    advRouter: l.advRouter,
    seq: l.seq,
    age: l.age,
    checksum: (b[16]! << 8) | b[17]!,
    length: b.length,
  };
}

function lsaHeaderOf(h: LsaHeader): number[] {
  return headerBytes(h, h.length ?? 20, h.checksum ?? 0);
}

function bodyBytes(o: OspfPacket): number[] {
  switch (o.type) {
    case 1:
      return [
        ...ipToBytes(o.hello.mask),
        ...u16(o.hello.helloInterval),
        0x02, // options: E bit
        o.hello.priority,
        ...u32(o.hello.deadInterval),
        ...ipToBytes(o.hello.dr),
        ...ipToBytes(o.hello.bdr),
        ...o.hello.neighbors.flatMap(ipToBytes),
      ];
    case 2:
      return [
        ...u16(o.dbd.mtu),
        0x02,
        (o.dbd.init ? 4 : 0) | (o.dbd.more ? 2 : 0) | (o.dbd.master ? 1 : 0),
        ...u32(o.dbd.seq),
        ...o.dbd.headers.flatMap(lsaHeaderOf),
      ];
    case 3:
      return o.requests.flatMap((r) => [...u32(r.type), ...ipToBytes(r.lsId), ...ipToBytes(r.advRouter)]);
    case 4:
      return [...u32(o.lsas.length), ...o.lsas.flatMap(lsaBytes)];
    case 5:
      return o.acks.flatMap(lsaHeaderOf);
  }
}

export function ospfBytes(o: OspfPacket): number[] {
  const body = bodyBytes(o);
  const length = 24 + body.length;
  const header = (sum: number) => [
    2,
    o.type,
    ...u16(length),
    ...ipToBytes(o.routerId),
    ...ipToBytes(o.area),
    ...u16(sum),
    0,
    0, // authentication type 0 (none)
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
  ];
  const sum = internetChecksum([...header(0).slice(0, 16), ...body]);
  return [...header(sum), ...body];
}

type W = Omit<FieldWriter, 'begin'> & {
  begin(id: 'ospf', osi: 3, name: string, summary: string): void;
};

const lsaName = (t: 1 | 2) => (t === 1 ? 'Router-LSA' : 'Network-LSA');

/** Writes an OSPF packet as dissected fields (the bytes are `ospfBytes(o)`). */
export function writeOspf(w: W, o: OspfPacket, bytes: number[]) {
  const start = w.bytes.length;
  w.begin('ospf', 3, 'Open Shortest Path First', `${OSPF_TYPE_NAME[o.type]}, router ${o.routerId}`);
  w.field(
    {
      id: 'ospf.version',
      name: 'Version',
      value: '2',
      meaning: 'OSPFv2 (RFC 2328), for IPv4. OSPFv3 carries IPv6.',
    },
    [2],
  );
  w.field(
    {
      id: 'ospf.type',
      name: 'Message type',
      value: `${OSPF_TYPE_NAME[o.type]} (${o.type})`,
      meaning:
        'Hello (1) finds and keeps neighbours; Database Description (2) summarises the LSDB; LS Request (3) asks for missing LSAs; LS Update (4) carries them; LS Acknowledgment (5) confirms receipt.',
    },
    [o.type],
  );
  w.field(
    { id: 'ospf.len', name: 'Packet length', value: `${bytes.length} bytes`, meaning: 'Header plus body.' },
    u16(bytes.length),
  );
  w.field(
    {
      id: 'ospf.rid',
      name: 'Source OSPF router',
      value: o.routerId,
      meaning:
        'The sending router’s router ID: configured with router-id, otherwise its highest loopback address, otherwise its highest active interface address.',
    },
    ipToBytes(o.routerId),
  );
  w.field(
    {
      id: 'ospf.area',
      name: 'Area ID',
      value: `${o.area}${o.area === '0.0.0.0' ? ' (backbone)' : ''}`,
      meaning: 'Neighbours must agree on the area of the link.',
    },
    ipToBytes(o.area),
  );
  const sum = (bytes[12]! << 8) | bytes[13]!;
  w.field(
    {
      id: 'ospf.checksum',
      name: 'Checksum',
      value: hex(sum, 4),
      meaning: 'Internet checksum over the whole OSPF packet.',
    },
    u16(sum),
  );
  w.field(
    {
      id: 'ospf.auth',
      name: 'Authentication',
      value: 'Null (type 0)',
      meaning:
        'No authentication: any device on the link could send OSPF packets. Production networks should use OSPF authentication (ideally SHA, via key chains).',
    },
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  );
  const body = bytes.slice(24);
  switch (o.type) {
    case 1: {
      const h = o.hello;
      w.field(
        {
          id: 'ospf.hello.mask',
          name: 'Network mask',
          value: h.mask,
          meaning: 'Must match on both ends (except on point-to-point links).',
        },
        ipToBytes(h.mask),
      );
      w.field(
        {
          id: 'ospf.hello.timers',
          name: 'Hello interval',
          value: `${h.helloInterval} s (dead interval ${h.deadInterval} s, below)`,
          meaning:
            'Hellos are sent every hello interval; a neighbour that stays silent for the dead interval is declared down. Both values must match for the routers to become neighbours.',
        },
        [...u16(h.helloInterval), 0x02],
      );
      w.field(
        {
          id: 'ospf.hello.prio',
          name: 'Router priority',
          value: String(h.priority),
          meaning: 'Used in the DR/BDR election (highest wins; 0 = never DR or BDR).',
        },
        [h.priority],
      );
      w.field(
        {
          id: 'ospf.hello.dead',
          name: 'Dead interval',
          value: `${h.deadInterval} s`,
          meaning: 'Four times the hello interval by default.',
        },
        u32(h.deadInterval),
      );
      w.field(
        {
          id: 'ospf.hello.dr',
          name: 'Designated router / backup',
          value: `${h.dr} / ${h.bdr}`,
          meaning:
            'The sender’s view of the DR and BDR on this link (interface addresses; 0.0.0.0 = none yet).',
        },
        [...ipToBytes(h.dr), ...ipToBytes(h.bdr)],
      );
      w.field(
        {
          id: 'ospf.hello.nbrs',
          name: 'Active neighbors',
          value: h.neighbors.join(', ') || 'none yet',
          meaning:
            'Router IDs the sender has heard Hellos from. When a router sees its own ID here, the relationship is two-way.',
        },
        h.neighbors.flatMap(ipToBytes),
      );
      break;
    }
    case 2:
      w.field(
        {
          id: 'ospf.dbd.flags',
          name: 'MTU / flags / sequence',
          value: `MTU ${o.dbd.mtu}, ${[o.dbd.init && 'Init', o.dbd.more && 'More', o.dbd.master && 'Master'].filter(Boolean).join(', ') || 'Slave'}, seq ${o.dbd.seq}`,
          meaning:
            'The interface MTU must match (a mismatch leaves neighbours stuck in ExStart/Exchange). The router with the higher router ID becomes master and controls the sequence numbers.',
        },
        body.slice(0, 8),
      );
      w.field(
        {
          id: 'ospf.dbd.headers',
          name: 'LSA headers',
          value:
            o.dbd.headers.map((h) => `${lsaName(h.type)} ${h.lsId} seq ${hex(h.seq, 8)}`).join('; ') ||
            'none',
          meaning:
            'A summary of every LSA the sender has — just the headers. The receiver compares them with its own LSDB and requests anything missing or newer.',
        },
        body.slice(8),
      );
      break;
    case 3:
      w.field(
        {
          id: 'ospf.lsr',
          name: 'Requested LSAs',
          value: o.requests.map((r) => `${lsaName(r.type)} ${r.lsId} (adv ${r.advRouter})`).join('; '),
          meaning: 'The LSAs this router is missing, by type, link-state ID and advertising router.',
        },
        body,
      );
      break;
    case 4: {
      let off = 4;
      w.field(
        {
          id: 'ospf.lsu.count',
          name: 'Number of LSAs',
          value: String(o.lsas.length),
          meaning: 'How many full LSAs follow.',
        },
        body.slice(0, 4),
      );
      o.lsas.forEach((l, i) => {
        const b = lsaBytes(l);
        w.field(
          {
            id: `ospf.lsa.${i}`,
            name: `${lsaName(l.type)} ${l.lsId}`,
            value:
              l.type === 1
                ? `adv ${l.advRouter}, seq ${hex(l.seq, 8)}, ${l.links.length} link${l.links.length === 1 ? '' : 's'}: ${l.links.map((k) => `${k.type} ${k.linkId} cost ${k.metric}`).join('; ')}`
                : `adv ${l.advRouter} (the DR), seq ${hex(l.seq, 8)}, mask ${l.mask}, attached ${l.attached.join(', ')}`,
            meaning:
              l.type === 1
                ? 'Router-LSA (type 1): every router describes its own links — point-to-point links to neighbours, links to transit networks (via the DR), and stub networks — each with its cost. The Fletcher checksum at bytes 16–17 protects it as it is flooded.'
                : 'Network-LSA (type 2): originated by the DR of a multi-access network, listing every router attached to it. In the SPF graph the network becomes a node, so N routers don’t need N × (N−1) links.',
          },
          b,
        );
        off += b.length;
      });
      break;
    }
    case 5:
      w.field(
        {
          id: 'ospf.ack',
          name: 'Acknowledged LSAs',
          value: o.acks.map((h) => `${lsaName(h.type)} ${h.lsId} seq ${hex(h.seq, 8)}`).join('; '),
          meaning:
            'Flooding is reliable: every LSA sent in an LS Update is acknowledged, or it is retransmitted after 5 seconds.',
        },
        body,
      );
      break;
  }
  void start;
  w.end();
}
