import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 15-firewalls/dmz. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dz-why',
    type: 'single',
    prompt: 'Why put a public web server in a DMZ rather than the internal network?',
    options: [
      {
        id: 'a',
        label: 'It is faster',
      },
      {
        id: 'b',
        label: 'If it is compromised, the attacker doesn’t gain a path into the internal network',
      },
      {
        id: 'c',
        label: 'DMZs don’t need patching',
      },
      {
        id: 'd',
        label: 'To avoid NAT',
      },
    ],
    answer: 'b',
    explanation: 'Containment.',
    tags: ['dmz'],
    objectives: ['np009:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'dz-flow',
    type: 'single',
    prompt: 'Which flow should a DMZ policy normally block?',
    options: [
      {
        id: 'a',
        label: 'Outside → DMZ web server on 443',
      },
      {
        id: 'b',
        label: 'DMZ → inside, initiated from the DMZ',
      },
      {
        id: 'c',
        label: 'Inside admins → DMZ on SSH',
      },
      {
        id: 'd',
        label: 'Replies to inside-initiated sessions',
      },
    ],
    answer: 'b',
    explanation: 'Nothing, or the narrowest exceptions.',
    tags: ['dmz'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'dz-dual',
    type: 'single',
    prompt: 'What is the benefit of a dual-firewall (back-to-back) DMZ, ideally with two vendors?',
    options: [
      {
        id: 'a',
        label: 'Cheaper',
      },
      {
        id: 'b',
        label: 'One firewall’s vulnerability or misconfiguration doesn’t open both boundaries',
      },
      {
        id: 'c',
        label: 'No need for NAT',
      },
      {
        id: 'd',
        label: 'Faster',
      },
    ],
    answer: 'b',
    explanation: 'Defence in depth.',
    tags: ['dmz'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'dz-three',
    type: 'single',
    prompt: 'A single firewall with inside, DMZ and outside interfaces is called…',
    options: [
      {
        id: 'a',
        label: 'A back-to-back DMZ',
      },
      {
        id: 'b',
        label: 'A three-legged (single firewall) DMZ',
      },
      {
        id: 'c',
        label: 'A screened subnet with two routers',
      },
      {
        id: 'd',
        label: 'Microsegmentation',
      },
    ],
    answer: 'b',
    explanation: 'Simple and common.',
    tags: ['dmz'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'dz-ad',
    type: 'single',
    prompt: 'A DMZ web server is joined to the internal Active Directory domain. Why is that a finding?',
    options: [
      {
        id: 'a',
        label: 'It slows logins',
      },
      {
        id: 'b',
        label: 'Compromising it may expose domain credentials and trust — a path into the internal network',
      },
      {
        id: 'c',
        label: 'It isn’t',
      },
      {
        id: 'd',
        label: 'AD doesn’t support web servers',
      },
    ],
    answer: 'b',
    explanation: 'DMZ hosts shouldn’t share trust with the inside.',
    tags: ['dmz', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'dz-out',
    type: 'single',
    prompt: 'Why restrict outbound traffic from the DMZ?',
    options: [
      {
        id: 'a',
        label: 'To save bandwidth',
      },
      {
        id: 'b',
        label: 'So a compromised server can’t easily download tools or call home',
      },
      {
        id: 'c',
        label: 'It is required for NAT',
      },
      {
        id: 'd',
        label: 'It isn’t necessary',
      },
    ],
    answer: 'b',
    explanation: 'Updates through a proxy; DNS through the resolver.',
    tags: ['dmz', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'dz-static',
    type: 'single',
    prompt: 'A server is published by static NAT straight to an internal address. What is wrong?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'A public-facing server sits on the internal network instead of in a DMZ',
      },
      {
        id: 'c',
        label: 'Static NAT can’t publish servers',
      },
      {
        id: 'd',
        label: 'It needs PAT',
      },
    ],
    answer: 'b',
    explanation: 'Move it to the DMZ.',
    tags: ['dmz', 'nat'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'dz-sim',
    type: 'single',
    prompt:
      'In the simulation’s no-filtering what-if, the DMZ server reaches PC-A. What would that mean after a web-server compromise?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'The attacker can move from the DMZ into the inside network',
      },
      {
        id: 'c',
        label: 'PC-A is protected by NAT',
      },
      {
        id: 'd',
        label: 'Only ping is affected',
      },
    ],
    answer: 'b',
    explanation: 'Exactly what the DMZ is meant to prevent.',
    tags: ['dmz'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
