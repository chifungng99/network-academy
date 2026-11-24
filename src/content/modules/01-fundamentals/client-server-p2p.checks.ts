import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 01-fundamentals/client-server-p2p. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'cs-who-starts',
    type: 'single',
    prompt: 'In the client-server model, who starts the conversation?',
    options: [
      {
        id: 'a',
        label: 'The server',
      },
      {
        id: 'b',
        label: 'The client',
      },
      {
        id: 'c',
        label: 'The router',
      },
      {
        id: 'd',
        label: 'Whoever has the lower IP address',
      },
    ],
    answer: 'b',
    explanation: 'Servers listen; clients connect to them and send requests.',
    tags: ['models'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'cs-ports',
    type: 'single',
    prompt: 'A web server listens on port 443. What port does the browser use as its source?',
    options: [
      {
        id: 'a',
        label: '443 as well',
      },
      {
        id: 'b',
        label: '80',
      },
      {
        id: 'c',
        label: 'A random ephemeral port chosen by the operating system',
      },
      {
        id: 'd',
        label: 'No port at all',
      },
    ],
    answer: 'c',
    explanation:
      'Servers use well-known ports; clients pick a temporary (ephemeral) port for each connection.',
    tags: ['models', 'ports'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'cs-p2p',
    type: 'single',
    prompt: 'What defines a peer-to-peer network?',
    options: [
      {
        id: 'a',
        label: 'All traffic goes through a central server',
      },
      {
        id: 'b',
        label: 'Each device can act as both client and server, sharing resources directly',
      },
      {
        id: 'c',
        label: 'It uses only wireless links',
      },
      {
        id: 'd',
        label: 'Only two devices can take part',
      },
    ],
    answer: 'b',
    explanation: 'Peers both offer and use resources.',
    tags: ['models'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'cs-advantage',
    type: 'single',
    prompt: 'What is the main advantage of client-server for a business?',
    options: [
      {
        id: 'a',
        label: 'No hardware is needed',
      },
      {
        id: 'b',
        label: 'Central control of data, access, backups and updates',
      },
      {
        id: 'c',
        label: 'It never fails',
      },
      {
        id: 'd',
        label: 'Every device shares its files',
      },
    ],
    answer: 'b',
    explanation: 'Centralising services makes them easier to secure, back up and audit.',
    tags: ['models'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'cs-role',
    type: 'single',
    prompt: 'A laptop shares a folder that colleagues open. In that conversation, what is the laptop?',
    options: [
      {
        id: 'a',
        label: 'A client',
      },
      {
        id: 'b',
        label: 'A server',
      },
      {
        id: 'c',
        label: 'A router',
      },
      {
        id: 'd',
        label: 'A switch',
      },
    ],
    answer: 'b',
    explanation: '“Server” is a role: whoever provides the service is the server for that conversation.',
    tags: ['models'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'cs-resolver',
    type: 'single',
    prompt: 'A DNS resolver answers your query and then queries the .com servers itself. What is it?',
    options: [
      {
        id: 'a',
        label: 'Only a client',
      },
      {
        id: 'b',
        label: 'Only a server',
      },
      {
        id: 'c',
        label: 'A server to you and a client to the .com servers',
      },
      {
        id: 'd',
        label: 'A peer-to-peer node',
      },
    ],
    answer: 'c',
    explanation: 'Roles are per conversation. Many servers are also clients of other servers.',
    tags: ['models', 'dns'],
    difficulty: 'core',
  },
  {
    id: 'cs-p2p-weak',
    type: 'single',
    prompt: 'What is a typical weakness of peer-to-peer in an organisation?',
    options: [
      {
        id: 'a',
        label: 'It needs expensive servers',
      },
      {
        id: 'b',
        label: 'Data and access are spread across many devices, making management and security hard',
      },
      {
        id: 'c',
        label: 'It cannot carry files',
      },
      {
        id: 'd',
        label: 'It is always slower than client-server',
      },
    ],
    answer: 'b',
    explanation: 'There is no central point to control access, back up data or audit use.',
    tags: ['models', 'security'],
    difficulty: 'core',
  },
  {
    id: 'cs-lateral',
    type: 'single',
    prompt: 'Why should ordinary workstations normally block inbound connections from each other?',
    options: [
      {
        id: 'a',
        label: 'To save bandwidth',
      },
      {
        id: 'b',
        label: 'To limit lateral movement by malware and attackers',
      },
      {
        id: 'c',
        label: 'Because DHCP requires it',
      },
      {
        id: 'd',
        label: 'Because switches can’t forward them',
      },
    ],
    answer: 'b',
    explanation:
      'Ransomware and attackers spread from PC to PC using peer connections; host firewalls cut that path.',
    tags: ['models', 'security'],
    difficulty: 'core',
  },
];
