import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 00-orientation/how-to-use. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'htu-predict-first',
    type: 'single',
    prompt: 'A simulation pauses with “Predict before you see”. What is the most useful thing to do?',
    options: [
      { id: 'a', label: 'Commit to your best answer, then read the explanation' },
      { id: 'b', label: 'Skip it — predictions don’t affect anything' },
      { id: 'c', label: 'Look the answer up in the packet list first' },
    ],
    answer: 'a',
    explanation:
      'Making a prediction and then checking it is one of the strongest ways to learn. A wrong guess followed by the explanation is worth more than reading the answer.',
    tags: ['course'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-practised',
    type: 'multi',
    prompt: 'What makes a topic “Practised”? Select all that apply.',
    options: [
      { id: 'sim', label: 'Completing the lesson’s simulation' },
      { id: 'check', label: 'Scoring at least 80% on the knowledge check' },
      { id: 'open', label: 'Opening the lesson' },
      { id: 'wait', label: 'Waiting three days' },
    ],
    answer: ['sim', 'check'],
    explanation:
      'Opening a lesson makes it “in progress”. Practised needs the simulation and a pass (80% or more). Waiting matters for Mastered, not Practised.',
    tags: ['course'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-mastered',
    type: 'single',
    prompt: 'You passed a topic’s check today and pass it again tomorrow. What is its status?',
    options: [
      { id: 'a', label: 'Mastered' },
      { id: 'b', label: 'Practised — a re-check only counts once at least 3 days have passed' },
      { id: 'c', label: 'Needs review' },
    ],
    answer: 'b',
    explanation:
      'Re-taking a check early records the score but does not advance the schedule. Mastery needs a pass at least 3 days after the first, so it reflects memory rather than cramming.',
    tags: ['course'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-intervals',
    type: 'order',
    prompt: 'Put the re-check intervals in the order they happen.',
    items: [
      { id: 'd3', label: '3 days' },
      { id: 'd7', label: '7 days' },
      { id: 'd21', label: '21 days' },
      { id: 'd60', label: '60 days' },
    ],
    answer: ['d3', 'd7', 'd21', 'd60'],
    explanation: 'The gaps grow each time you pass: 3, 7, 21 and then 60 days (spaced repetition).',
    tags: ['course'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-key-moments',
    type: 'single',
    prompt: 'With “Key moments only” ticked, what happens to the steps between narrated moments?',
    options: [
      { id: 'a', label: 'They are removed from the simulation' },
      {
        id: 'b',
        label:
          'They still happen and their frames appear in the packet list — they just aren’t animated one by one',
      },
      { id: 'c', label: 'They are replayed at the end' },
    ],
    answer: 'b',
    explanation:
      'The engine always runs the full simulation. Key-moments mode only changes where playback stops, so the device tables and packet list stay complete.',
    tags: ['course'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-device-tables',
    type: 'single',
    prompt: 'Where would you look to see what a switch has learned about which port each MAC address is on?',
    options: [
      { id: 'a', label: 'Device tables → the switch → MAC address table' },
      { id: 'b', label: 'The Assumptions list' },
      { id: 'c', label: 'The glossary' },
      { id: 'd', label: 'The packet list' },
    ],
    answer: 'a',
    explanation:
      'Device tables show each device’s state at the current step: MAC tables, ARP caches, routing tables, NAT translations and more.',
    tags: ['course'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-assumptions',
    type: 'single',
    prompt: 'Why does every simulation have an Assumptions list?',
    options: [
      {
        id: 'a',
        label: 'To say exactly what the model simplifies or leaves out compared with a real network',
      },
      { id: 'b', label: 'To list the exam objectives' },
      { id: 'c', label: 'To show the answers to the checkpoints' },
    ],
    answer: 'a',
    explanation:
      'Every model simplifies. Stating the simplifications keeps you from mistaking the model for the whole truth — the same discipline you need when you write up a network assessment.',
    tags: ['course'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-storage',
    type: 'single',
    prompt: 'Where is your progress stored?',
    options: [
      { id: 'a', label: 'In an online account' },
      { id: 'b', label: 'In this browser’s local storage, on this device — export it to back it up' },
      { id: 'c', label: 'It isn’t stored; it resets each visit' },
    ],
    answer: 'b',
    explanation:
      'There are no accounts or servers. Use Progress → Export progress to keep a backup or move to another browser.',
    tags: ['course'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-what-if',
    type: 'single',
    prompt: 'What does the “What if…” menu do?',
    options: [
      { id: 'a', label: 'Re-runs the same scenario with one thing changed, so you can compare' },
      { id: 'b', label: 'Opens a different lesson' },
      { id: 'c', label: 'Lets you edit the network diagram freely' },
    ],
    answer: 'a',
    explanation:
      'Variants change one condition — a device off, a cache already full, a different protocol — and the engine re-runs everything from scratch.',
    tags: ['course'],
    difficulty: 'foundation',
  },
];
