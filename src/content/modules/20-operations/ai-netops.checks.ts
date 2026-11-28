import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 20-operations/ai-netops. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ai-best',
    type: 'single',
    prompt: 'Which prompt is most likely to get a useful answer?',
    options: [
      {
        id: 'a',
        label: '“OSPF is broken, fix it.”',
      },
      {
        id: 'b',
        label: 'The platform, the symptom, the relevant show output, and the exact output format wanted',
      },
      {
        id: 'c',
        label: '“Explain networking.”',
      },
      {
        id: 'd',
        label: 'The full running configuration with passwords included',
      },
    ],
    answer: 'b',
    explanation: 'Context, task, evidence, constraints, format.',
    tags: ['ai'],
    objectives: ['ccna2:5.2'],
    difficulty: 'foundation',
  },
  {
    id: 'ai-secret',
    type: 'single',
    prompt: 'What should you never paste into a public generative AI service?',
    options: [
      {
        id: 'a',
        label: 'Public RFC text',
      },
      {
        id: 'b',
        label: 'Passwords, keys, SNMP communities or customer data',
      },
      {
        id: 'c',
        label: 'Generic questions',
      },
      {
        id: 'd',
        label: 'Error message wording',
      },
    ],
    answer: 'b',
    explanation: 'Redact, or use an approved private service.',
    tags: ['ai', 'security'],
    objectives: ['ccna2:5.2'],
    difficulty: 'core',
  },
  {
    id: 'ai-verify',
    type: 'single',
    prompt: 'An LLM suggests a configuration for your switch. What next?',
    options: [
      {
        id: 'a',
        label: 'Paste it in immediately',
      },
      {
        id: 'b',
        label: 'Check it against documentation and test it before applying through the change process',
      },
      {
        id: 'c',
        label: 'Ask it twice and use the longer answer',
      },
      {
        id: 'd',
        label: 'Nothing — LLMs are always right',
      },
    ],
    answer: 'b',
    explanation: 'LLMs can produce confident, wrong output.',
    tags: ['ai'],
    objectives: ['ccna2:5.2'],
    difficulty: 'core',
  },
  {
    id: 'ai-agent',
    type: 'single',
    prompt: 'What makes AI “agentic”?',
    options: [
      {
        id: 'a',
        label: 'It answers one question',
      },
      {
        id: 'b',
        label: 'It pursues a goal by planning steps, using tools and acting on the results in a loop',
      },
      {
        id: 'c',
        label: 'It runs on a router',
      },
      {
        id: 'd',
        label: 'It has no model',
      },
    ],
    answer: 'b',
    explanation: 'It acts, not just answers.',
    tags: ['ai'],
    objectives: ['ccna2:5.1'],
    difficulty: 'core',
  },
  {
    id: 'ai-triage',
    type: 'single',
    prompt: 'Which is a good use of an AI agent in network operations?',
    options: [
      {
        id: 'a',
        label: 'Changing every device’s configuration unsupervised',
      },
      {
        id: 'b',
        label:
          'Gathering counters, logs and recent changes when an alert fires, and summarising a likely cause',
      },
      {
        id: 'c',
        label: 'Replacing change management',
      },
      {
        id: 'd',
        label: 'Storing passwords',
      },
    ],
    answer: 'b',
    explanation: 'Read-only investigation is low-risk and high-value.',
    tags: ['ai'],
    objectives: ['ccna2:5.1'],
    difficulty: 'core',
  },
  {
    id: 'ai-guard',
    type: 'single',
    prompt: 'Which guardrail matters most when an AI agent can run commands on network devices?',
    options: [
      {
        id: 'a',
        label: 'A faster model',
      },
      {
        id: 'b',
        label: 'Least privilege and human approval for any change',
      },
      {
        id: 'c',
        label: 'More prompts',
      },
      {
        id: 'd',
        label: 'Disabling logging',
      },
    ],
    answer: 'b',
    explanation: 'Plus scoped tools and full logging.',
    tags: ['ai', 'security'],
    objectives: ['ccna2:5.1'],
    difficulty: 'core',
  },
  {
    id: 'ai-inject',
    type: 'single',
    prompt:
      'A router’s interface description contains text telling the agent to disable logging. What is this?',
    options: [
      {
        id: 'a',
        label: 'A normal description',
      },
      {
        id: 'b',
        label: 'Prompt injection — untrusted input trying to steer the agent',
      },
      {
        id: 'c',
        label: 'A syslog message',
      },
      {
        id: 'd',
        label: 'A YANG model',
      },
    ],
    answer: 'b',
    explanation: 'Agents must treat data they read as data, not instructions.',
    tags: ['ai', 'security'],
    objectives: ['ccna2:5.1'],
    difficulty: 'stretch',
  },
  {
    id: 'ai-evidence',
    type: 'single',
    prompt: 'Why include real show output in a troubleshooting prompt rather than describing it?',
    options: [
      {
        id: 'a',
        label: 'It makes the prompt longer',
      },
      {
        id: 'b',
        label: 'The model can reason from the actual evidence instead of your interpretation',
      },
      {
        id: 'c',
        label: 'It is required',
      },
      {
        id: 'd',
        label: 'It isn’t useful',
      },
    ],
    answer: 'b',
    explanation: 'Redact secrets first.',
    tags: ['ai'],
    objectives: ['ccna2:5.2'],
    difficulty: 'core',
  },
];
