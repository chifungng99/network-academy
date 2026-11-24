import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 01-fundamentals/topologies. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'tp-star',
    type: 'single',
    prompt: 'Most modern office LANs are cabled as a…',
    options: [
      {
        id: 'a',
        label: 'Bus',
      },
      {
        id: 'b',
        label: 'Ring',
      },
      {
        id: 'c',
        label: 'Star',
      },
      {
        id: 'd',
        label: 'Full mesh',
      },
    ],
    answer: 'c',
    explanation: 'Every device has its own cable to a switch: a physical star.',
    tags: ['topologies'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'tp-mesh-links',
    type: 'input',
    prompt: 'How many links does a full mesh of 6 routers need?',
    accept: ['15'],
    format: 'number',
    explanation: 'n(n−1)/2 = 6 × 5 / 2 = 15.',
    tags: ['topologies'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'tp-hub-logical',
    type: 'single',
    prompt: 'PCs are each cabled to a hub. What are the physical and logical topologies?',
    options: [
      {
        id: 'a',
        label: 'Physical star, logical bus',
      },
      {
        id: 'b',
        label: 'Physical bus, logical star',
      },
      {
        id: 'c',
        label: 'Both star',
      },
      {
        id: 'd',
        label: 'Both ring',
      },
    ],
    answer: 'a',
    explanation:
      'The cabling is a star, but a hub repeats everything to everyone — a shared medium, like a bus.',
    tags: ['topologies'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'tp-spof',
    type: 'single',
    prompt: 'What is the main weakness of a star topology?',
    options: [
      {
        id: 'a',
        label: 'Adding devices is hard',
      },
      {
        id: 'b',
        label: 'The central device is a single point of failure',
      },
      {
        id: 'c',
        label: 'One bad cable takes down every device',
      },
      {
        id: 'd',
        label: 'It needs n(n−1)/2 links',
      },
    ],
    answer: 'b',
    explanation:
      'If the central switch fails, every device on it loses connectivity. A bad cable affects only its own device.',
    tags: ['topologies'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'tp-hub-spoke',
    type: 'single',
    prompt:
      'Branch offices each have a VPN to head office, and branch-to-branch traffic goes via head office. Which topology is this?',
    options: [
      {
        id: 'a',
        label: 'Full mesh',
      },
      {
        id: 'b',
        label: 'Hub-and-spoke',
      },
      {
        id: 'c',
        label: 'Ring',
      },
      {
        id: 'd',
        label: 'Bus',
      },
    ],
    answer: 'b',
    explanation: 'Every spoke connects only to the hub.',
    tags: ['topologies', 'wan'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'tp-bus-fail',
    type: 'single',
    prompt: 'In a bus topology, what happens when the shared cable breaks?',
    options: [
      {
        id: 'a',
        label: 'Only the nearest device is affected',
      },
      {
        id: 'b',
        label: 'The whole network segment stops working',
      },
      {
        id: 'c',
        label: 'Traffic is rerouted automatically',
      },
      {
        id: 'd',
        label: 'Nothing — a bus has no single point of failure',
      },
    ],
    answer: 'b',
    explanation: 'Everyone shares one cable, so a break (or a missing terminator) brings the segment down.',
    tags: ['topologies'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'tp-spine-leaf',
    type: 'single',
    prompt: 'In a spine-leaf data-centre design, how are the switches connected?',
    options: [
      {
        id: 'a',
        label: 'Every leaf connects to every spine',
      },
      {
        id: 'b',
        label: 'Leaves are connected in a ring',
      },
      {
        id: 'c',
        label: 'Each leaf connects to one spine',
      },
      {
        id: 'd',
        label: 'Spines connect only to servers',
      },
    ],
    answer: 'a',
    explanation:
      'Every leaf has a link to every spine — a partial mesh — so any server reaches any other in the same number of hops.',
    tags: ['topologies'],
    objectives: ['np009:1.6'],
    difficulty: 'stretch',
  },
  {
    id: 'tp-undocumented',
    type: 'single',
    prompt:
      'During an assessment you find a 4G router plugged into a server room switch that isn’t on any diagram. Why does it matter?',
    options: [
      {
        id: 'a',
        label: 'It is unlikely to matter',
      },
      {
        id: 'b',
        label: 'It may bypass the firewalls and monitoring that the documented design relies on',
      },
      {
        id: 'c',
        label: '4G is slower, so it can’t be used by attackers',
      },
      {
        id: 'd',
        label: 'It only affects the physical topology',
      },
    ],
    answer: 'b',
    explanation: 'Undocumented links create paths around every control drawn on the diagram.',
    tags: ['topologies', 'security'],
    difficulty: 'core',
  },
];
