import { defineScenario, type Topology } from '@/engine';

const office: Topology = {
  id: 'port-security-office',
  name: 'A secured access port',
  devices: [
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch with port security on Gi1/0/1',
      position: { x: 400, y: 100 },
      interfaces: [
        {
          id: 'Gi1/0/1',
          mac: '00:1e:7a:51:00:01',
          vlan: 10,
          portSecurity: { maximum: 1, violation: 'shutdown', sticky: true },
        },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02', vlan: 10 },
      ],
    },
    {
      id: 'DESK',
      kind: 'switch',
      label: 'Desk switch',
      model: 'Unmanaged 5-port switch someone brought from home',
      position: { x: 200, y: 230 },
      interfaces: [
        { id: 'P1', mac: '00:1e:7a:d1:00:01' },
        { id: 'P2', mac: '00:1e:7a:d1:00:02' },
        { id: 'P5', mac: '00:1e:7a:d1:00:05' },
      ],
    },
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'The desk’s registered PC',
      position: { x: 90, y: 370 },
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'ROGUE',
      kind: 'host',
      label: 'ROGUE',
      model: 'An unregistered laptop',
      position: { x: 310, y: 370 },
      interfaces: [{ id: 'eth0', mac: '02:00:5e:77:77:77', ip: '192.168.10.77/24' }],
    },
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'File server',
      position: { x: 620, y: 300 },
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:64', ip: '192.168.10.100/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'DESK', iface: 'P5' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'DESK', iface: 'P1' } },
    { id: 'L3', a: { device: 'ROGUE', iface: 'eth0' }, b: { device: 'DESK', iface: 'P2' } },
    { id: 'L4', a: { device: 'SRV1', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
  ],
};

const mode =
  (violation: 'restrict' | 'protect') =>
  (t: Topology): Topology => ({
    ...t,
    devices: t.devices.map((d) =>
      d.id === 'SW1'
        ? {
            ...d,
            interfaces: d.interfaces.map((i) =>
              i.portSecurity ? { ...i, portSecurity: { ...i.portSecurity, violation } } : i,
            ),
          }
        : d,
    ),
  });

export const portSecurity = defineScenario({
  id: 'port-security',
  title: 'Port security',
  summary:
    'SW1 Gi1/0/1 allows one MAC address. Someone plugs a desk switch into it and connects a second laptop. Watch what port security does — and what happens to the PC that was there first.',
  defaultLabel: 'Default: violation mode shutdown',
  topology: office,
  actions: [
    { at: 0, device: 'PC-A', action: { type: 'ping', to: '192.168.10.100' } },
    { at: 3000, device: 'ROGUE', action: { type: 'ping', to: '192.168.10.100' } },
    { at: 8000, device: 'PC-A', action: { type: 'ping', to: '192.168.10.100' } },
  ],
  assumptions: [
    'SW1 Gi1/0/1: switchport port-security, maximum 1, mac-address sticky, violation shutdown (the default mode). The desk switch is unmanaged and simply forwards.',
    'Errdisable recovery is not configured, so an err-disabled port stays down until an administrator re-enables it.',
    'All caches start empty. No MAC aging.',
  ],
  narration: [
    {
      match: { kind: 'mac-learn', device: 'SW1', rule: 'port-security-learn' },
      title: 'The first MAC becomes the secure one',
      body: 'Port security on Gi1/0/1 allows **one** MAC address. PC-A’s is the first to arrive, so it becomes the secure address — **sticky**, so `show running-config` now contains `switchport port-security mac-address sticky 001a.a010.000a`.',
    },
    {
      match: { kind: 'complete', device: 'PC-A', nth: 1 },
      title: 'Business as usual',
      body: 'PC-A works normally. Port security does nothing visible while the rules are respected.',
    },
    {
      match: { kind: 'app', device: 'ROGUE' },
      title: 'A second device appears',
      body: 'Someone connects a laptop to the desk switch. Its frames reach SW1 on the **same** port, Gi1/0/1, but from a **different** MAC address.',
    },
    {
      match: { kind: 'filter', device: 'SW1', rule: 'port-security-shutdown' },
      title: 'Violation: err-disabled',
      body: 'Second MAC on a port that allows one: a **violation**. In the default **shutdown** mode the switch disables the whole port (**err-disabled**). `show interfaces status` would show it, and `show port-security interface Gi1/0/1` counts the violation.',
    },
    {
      match: { kind: 'ping-timeout', device: 'PC-A' },
      title: 'Collateral damage',
      body: 'PC-A did nothing wrong, but its port is down too — every device behind the desk switch is cut off. That’s the point of shutdown mode (a loud, unmissable reaction), and also its cost: someone has to investigate and run `shutdown` / `no shutdown` on the port. Try the restrict and protect what-ifs.',
    },
    {
      variants: ['restrict', 'protect'],
      match: { kind: 'complete', device: 'PC-A', nth: 2 },
      title: 'The secure device keeps working',
      body: 'In restrict and protect modes only frames from the unknown MAC are dropped; the port stays up and PC-A carries on. **Restrict** also logs the violation and counts it; **protect** drops silently — easy to miss, so it’s rarely the right choice.',
    },
  ],
  checkpoints: [
    {
      id: 'violation-effect',
      match: { kind: 'filter', device: 'SW1', nth: 1 },
      prompt:
        'ROGUE’s first frame arrives on Gi1/0/1, which allows one MAC and already has PC-A’s. What does SW1 do (violation mode shutdown)?',
      options: [
        { id: 'shutdown', label: 'Puts the whole port into err-disabled state' },
        { id: 'drop', label: 'Drops ROGUE’s frames but keeps the port up' },
        { id: 'replace', label: 'Replaces PC-A’s MAC with ROGUE’s' },
        { id: 'allow', label: 'Allows it — the desk switch hides the second MAC' },
      ],
      exceptVariants: ['restrict', 'protect'],
      answer: (step) => (step.decision?.rule === 'port-security-shutdown' ? 'shutdown' : 'drop'),
      explanation:
        'Shutdown is the default violation mode: the port goes err-disabled and stays down until re-enabled. An unmanaged switch doesn’t hide MAC addresses — it just forwards frames, sources and all.',
    },
  ],
  variants: [
    {
      id: 'restrict',
      label: 'Violation mode restrict',
      description: 'Frames from the unknown MAC are dropped and logged; the port stays up.',
      patchTopology: mode('restrict'),
    },
    {
      id: 'protect',
      label: 'Violation mode protect',
      description: 'Frames from the unknown MAC are dropped silently; the port stays up.',
      patchTopology: mode('protect'),
    },
  ],
});
