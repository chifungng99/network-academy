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
  {
    id: 'htu-terminal',
    type: 'single',
    prompt:
      'In a simulation, you want to read a router’s routing table exactly as `show ip route` would print it. Where do you look?',
    options: [
      { id: 'a', label: 'Device tables, with the router selected and the view switched to Terminal' },
      { id: 'b', label: 'The packet inspector’s hex dump' },
      { id: 'c', label: 'The Assumptions list' },
      { id: 'd', label: 'The Sequence view' },
    ],
    answer: 'a',
    explanation:
      'The device tables show each device’s live state. Their Terminal view prints the same state as the real commands do, which is how you’ll read it on real equipment and in exam questions.',
    tags: ['course'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-pcap',
    type: 'single',
    prompt: 'You want to open a simulation’s frames in Wireshark. What do you do?',
    options: [
      {
        id: 'a',
        label: 'Use the .pcapng button on the packet list to save the frames so far as a capture file',
      },
      { id: 'b', label: 'Run Wireshark on your own network while the simulation plays' },
      { id: 'c', label: 'Export your progress from the Progress page' },
    ],
    answer: 'a',
    explanation:
      'The simulated frames never touch your real network adapter, so capturing your own network shows nothing from them. The packet list can save them as a pcapng file, one interface per link, which Wireshark and tcpdump open.',
    tags: ['course', 'wireshark'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-weak',
    type: 'single',
    prompt: 'When does the Progress page list a lesson as a weak area?',
    options: [
      {
        id: 'a',
        label: 'When fewer than 70% of your recent answers on it are right, with at least 3 answers',
      },
      { id: 'b', label: 'Whenever you have failed its knowledge check at least once' },
      { id: 'c', label: 'When you haven’t opened it for 60 days' },
      { id: 'd', label: 'When its re-check is overdue' },
    ],
    answer: 'a',
    explanation:
      'Weak areas use your recent answers (the last few check attempts and module assessments), so they improve as you do. One old failure doesn’t make a weak area; an overdue re-check shows as “Needs review” instead.',
    tags: ['course'],
    difficulty: 'foundation',
  },
  {
    id: 'htu-illustrative',
    type: 'single',
    prompt: 'In the packet inspector, some fields are marked “illustrative”. What does that mean?',
    options: [
      {
        id: 'a',
        label: 'The value is realistic but simplified, such as stand-in bytes where real encryption would be',
      },
      { id: 'b', label: 'The field is wrong and should be ignored' },
      { id: 'c', label: 'The field only exists in IPv6' },
    ],
    answer: 'a',
    explanation:
      'The simulator builds real headers byte by byte, but some values (encrypted data, keys, random numbers) are stand-ins of a realistic size. The label tells you which ones, so you know what a real capture would show differently.',
    tags: ['course'],
    difficulty: 'foundation',
  },
];
