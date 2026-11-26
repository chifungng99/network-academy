import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 08-stp-lag/loops. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'lp-ttl',
    type: 'single',
    prompt: 'Why does a broadcast keep circulating in a Layer 2 loop?',
    options: [
      {
        id: 'a',
        label: 'Switches retransmit lost frames',
      },
      {
        id: 'b',
        label: 'Ethernet frames have no TTL and switches keep no record of frames already forwarded',
      },
      {
        id: 'c',
        label: 'The FCS is wrong',
      },
      {
        id: 'd',
        label: 'Routers send it back',
      },
    ],
    answer: 'b',
    explanation:
      'Nothing in the Ethernet header limits hops, and switches flood broadcasts every time they arrive.',
    tags: ['loops'],
    objectives: ['ccna2:2.4'],
    difficulty: 'foundation',
  },
  {
    id: 'lp-symptoms',
    type: 'multi',
    prompt: 'Which are symptoms of a broadcast storm? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'Links at very high utilisation',
      },
      {
        id: 'b',
        label: 'MAC address flapping messages',
      },
      {
        id: 'c',
        label: 'High switch CPU and unreachable management',
      },
      {
        id: 'd',
        label: 'A rise in IP TTL-expired messages',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation:
      'Storms saturate links and CPUs and make MAC entries jump between ports. TTL only exists in IP; looping Ethernet frames never expire.',
    tags: ['loops'],
    objectives: ['ccna2:2.4', 'np009:2.2'],
    difficulty: 'core',
  },
  {
    id: 'lp-flap',
    type: 'single',
    prompt: 'What causes MAC address flapping in a loop?',
    options: [
      {
        id: 'a',
        label: 'Hosts changing their MAC addresses',
      },
      {
        id: 'b',
        label: 'Copies of a frame with the same source MAC arriving on different ports',
      },
      {
        id: 'c',
        label: 'Port security',
      },
      {
        id: 'd',
        label: 'DHCP',
      },
    ],
    answer: 'b',
    explanation: 'Each copy that arrives from a different direction moves the MAC table entry.',
    tags: ['loops', 'mac-table'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'lp-stop',
    type: 'single',
    prompt: 'A storm is in progress. What stops it fastest?',
    options: [
      {
        id: 'a',
        label: 'Waiting — it times out',
      },
      {
        id: 'b',
        label: 'Breaking the loop: unplug a cable or shut a port',
      },
      {
        id: 'c',
        label: 'Clearing the ARP cache on the PCs',
      },
      {
        id: 'd',
        label: 'Rebooting one PC',
      },
    ],
    answer: 'b',
    explanation: 'A loop never ends on its own; breaking the physical or logical loop stops it.',
    tags: ['loops', 'troubleshooting'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'lp-why-redundant',
    type: 'single',
    prompt: 'Why are switched networks built with loops in the first place?',
    options: [
      {
        id: 'a',
        label: 'To increase broadcast traffic',
      },
      {
        id: 'b',
        label: 'For redundancy, so one failed link doesn’t cut users off',
      },
      {
        id: 'c',
        label: 'Because switches require two uplinks',
      },
      {
        id: 'd',
        label: 'To make STP converge faster',
      },
    ],
    answer: 'b',
    explanation:
      'Redundant links remove single points of failure; spanning tree then blocks the loop until a link fails.',
    tags: ['loops', 'stp'],
    objectives: ['np009:2.2'],
    difficulty: 'foundation',
  },
  {
    id: 'lp-multiply',
    type: 'single',
    prompt:
      'A broadcast enters a network where one switch has three ports in loops. What happens to the number of copies?',
    options: [
      {
        id: 'a',
        label: 'It stays at one',
      },
      {
        id: 'b',
        label: 'It multiplies, because each copy is flooded out of more than one looped port',
      },
      {
        id: 'c',
        label: 'It halves each hop',
      },
      {
        id: 'd',
        label: 'It stops after the first loop',
      },
    ],
    answer: 'b',
    explanation: 'A switch floods each arriving copy out of every other looped port, so copies multiply.',
    tags: ['loops'],
    objectives: ['np009:2.2'],
    difficulty: 'stretch',
  },
  {
    id: 'lp-unicast',
    type: 'single',
    prompt: 'In a loop, why can unicast frames also be affected?',
    options: [
      {
        id: 'a',
        label: 'Unicast is always flooded',
      },
      {
        id: 'b',
        label: 'Flapping MAC tables point to the wrong port, and unknown unicasts are flooded round the loop',
      },
      {
        id: 'c',
        label: 'Routers convert them to broadcasts',
      },
      {
        id: 'd',
        label: 'They aren’t affected',
      },
    ],
    answer: 'b',
    explanation:
      'A corrupted MAC table sends frames into the loop, and unknown unicast is flooded like broadcast.',
    tags: ['loops'],
    objectives: ['ccna2:2.4'],
    difficulty: 'stretch',
  },
  {
    id: 'lp-source',
    type: 'single',
    prompt: 'Which of these is a common real-world cause of a loop?',
    options: [
      {
        id: 'a',
        label: 'A user patching both ends of a cable into two wall ports',
      },
      {
        id: 'b',
        label: 'Enabling PortFast with BPDU guard',
      },
      {
        id: 'c',
        label: 'Using VLANs',
      },
      {
        id: 'd',
        label: 'Using LACP',
      },
    ],
    answer: 'a',
    explanation: 'Accidental patching, desk switches and disabled spanning tree cause most storms.',
    tags: ['loops'],
    objectives: ['np009:2.2'],
    difficulty: 'core',
  },
];
