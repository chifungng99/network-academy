/**
 * MAC (Media Access Control) addresses — 48-bit Layer 2 identifiers (IEEE 802).
 * Canonical form used throughout the engine: lowercase, colon-separated ("00:1a:2b:3c:4d:5e").
 */

export type MacAddr = string;

export const BROADCAST_MAC: MacAddr = 'ff:ff:ff:ff:ff:ff';
/** Used as the "target hardware address" in ARP requests: unknown, so all zeros. */
export const ZERO_MAC: MacAddr = '00:00:00:00:00:00';

const MAC_RE =
  /^([0-9a-f]{2})([:.-]?)([0-9a-f]{2})\2([0-9a-f]{2})\2([0-9a-f]{2})\2([0-9a-f]{2})\2([0-9a-f]{2})$/i;
const CISCO_RE = /^([0-9a-f]{4})\.([0-9a-f]{4})\.([0-9a-f]{4})$/i;

/** Parses colon, hyphen, bare or Cisco dotted (0011.2233.4455) notation into canonical form. */
export function parseMac(input: string): MacAddr {
  const s = input.trim();
  const cisco = CISCO_RE.exec(s);
  const hex = cisco ? cisco.slice(1).join('') : null;
  if (hex) return hex.match(/../g)!.join(':').toLowerCase();
  const m = MAC_RE.exec(s);
  if (!m) throw new Error(`Invalid MAC address: "${input}"`);
  return [m[1], m[3], m[4], m[5], m[6], m[7]].join(':').toLowerCase();
}

export function isValidMac(input: string): boolean {
  try {
    parseMac(input);
    return true;
  } catch {
    return false;
  }
}

export function macToBytes(mac: MacAddr): number[] {
  return parseMac(mac)
    .split(':')
    .map((h) => parseInt(h, 16));
}

export function bytesToMac(bytes: ArrayLike<number>): MacAddr {
  return Array.from(bytes)
    .slice(0, 6)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(':');
}

export function isBroadcastMac(mac: MacAddr): boolean {
  return parseMac(mac) === BROADCAST_MAC;
}

/** I/G bit: least-significant bit of the first octet. 1 = group (multicast/broadcast). */
export function isGroupMac(mac: MacAddr): boolean {
  return (macToBytes(mac)[0]! & 0x01) === 1;
}

/** U/L bit: second-least-significant bit of the first octet. 1 = locally administered. */
export function isLocallyAdministered(mac: MacAddr): boolean {
  return (macToBytes(mac)[0]! & 0x02) === 2;
}

/** Organisationally Unique Identifier: the first 24 bits, assigned by the IEEE to a manufacturer. */
export function oui(mac: MacAddr): string {
  return parseMac(mac).slice(0, 8);
}

/** Cisco IOS displays MACs as three dotted groups of four hex digits. */
export function toCiscoMac(mac: MacAddr): string {
  const hex = parseMac(mac).replace(/:/g, '');
  return `${hex.slice(0, 4)}.${hex.slice(4, 8)}.${hex.slice(8, 12)}`;
}

/** Windows `arp -a` / `ipconfig /all` display MACs hyphen-separated. */
export function toWindowsMac(mac: MacAddr): string {
  return parseMac(mac).replace(/:/g, '-');
}
