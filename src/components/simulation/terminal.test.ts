import { describe, expect, it } from 'vitest';
import { runScenario, type Topology } from '@/engine';
import { troubleshootingTickets2 as sc } from '@/scenarios/troubleshooting-tickets-2';
import { longIfName, terminalCommands } from './terminal';

function at(variant: string | null) {
  const r = runScenario(sc, variant);
  const step = r.trace.steps.at(-1)!;
  const topo: Topology =
    sc.variants?.find((x) => x.id === variant)?.patchTopology?.(sc.topology) ?? sc.topology;
  return (deviceId: string, command: string) => {
    const d = topo.devices.find((x) => x.id === deviceId)!;
    const c = terminalCommands(topo, d, step.state[deviceId]!, step.time).find((x) => x.command === command);
    if (!c) throw new Error(`${deviceId} has no "${command}"`);
    return c.output;
  };
}

describe('terminal output', () => {
  const base = at(null);

  it('expands IOS interface names', () => {
    expect(longIfName('Gi0/0')).toBe('GigabitEthernet0/0');
    expect(longIfName('Fa0/1')).toBe('FastEthernet0/1');
    expect(longIfName('eth0')).toBe('eth0');
  });

  it('show ip route groups subnets under their classful network, as IOS does', () => {
    const out = base('R1', 'show ip route');
    expect(out).toContain('Gateway of last resort is not set');
    expect(out).toContain('      10.0.0.0/8 is variably subnetted, 4 subnets, 3 masks');
    expect(out).toContain('S        10.0.60.0/24 [1/0] via 10.0.0.2');
    expect(out).toContain('C        192.168.10.0/24 is directly connected, GigabitEthernet0/0');
    expect(out).toContain('L        192.168.10.1/32 is directly connected, GigabitEthernet0/0');
  });

  it('a missing static route is visible in show ip route', () => {
    expect(at('ticket-9')('R1', 'show ip route')).not.toContain('10.0.60.0/24');
  });

  it('show ip interface reports the DHCP relay, or its absence', () => {
    expect(base('R1', 'show ip interface')).toContain('Helper address is 10.0.50.10');
    expect(at('ticket-8')('R1', 'show ip interface').split('\n').slice(0, 4).join('\n')).toContain(
      'Helper address is not set',
    );
  });

  it('show interfaces trunk shows each end’s native VLAN, so a mismatch can be read off', () => {
    const t7 = at('ticket-7');
    expect(t7('SW1', 'show interfaces trunk')).toMatch(/Gi1\/0\/24 +on +802\.1q +trunking +10$/m);
    expect(t7('SW2', 'show interfaces trunk')).toMatch(/Gi1\/0\/24 +on +802\.1q +trunking +99$/m);
    expect(t7('SW2', 'show mac address-table')).toMatch(/^ +99 +001a\.a010\.000a +DYNAMIC +Gi1\/0\/24$/m);
  });

  it('a duplex mismatch shows in status and error counters on the switch, and on the PC', () => {
    const t10 = at('ticket-10');
    expect(t10('SW1', 'show interfaces status')).toMatch(/^Gi1\/0\/1 .*connected +10 +a-half +a-100/m);
    const errs = t10('SW1', 'show interfaces counters errors').split('\n');
    expect(
      errs.find((l) => l.startsWith('Gi1/0/1') && /(\s+\d+){5}$/.test(l) && l.includes(' 2')),
    ).toBeDefined();
    const pc = t10(
      'PC-A',
      'Get-NetAdapter Ethernet | Format-List Name, Status, LinkSpeed, FullDuplex; Get-NetAdapterStatistics Ethernet | Format-List *PacketErrors',
    );
    expect(pc).toContain('LinkSpeed            : 100 Mbps');
    expect(pc).toContain('ReceivedPacketErrors : 2');
  });

  it('ipconfig /all matches Windows layout for a lease and for APIPA', () => {
    const lease = base('PC-A', 'ipconfig /all');
    expect(lease).toContain('   IPv4 Address. . . . . . . . . . . : 192.168.10.100(Preferred)');
    expect(lease).toContain('   Subnet Mask . . . . . . . . . . . : 255.255.255.0');
    expect(lease).toContain('   DHCP Server . . . . . . . . . . . : 10.0.50.10');
    const apipa = at('ticket-7')('PC-A', 'ipconfig /all');
    expect(apipa).toMatch(/ {3}Autoconfiguration IPv4 Address\. \. : 169\.254\.\d+\.\d+\(Preferred\)/);
    expect(apipa).toContain('   Subnet Mask . . . . . . . . . . . : 255.255.0.0');
    expect(apipa).not.toContain('DHCP Server');
  });

  it('Linux servers get ip and ss output; routers show their own ARP entries without an age', () => {
    expect(base('APP1', 'ip route')).toBe(
      'default via 10.0.60.1 dev eth0\n10.0.60.0/24 dev eth0 proto kernel scope link src 10.0.60.80',
    );
    expect(base('APP1', 'ss -tln')).toContain('0.0.0.0:8080');
    expect(base('R1', 'show ip arp')).toMatch(
      /^Internet +192\.168\.10\.1 +- +001e\.7aa1\.0000 +ARPA +GigabitEthernet0\/0$/m,
    );
  });
});
