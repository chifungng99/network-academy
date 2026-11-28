import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 15-firewalls/acl-config. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ac-apply',
    type: 'single',
    prompt: 'Which command applies ACL GUEST-IN to packets arriving on an interface?',
    options: [
      {
        id: 'a',
        label: 'access-class GUEST-IN in',
      },
      {
        id: 'b',
        label: 'ip access-group GUEST-IN in',
      },
      {
        id: 'c',
        label: 'ip access-list GUEST-IN in',
      },
      {
        id: 'd',
        label: 'access-group GUEST-IN inbound',
      },
    ],
    answer: 'b',
    explanation: 'access-class is for VTY lines.',
    tags: ['acl', 'config'],
    objectives: ['ccna2:4.6'],
    difficulty: 'foundation',
  },
  {
    id: 'ac-vty',
    type: 'single',
    prompt: 'How do you restrict which hosts can SSH to a router?',
    options: [
      {
        id: 'a',
        label: 'ip access-group on every interface',
      },
      {
        id: 'b',
        label: 'A standard ACL applied to the VTY lines with access-class',
      },
      {
        id: 'c',
        label: 'transport input none',
      },
      {
        id: 'd',
        label: 'An extended ACL with access-group out',
      },
    ],
    answer: 'b',
    explanation: 'line vty 0 4 → access-class 5 in.',
    tags: ['acl', 'config', 'ssh'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'ac-place-ext',
    type: 'single',
    prompt: 'Where should an extended ACL usually go?',
    options: [
      {
        id: 'a',
        label: 'As close to the source as possible',
      },
      {
        id: 'b',
        label: 'As close to the destination as possible',
      },
      {
        id: 'c',
        label: 'On every interface',
      },
      {
        id: 'd',
        label: 'Only outbound',
      },
    ],
    answer: 'a',
    explanation: 'It can name the destination, so it can drop unwanted traffic early without side effects.',
    tags: ['acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'ac-place-std',
    type: 'single',
    prompt: 'Why should a standard ACL go close to the destination?',
    options: [
      {
        id: 'a',
        label: 'It runs faster there',
      },
      {
        id: 'b',
        label: 'It only matches the source, so near the source it would block that source from everything',
      },
      {
        id: 'c',
        label: 'IOS requires it',
      },
      {
        id: 'd',
        label: 'It can’t be applied inbound',
      },
    ],
    answer: 'b',
    explanation: 'Compare the near-source and near-destination what-ifs.',
    tags: ['acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'ac-one',
    type: 'single',
    prompt: 'How many IPv4 ACLs can you apply to one interface?',
    options: [
      {
        id: 'a',
        label: 'One in total',
      },
      {
        id: 'b',
        label: 'One per direction',
      },
      {
        id: 'c',
        label: 'Unlimited',
      },
      {
        id: 'd',
        label: 'Two per direction',
      },
    ],
    answer: 'b',
    explanation: 'One per interface, per direction, per protocol.',
    tags: ['acl', 'config'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'ac-insert',
    type: 'single',
    prompt: 'In a named ACL with lines 10 and 20, how do you add a line between them?',
    options: [
      {
        id: 'a',
        label: 'You can’t — delete and retype the ACL',
      },
      {
        id: 'b',
        label: 'Enter the ACL’s mode and give the new line sequence number 15',
      },
      {
        id: 'c',
        label: 'access-list insert 15',
      },
      {
        id: 'd',
        label: 'resequence first',
      },
    ],
    answer: 'b',
    explanation: 'Sequence numbers make individual edits possible.',
    tags: ['acl', 'config'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'ac-verify',
    type: 'single',
    prompt: 'Which command shows which ACL is applied inbound on Gi0/1?',
    options: [
      {
        id: 'a',
        label: 'show access-lists',
      },
      {
        id: 'b',
        label: 'show ip interface GigabitEthernet0/1',
      },
      {
        id: 'c',
        label: 'show ip route',
      },
      {
        id: 'd',
        label: 'show interfaces status',
      },
    ],
    answer: 'b',
    explanation: '“Inbound access list is …”. show access-lists shows the lists and match counts.',
    tags: ['acl', 'config'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'ac-counts',
    type: 'single',
    prompt: 'A line in show access-lists has had zero matches for months. What does that suggest?',
    options: [
      {
        id: 'a',
        label: 'The router is broken',
      },
      {
        id: 'b',
        label: 'It is unused, or shadowed by an earlier line',
      },
      {
        id: 'c',
        label: 'It is the implicit deny',
      },
      {
        id: 'd',
        label: 'It must be a permit',
      },
    ],
    answer: 'b',
    explanation: 'Review it: remove it or fix the order.',
    tags: ['acl', 'troubleshooting'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
];
