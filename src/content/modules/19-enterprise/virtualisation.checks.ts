import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 19-enterprise/virtualisation. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'vz-type1',
    type: 'single',
    prompt: 'Which runs directly on server hardware?',
    options: [
      {
        id: 'a',
        label: 'A type 1 hypervisor',
      },
      {
        id: 'b',
        label: 'A type 2 hypervisor',
      },
      {
        id: 'c',
        label: 'A container',
      },
      {
        id: 'd',
        label: 'A VRF',
      },
    ],
    answer: 'a',
    explanation:
      'Type 1 (bare-metal) hypervisors are the server’s operating system; type 2 run on a desktop OS.',
    tags: ['enterprise', 'virtualisation'],
    objectives: ['ccna2:1.2'],
    difficulty: 'core',
  },
  {
    id: 'vz-container',
    type: 'single',
    prompt: 'What do containers share with each other on one host?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'The host operating-system kernel',
      },
      {
        id: 'c',
        label: 'Their IP addresses',
      },
      {
        id: 'd',
        label: 'A virtual BIOS',
      },
    ],
    answer: 'b',
    explanation:
      'That is why they are light and start quickly — and why their isolation is weaker than VMs’.',
    tags: ['enterprise', 'virtualisation'],
    objectives: ['ccna2:1.2'],
    difficulty: 'core',
  },
  {
    id: 'vz-vm',
    type: 'multi',
    prompt: 'Which statements about virtual machines are true? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'Each runs its own full operating system',
      },
      {
        id: 'b',
        label: 'A hypervisor shares out the hardware',
      },
      {
        id: 'c',
        label: 'They can be moved between hosts while running',
      },
      {
        id: 'd',
        label: 'They must all run the same OS as the host',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'VMs on one host can run different operating systems; that’s a container restriction.',
    tags: ['enterprise', 'virtualisation'],
    objectives: ['ccna2:1.2'],
    difficulty: 'core',
  },
  {
    id: 'vz-trunk',
    type: 'single',
    prompt:
      'A physical switch port connects to a virtualisation host whose VMs are on VLANs 10, 20 and 30. How is the port usually configured?',
    options: [
      {
        id: 'a',
        label: 'As an access port in VLAN 10',
      },
      {
        id: 'b',
        label: 'As an 802.1Q trunk carrying those VLANs',
      },
      {
        id: 'c',
        label: 'As a routed port',
      },
      {
        id: 'd',
        label: 'Shut down',
      },
    ],
    answer: 'b',
    explanation: 'The host’s virtual switch tags each VM’s frames, so the uplink must carry several VLANs.',
    tags: ['enterprise', 'virtualisation', 'trunk'],
    objectives: ['ccna2:1.2'],
    difficulty: 'core',
  },
  {
    id: 'vz-invisible',
    type: 'single',
    prompt: 'Two VMs on the same host and VLAN exchange traffic. Where does it go?',
    options: [
      {
        id: 'a',
        label: 'Through the physical access switch',
      },
      {
        id: 'b',
        label: 'Only through the host’s virtual switch',
      },
      {
        id: 'c',
        label: 'Through the default gateway',
      },
      {
        id: 'd',
        label: 'Through the core',
      },
    ],
    answer: 'b',
    explanation: 'It never leaves the server — the physical network can’t see or filter it.',
    tags: ['enterprise', 'virtualisation'],
    objectives: ['ccna2:1.2'],
    difficulty: 'stretch',
  },
  {
    id: 'vz-vrf',
    type: 'single',
    prompt: 'What does a VRF give a router?',
    options: [
      {
        id: 'a',
        label: 'A separate routing table for a set of interfaces',
      },
      {
        id: 'b',
        label: 'Faster CPU',
      },
      {
        id: 'c',
        label: 'A virtual MAC address',
      },
      {
        id: 'd',
        label: 'A separate VLAN',
      },
    ],
    answer: 'a',
    explanation: 'Interfaces in different VRFs are routed independently.',
    tags: ['enterprise', 'vrf'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'vz-overlap',
    type: 'single',
    prompt: 'Two customers both use 10.1.0.0/16 on one provider router. What keeps them apart?',
    options: [
      {
        id: 'a',
        label: 'ACLs',
      },
      {
        id: 'b',
        label: 'VRFs',
      },
      {
        id: 'c',
        label: 'STP',
      },
      {
        id: 'd',
        label: 'DSCP',
      },
    ],
    answer: 'b',
    explanation: 'Each customer’s routes live in its own VRF, so the overlapping addresses don’t clash.',
    tags: ['enterprise', 'vrf'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'vz-pick',
    type: 'single',
    prompt:
      'Developers want hundreds of instances of one Linux web service, each starting in seconds. What fits best?',
    options: [
      {
        id: 'a',
        label: 'Containers',
      },
      {
        id: 'b',
        label: 'Type 2 hypervisor VMs',
      },
      {
        id: 'c',
        label: 'Physical servers',
      },
      {
        id: 'd',
        label: 'VRFs',
      },
    ],
    answer: 'a',
    explanation:
      'Containers are light and fast to start; isolation needs are modest for many copies of one service.',
    tags: ['enterprise', 'virtualisation'],
    objectives: ['ccna2:1.2'],
    difficulty: 'core',
  },
];
