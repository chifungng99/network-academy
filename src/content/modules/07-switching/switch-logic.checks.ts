import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 07-switching/switch-logic. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sl-learn',
    type: 'single',
    prompt: 'Which address does a switch use to build its MAC address table?',
    options: [
      {
        id: 'a',
        label: 'The destination MAC',
      },
      {
        id: 'b',
        label: 'The source MAC',
      },
      {
        id: 'c',
        label: 'The destination IP',
      },
      {
        id: 'd',
        label: 'The source IP',
      },
    ],
    answer: 'b',
    explanation:
      'Switches learn from the source MAC of each arriving frame and record the port it came in on.',
    tags: ['switching'],
    objectives: ['ccna2:2.4'],
    difficulty: 'foundation',
  },
  {
    id: 'sl-unknown',
    type: 'single',
    prompt: 'A frame arrives for a unicast MAC that is not in the table. What does the switch do?',
    options: [
      {
        id: 'a',
        label: 'Drops it',
      },
      {
        id: 'b',
        label: 'Floods it out of every port in the VLAN except the arrival port',
      },
      {
        id: 'c',
        label: 'Sends it back out of the arrival port',
      },
      {
        id: 'd',
        label: 'Sends it to the default gateway',
      },
    ],
    answer: 'b',
    explanation: 'Unknown unicast is flooded, just like broadcast.',
    tags: ['switching', 'flooding'],
    objectives: ['ccna2:2.4'],
    difficulty: 'foundation',
  },
  {
    id: 'sl-filter',
    type: 'single',
    prompt: 'The destination MAC is in the table on the same port the frame arrived on. What happens?',
    options: [
      {
        id: 'a',
        label: 'The frame is flooded',
      },
      {
        id: 'b',
        label: 'The frame is filtered (dropped)',
      },
      {
        id: 'c',
        label: 'The frame is forwarded back out of that port',
      },
      {
        id: 'd',
        label: 'The switch updates the entry and floods',
      },
    ],
    answer: 'b',
    explanation: 'The destination is on that segment already, so the switch filters the frame.',
    tags: ['switching'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'sl-flooded',
    type: 'multi',
    prompt: 'Which frames does a switch flood? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'Broadcast frames',
      },
      {
        id: 'b',
        label: 'Unknown unicast frames',
      },
      {
        id: 'c',
        label: 'Unicast frames for a learned MAC',
      },
      {
        id: 'd',
        label: 'Multicast frames (without IGMP snooping)',
      },
    ],
    answer: ['a', 'b', 'd'],
    explanation: 'Broadcast, unknown unicast and (unless IGMP snooping is used) multicast are flooded.',
    tags: ['switching', 'flooding'],
    objectives: ['np009:2.2'],
    difficulty: 'core',
  },
  {
    id: 'sl-saf',
    type: 'single',
    prompt: 'Which forwarding method checks the FCS before sending a frame on?',
    options: [
      {
        id: 'a',
        label: 'Cut-through',
      },
      {
        id: 'b',
        label: 'Fragment-free',
      },
      {
        id: 'c',
        label: 'Store-and-forward',
      },
      {
        id: 'd',
        label: 'All of them',
      },
    ],
    answer: 'c',
    explanation:
      'Only store-and-forward receives the whole frame, so only it can check the FCS and drop damaged frames.',
    tags: ['switching'],
    objectives: ['np009:2.2'],
    difficulty: 'core',
  },
  {
    id: 'sl-cut',
    type: 'single',
    prompt: 'Why might a data centre choose cut-through switching?',
    options: [
      {
        id: 'a',
        label: 'It filters damaged frames',
      },
      {
        id: 'b',
        label: 'Lowest latency',
      },
      {
        id: 'c',
        label: 'It supports VLANs',
      },
      {
        id: 'd',
        label: 'It learns MACs faster',
      },
    ],
    answer: 'b',
    explanation: 'Cut-through starts sending after reading the destination MAC, minimising delay.',
    tags: ['switching'],
    objectives: ['np009:2.2'],
    difficulty: 'stretch',
  },
  {
    id: 'sl-silent',
    type: 'single',
    prompt:
      'A printer is on and connected but has never sent a frame. How does the switch handle frames for it?',
    options: [
      {
        id: 'a',
        label: 'Drops them',
      },
      {
        id: 'b',
        label: 'Floods them',
      },
      {
        id: 'c',
        label: 'Sends them to the router',
      },
      {
        id: 'd',
        label: 'Holds them until the printer speaks',
      },
    ],
    answer: 'b',
    explanation: 'The switch has never learned its MAC, so frames for it are unknown unicast and flooded.',
    tags: ['switching'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'sl-domain',
    type: 'single',
    prompt: 'Compared with a hub, what does a switch separate?',
    options: [
      {
        id: 'a',
        label: 'Broadcast domains',
      },
      {
        id: 'b',
        label: 'Collision domains — each port is its own',
      },
      {
        id: 'c',
        label: 'IP subnets',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'b',
    explanation:
      'Each switch port is its own collision domain; all ports in a VLAN still share one broadcast domain.',
    tags: ['switching'],
    objectives: ['np009:2.2'],
    difficulty: 'foundation',
  },
];
