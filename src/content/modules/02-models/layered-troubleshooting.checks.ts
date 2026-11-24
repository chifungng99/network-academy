import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 02-models/layered-troubleshooting. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'lt-divide',
    type: 'single',
    prompt:
      'A user can ping the web server by IP address but the website won’t load. Using divide and conquer, where should you look next?',
    options: [
      {
        id: 'a',
        label: 'The cable and switch port',
      },
      {
        id: 'b',
        label: 'Layer 4 and above: the port, firewall rules, DNS or the web service',
      },
      {
        id: 'c',
        label: 'The user’s IP address and mask',
      },
      {
        id: 'd',
        label: 'The router’s routing table',
      },
    ],
    answer: 'b',
    explanation: 'A working ping shows Layers 1–3 work along that path, so the fault is higher up.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'core',
  },
  {
    id: 'lt-bottom-up',
    type: 'single',
    prompt: 'Which approach starts by checking the cable and link lights?',
    options: [
      {
        id: 'a',
        label: 'Top-down',
      },
      {
        id: 'b',
        label: 'Bottom-up',
      },
      {
        id: 'c',
        label: 'Divide and conquer',
      },
      {
        id: 'd',
        label: 'Follow the path',
      },
    ],
    answer: 'b',
    explanation: 'Bottom-up starts at Layer 1 and works upwards.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'foundation',
  },
  {
    id: 'lt-method',
    type: 'order',
    prompt: 'Order these steps of the CompTIA troubleshooting methodology.',
    items: [
      {
        id: 'theory',
        label: 'Establish a theory of probable cause',
      },
      {
        id: 'doc',
        label: 'Document findings, actions, outcomes and lessons learned',
      },
      {
        id: 'identify',
        label: 'Identify the problem',
      },
      {
        id: 'verify',
        label: 'Verify full system functionality',
      },
      {
        id: 'test',
        label: 'Test the theory to determine the cause',
      },
      {
        id: 'plan',
        label: 'Establish a plan of action',
      },
      {
        id: 'impl',
        label: 'Implement the solution or escalate',
      },
    ],
    answer: ['identify', 'theory', 'test', 'plan', 'impl', 'verify', 'doc'],
    explanation: 'Identify → theory → test → plan → implement or escalate → verify → document.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'core',
  },
  {
    id: 'lt-tool-l4',
    type: 'single',
    prompt: 'Which command tests whether TCP port 443 on a server is reachable from a Windows PC?',
    options: [
      {
        id: 'a',
        label: 'ipconfig /all',
      },
      {
        id: 'b',
        label: 'arp -a',
      },
      {
        id: 'c',
        label: 'Test-NetConnection server -Port 443',
      },
      {
        id: 'd',
        label: 'nslookup server',
      },
    ],
    answer: 'c',
    explanation:
      'Test-NetConnection with -Port attempts a TCP connection: a Layer 4 test. (On Linux, nc -zv does the same.)',
    tags: ['troubleshooting', 'tools'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'lt-tool-l2',
    type: 'single',
    prompt: 'On a Cisco switch, which command shows which port a MAC address was learned on?',
    options: [
      {
        id: 'a',
        label: 'show ip route',
      },
      {
        id: 'b',
        label: 'show mac address-table',
      },
      {
        id: 'c',
        label: 'show running-config',
      },
      {
        id: 'd',
        label: 'traceroute',
      },
    ],
    answer: 'b',
    explanation: 'The MAC address table maps MAC addresses to ports and VLANs — a Layer 2 view.',
    tags: ['troubleshooting', 'tools'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'lt-dns',
    type: 'single',
    prompt:
      '`ping 192.0.2.80` works but `ping www.example.com` fails with “could not find host”. Which layer is the likely problem?',
    options: [
      {
        id: 'a',
        label: 'Layer 1',
      },
      {
        id: 'b',
        label: 'Layer 2',
      },
      {
        id: 'c',
        label: 'Layer 3 routing',
      },
      {
        id: 'd',
        label: 'Name resolution (DNS, application layer)',
      },
    ],
    answer: 'd',
    explanation:
      'Reachability by IP works; turning the name into an address fails. Check DNS settings with nslookup.',
    tags: ['troubleshooting', 'dns'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'lt-changed',
    type: 'single',
    prompt: 'During “identify the problem”, why ask whether anything has changed recently?',
    options: [
      {
        id: 'a',
        label: 'Recent changes are a very common cause of new faults',
      },
      {
        id: 'b',
        label: 'It is required before rebooting',
      },
      {
        id: 'c',
        label: 'Users must approve every change',
      },
      {
        id: 'd',
        label: 'It decides which OSI model to use',
      },
    ],
    answer: 'a',
    explanation: 'A configuration change, update or new device is the first thing to rule in or out.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.1'],
    difficulty: 'foundation',
  },
  {
    id: 'lt-ping-blocked',
    type: 'single',
    prompt:
      'A ping to a server times out, but the server’s web page loads. What is the most likely explanation?',
    options: [
      {
        id: 'a',
        label: 'The server’s cable is unplugged',
      },
      {
        id: 'b',
        label: 'ICMP echo is blocked by a firewall or the host, while TCP 443 is allowed',
      },
      {
        id: 'c',
        label: 'DNS is broken',
      },
      {
        id: 'd',
        label: 'The switch has no MAC table',
      },
    ],
    answer: 'b',
    explanation:
      'Ping is only one kind of traffic. Many hosts and firewalls block ICMP echo, so a failed ping is a clue, not proof.',
    tags: ['troubleshooting', 'icmp'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
];
