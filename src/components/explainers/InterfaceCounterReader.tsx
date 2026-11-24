import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Tabs } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { ExplainerFrame } from './ExplainerFrame';

type Cause = 'healthy' | 'cable' | 'duplex-half' | 'duplex-full' | 'congestion' | 'mtu';

const CAUSES: { id: Cause; label: string }[] = [
  { id: 'healthy', label: 'Nothing wrong — a healthy interface' },
  { id: 'cable', label: 'Physical damage or interference (bad cable, connector, SFP)' },
  { id: 'duplex-half', label: 'Duplex mismatch — this is the half-duplex side' },
  { id: 'duplex-full', label: 'Duplex mismatch — this is the full-duplex side' },
  { id: 'congestion', label: 'Congestion: more traffic than the link can send' },
  { id: 'mtu', label: 'MTU mismatch: the neighbour sends jumbo frames' },
];

interface Case {
  id: string;
  title: string;
  context: string;
  answer: Cause;
  output: string;
  why: string;
}

/** Illustrative Cisco IOS-style output; interface names and addresses are fictional. */
const CASES: Case[] = [
  {
    id: 'a',
    title: 'Case A',
    context:
      'Users on a floor switch say file copies to a server are painfully slow. The switch port to the server:',
    answer: 'duplex-half',
    output: `GigabitEthernet1/0/5 is up, line protocol is up (connected)
  Hardware is Gigabit Ethernet, address is 001e.7a51.0005
  Half-duplex, 100Mb/s, media type is 10/100/1000BaseTX
  5 minute input rate 1532000 bits/sec, 410 packets/sec
  5 minute output rate 2210000 bits/sec, 530 packets/sec
     8812450 packets input, 1922110346 bytes, 0 no buffer
     0 runts, 0 giants, 0 throttles
     12 input errors, 12 CRC, 0 frame, 0 overrun, 0 ignored
     9310228 packets output, 2730118842 bytes, 0 underruns
     0 output errors, 48211 collisions, 2 interface resets
     0 babbles, 3920 late collision, 0 deferred`,
    why: 'Half duplex at 100 Mb/s on a modern link is already suspicious. Thousands of collisions — and especially late collisions — mean the other end is transmitting while this side is: it is running full duplex. This is the half-duplex side of a mismatch. Fix: set both ends to auto (or both to the same forced values).',
  },
  {
    id: 'b',
    title: 'Case B',
    context:
      'A different link: someone forced this switch port to 100 Mb/s full duplex last week to “fix” a printer.',
    answer: 'duplex-full',
    output: `GigabitEthernet1/0/7 is up, line protocol is up (connected)
  Full-duplex, 100Mb/s, media type is 10/100/1000BaseTX
     6120934 packets input, 1488021553 bytes, 0 no buffer
     5102 runts, 0 giants, 0 throttles
     7944 input errors, 7944 CRC, 1980 frame, 0 overrun, 0 ignored
     6403312 packets output, 1720094321 bytes, 0 underruns
     0 output errors, 0 collisions, 1 interface resets
     0 babbles, 0 late collision, 0 deferred`,
    why: 'Full duplex, forced to 100 Mb/s, with many runts and CRC errors but no collisions: the neighbour keeps aborting frames part-way through. That is what a half-duplex neighbour does when it thinks it has collided — this is the full-duplex side of a mismatch.',
  },
  {
    id: 'c',
    title: 'Case C',
    context: 'An uplink between two wiring closets, after building work in the corridor:',
    answer: 'cable',
    output: `TenGigabitEthernet1/1/1 is up, line protocol is up (connected)
  Full-duplex, 10Gb/s, link type is auto, media type is SFP-10GBase-LR
     902231877 packets input, 811290455009 bytes, 0 no buffer
     0 runts, 0 giants, 0 throttles
     18733 input errors, 18733 CRC, 0 frame, 0 overrun, 0 ignored
     887102233 packets output, 760220019441 bytes, 0 underruns
     0 output errors, 0 collisions, 0 interface resets
     0 babbles, 0 late collision, 0 deferred`,
    why: 'Full duplex at 10 Gb/s, no collisions, no runts — just steadily climbing CRC errors. The frames are being damaged in transit: a bent or dirty fibre, a damaged patch lead, or a failing transceiver. Check the optical levels with show interfaces transceiver, clean the connectors, swap the patch lead.',
  },
  {
    id: 'd',
    title: 'Case D',
    context: 'A busy server port during the nightly backup window:',
    answer: 'congestion',
    output: `GigabitEthernet1/0/12 is up, line protocol is up (connected)
  Full-duplex, 1000Mb/s, media type is 10/100/1000BaseTX
  Input queue: 0/2000/0/0 (size/max/drops/flushes); Total output drops: 284551
  5 minute output rate 991204000 bits/sec, 82740 packets/sec
     0 runts, 0 giants, 0 throttles
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     0 output errors, 0 collisions, 0 interface resets`,
    why: 'No errors at all, but output drops climbing and the output rate pinned near 1 Gb/s: more traffic wants to leave this port than it can send, so the queue overflows. Not a fault — a capacity problem. Options: a faster link, an EtherChannel, QoS, or spreading the backup out.',
  },
  {
    id: 'e',
    title: 'Case E',
    context: 'A storage server was just reconfigured; the switch port facing it:',
    answer: 'mtu',
    output: `GigabitEthernet1/0/20 is up, line protocol is up (connected)
  MTU 1500 bytes, BW 1000000 Kbit/sec
  Full-duplex, 1000Mb/s, media type is 10/100/1000BaseTX
     0 runts, 93120 giants, 0 throttles
     93120 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     0 output errors, 0 collisions, 0 interface resets`,
    why: 'Giants are frames larger than the port accepts, with valid CRCs. The server is sending jumbo frames (e.g. MTU 9000) into a port with a 1500-byte MTU. Either enable jumbo frames on the switch path end to end, or set the server back to 1500.',
  },
  {
    id: 'f',
    title: 'Case F',
    context: 'A user port, checked during a routine review:',
    answer: 'healthy',
    output: `GigabitEthernet1/0/14 is up, line protocol is up (connected)
  Full-duplex, 1000Mb/s, media type is 10/100/1000BaseTX
     3301229 packets input, 2240118553 bytes, 0 no buffer
     0 runts, 0 giants, 0 throttles
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     4100345 packets output, 3988201144 bytes, 0 underruns
     0 output errors, 0 collisions, 1 interface resets
     0 babbles, 0 late collision, 0 deferred`,
    why: 'Full duplex at 1 Gb/s with all error counters at zero. One interface reset is normal (the cable was unplugged once, or the PC rebooted). Remember counters accumulate since the last clear — compare two readings a few minutes apart before deciding anything is growing.',
  },
];

/** Read real-looking interface counters and diagnose the problem. */
export function InterfaceCounterReader() {
  const [caseId, setCaseId] = useState(CASES[0]!.id);
  const [answers, setAnswers] = useState<Record<string, Cause>>({});
  const c = CASES.find((x) => x.id === caseId)!;
  const chosen = answers[c.id];
  const score = CASES.filter((x) => answers[x.id] === x.answer).length;

  return (
    <ExplainerFrame
      title="Interface counter reader"
      hint={`${score}/${CASES.length} diagnosed correctly`}
      testId="counter-reader"
    >
      <Tabs
        label="Case"
        value={caseId}
        onChange={setCaseId}
        items={CASES.map((x) => ({ id: x.id, label: x.title }))}
      />
      <p className="mt-3 text-sm text-muted">{c.context}</p>
      <pre
        className="mt-2 overflow-x-auto rounded-md border border-border bg-canvas p-3 font-mono text-[11px] leading-relaxed text-text"
        tabIndex={0}
        aria-label={`show interfaces output for ${c.title}`}
      >
        {c.output}
      </pre>
      <fieldset className="mt-3">
        <legend className="mb-1.5 text-sm font-medium text-text">What is going on?</legend>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {CAUSES.map((o) => {
            const picked = chosen === o.id;
            const right = chosen && o.id === c.answer;
            return (
              <button
                key={o.id}
                type="button"
                disabled={Boolean(chosen)}
                onClick={() => setAnswers((a) => ({ ...a, [c.id]: o.id }))}
                className={cn(
                  'flex items-start gap-2 rounded-md border px-3 py-2 text-left text-sm',
                  !chosen && 'border-border hover:border-border-strong',
                  right && 'border-ok/60 bg-ok/8',
                  picked && !right && 'border-bad/60 bg-bad/8',
                  chosen && !picked && !right && 'border-border opacity-60',
                )}
              >
                {right && <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ok" aria-hidden />}
                {picked && !right && <XCircle size={16} className="mt-0.5 shrink-0 text-bad" aria-hidden />}
                {o.label}
              </button>
            );
          })}
        </div>
      </fieldset>
      {chosen && (
        <p className="mt-3 text-sm text-muted" role="status">
          <strong className={chosen === c.answer ? 'text-ok' : 'text-bad'}>
            {chosen === c.answer ? 'Correct. ' : 'Not quite. '}
          </strong>
          {c.why}
        </p>
      )}
    </ExplainerFrame>
  );
}
