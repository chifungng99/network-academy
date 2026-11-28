import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 13-app-protocols/file-transfer. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ft-tftp',
    type: 'single',
    prompt: 'Which file transfer protocol uses UDP 69 and has no authentication?',
    options: [
      {
        id: 'a',
        label: 'FTP',
      },
      {
        id: 'b',
        label: 'TFTP',
      },
      {
        id: 'c',
        label: 'SFTP',
      },
      {
        id: 'd',
        label: 'SCP',
      },
    ],
    answer: 'b',
    explanation: 'Used for PXE and provisioning.',
    tags: ['file-transfer', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'ft-sftp',
    type: 'single',
    prompt: 'What is SFTP?',
    options: [
      {
        id: 'a',
        label: 'FTP over TLS',
      },
      {
        id: 'b',
        label: 'A file transfer subsystem of SSH, on TCP 22',
      },
      {
        id: 'c',
        label: 'Secure TFTP',
      },
      {
        id: 'd',
        label: 'FTP on port 990',
      },
    ],
    answer: 'b',
    explanation: 'FTP over TLS is FTPS.',
    tags: ['file-transfer'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ft-passive',
    type: 'single',
    prompt: 'In passive FTP, who opens the data connection?',
    options: [
      {
        id: 'a',
        label: 'The server, from port 20',
      },
      {
        id: 'b',
        label: 'The client, to a port the server names',
      },
      {
        id: 'c',
        label: 'Neither',
      },
      {
        id: 'd',
        label: 'The firewall',
      },
    ],
    answer: 'b',
    explanation: 'Active mode has the server connect back to the client.',
    tags: ['file-transfer'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ft-ports',
    type: 'single',
    prompt: 'Which ports does classic FTP use?',
    options: [
      {
        id: 'a',
        label: '20 and 21',
      },
      {
        id: 'b',
        label: '22',
      },
      {
        id: 'c',
        label: '69',
      },
      {
        id: 'd',
        label: '989 and 990 only',
      },
    ],
    answer: 'a',
    explanation: '21 control; 20 data in active mode.',
    tags: ['file-transfer', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'ft-ftps',
    type: 'single',
    prompt: 'Why can an encrypted FTPS control channel break FTP through a NAT or firewall?',
    options: [
      {
        id: 'a',
        label: 'TLS is slow',
      },
      {
        id: 'b',
        label: 'The FTP helper can no longer read the port numbers it needs to open data connections',
      },
      {
        id: 'c',
        label: 'FTPS uses UDP',
      },
      {
        id: 'd',
        label: 'It can’t',
      },
    ],
    answer: 'b',
    explanation: 'Configure a fixed passive range on the server instead.',
    tags: ['file-transfer'],
    objectives: ['np009:1.4'],
    difficulty: 'stretch',
  },
  {
    id: 'ft-backup',
    type: 'single',
    prompt: 'Which is the best way to back up an IOS configuration to a server?',
    options: [
      {
        id: 'a',
        label: 'copy running-config tftp:',
      },
      {
        id: 'b',
        label: 'copy running-config scp://user@server/path',
      },
      {
        id: 'c',
        label: 'show running-config on the console',
      },
      {
        id: 'd',
        label: 'copy running-config ftp:',
      },
    ],
    answer: 'b',
    explanation: 'SCP (or SFTP) authenticates and encrypts.',
    tags: ['file-transfer', 'config'],
    objectives: ['ccna2:4.2'],
    difficulty: 'core',
  },
  {
    id: 'ft-scpserver',
    type: 'single',
    prompt: 'Which command lets an administrator copy files to a router with SCP?',
    options: [
      {
        id: 'a',
        label: 'ip scp server enable',
      },
      {
        id: 'b',
        label: 'ip ftp username',
      },
      {
        id: 'c',
        label: 'transport input scp',
      },
      {
        id: 'd',
        label: 'scp enable',
      },
    ],
    answer: 'a',
    explanation: 'It relies on SSH and AAA being configured.',
    tags: ['file-transfer', 'config'],
    objectives: ['ccna2:4.2'],
    difficulty: 'core',
  },
  {
    id: 'ft-verify',
    type: 'single',
    prompt: 'You have copied a new IOS image to flash. What should you check before booting it?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'Its hash, against the vendor’s published value (verify /md5 or /sha512)',
      },
      {
        id: 'c',
        label: 'Its file name',
      },
      {
        id: 'd',
        label: 'The running config',
      },
    ],
    answer: 'b',
    explanation: 'Confirms the image is complete and genuine.',
    tags: ['file-transfer'],
    objectives: ['ccna2:4.2'],
    difficulty: 'core',
  },
];
