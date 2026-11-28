import { defineScenario, type Topology } from '@/engine';
import { managedWan } from './topologies/managed-wan';

const patch = (t: Topology, id: string, p: object): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === id ? { ...d, ...p } : d)),
});

/** Module 13: a link fails, and the routers tell (or fail to tell) the management station. */
export const syslogSnmp = defineScenario({
  id: 'syslog-snmp',
  title: 'Syslog and SNMP traps: who hears about a failure',
  summary:
    'The R1–R2 link fails. Both routers log it and try to tell the management station NMS1 with syslog and an SNMP trap — but only one of them still has a path to it.',
  defaultLabel: 'Default: logging trap informational on R1 and R2',
  topology: managedWan,
  untilMs: 8_000,
  actions: [{ at: 5_000, device: 'R1', action: { type: 'link-down', link: 'L2' } }],
  assumptions: [
    'R1 and R2: logging host 192.168.30.50, logging trap informational (the IOS default level), snmp-server host 192.168.30.50 version 2c with an illustrative community string, snmp-server enable traps snmp linkdown.',
    'No logging source-interface, so each router sources its messages from the interface it sends them out of. Timestamps are on an illustrative date.',
    'Static routes as in the hop-by-hop journey. ARP caches start empty, so the messages wait briefly for ARP on each link.',
  ],
  narration: [
    {
      match: { kind: 'link-down', device: 'R1', rule: 'link-down' },
      title: 'A cable is cut',
      body: 'The R1–R2 link fails at 5 s. Both routers notice at once — the signal is gone — and both have something to report. The question is who hears about it.',
    },
    {
      match: { kind: 'app', device: 'R1', rule: 'syslog-unreachable' },
      title: 'R1 can’t tell anyone',
      body: 'R1 logs `%LINK-3-UPDOWN` and `%LINEPROTO-5-UPDOWN` to its buffer — but its only route to the management station was the default route through the link that just failed. The messages that would explain the outage are stuck on the device that’s cut off. This is why monitoring also needs **polling** (the NMS noticing R1 has stopped answering) and why syslog is often sent to more than one server.',
    },
    {
      match: { kind: 'app', device: 'R2', rule: 'syslog-sent' },
      exceptVariants: ['warnings', 'buffered'],
      title: 'R2 reports it',
      body: 'R2 still reaches NMS1 through R3. Each message has a facility (local7, the IOS default) and a **severity**: `LINK-3` is 3, errors; `LINEPROTO-5` is 5, notifications. `logging trap informational` sends everything from 0 to 6. The SNMP trap goes separately, to UDP 162.',
    },
    {
      variants: ['warnings'],
      match: { kind: 'app', device: 'R2', rule: 'syslog-sent' },
      title: 'Only the serious one is sent',
      body: '`logging trap warnings` sends severities 0–4. `LINK-3` (errors) goes; `LINEPROTO-5` (notifications) stays in the buffer. Remember: **lower number = more severe**, and the level you set includes everything more severe than it. The SNMP trap is configured separately and still goes.',
    },
    {
      variants: ['buffered'],
      match: { kind: 'app', device: 'R2', rule: 'syslog-local' },
      title: 'Logged, but nobody is told',
      body: 'With no logging host and no SNMP, R2 keeps its messages in the local buffer (`logging buffered`). Nothing reaches the management station — the outage is found when users complain. The buffer is also lost on reload.',
    },
    {
      match: { kind: 'app', device: 'NMS1', rule: 'syslog-received', nth: 1 },
      exceptVariants: ['buffered'],
      title: 'Fire and forget',
      body: 'Syslog travels over **UDP 514** with no acknowledgement and (in this classic form) no encryption or authentication. It is cheap, and if a message is lost nobody knows. Open the Packet inspector to see the priority field: facility × 8 + severity, so `<187>` is local7 (23) and severity 3.',
    },
    {
      match: { kind: 'app', device: 'NMS1', rule: 'snmp-trap-received' },
      exceptVariants: ['buffered'],
      title: 'An SNMP trap',
      body: 'The trap is an SNMPv2c **notification** on UDP 162: snmpTrapOID says linkDown, and the variable bindings identify the interface by its IF-MIB index and name. v2c protects it only with a **community string** sent in clear text — readable by anyone on the path. SNMPv3 adds authentication and encryption.',
    },
  ],
  checkpoints: [
    {
      id: 'r1-reaches-nms',
      match: { kind: 'app', device: 'R1', rule: 'syslog-unreachable' },
      prompt: 'R1 has just logged the failure of its Gi0/1. Will NMS1 receive R1’s messages?',
      options: [
        { id: 'yes', label: 'Yes — syslog is sent as soon as a message is logged' },
        { id: 'no-route', label: 'No — R1’s route to NMS1 went down with the link' },
        { id: 'later', label: 'Yes, once the router retransmits it' },
      ],
      answer: (s) => (s.decision?.rule === 'syslog-unreachable' ? 'no-route' : 'yes'),
      explanation:
        'R1 reached NMS1 only through its default route via R2, which depended on Gi0/1. Syslog over UDP has no retransmission either: R1 keeps the messages only in its buffer.',
    },
    {
      id: 'trap-warnings',
      variants: ['warnings'],
      match: { kind: 'app', device: 'R2', rule: 'syslog-sent' },
      prompt: 'R2 has logging trap warnings (4). Which of its two messages go to the syslog server?',
      options: [
        { id: 'both', label: 'Both' },
        { id: 'link3', label: 'Only %LINK-3-UPDOWN' },
        { id: 'lineproto5', label: 'Only %LINEPROTO-5-UPDOWN' },
        { id: 'none', label: 'Neither' },
      ],
      answer: (s) => (s.decision?.data?.sent === 1 ? 'link3' : 'both'),
      explanation:
        'Level 4 sends 0–4. Severity 3 (errors) qualifies; severity 5 (notifications) is less severe and stays local.',
    },
    {
      id: 'trap-port',
      exceptVariants: ['buffered'],
      match: { kind: 'app', device: 'NMS1', rule: 'snmp-trap-received' },
      prompt: 'Which transport and port did the SNMP trap use?',
      options: [
        { id: 'udp161', label: 'UDP 161' },
        { id: 'udp162', label: 'UDP 162' },
        { id: 'tcp162', label: 'TCP 162' },
        { id: 'udp514', label: 'UDP 514' },
      ],
      answer: () => 'udp162',
      explanation:
        'Agents listen on UDP 161 for the manager’s Get/Set requests; notifications (traps and informs) go to the manager on UDP 162. Syslog is UDP 514.',
    },
  ],
  variants: [
    {
      id: 'warnings',
      label: 'logging trap warnings on R2',
      description: 'R2 sends only severities 0–4 to the syslog server.',
      patchTopology: (t) => patch(t, 'R2', { logging: { host: '192.168.30.50', trapLevel: 4 } }),
    },
    {
      id: 'buffered',
      label: 'No logging host on R2',
      description: 'R2 only logs to its buffer and sends no SNMP traps.',
      patchTopology: (t) => patch(t, 'R2', { logging: {}, snmp: undefined }),
    },
  ],
});
