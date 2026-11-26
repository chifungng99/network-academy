import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 12-dns-dhcp/dns-records. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'rc-aaaa',
    type: 'single',
    prompt: 'Which record maps a name to an IPv6 address?',
    options: [
      {
        id: 'a',
        label: 'A',
      },
      {
        id: 'b',
        label: 'AAAA',
      },
      {
        id: 'c',
        label: 'PTR',
      },
      {
        id: 'd',
        label: 'CNAME',
      },
    ],
    answer: 'b',
    explanation: 'A = IPv4, AAAA = IPv6.',
    tags: ['dns'],
    objectives: ['ccna2:4.4'],
    difficulty: 'foundation',
  },
  {
    id: 'rc-mx',
    type: 'single',
    prompt: 'Which record tells other mail servers where to deliver mail for a domain?',
    options: [
      {
        id: 'a',
        label: 'MX',
      },
      {
        id: 'b',
        label: 'TXT',
      },
      {
        id: 'c',
        label: 'SRV',
      },
      {
        id: 'd',
        label: 'NS',
      },
    ],
    answer: 'a',
    explanation: 'MX records name mail servers with a preference (lower first).',
    tags: ['dns'],
    objectives: ['ccna2:4.4'],
    difficulty: 'core',
  },
  {
    id: 'rc-ptr',
    type: 'single',
    prompt: 'Which record is used for reverse lookups (IP → name)?',
    options: [
      {
        id: 'a',
        label: 'A',
      },
      {
        id: 'b',
        label: 'PTR',
      },
      {
        id: 'c',
        label: 'CNAME',
      },
      {
        id: 'd',
        label: 'SOA',
      },
    ],
    answer: 'b',
    explanation: 'PTR records live under in-addr.arpa and ip6.arpa.',
    tags: ['dns'],
    objectives: ['ccna2:4.4'],
    difficulty: 'core',
  },
  {
    id: 'rc-cname',
    type: 'single',
    prompt: 'What does a CNAME record do?',
    options: [
      {
        id: 'a',
        label: 'Maps a name to an address',
      },
      {
        id: 'b',
        label: 'Makes one name an alias of another',
      },
      {
        id: 'c',
        label: 'Names the zone’s servers',
      },
      {
        id: 'd',
        label: 'Holds text',
      },
    ],
    answer: 'b',
    explanation: 'The resolver then looks up the canonical name.',
    tags: ['dns'],
    objectives: ['ccna2:4.4'],
    difficulty: 'core',
  },
  {
    id: 'rc-srv',
    type: 'single',
    prompt: 'Active Directory clients find domain controllers using which record type?',
    options: [
      {
        id: 'a',
        label: 'SRV',
      },
      {
        id: 'b',
        label: 'MX',
      },
      {
        id: 'c',
        label: 'PTR',
      },
      {
        id: 'd',
        label: 'TXT',
      },
    ],
    answer: 'a',
    explanation: 'e.g. _ldap._tcp.dc._msdcs.<domain>.',
    tags: ['dns'],
    objectives: ['ccna2:4.4'],
    difficulty: 'stretch',
  },
  {
    id: 'rc-txt',
    type: 'single',
    prompt: 'SPF, DKIM and DMARC are published as which record type?',
    options: [
      {
        id: 'a',
        label: 'TXT',
      },
      {
        id: 'b',
        label: 'MX',
      },
      {
        id: 'c',
        label: 'SOA',
      },
      {
        id: 'd',
        label: 'NS',
      },
    ],
    answer: 'a',
    explanation: 'TXT records hold free-form text used by many protocols.',
    tags: ['dns', 'security'],
    objectives: ['ccna2:4.4'],
    difficulty: 'core',
  },
  {
    id: 'rc-apex',
    type: 'single',
    prompt: 'Why can’t example.com (the zone apex) be a CNAME?',
    options: [
      {
        id: 'a',
        label: 'It can',
      },
      {
        id: 'b',
        label:
          'A CNAME can’t coexist with other records for the same name, and the apex must have SOA and NS records',
      },
      {
        id: 'c',
        label: 'CNAMEs are only for IPv6',
      },
      {
        id: 'd',
        label: 'Registrars forbid it',
      },
    ],
    answer: 'b',
    explanation: 'Providers offer alias/flattening records instead.',
    tags: ['dns'],
    objectives: ['ccna2:4.4'],
    difficulty: 'stretch',
  },
  {
    id: 'rc-ns',
    type: 'single',
    prompt: 'Which record lists a zone’s authoritative servers?',
    options: [
      {
        id: 'a',
        label: 'NS',
      },
      {
        id: 'b',
        label: 'SOA',
      },
      {
        id: 'c',
        label: 'MX',
      },
      {
        id: 'd',
        label: 'PTR',
      },
    ],
    answer: 'a',
    explanation: 'NS records are also how parents delegate to children.',
    tags: ['dns'],
    objectives: ['ccna2:4.4'],
    difficulty: 'core',
  },
];
