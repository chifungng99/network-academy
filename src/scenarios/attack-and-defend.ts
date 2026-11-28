import { defineScenario, type DeviceSpec, type Topology } from '@/engine';
import { socLab } from './topologies/soc-lab';

const patch = (t: Topology, id: string, f: (d: DeviceSpec) => DeviceSpec): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === id ? f(d) : d)),
});

/** Module 17 flagship: an attacker scans and poisons; SPAN + IDS, NetFlow and a SIEM see it. */
export const attackAndDefend = defineScenario({
  id: 'attack-and-defend',
  title: 'Attack and detect: a port scan, ARP spoofing, and who sees what',
  summary:
    'A compromised laptop scans the server network and then tries ARP spoofing. An IDS sensor on a SPAN port, NetFlow on the router and a SIEM each see part of it. Then take away the SPAN session, or the SIEM, and see what goes unnoticed.',
  defaultLabel: 'Default: SPAN to the IDS, NetFlow on R1, alerts and flows to the SIEM',
  topology: socLab,
  actions: [
    { at: 0, device: 'PC-A', action: { type: 'http-get', url: 'http://10.0.60.10/' } },
    {
      at: 1000,
      device: 'MALLORY',
      action: {
        type: 'port-scan',
        to: '10.0.60.10',
        ports: [21, 22, 23, 25, 80, 110, 443, 445, 3389, 8080],
        intervalMs: 20,
      },
    },
    { at: 4000, device: 'MALLORY', action: { type: 'arp-spoof', impersonate: '192.168.10.1', count: 1 } },
  ],
  untilMs: 8_000,
  assumptions: [
    'SW1: monitor session 1 source interface Gi1/0/1 - 2 rx, destination interface Gi1/0/3. IDS1 also uses that port to send its alerts (real sensors often have a separate management interface).',
    'IDS1 runs two illustrative rules: a SYN to 5 or more ports on one host from one source within 10 seconds is a scan; an ARP reply contradicting its baseline (192.168.10.1 is R1’s MAC) is spoofing. Real IDSs (Snort, Suricata, Zeek) ship thousands of rules.',
    'R1 runs NetFlow v9 (ip flow ingress) on both interfaces and exports every 5 seconds to SIEM1 on UDP 2055; real routers export when flows end or time out.',
    'MALLORY’s scan sends SYNs only and never completes a handshake (nmap -sS).',
  ],
  narration: [
    {
      match: { kind: 'attack', device: 'MALLORY', rule: 'scan-start' },
      title: 'Reconnaissance',
      body: 'A laptop on the staff LAN — compromised, or plugged in by an intruder — starts mapping the server network: one SYN per port, 20 ms apart. This is usually the first visible step of an attack inside a network.',
    },
    {
      variants: ['default', 'no-siem'],
      match: { kind: 'monitoring', device: 'IDS1', rule: 'ids-alert-scan' },
      title: 'The IDS spots a pattern',
      body: 'IDS1 sees copies of MALLORY’s frames thanks to the SPAN session. No single SYN is suspicious, but five different ports on one server from one source in a fraction of a second is a scan. The alert fires 80 ms into the attack.',
    },
    {
      exceptVariants: ['no-span'],
      match: { kind: 'attack', device: 'MALLORY', rule: 'scan-report' },
      title: 'What the attacker learned',
      body: 'Ports 22 (SSH) and 80 (HTTP) answered SYN-ACK — open. The rest answered RST — closed, but the host is there. Next the attacker would identify the software on those two ports and look for a weakness. Fewer open ports, and filtering between user and server networks (Module 15), shrink this list.',
    },
    {
      exceptVariants: ['no-siem'],
      match: { kind: 'monitoring', device: 'IDS1', rule: 'ids-alert-arp' },
      title: 'The baseline says otherwise',
      body: 'MALLORY now claims to be the gateway. IDS1 knows 192.168.10.1 belongs to R1’s MAC, so the forged reply contradicts its baseline. Detection, not prevention: the hosts still received it — Dynamic ARP Inspection (Module 16) is what would have stopped it.',
    },
    {
      variants: ['default'],
      match: { kind: 'app', device: 'SIEM1', rule: 'syslog-received', nth: 1 },
      title: 'Into the SIEM',
      body: 'Each IDS alert goes to SIEM1 as a syslog message. The SIEM’s value is correlation: an IDS alert, a router’s flow records and a server’s login failures from the same source, in one timeline — and someone (or an automated rule) to act on it.',
    },
    {
      variants: ['default', 'no-span'],
      match: { kind: 'monitoring', device: 'R1', rule: 'netflow-export' },
      title: 'Flows tell the story too',
      body: 'R1 sends its flow cache to the collector. In it, MALLORY → SRV1 appears as many one-packet flows, each a lone SYN to a different port, with RST flows coming back. NetFlow sees no content, but it sees **every** routed conversation — so it catches the scan even where no IDS is watching.',
    },
    {
      variants: ['no-span'],
      match: { kind: 'attack', device: 'MALLORY', rule: 'scan-report' },
      title: 'The IDS missed the scan',
      body: 'Without a SPAN session, SW1 sends MALLORY’s SYNs only to R1’s port, as switches do with known unicast. IDS1 never sees them. It did see the forged ARP — a broadcast reaches every port. **Sensor placement and mirroring decide what an IDS can detect.**',
    },
    {
      variants: ['no-siem'],
      match: { kind: 'monitoring', device: 'IDS1', rule: 'ids-alert-arp' },
      title: 'Alerts nobody reads',
      body: 'IDS1 detected both attacks — and told nobody: no SIEM, no syslog, no flows. Its console fills up on a box in a rack. Detection is only useful if alerts reach people (or automation) who will act on them.',
    },
  ],
  checkpoints: [
    {
      id: 'port-23',
      match: { kind: 'attack', device: 'MALLORY', rule: 'scan-start' },
      prompt:
        'SRV1 runs a web server (80) and SSH (22), and no firewall filters the scan. What will the scan report for port 23?',
      options: [
        { id: 'open', label: 'open' },
        { id: 'closed', label: 'closed — SRV1 answers RST' },
        { id: 'filtered', label: 'filtered — no answer' },
      ],
      answer: () => 'closed',
      explanation:
        'Nothing listens on 23, so SRV1’s TCP stack answers RST. “Filtered” needs something in the path silently dropping the SYN.',
    },
    {
      id: 'span-unicast',
      variants: ['no-span'],
      match: { kind: 'attack', device: 'MALLORY', rule: 'scan-start' },
      prompt: 'There’s no SPAN session. Will IDS1 see MALLORY’s SYNs to the server?',
      options: [
        { id: 'no', label: 'No — they’re unicast to R1’s MAC, so SW1 sends them only to R1’s port' },
        { id: 'yes', label: 'Yes — an IDS sees all traffic on the switch' },
      ],
      answer: () => 'no',
      explanation:
        'A switch forwards known unicast out of one port. An IDS needs a SPAN session, a network TAP, or an inline position to see other hosts’ traffic.',
    },
    {
      id: 'flow-shape',
      variants: ['default'],
      match: { kind: 'monitoring', device: 'R1', rule: 'netflow-export' },
      prompt: 'Without any payload, what makes the scan stand out in the flow records?',
      options: [
        { id: 'many', label: 'Many one-packet flows from one source to different ports' },
        { id: 'bytes', label: 'A very large byte count' },
        { id: 'long', label: 'One very long-lived flow' },
      ],
      answer: () => 'many',
      explanation:
        'Scans look like a fan-out of tiny flows. Data theft looks like large byte counts outbound; beaconing like small, regular flows to the same destination.',
    },
  ],
  variants: [
    {
      id: 'no-span',
      label: 'No SPAN session',
      description: 'The IDS sensor is plugged in, but SW1 doesn’t mirror any ports to it.',
      patchTopology: (t) => patch(t, 'SW1', (d) => ({ ...d, span: undefined })),
    },
    {
      id: 'no-siem',
      label: 'No SIEM',
      description: 'The IDS keeps its alerts to itself and R1 exports no flows.',
      patchTopology: (t) =>
        patch(
          patch(t, 'IDS1', (d) => ({
            ...d,
            services: [{ type: 'ids', watch: { '192.168.10.1': '00:1e:7a:a1:00:00' } }],
          })),
          'R1',
          (d) => ({ ...d, netflow: undefined }),
        ),
    },
  ],
});
