import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 13-app-protocols/ssh. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sh-port',
    type: 'single',
    prompt: 'Which port does SSH use?',
    options: [
      {
        id: 'a',
        label: 'TCP 21',
      },
      {
        id: 'b',
        label: 'TCP 22',
      },
      {
        id: 'c',
        label: 'TCP 23',
      },
      {
        id: 'd',
        label: 'UDP 22',
      },
    ],
    answer: 'b',
    explanation: 'Telnet is 23.',
    tags: ['ssh', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'sh-telnet',
    type: 'single',
    prompt: 'What is the main problem with Telnet?',
    options: [
      {
        id: 'a',
        label: 'It is slow',
      },
      {
        id: 'b',
        label: 'Everything, including passwords, is sent in clear text',
      },
      {
        id: 'c',
        label: 'It needs a certificate',
      },
      {
        id: 'd',
        label: 'It only works on Linux',
      },
    ],
    answer: 'b',
    explanation: 'Anyone capturing the traffic reads the credentials.',
    tags: ['ssh', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'foundation',
  },
  {
    id: 'sh-hostkey',
    type: 'single',
    prompt: 'SSH warns that a router’s host key has changed. What should you do?',
    options: [
      {
        id: 'a',
        label: 'Accept it and carry on',
      },
      {
        id: 'b',
        label: 'Find out why before connecting — the device was rebuilt, or someone is in the middle',
      },
      {
        id: 'c',
        label: 'Switch to Telnet',
      },
      {
        id: 'd',
        label: 'Delete known_hosts and ignore it',
      },
    ],
    answer: 'b',
    explanation: 'Verify the new fingerprint out of band.',
    tags: ['ssh', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'sh-rsa',
    type: 'single',
    prompt: 'Which IOS step needs a hostname and domain name configured first?',
    options: [
      {
        id: 'a',
        label: 'line vty 0 4',
      },
      {
        id: 'b',
        label: 'crypto key generate rsa',
      },
      {
        id: 'c',
        label: 'username … secret',
      },
      {
        id: 'd',
        label: 'transport input ssh',
      },
    ],
    answer: 'b',
    explanation: 'The key pair is named after hostname.domain.',
    tags: ['ssh', 'config'],
    objectives: ['ccna2:4.1'],
    difficulty: 'core',
  },
  {
    id: 'sh-transport',
    type: 'single',
    prompt: 'Which line command makes VTY lines accept SSH only?',
    options: [
      {
        id: 'a',
        label: 'login local',
      },
      {
        id: 'b',
        label: 'transport input ssh',
      },
      {
        id: 'c',
        label: 'ip ssh version 2',
      },
      {
        id: 'd',
        label: 'access-class SSH in',
      },
    ],
    answer: 'b',
    explanation: 'login local makes them use the local user database.',
    tags: ['ssh', 'config'],
    objectives: ['ccna2:4.1'],
    difficulty: 'core',
  },
  {
    id: 'sh-login',
    type: 'single',
    prompt: 'What does login local do on a VTY line?',
    options: [
      {
        id: 'a',
        label: 'Allows logins only from the console',
      },
      {
        id: 'b',
        label: 'Authenticates users against the device’s local username database',
      },
      {
        id: 'c',
        label: 'Disables passwords',
      },
      {
        id: 'd',
        label: 'Enables SSH',
      },
    ],
    answer: 'b',
    explanation: 'username … secret entries.',
    tags: ['ssh', 'config'],
    objectives: ['ccna2:4.1'],
    difficulty: 'core',
  },
  {
    id: 'sh-secret',
    type: 'single',
    prompt: 'Why use username … secret instead of username … password?',
    options: [
      {
        id: 'a',
        label: 'secret is shorter',
      },
      {
        id: 'b',
        label: 'secret stores a strong hash; password stores clear text or reversible type 7',
      },
      {
        id: 'c',
        label: 'password only works with Telnet',
      },
      {
        id: 'd',
        label: 'No difference',
      },
    ],
    answer: 'b',
    explanation: 'Type 7 can be decoded in seconds.',
    tags: ['ssh', 'security'],
    objectives: ['ccna2:4.1'],
    difficulty: 'core',
  },
  {
    id: 'sh-tacacs',
    type: 'single',
    prompt: 'Which AAA protocol encrypts the whole message body and can authorise individual commands?',
    options: [
      {
        id: 'a',
        label: 'RADIUS',
      },
      {
        id: 'b',
        label: 'TACACS+',
      },
      {
        id: 'c',
        label: 'LDAP',
      },
      {
        id: 'd',
        label: 'Kerberos',
      },
    ],
    answer: 'b',
    explanation: 'TACACS+ on TCP 49; RADIUS encrypts only the password.',
    tags: ['aaa'],
    objectives: ['ccna2:4.1'],
    difficulty: 'stretch',
  },
];
