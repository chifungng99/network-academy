/**
 * pcapng export: a capture file Wireshark and tcpdump can open, built from the simulator's frames.
 * One interface per link (so Wireshark's "Interface" column says where a frame was seen), one
 * Enhanced Packet Block per frame. Little-endian; readers detect byte order from the magic number.
 *
 * Format: the pcapng specification (IETF draft-ietf-opsawg-pcapng; pcapng.com).
 *   Section Header Block 0x0A0D0D0A · Interface Description Block 0x00000001 ·
 *   Enhanced Packet Block 0x00000006. Link type 1 = Ethernet. Timestamps in microseconds.
 *
 * Captured bytes are what a capture shows: the frame without its FCS, padded to the 60-byte minimum.
 * Simulation time starts at 0, so timestamps begin at the Unix epoch (1 January 1970); Wireshark's
 * relative-time column is the useful one.
 */
import { dissectFrame } from './dissect';
import type { EthernetFrame } from './types';

export interface CapturedFrame {
  /** Simulation time in milliseconds. */
  time: number;
  frame: EthernetFrame;
  /** Link id the frame was seen on. */
  link: string;
}

const LINKTYPE_ETHERNET = 1;

class Out {
  bytes: number[] = [];
  u8(n: number) {
    this.bytes.push(n & 0xff);
  }
  u16(n: number) {
    this.u8(n);
    this.u8(n >>> 8);
  }
  u32(n: number) {
    this.u16(n & 0xffff);
    this.u16(n >>> 16);
  }
  raw(b: ArrayLike<number>) {
    for (let i = 0; i < b.length; i++) this.u8(b[i]!);
  }
  pad4() {
    while (this.bytes.length % 4) this.u8(0);
  }
}

const utf8 = (s: string) => Array.from(new TextEncoder().encode(s));

/** An option: code, length, value padded to 32 bits. */
function option(o: Out, code: number, value: number[]) {
  o.u16(code);
  o.u16(value.length);
  o.raw(value);
  o.pad4();
}

/** Wraps a block body with its type and the leading and trailing total length. */
function block(type: number, body: number[]): number[] {
  const o = new Out();
  const total = 12 + body.length;
  o.u32(type);
  o.u32(total);
  o.raw(body);
  o.u32(total);
  return o.bytes;
}

function sectionHeader(application: string): number[] {
  const b = new Out();
  b.u32(0x1a2b3c4d); // byte-order magic
  b.u16(1); // major version
  b.u16(0); // minor version
  b.u32(0xffffffff); // section length: unknown (-1, 64 bits)
  b.u32(0xffffffff);
  option(b, 4, utf8(application)); // shb_userappl
  option(b, 0, []); // opt_endofopt
  return block(0x0a0d0d0a, b.bytes);
}

function interfaceDescription(name: string): number[] {
  const b = new Out();
  b.u16(LINKTYPE_ETHERNET);
  b.u16(0); // reserved
  b.u32(262144); // snaplen: Wireshark's default; frames are never this long
  option(b, 2, utf8(name)); // if_name
  option(b, 9, [6]); // if_tsresol: 10^-6 s
  option(b, 0, []);
  return block(0x00000001, b.bytes);
}

function enhancedPacket(ifIndex: number, timeMs: number, data: number[], comment?: string): number[] {
  const b = new Out();
  const micros = Math.round(timeMs * 1000);
  b.u32(ifIndex);
  b.u32(Math.floor(micros / 2 ** 32)); // timestamp, high 32 bits
  b.u32(micros >>> 0); // timestamp, low 32 bits
  b.u32(data.length); // captured length
  b.u32(data.length); // original length (we never truncate)
  b.raw(data);
  b.pad4();
  if (comment) {
    option(b, 1, utf8(comment)); // opt_comment
    option(b, 0, []);
  }
  return block(0x00000006, b.bytes);
}

/** The bytes a capture shows for a frame: no FCS, padded to the 60-byte minimum. */
export function captureBytes(frame: EthernetFrame): number[] {
  const d = dissectFrame(frame);
  return d.bytes.slice(0, d.captureLength);
}

/**
 * Builds a pcapng file. `linkNames` gives each link a readable interface name; links appear as
 * interfaces in the order their first frame was seen. `comments` (optional) annotate frames by index.
 */
export function buildPcapng(
  frames: CapturedFrame[],
  linkNames: Record<string, string> = {},
  opts: { application?: string; comments?: (string | undefined)[] } = {},
): Uint8Array<ArrayBuffer> {
  const out: number[] = [...sectionHeader(opts.application ?? 'Network Academy simulator')];
  const ifIndex = new Map<string, number>();
  frames.forEach((f, i) => {
    let idx = ifIndex.get(f.link);
    if (idx === undefined) {
      idx = ifIndex.size;
      ifIndex.set(f.link, idx);
      out.push(...interfaceDescription(linkNames[f.link] ?? f.link));
    }
    out.push(...enhancedPacket(idx, f.time, captureBytes(f.frame), opts.comments?.[i]));
  });
  return new Uint8Array(out);
}
