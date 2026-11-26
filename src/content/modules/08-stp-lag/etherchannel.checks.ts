import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 08-stp-lag/etherchannel. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ec-why',
    type: 'single',
    prompt: 'Why bundle two parallel links between switches into an EtherChannel?',
    options: [
      {
        id: 'a',
        label: 'Without it, STP blocks one link; bundled, both carry traffic as one logical link',
      },
      {
        id: 'b',
        label: 'To create a loop',
      },
      {
        id: 'c',
        label: 'To use different VLANs on each',
      },
      {
        id: 'd',
        label: 'To disable STP',
      },
    ],
    answer: 'a',
    explanation: 'STP sees one port-channel, so nothing is blocked.',
    tags: ['etherchannel'],
    objectives: ['ccna2:2.1', 'np009:2.2'],
    difficulty: 'foundation',
  },
  {
    id: 'ec-lacp',
    type: 'single',
    prompt: 'Which is the IEEE standard negotiation protocol for EtherChannel?',
    options: [
      {
        id: 'a',
        label: 'PAgP',
      },
      {
        id: 'b',
        label: 'LACP',
      },
      {
        id: 'c',
        label: 'DTP',
      },
      {
        id: 'd',
        label: 'CDP',
      },
    ],
    answer: 'b',
    explanation: 'LACP, 802.3ad (now 802.1AX). PAgP is Cisco proprietary.',
    tags: ['lacp'],
    objectives: ['ccna2:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'ec-pp',
    type: 'single',
    prompt: 'Both ends are set to LACP passive. What happens?',
    options: [
      {
        id: 'a',
        label: 'The bundle forms',
      },
      {
        id: 'b',
        label: 'No bundle: neither end starts the negotiation',
      },
      {
        id: 'c',
        label: 'It falls back to PAgP',
      },
      {
        id: 'd',
        label: 'The ports err-disable',
      },
    ],
    answer: 'b',
    explanation: 'At least one end must be active.',
    tags: ['lacp'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'ec-on',
    type: 'single',
    prompt: 'One end is mode on, the other mode active. What is the result?',
    options: [
      {
        id: 'a',
        label: 'The bundle forms',
      },
      {
        id: 'b',
        label: 'No proper bundle — on sends no LACP; this mismatch can cause a loop or black hole',
      },
      {
        id: 'c',
        label: 'LACP converts on to active',
      },
      {
        id: 'd',
        label: 'Both become passive',
      },
    ],
    answer: 'b',
    explanation: 'on only works with on; avoid it.',
    tags: ['etherchannel'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'ec-match',
    type: 'multi',
    prompt: 'Which settings must match on all members of a bundle? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'Speed and duplex',
      },
      {
        id: 'b',
        label: 'Switchport mode and allowed/native VLANs',
      },
      {
        id: 'c',
        label: 'Interface description',
      },
      {
        id: 'd',
        label: 'Access VLAN',
      },
    ],
    answer: ['a', 'b', 'd'],
    explanation: 'Descriptions may differ; speed, duplex and Layer 2 settings must match.',
    tags: ['etherchannel'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'ec-hash',
    type: 'single',
    prompt: 'How does an EtherChannel spread traffic?',
    options: [
      {
        id: 'a',
        label: 'Round-robin, frame by frame',
      },
      {
        id: 'b',
        label: 'A hash of address fields picks a member link per flow',
      },
      {
        id: 'c',
        label: 'The fastest link always',
      },
      {
        id: 'd',
        label: 'Randomly per frame',
      },
    ],
    answer: 'b',
    explanation: 'Per-flow hashing keeps each flow in order on one link.',
    tags: ['etherchannel'],
    objectives: ['np009:2.2'],
    difficulty: 'core',
  },
  {
    id: 'ec-gw',
    type: 'single',
    prompt:
      'All traffic goes to the default gateway and the bundle uses dst-mac load balancing. What happens?',
    options: [
      {
        id: 'a',
        label: 'Traffic spreads evenly',
      },
      {
        id: 'b',
        label: 'Every frame hashes to the same member link',
      },
      {
        id: 'c',
        label: 'The bundle fails',
      },
      {
        id: 'd',
        label: 'STP blocks a member',
      },
    ],
    answer: 'b',
    explanation: 'Every frame has the same destination MAC; use src-dst-ip instead.',
    tags: ['etherchannel'],
    objectives: ['np009:2.2'],
    difficulty: 'stretch',
  },
  {
    id: 'ec-show',
    type: 'single',
    prompt: 'Which command shows bundled members with the P flag?',
    options: [
      {
        id: 'a',
        label: 'show etherchannel summary',
      },
      {
        id: 'b',
        label: 'show interfaces trunk',
      },
      {
        id: 'c',
        label: 'show lacp neighbors detail only',
      },
      {
        id: 'd',
        label: 'show spanning-tree',
      },
    ],
    answer: 'a',
    explanation: 'show etherchannel summary lists port-channels, protocol and member flags.',
    tags: ['etherchannel'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
];
