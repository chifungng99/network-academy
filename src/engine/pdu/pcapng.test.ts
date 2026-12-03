import { describe, expect, it } from 'vitest';
import { packetRows, runScenario } from '@/engine';
import { scenarios } from '@/scenarios';
import { buildPcapng, captureBytes } from './pcapng';

/** A minimal pcapng reader, enough to check what we write. */
function readPcapng(b: Uint8Array) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const blocks: { type: number; body: DataView; bodyOffset: number }[] = [];
  let off = 0;
  while (off < b.length) {
    const type = v.getUint32(off, true);
    const len = v.getUint32(off + 4, true);
    expect(len % 4, `block at ${off} is 32-bit aligned`).toBe(0);
    expect(v.getUint32(off + len - 4, true), `trailing length at ${off}`).toBe(len);
    blocks.push({
      type,
      body: new DataView(b.buffer, b.byteOffset + off + 8, len - 12),
      bodyOffset: off + 8,
    });
    off += len;
  }
  expect(off).toBe(b.length);
  const text = (dv: DataView, at: number, n: number) =>
    new TextDecoder().decode(new Uint8Array(dv.buffer, dv.byteOffset + at, n));
  const options = (dv: DataView, at: number) => {
    const out: Record<number, string> = {};
    while (at + 4 <= dv.byteLength) {
      const code = dv.getUint16(at, true);
      const n = dv.getUint16(at + 2, true);
      if (code === 0) break;
      out[code] = text(dv, at + 4, n);
      at += 4 + Math.ceil(n / 4) * 4;
    }
    return out;
  };
  const interfaces = blocks
    .filter((x) => x.type === 1)
    .map((x) => ({ linkType: x.body.getUint16(0, true), ...options(x.body, 8) }));
  const packets = blocks
    .filter((x) => x.type === 6)
    .map((x) => {
      const ifIndex = x.body.getUint32(0, true);
      const micros = x.body.getUint32(4, true) * 2 ** 32 + x.body.getUint32(8, true);
      const cap = x.body.getUint32(12, true);
      const orig = x.body.getUint32(16, true);
      const data = Array.from(new Uint8Array(x.body.buffer, x.body.byteOffset + 20, cap));
      return { ifIndex, micros, cap, orig, data, ...options(x.body, 20 + Math.ceil(cap / 4) * 4) };
    });
  return { blocks, interfaces, packets };
}

describe('pcapng export', () => {
  const r = runScenario(scenarios['trunk-tagging']!, null);
  const rows = packetRows(r.trace);
  const frames = rows.map((x) => ({ time: x.time, frame: x.transmission.frame, link: x.transmission.link }));
  const names = Object.fromEntries(r.trace.topology.links.map((l) => [l.id, `${l.id} name`]));
  const file = buildPcapng(frames, names, { comments: rows.map((x) => `Step ${x.stepIndex + 1}`) });
  const parsed = readPcapng(file);

  it('starts with a little-endian section header', () => {
    const v = new DataView(file.buffer);
    expect(v.getUint32(0, true)).toBe(0x0a0d0d0a);
    expect(v.getUint32(8, true)).toBe(0x1a2b3c4d);
    expect(v.getUint16(12, true)).toBe(1);
  });

  it('has one Ethernet interface per link, named, before its first packet', () => {
    const links = [...new Set(frames.map((f) => f.link))];
    expect(parsed.interfaces).toHaveLength(links.length);
    expect(parsed.interfaces.every((i) => i.linkType === 1)).toBe(true);
    expect(parsed.interfaces.map((i) => (i as Record<number, unknown>)[2])).toEqual(
      links.map((l) => `${l} name`),
    );
  });

  it('writes every frame, byte for byte, with its time, link and comment', () => {
    expect(parsed.packets).toHaveLength(frames.length);
    const links = [...new Set(frames.map((f) => f.link))];
    parsed.packets.forEach((p, i) => {
      expect(p.data).toEqual(captureBytes(frames[i]!.frame));
      expect(p.cap).toBe(p.orig);
      expect(p.micros).toBe(Math.round(frames[i]!.time * 1000));
      expect(p.ifIndex).toBe(links.indexOf(frames[i]!.link));
      expect((p as Record<number, unknown>)[1]).toBe(`Step ${rows[i]!.stepIndex + 1}`);
    });
  });

  it('captures without the FCS, padded to the 60-byte minimum, keeping 802.1Q tags', () => {
    const tagged = parsed.packets.find((p) => p.data[12] === 0x81 && p.data[13] === 0x00);
    expect(tagged).toBeDefined();
    expect(Math.min(...parsed.packets.map((p) => p.cap))).toBe(60);
  });

  it('an empty capture is just the section header', () => {
    const empty = readPcapng(buildPcapng([]));
    expect(empty.blocks.map((b) => b.type)).toEqual([0x0a0d0d0a]);
  });
});
