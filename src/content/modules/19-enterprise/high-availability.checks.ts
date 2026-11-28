import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 19-enterprise/high-availability. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ha-spof',
    type: 'single',
    prompt: 'Which is a single point of failure?',
    options: [
      {
        id: 'a',
        label: 'Two ISPs on separate routers',
      },
      {
        id: 'b',
        label: 'One firewall between the LAN and the internet',
      },
      {
        id: 'c',
        label: 'An EtherChannel of four links',
      },
      {
        id: 'd',
        label: 'An HSRP pair',
      },
    ],
    answer: 'b',
    explanation: 'If the lone firewall fails, nothing reaches the internet.',
    tags: ['enterprise', 'high-availability'],
    objectives: ['np009:3.3'],
    difficulty: 'core',
  },
  {
    id: 'ha-aa',
    type: 'single',
    prompt: 'Two active-active firewalls each run at 70% load. One fails. What happens?',
    options: [
      {
        id: 'a',
        label: 'Nothing — the other takes 70%',
      },
      {
        id: 'b',
        label: 'The survivor is asked for 140% and is overloaded',
      },
      {
        id: 'c',
        label: 'Traffic halves automatically',
      },
      {
        id: 'd',
        label: 'HSRP rebalances it',
      },
    ],
    answer: 'b',
    explanation: 'Active-active only provides redundancy if each unit can carry the full load alone.',
    tags: ['enterprise', 'high-availability'],
    objectives: ['np009:3.3'],
    difficulty: 'stretch',
  },
  {
    id: 'ha-match',
    type: 'multi',
    prompt: 'Which pairings of failure and automatic recovery are correct? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'Gateway router fails → FHRP',
      },
      {
        id: 'b',
        label: 'One link of a bundle fails → LACP',
      },
      {
        id: 'c',
        label: 'Switch uplink fails → RSTP or routing',
      },
      {
        id: 'd',
        label: 'A data centre is flooded → STP',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'Losing a whole site is disaster recovery, handled by DNS/GSLB and DR plans, not STP.',
    tags: ['enterprise', 'high-availability'],
    objectives: ['np009:3.3'],
    difficulty: 'core',
  },
  {
    id: 'ha-status',
    type: 'single',
    prompt: 'Both HSRP routers report state Active. What is the likely cause?',
    options: [
      {
        id: 'a',
        label: 'Preemption is enabled',
      },
      {
        id: 'b',
        label: 'They can’t hear each other’s hellos',
      },
      {
        id: 'c',
        label: 'The priorities are different',
      },
      {
        id: 'd',
        label: 'The virtual IP is correct',
      },
    ],
    answer: 'b',
    explanation:
      'Each thinks the other is gone and takes over — look for a VLAN or ACL problem between them.',
    tags: ['enterprise', 'high-availability', 'hsrp'],
    objectives: ['ccna2:3.4'],
    difficulty: 'core',
  },
  {
    id: 'ha-preempt',
    type: 'single',
    prompt: 'R1 (priority 110) recovers after R2 (priority 100) took over. R1 stays Standby. Why?',
    options: [
      {
        id: 'a',
        label: 'Preemption is not configured on R1',
      },
      {
        id: 'b',
        label: 'R2 has a higher priority',
      },
      {
        id: 'c',
        label: 'HSRP never lets routers recover',
      },
      {
        id: 'd',
        label: 'The virtual MAC changed',
      },
    ],
    answer: 'a',
    explanation: 'Without preemption, a higher-priority router does not take back the Active role.',
    tags: ['enterprise', 'high-availability', 'hsrp'],
    objectives: ['ccna2:3.4'],
    difficulty: 'core',
  },
  {
    id: 'ha-hot',
    type: 'single',
    prompt: 'Which DR site can take over within minutes?',
    options: [
      {
        id: 'a',
        label: 'Cold',
      },
      {
        id: 'b',
        label: 'Warm',
      },
      {
        id: 'c',
        label: 'Hot',
      },
      {
        id: 'd',
        label: 'Any of them',
      },
    ],
    answer: 'c',
    explanation: 'A hot site is running and replicated.',
    tags: ['enterprise', 'dr'],
    objectives: ['np009:3.3'],
    difficulty: 'core',
  },
  {
    id: 'ha-rpo',
    type: 'single',
    prompt: 'Backups run every 4 hours. What is the worst-case RPO?',
    options: [
      {
        id: 'a',
        label: '4 hours of data lost',
      },
      {
        id: 'b',
        label: '4 hours of downtime',
      },
      {
        id: 'c',
        label: 'Zero',
      },
      {
        id: 'd',
        label: '24 hours',
      },
    ],
    answer: 'a',
    explanation: 'RPO measures data loss in time; RTO measures downtime.',
    tags: ['enterprise', 'dr', 'rpo-rto'],
    objectives: ['np009:3.3'],
    difficulty: 'core',
  },
  {
    id: 'ha-hosts',
    type: 'single',
    prompt: 'During an HSRP failover, what must hosts change?',
    options: [
      {
        id: 'a',
        label: 'Their default gateway',
      },
      {
        id: 'b',
        label: 'Nothing — the virtual IP and MAC move to the new router',
      },
      {
        id: 'c',
        label: 'Their IP address',
      },
      {
        id: 'd',
        label: 'Their DNS server',
      },
    ],
    answer: 'b',
    explanation:
      'Hosts keep the virtual gateway; the new Active router answers for it and announces the virtual MAC.',
    tags: ['enterprise', 'hsrp'],
    objectives: ['ccna2:3.4'],
    difficulty: 'core',
  },
];
