/**
 * RFC 1071 Internet checksum: one's-complement sum of 16-bit words, then complemented.
 * Used by the IPv4 header, ICMP, UDP and TCP.
 */
export function internetChecksum(bytes: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 2) {
    const hi = bytes[i]! & 0xff;
    const lo = i + 1 < bytes.length ? bytes[i + 1]! & 0xff : 0;
    sum += (hi << 8) | lo;
  }
  while (sum >>> 16) sum = (sum & 0xffff) + (sum >>> 16);
  return ~sum & 0xffff;
}

let crcTable: Uint32Array | null = null;

function table(): Uint32Array {
  if (crcTable) return crcTable;
  crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  return crcTable;
}

/** IEEE 802.3 CRC-32 — the Ethernet Frame Check Sequence. */
export function crc32(bytes: ArrayLike<number>): number {
  const t = table();
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = t[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
