import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 22-troubleshooting/method. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'me-steps',
    type: 'order',
    prompt: 'Put the troubleshooting steps in order.',
    items: [
      {
        id: 'a',
        label: 'Identify the problem',
      },
      {
        id: 'b',
        label: 'Establish a theory of probable cause',
      },
      {
        id: 'c',
        label: 'Test the theory',
      },
      {
        id: 'd',
        label: 'Plan the fix and identify its effects',
      },
      {
        id: 'e',
        label: 'Implement the fix or escalate',
      },
      {
        id: 'f',
        label: 'Verify full functionality and add preventive measures',
      },
      {
        id: 'g',
        label: 'Document findings, actions and outcomes',
      },
    ],
    answer: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    explanation: 'The CompTIA method: understand, hypothesise, test, plan, act, verify, document.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'core',
  },
  {
    id: 'me-who',
    type: 'single',
    prompt:
      'Every user in one branch reports the same fault; users elsewhere are fine. What does that suggest first?',
    options: [
      {
        id: 'a',
        label: 'Something shared by that branch — its router, WAN link, a server or a recent change there',
      },
      {
        id: 'b',
        label: 'Each PC’s configuration',
      },
      {
        id: 'c',
        label: 'The users’ passwords',
      },
      {
        id: 'd',
        label: 'The internet as a whole',
      },
    ],
    answer: 'a',
    explanation:
      'Scope narrows the cause: one user points at their device, one site at what the site shares.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'core',
  },
  {
    id: 'me-change',
    type: 'single',
    prompt: 'Which question most often leads straight to the cause?',
    options: [
      {
        id: 'a',
        label: 'What changed just before it started?',
      },
      {
        id: 'b',
        label: 'Which browser do you use?',
      },
      {
        id: 'c',
        label: 'How long have you worked here?',
      },
      {
        id: 'd',
        label: 'Have you tried another website?',
      },
    ],
    answer: 'a',
    explanation: 'Most faults follow a change: a patch, a change window, a new device.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'core',
  },
  {
    id: 'me-symptom',
    type: 'single',
    prompt:
      'A user says “DNS is broken”: names don’t resolve. Their PC’s default gateway turns out to be wrong. Why did it look like DNS?',
    options: [
      {
        id: 'a',
        label: 'The DNS server is remote, so the query was the first packet that needed the gateway',
      },
      {
        id: 'b',
        label: 'The gateway runs DNS',
      },
      {
        id: 'c',
        label: 'DNS uses ARP',
      },
      {
        id: 'd',
        label: 'It was also a DNS fault',
      },
    ],
    answer: 'a',
    explanation: 'Symptoms appear at the layer that noticed, not the layer that failed.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1', 'ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'me-split',
    type: 'single',
    prompt:
      'A user can ping the web server’s IP address but the page won’t load. What has this test ruled out?',
    options: [
      {
        id: 'a',
        label: 'Addressing, the gateway and routing in both directions, for ICMP',
      },
      {
        id: 'b',
        label: 'The web service',
      },
      {
        id: 'c',
        label: 'DNS and the web service',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'a',
    explanation:
      'A good test halves the problem: look at DNS, the service and anything filtering TCP 80/443.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'core',
  },
  {
    id: 'me-test',
    type: 'single',
    prompt: 'What makes a good test of a theory?',
    options: [
      {
        id: 'a',
        label: 'A result that would prove the theory wrong if it is wrong',
      },
      {
        id: 'b',
        label: 'One that always passes',
      },
      {
        id: 'c',
        label: 'Changing several settings at once',
      },
      {
        id: 'd',
        label: 'Restarting everything',
      },
    ],
    answer: 'a',
    explanation: 'Change one thing, predict the result, check it.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'stretch',
  },
  {
    id: 'me-verify',
    type: 'single',
    prompt: 'After fixing a missing route, what is full verification?',
    options: [
      {
        id: 'a',
        label: 'The user completes their actual task, and monitoring confirms it',
      },
      {
        id: 'b',
        label: 'A single ping succeeds',
      },
      {
        id: 'c',
        label: 'The router reloads',
      },
      {
        id: 'd',
        label: 'The ticket is closed',
      },
    ],
    answer: 'a',
    explanation: 'Verify the service from the user’s side, not just one layer.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'core',
  },
  {
    id: 'me-doc',
    type: 'single',
    prompt: 'Why document the cause and fix of a resolved fault?',
    options: [
      {
        id: 'a',
        label: 'So the next occurrence is solved quickly, and patterns can be spotted',
      },
      {
        id: 'b',
        label: 'Only for billing',
      },
      {
        id: 'c',
        label: 'It isn’t necessary once fixed',
      },
      {
        id: 'd',
        label: 'To blame someone',
      },
    ],
    answer: 'a',
    explanation: 'A knowledge base turns hours into minutes next time.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'core',
  },
];
