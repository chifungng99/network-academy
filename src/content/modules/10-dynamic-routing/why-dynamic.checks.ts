import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 10-dynamic-routing/why-dynamic. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wd-why',
    type: 'single',
    prompt: 'What is the main advantage of dynamic routing over static routes?',
    options: [
      {
        id: 'a',
        label: 'It uses no bandwidth',
      },
      {
        id: 'b',
        label: 'Routers learn networks and reroute around failures automatically',
      },
      {
        id: 'c',
        label: 'It is more predictable',
      },
      {
        id: 'd',
        label: 'It needs no configuration at all',
      },
    ],
    answer: 'b',
    explanation: 'Routing protocols discover networks and reconverge after changes.',
    tags: ['dynamic-routing'],
    objectives: ['np009:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wd-ls',
    type: 'single',
    prompt: 'Which describes a link-state protocol?',
    options: [
      {
        id: 'a',
        label: 'Routers tell neighbours their best distance to each network',
      },
      {
        id: 'b',
        label: 'Routers flood descriptions of their own links and each computes paths from the same map',
      },
      {
        id: 'c',
        label: 'Routers advertise paths as lists of autonomous systems',
      },
      {
        id: 'd',
        label: 'Routers use only static routes',
      },
    ],
    answer: 'b',
    explanation: 'OSPF and IS-IS are link state.',
    tags: ['ospf'],
    objectives: ['ccna2:3.3', 'np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'wd-dv',
    type: 'single',
    prompt: 'Which protocol is a distance-vector protocol?',
    options: [
      {
        id: 'a',
        label: 'OSPF',
      },
      {
        id: 'b',
        label: 'IS-IS',
      },
      {
        id: 'c',
        label: 'RIP',
      },
      {
        id: 'd',
        label: 'BGP',
      },
    ],
    answer: 'c',
    explanation: 'RIP advertises distances (hop counts) to neighbours.',
    tags: ['dynamic-routing'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'wd-egp',
    type: 'single',
    prompt: 'Which protocol routes between autonomous systems on the internet?',
    options: [
      {
        id: 'a',
        label: 'OSPF',
      },
      {
        id: 'b',
        label: 'EIGRP',
      },
      {
        id: 'c',
        label: 'BGP',
      },
      {
        id: 'd',
        label: 'RIP',
      },
    ],
    answer: 'c',
    explanation: 'BGP is the exterior (path-vector) protocol.',
    tags: ['bgp'],
    objectives: ['np009:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wd-conv',
    type: 'single',
    prompt: 'What does "convergence" mean?',
    options: [
      {
        id: 'a',
        label: 'All routers have the same view of the network after a change and have updated their tables',
      },
      {
        id: 'b',
        label: 'Two routers merging',
      },
      {
        id: 'c',
        label: 'Traffic using one link',
      },
      {
        id: 'd',
        label: 'A routing loop',
      },
    ],
    answer: 'a',
    explanation: 'Faster convergence = shorter outage.',
    tags: ['convergence'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'wd-mix',
    type: 'single',
    prompt: 'A branch has one link to HQ and one to the internet. What is a sensible routing design?',
    options: [
      {
        id: 'a',
        label: 'OSPF to the internet',
      },
      {
        id: 'b',
        label: 'A static default route; OSPF (or static) towards HQ',
      },
      {
        id: 'c',
        label: 'BGP everywhere',
      },
      {
        id: 'd',
        label: 'No routes at all',
      },
    ],
    answer: 'b',
    explanation: 'Stub sites typically use static defaults; dynamic routing where there are choices.',
    tags: ['design'],
    objectives: ['np009:2.1'],
    difficulty: 'stretch',
  },
  {
    id: 'wd-ad',
    type: 'single',
    prompt: 'A router learns 10.1.0.0/16 from OSPF (AD 110) and RIP (AD 120). Which is installed?',
    options: [
      {
        id: 'a',
        label: 'RIP',
      },
      {
        id: 'b',
        label: 'OSPF',
      },
      {
        id: 'c',
        label: 'Both',
      },
      {
        id: 'd',
        label: 'Neither',
      },
    ],
    answer: 'b',
    explanation: 'Lower AD wins for the same prefix.',
    tags: ['administrative-distance'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'wd-passive',
    type: 'single',
    prompt: 'Why make an OSPF interface towards a user LAN passive?',
    options: [
      {
        id: 'a',
        label: 'To speed up the LAN',
      },
      {
        id: 'b',
        label:
          'So the subnet is advertised but no Hellos are sent — no neighbour (or attacker) can form an adjacency there',
      },
      {
        id: 'c',
        label: 'To hide the subnet',
      },
      {
        id: 'd',
        label: 'To lower its cost',
      },
    ],
    answer: 'b',
    explanation: 'Passive interfaces advertise without speaking OSPF on the segment.',
    tags: ['ospf', 'security'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
];
