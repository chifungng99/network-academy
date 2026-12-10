/**
 * The Terminal view of the device tables: the same live state, printed the way the real command
 * prints it (Cisco IOS, Windows, Linux), so learners practise reading real output. Pure functions.
 *
 * Layouts follow current IOS and OS output closely, abbreviated where the full output is mostly
 * counters or fields the engine doesn't model; abbreviated commands say so in their `note`.
 */
import {
  parseCidr,
  prefixToMask,
  toCiscoMac,
  toWindowsMac,
  ipToInt,
  type DeviceSpec,
  type DeviceState,
  type HostState,
  type InterfaceSpec,
  type Route,
  type RouterState,
  type SwitchState,
  type Topology,
} from '@/engine';

export interface TerminalCommand {
  /** What the learner would type, e.g. "show ip route". */
  command: string;
  /** The prompt shown before it, e.g. "R1#" or "C:\\>". */
  prompt: string;
  output: string;
  note?: string;
}

const pad = (s: string | number, n: number) => String(s).padEnd(n);
const lpad = (s: string | number, n: number) => String(s).padStart(n);

const IF_NAMES: [RegExp, string][] = [
  [/^Gi(?=\d)/, 'GigabitEthernet'],
  [/^Fa(?=\d)/, 'FastEthernet'],
  [/^Te(?=\d)/, 'TenGigabitEthernet'],
  [/^Lo(?=\d)/, 'Loopback'],
  [/^Se(?=\d)/, 'Serial'],
  [/^Tu(?=\d)/, 'Tunnel'],
];

/** "Gi0/0" → "GigabitEthernet0/0", as IOS spells interfaces in most `show` output. */
export function longIfName(id: string): string {
  for (const [re, full] of IF_NAMES) if (re.test(id)) return id.replace(re, full);
  return id;
}

/** Whether a port has a cable to a device whose far end is up (the "connected" of show interfaces status). */
function linkUp(topology: Topology, deviceId: string, ifc: InterfaceSpec): boolean {
  if (ifc.up === false) return false;
  const link = topology.links.find(
    (l) =>
      (l.a.device === deviceId && l.a.iface === ifc.id) || (l.b.device === deviceId && l.b.iface === ifc.id),
  );
  if (!link) return false;
  const far = link.a.device === deviceId && link.a.iface === ifc.id ? link.b : link.a;
  const farIfc = topology.devices
    .find((d) => d.id === far.device)
    ?.interfaces.find((i) => i.id === far.iface);
  return farIfc?.up !== false;
}

// ── Cisco IOS: routers ──────────────────────────────────────────────────

const classfulPrefix = (network: string) => {
  const first = Number(network.split('.')[0]);
  return first < 128 ? 8 : first < 192 ? 16 : 24;
};
const classfulNet = (network: string) => {
  const p = classfulPrefix(network);
  const octets = network.split('.');
  return [...octets.slice(0, p / 8), ...Array(4 - p / 8).fill('0')].join('.');
};

function routeLine(r: Route, indent: number): string {
  const code = (r.source === 'connected' ? 'C' : r.source === 'local' ? 'L' : routeCodeOf(r)).padEnd(indent);
  const dst = `${r.network}/${r.prefix}`;
  if (r.source === 'connected' || r.source === 'local' || !r.nextHop)
    return `${code}${dst} is directly connected, ${longIfName(r.iface)}`;
  const showIface = r.source !== 'static' || r.ifaceConfigured;
  return `${code}${dst} [${r.ad}/${r.metric}] via ${r.nextHop}${showIface ? `, ${longIfName(r.iface)}` : ''}`;
}

function routeCodeOf(r: Route): string {
  const base = { static: 'S', ospf: 'O', bgp: 'B', rip: 'R', eigrp: 'D' }[r.source as string] ?? '?';
  return base + (r.network === '0.0.0.0' && r.prefix === 0 ? '*' : '');
}

/** `show ip route`, grouped under classful headings as IOS does. */
export function showIpRoute(state: RouterState): string {
  const routes = [...state.routes].sort(
    (a, b) => ipToInt(a.network) - ipToInt(b.network) || a.prefix - b.prefix,
  );
  const def = routes.find((r) => r.prefix === 0);
  const lines = [
    'Codes: L - local, C - connected, S - static, O - OSPF, B - BGP',
    '       * - candidate default',
    '',
    `Gateway of last resort is ${def ? `${def.nextHop ?? '0.0.0.0'} to network 0.0.0.0` : 'not set'}`,
    '',
  ];
  if (def) lines.push(routeLine(def, 6));
  const groups = new Map<string, Route[]>();
  for (const r of routes) {
    if (r.prefix === 0) continue;
    const key = `${classfulNet(r.network)}/${classfulPrefix(r.network)}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  for (const [key, rs] of groups) {
    const [net, cp] = key.split('/');
    if (rs.length === 1 && rs[0]!.prefix === Number(cp)) {
      lines.push(routeLine(rs[0]!, 6));
      continue;
    }
    const masks = new Set(rs.map((r) => r.prefix));
    lines.push(
      masks.size === 1
        ? `      ${net}/${[...masks][0]} is subnetted, ${rs.length} subnet${rs.length > 1 ? 's' : ''}`
        : `      ${net}/${cp} is variably subnetted, ${rs.length} subnets, ${masks.size} masks`,
    );
    for (const r of rs) lines.push(routeLine(r, 9));
  }
  return lines.join('\n');
}

/** `show ip interface brief`. */
export function showIpInterfaceBrief(topology: Topology, device: DeviceSpec): string {
  const lines = [
    `${pad('Interface', 23)}${pad('IP-Address', 16)}${pad('OK?', 4)}${pad('Method', 7)}${pad('Status', 22)}Protocol`,
  ];
  for (const i of device.interfaces) {
    const up = linkUp(topology, device.id, i);
    const status = i.up === false ? 'administratively down' : up ? 'up' : 'down';
    lines.push(
      `${pad(longIfName(i.id), 23)}${pad(i.ip ? parseCidr(i.ip).address : 'unassigned', 16)}${pad('YES', 4)}${pad(i.ip ? 'manual' : 'unset', 7)}${pad(status, 22)}${up ? 'up' : 'down'}`,
    );
  }
  return lines.join('\n');
}

/** `show ip interface` (the first lines of each interface: state, address and DHCP relay). */
export function showIpInterface(topology: Topology, device: DeviceSpec): string {
  return device.interfaces
    .filter((i) => i.ip)
    .map((i) => {
      const up = linkUp(topology, device.id, i);
      const c = parseCidr(i.ip!);
      return [
        `${longIfName(i.id)} is ${i.up === false ? 'administratively down' : up ? 'up' : 'down'}, line protocol is ${up ? 'up' : 'down'}`,
        `  Internet address is ${c.address}/${c.prefix}`,
        '  Broadcast address is 255.255.255.255',
        `  Helper address is ${i.helperAddress ?? 'not set'}`,
        `  Outgoing access list is ${i.accessGroup?.out ?? 'not set'}`,
        `  Inbound  access list is ${i.accessGroup?.in ?? 'not set'}`,
      ].join('\n');
    })
    .join('\n');
}

/** `show ip arp`: the router's own addresses have no age. */
export function showIpArp(device: DeviceSpec, state: RouterState, nowMs: number): string {
  const rows: string[] = [
    `${pad('Protocol', 10)}${pad('Address', 17)}${pad('Age (min)', 11)}${pad('Hardware Addr', 16)}${pad('Type', 7)}Interface`,
  ];
  const own = device.interfaces
    .filter((i) => i.ip && !i.parent)
    .map((i) => ({ ip: parseCidr(i.ip!).address, mac: i.mac, iface: i.id, age: '-' }));
  const learned = state.arp.map((e) => ({
    ip: e.ip,
    mac: e.mac,
    iface: e.iface,
    age: String(Math.floor(Math.max(0, nowMs - e.updatedAt) / 60_000)),
  }));
  for (const e of [...own, ...learned].sort((a, b) => ipToInt(a.ip) - ipToInt(b.ip)))
    rows.push(
      `${pad('Internet', 10)}${pad(e.ip, 17)}${lpad(e.age, 9)}  ${pad(toCiscoMac(e.mac), 16)}${pad('ARPA', 7)}${longIfName(e.iface)}`,
    );
  return rows.join('\n');
}

// ── Cisco IOS: switches ─────────────────────────────────────────────────

/** `show mac address-table`. */
export function showMacAddressTable(state: SwitchState): string {
  const rows = [...state.macTable]
    .sort((a, b) => a.vlan - b.vlan || a.mac.localeCompare(b.mac))
    .map(
      (e) =>
        `${lpad(e.vlan, 4)}    ${pad(toCiscoMac(e.mac), 18)}${pad(e.type === 'static' ? 'STATIC' : 'DYNAMIC', 12)}${e.port}`,
    );
  return [
    '          Mac Address Table',
    '-------------------------------------------',
    '',
    'Vlan    Mac Address       Type        Ports',
    '----    -----------       --------    -----',
    ...rows,
    `Total Mac Addresses for this criterion: ${rows.length}`,
  ].join('\n');
}

const duplexOf = (i: InterfaceSpec) => `a-${i.duplex ?? 'full'}`;
const speedOf = (i: InterfaceSpec) => `a-${i.speedMbps ?? 1000}`;

/** `show interfaces status`. */
export function showInterfacesStatus(topology: Topology, device: DeviceSpec, state: SwitchState): string {
  const lines = [
    `${pad('Port', 10)}${pad('Name', 19)}${pad('Status', 13)}${pad('Vlan', 11)}${pad('Duplex', 7)}${pad('Speed', 7)}Type`,
  ];
  for (const i of device.interfaces) {
    const status = state.errDisabled.includes(i.id)
      ? 'err-disabled'
      : i.up === false
        ? 'disabled'
        : linkUp(topology, device.id, i)
          ? 'connected'
          : 'notconnect';
    lines.push(
      `${pad(i.id, 10)}${pad('', 19)}${pad(status, 13)}${pad(i.mode === 'trunk' ? 'trunk' : (i.vlan ?? 1), 11)}${lpad(duplexOf(i), 6)} ${lpad(speedOf(i), 6)} 10/100/1000BaseTX`,
    );
  }
  return lines.join('\n');
}

/** `show interfaces trunk`. */
export function showInterfacesTrunk(device: DeviceSpec): string {
  const trunks = device.interfaces.filter((i) => i.mode === 'trunk');
  const allowed = (i: InterfaceSpec) => (i.allowedVlans ? i.allowedVlans.join(',') : '1-4094');
  return [
    '',
    `${pad('Port', 12)}${pad('Mode', 13)}${pad('Encapsulation', 15)}${pad('Status', 14)}Native vlan`,
    ...trunks.map(
      (i) => `${pad(i.id, 12)}${pad('on', 13)}${pad('802.1q', 15)}${pad('trunking', 14)}${i.nativeVlan ?? 1}`,
    ),
    '',
    `${pad('Port', 12)}Vlans allowed on trunk`,
    ...trunks.map((i) => `${pad(i.id, 12)}${allowed(i)}`),
    '',
    `${pad('Port', 12)}Vlans allowed and active in management domain`,
    ...trunks.map((i) => `${pad(i.id, 12)}${allowed(i)}`),
  ].join('\n');
}

/** `show vlan brief`: VLANs known from the switch's own ports; trunk ports aren't listed. */
export function showVlanBrief(device: DeviceSpec): string {
  const vlans = new Set<number>([1]);
  for (const i of device.interfaces) {
    if (i.mode === 'trunk') {
      vlans.add(i.nativeVlan ?? 1);
      i.allowedVlans?.forEach((v) => vlans.add(v));
    } else vlans.add(i.vlan ?? 1);
  }
  const lines = [
    'VLAN Name                             Status    Ports',
    '---- -------------------------------- --------- -------------------------------',
  ];
  for (const v of [...vlans].sort((a, b) => a - b)) {
    const ports = device.interfaces.filter((i) => i.mode !== 'trunk' && (i.vlan ?? 1) === v).map((i) => i.id);
    const name = v === 1 ? 'default' : `VLAN${String(v).padStart(4, '0')}`;
    lines.push(`${pad(v, 5)}${pad(name, 33)}${pad('active', 10)}${ports.join(', ')}`);
  }
  return lines.join('\n');
}

/** `show interfaces counters errors` (the two tables a duplex or cable fault shows up in). */
export function showCountersErrors(device: DeviceSpec, state: DeviceState): string {
  const err = (id: string) => state.ifErrors?.[id] ?? { crc: 0, lateCollisions: 0 };
  const n = (x: number, w = 12) => lpad(x, w);
  return [
    '',
    `${pad('Port', 10)}${lpad('Align-Err', 12)}${lpad('FCS-Err', 12)}${lpad('Xmit-Err', 12)}${lpad('Rcv-Err', 12)}${lpad('UnderSize', 12)}`,
    ...device.interfaces.map(
      (i) => `${pad(i.id, 10)}${n(0)}${n(err(i.id).crc)}${n(0)}${n(err(i.id).crc)}${n(0)}`,
    ),
    '',
    `${pad('Port', 10)}${lpad('Single-Col', 12)}${lpad('Multi-Col', 12)}${lpad('Late-Col', 12)}${lpad('Excess-Col', 12)}${lpad('Runts', 12)}`,
    ...device.interfaces.map(
      (i) => `${pad(i.id, 10)}${n(0)}${n(0)}${n(err(i.id).lateCollisions)}${n(0)}${n(0)}`,
    ),
  ].join('\n');
}

// ── Hosts: Windows and Linux ────────────────────────────────────────────

/** The host's IPv4 configuration now: a DHCP lease (or APIPA), or its static settings. */
export function hostConfig(device: DeviceSpec, state: HostState) {
  const ifc = device.interfaces[0]!;
  if (ifc.dhcp) {
    const lease = state.dhcp?.lease;
    const none = (x?: string) => (x && x !== '0.0.0.0' ? x : undefined);
    return {
      ifc,
      ip: lease?.ip,
      prefix: lease?.prefix,
      gateway: none(lease?.gateway),
      dns: none(lease?.dns),
      dhcpServer: state.dhcp?.state === 'BOUND' ? none(lease?.server) : undefined,
      apipa: state.dhcp?.state === 'APIPA',
    };
  }
  const c = ifc.ip ? parseCidr(ifc.ip) : undefined;
  return { ifc, ip: c?.address, prefix: c?.prefix, gateway: device.gateway, dns: device.dns, apipa: false };
}

/** Windows pads labels with dots on even columns and spaces on odd ones: "Subnet Mask . . . :". */
function dotted(label: string, value: string): string {
  let s = label;
  while (s.length < 34) s += s.length % 2 === 0 ? '.' : ' ';
  return `   ${s}: ${value}`;
}

/** `ipconfig /all`, for the one adapter (abbreviated: no host-wide section or lease times). */
export function ipconfigAll(device: DeviceSpec, state: HostState, linkIsUp: boolean): string {
  const c = hostConfig(device, state);
  const lines = ['Ethernet adapter Ethernet:', ''];
  if (!linkIsUp) {
    lines.push(
      dotted('Media State', 'Media disconnected'),
      dotted('Physical Address', toWindowsMac(c.ifc.mac).toUpperCase()),
    );
    return lines.join('\n');
  }
  lines.push(
    dotted('Physical Address', toWindowsMac(c.ifc.mac).toUpperCase()),
    dotted('DHCP Enabled', c.ifc.dhcp ? 'Yes' : 'No'),
    dotted('Autoconfiguration Enabled', 'Yes'),
  );
  if (c.ip) {
    lines.push(
      dotted(c.apipa ? 'Autoconfiguration IPv4 Address' : 'IPv4 Address', `${c.ip}(Preferred)`),
      dotted('Subnet Mask', prefixToMask(c.prefix!)),
    );
  }
  lines.push(dotted('Default Gateway', c.gateway ?? ''));
  if (c.dhcpServer) lines.push(dotted('DHCP Server', c.dhcpServer));
  if (c.dns) lines.push(dotted('DNS Servers', c.dns));
  return lines.join('\n');
}

/** Windows `arp -a`. */
export function arpA(device: DeviceSpec, state: HostState): string {
  const c = hostConfig(device, state);
  if (!c.ip) return 'No ARP Entries Found.';
  if (!state.arp.length) return 'No ARP Entries Found.';
  return [
    '',
    `Interface: ${c.ip} --- 0x5`,
    '  Internet Address      Physical Address      Type',
    ...state.arp.map((e) => `  ${pad(e.ip, 22)}${pad(toWindowsMac(e.mac).toLowerCase(), 22)}${e.type}`),
  ].join('\n');
}

const winState = (s: string) => s.replace(/-/g, '_');

/** Windows `netstat -an`, TCP only. */
export function netstatAn(device: DeviceSpec, state: HostState): string {
  const c = hostConfig(device, state);
  const listen = (device.services ?? []).flatMap((s) =>
    'port' in s ? [`  ${pad('TCP', 7)}${pad(`0.0.0.0:${s.port}`, 23)}${pad('0.0.0.0:0', 23)}LISTENING`] : [],
  );
  const conns = state.tcp.map(
    (t) =>
      `  ${pad('TCP', 7)}${pad(`${c.ip ?? '0.0.0.0'}:${t.localPort}`, 23)}${pad(`${t.remoteIp}:${t.remotePort}`, 23)}${winState(t.state)}`,
  );
  return [
    '',
    'Active Connections',
    '',
    '  Proto  Local Address          Foreign Address        State',
    ...listen,
    ...conns,
  ].join('\n');
}

/** PowerShell: the adapter's negotiated link and its error counters. */
export function getNetAdapter(device: DeviceSpec, state: HostState): string {
  const ifc = device.interfaces[0]!;
  const e = state.ifErrors?.[ifc.id] ?? { crc: 0, lateCollisions: 0 };
  const speed = ifc.speedMbps ?? 1000;
  return [
    '',
    'Name                 : Ethernet',
    'Status               : Up',
    `LinkSpeed            : ${speed >= 1000 ? `${speed / 1000} Gbps` : `${speed} Mbps`}`,
    `FullDuplex           : ${(ifc.duplex ?? 'full') === 'full' ? 'True' : 'False'}`,
    `ReceivedPacketErrors : ${e.crc}`,
    `OutboundPacketErrors : ${e.lateCollisions}`,
  ].join('\n');
}

/** Linux `ip -4 addr show`. */
export function ipAddr(device: DeviceSpec, state: HostState): string {
  const c = hostConfig(device, state);
  const lines = ['1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536', '    inet 127.0.0.1/8 scope host lo'];
  lines.push(`2: ${c.ifc.id}: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500`);
  if (c.ip) lines.push(`    inet ${c.ip}/${c.prefix} scope global ${c.ifc.id}`);
  return lines.join('\n');
}

/** Linux `ip route`. */
export function ipRoute(device: DeviceSpec, state: HostState): string {
  const c = hostConfig(device, state);
  if (!c.ip) return '';
  const net = parseCidr(`${c.ip}/${c.prefix}`);
  const network = intToNet(net.address, c.prefix!);
  return [
    ...(c.gateway ? [`default via ${c.gateway} dev ${c.ifc.id}`] : []),
    `${network}/${c.prefix} dev ${c.ifc.id} proto kernel scope link src ${c.ip}`,
  ].join('\n');
}

function intToNet(ip: string, prefix: number): string {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const n = (ipToInt(ip) & mask) >>> 0;
  return [24, 16, 8, 0].map((s) => (n >>> s) & 0xff).join('.');
}

/** Linux `ss -tln`: listening TCP sockets. */
export function ssTln(device: DeviceSpec): string {
  const ports = (device.services ?? []).flatMap((s) => ('port' in s ? [s.port] : []));
  return [
    `${pad('State', 8)}${pad('Recv-Q', 8)}${pad('Send-Q', 8)}${pad('Local Address:Port', 20)}Peer Address:Port`,
    ...ports.map(
      (p) => `${pad('LISTEN', 8)}${pad('0', 8)}${pad('511', 8)}${pad(`0.0.0.0:${p}`, 20)}0.0.0.0:*`,
    ),
  ].join('\n');
}

// ── Which commands each device offers ───────────────────────────────────

const isLinux = (d: DeviceSpec) => /linux/i.test(d.model ?? '');

/** The commands available on a device at this step, with their output. */
export function terminalCommands(
  topology: Topology,
  device: DeviceSpec,
  state: DeviceState,
  nowMs: number,
): TerminalCommand[] {
  const ios = (command: string, output: string, note?: string) => ({
    command,
    prompt: `${device.label}#`,
    output,
    note,
  });
  if (state.kind === 'switch') {
    const hasTrunk = device.interfaces.some((i) => i.mode === 'trunk');
    return [
      ios('show mac address-table', showMacAddressTable(state)),
      ios('show interfaces status', showInterfacesStatus(topology, device, state)),
      ios('show vlan brief', showVlanBrief(device)),
      ...(hasTrunk ? [ios('show interfaces trunk', showInterfacesTrunk(device))] : []),
      ios(
        'show interfaces counters errors',
        showCountersErrors(device, state),
        'Abbreviated: columns the simulator does not model (Giants, Carri-Sen, OutDiscards…) are left out.',
      ),
    ];
  }
  if (state.kind === 'router') {
    return [
      ios('show ip interface brief', showIpInterfaceBrief(topology, device)),
      ios('show ip route', showIpRoute(state), 'The codes legend is abbreviated.'),
      ios('show ip arp', showIpArp(device, state, nowMs)),
      ios(
        'show ip interface',
        showIpInterface(topology, device),
        'Abbreviated: the first lines of each interface (its state, address, DHCP relay and access lists).',
      ),
    ];
  }
  const ifc = device.interfaces[0];
  const up = ifc ? linkUp(topology, device.id, ifc) : false;
  if (isLinux(device)) {
    const sh = (command: string, output: string) => ({
      command,
      prompt: `${device.label.toLowerCase()}:~$`,
      output,
    });
    return [
      sh('ip -4 addr show', ipAddr(device, state)),
      sh('ip route', ipRoute(device, state)),
      sh('ss -tln', ssTln(device)),
    ];
  }
  const win = (command: string, output: string, note?: string) => ({
    command,
    prompt: 'C:\\>',
    output,
    note,
  });
  return [
    win(
      'ipconfig /all',
      ipconfigAll(device, state, up),
      'Abbreviated: the adapter section only, without lease times.',
    ),
    win('arp -a', arpA(device, state)),
    win('netstat -an', netstatAn(device, state), 'TCP only.'),
    {
      command:
        'Get-NetAdapter Ethernet | Format-List Name, Status, LinkSpeed, FullDuplex; Get-NetAdapterStatistics Ethernet | Format-List *PacketErrors',
      prompt: 'PS C:\\>',
      output: getNetAdapter(device, state),
      note: 'Two PowerShell commands, output combined.',
    },
  ];
}
