import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 10-dynamic-routing/fhrp. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'fh-why',
    type: 'single',
    prompt: 'Why do LANs with two routers use an FHRP?',
    options: [
      {
        id: 'a',
        label: 'To double the bandwidth',
      },
      {
        id: 'b',
        label:
          'Hosts have a single default gateway; an FHRP lets another router take over that gateway address if one fails',
      },
      {
        id: 'c',
        label: 'To run OSPF on hosts',
      },
      {
        id: 'd',
        label: 'To assign IP addresses',
      },
    ],
    answer: 'b',
    explanation: 'Hosts don’t run routing protocols, so the gateway itself must be redundant.',
    tags: ['fhrp'],
    objectives: ['ccna2:3.4'],
    difficulty: 'foundation',
  },
  {
    id: 'fh-gw',
    type: 'single',
    prompt: 'With HSRP, what should hosts use as their default gateway?',
    options: [
      {
        id: 'a',
        label: 'The Active router’s real IP',
      },
      {
        id: 'b',
        label: 'The virtual IP',
      },
      {
        id: 'c',
        label: 'The Standby router’s IP',
      },
      {
        id: 'd',
        label: 'The switch’s IP',
      },
    ],
    answer: 'b',
    explanation: 'The virtual IP stays the same whichever router is Active.',
    tags: ['fhrp'],
    objectives: ['ccna2:3.4'],
    difficulty: 'foundation',
  },
  {
    id: 'fh-vmac',
    type: 'single',
    prompt: 'What is the HSRPv1 virtual MAC for group 10?',
    options: [
      {
        id: 'a',
        label: '0000.0c07.ac10',
      },
      {
        id: 'b',
        label: '0000.0c07.ac0a',
      },
      {
        id: 'c',
        label: '0000.5e00.010a',
      },
      {
        id: 'd',
        label: '0007.b400.0a01',
      },
    ],
    answer: 'b',
    explanation: '0000.0c07.ac + the group number in hex: 10 = 0x0a.',
    tags: ['hsrp'],
    objectives: ['ccna2:3.4'],
    difficulty: 'core',
  },
  {
    id: 'fh-elect',
    type: 'single',
    prompt: 'R1 has HSRP priority 100, R2 priority 150. Both start together. Which becomes Active?',
    options: [
      {
        id: 'a',
        label: 'R1',
      },
      {
        id: 'b',
        label: 'R2',
      },
      {
        id: 'c',
        label: 'Whichever has the lower IP',
      },
      {
        id: 'd',
        label: 'Both',
      },
    ],
    answer: 'b',
    explanation: 'Highest priority wins (a tie goes to the highest IP).',
    tags: ['hsrp'],
    objectives: ['ccna2:3.4'],
    difficulty: 'core',
  },
  {
    id: 'fh-preempt',
    type: 'single',
    prompt:
      'R1 (priority 150) reboots and comes back while R2 (priority 100) is Active. Without preempt, what happens?',
    options: [
      {
        id: 'a',
        label: 'R1 becomes Active at once',
      },
      {
        id: 'b',
        label: 'R1 becomes Standby; R2 stays Active',
      },
      {
        id: 'c',
        label: 'Both become Active',
      },
      {
        id: 'd',
        label: 'HSRP stops',
      },
    ],
    answer: 'b',
    explanation: 'HSRP is not pre-emptive unless configured.',
    tags: ['hsrp'],
    objectives: ['ccna2:3.4'],
    difficulty: 'core',
  },
  {
    id: 'fh-hold',
    type: 'single',
    prompt: 'R1 is Active. Its LAN cable is cut. When does R2 take over (default timers)?',
    options: [
      {
        id: 'a',
        label: 'Immediately',
      },
      {
        id: 'b',
        label: 'When its hold timer (10 s) expires after R1’s last Hello',
      },
      {
        id: 'c',
        label: 'After 40 s',
      },
      {
        id: 'd',
        label: 'Never',
      },
    ],
    answer: 'b',
    explanation: 'R2 only notices the missing Hellos.',
    tags: ['hsrp'],
    objectives: ['ccna2:3.4'],
    difficulty: 'core',
  },
  {
    id: 'fh-garp',
    type: 'single',
    prompt: 'Why does a new Active router send a gratuitous ARP?',
    options: [
      {
        id: 'a',
        label: 'To change the virtual IP',
      },
      {
        id: 'b',
        label: 'So switches learn the virtual MAC on its port',
      },
      {
        id: 'c',
        label: 'To tell hosts a new MAC',
      },
      {
        id: 'd',
        label: 'To reset OSPF',
      },
    ],
    answer: 'b',
    explanation: 'The virtual MAC moves; hosts keep the same IP-to-MAC mapping.',
    tags: ['hsrp'],
    objectives: ['ccna2:3.4'],
    difficulty: 'stretch',
  },
  {
    id: 'fh-vrrp',
    type: 'single',
    prompt: 'Which FHRP is an open standard and pre-emptive by default?',
    options: [
      {
        id: 'a',
        label: 'HSRP',
      },
      {
        id: 'b',
        label: 'GLBP',
      },
      {
        id: 'c',
        label: 'VRRP',
      },
      {
        id: 'd',
        label: 'OSPF',
      },
    ],
    answer: 'c',
    explanation: 'VRRP (RFC 5798): master/backup, preempt on by default.',
    tags: ['fhrp'],
    objectives: ['ccna2:3.4', 'np009:2.1'],
    difficulty: 'core',
  },
];
