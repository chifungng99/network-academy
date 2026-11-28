import { useState } from 'react';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field, Stat } from './ExplainerFrame';
import {
  assess,
  CHANNELS_24,
  CHANNELS_5,
  PRESETS,
  type Band,
  type Relation,
  type Width,
} from './wifi-channels';

const selectClass = 'rounded-md border border-border bg-surface-2 px-2 py-1.5 text-sm';
const TONE: Record<Relation, string> = {
  clear: 'border-ok/50 bg-ok/10',
  'co-channel': 'border-warn/60 bg-warn/10',
  adjacent: 'border-bad/60 bg-bad/10',
};
const WORD: Record<Relation, string> = {
  clear: 'Clear of its neighbours',
  'co-channel': 'Shares its channel with a neighbour',
  adjacent: 'Overlaps a neighbour’s channel',
};

/** Six APs on a floor: pick channels, see co-channel contention and adjacent-channel interference. */
export function ChannelPlanner() {
  const [band, setBand] = useState<Band>('2.4');
  const [width, setWidth] = useState<Width>(20);
  const [channels, setChannels] = useState<number[]>([6, 6, 6, 6, 6, 6]);
  const options = band === '2.4' ? CHANNELS_24 : CHANNELS_5;
  const result = assess(band, channels, band === '2.4' ? 20 : width);

  const pickBand = (b: Band) => {
    setBand(b);
    setWidth(20);
    setChannels(b === '2.4' ? [6, 6, 6, 6, 6, 6] : [36, 36, 36, 36, 36, 36]);
  };

  return (
    <ExplainerFrame
      title="Channel planner"
      hint="Six access points whose coverage overlaps their neighbours’"
      testId="channel-planner"
    >
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Band">
          <select value={band} onChange={(e) => pickBand(e.target.value as Band)} className={selectClass}>
            <option value="2.4">2.4 GHz</option>
            <option value="5">5 GHz</option>
          </select>
        </Field>
        {band === '5' && (
          <Field label="Channel width">
            <select
              value={width}
              onChange={(e) => setWidth(Number(e.target.value) as Width)}
              className={selectClass}
            >
              <option value={20}>20 MHz</option>
              <option value={40}>40 MHz</option>
              <option value={80}>80 MHz</option>
            </select>
          </Field>
        )}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Presets">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="rounded-md border border-border bg-surface-2 px-2 py-1 text-xs hover:border-border-strong"
              onClick={() => {
                setBand(p.band);
                setWidth(p.width);
                setChannels(p.channels);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2" aria-label="Floor plan">
        {channels.map((ch, i) => (
          <div
            key={i}
            className={cn('rounded-lg border p-2 text-sm', TONE[result.worst[i]!])}
            data-testid={`ap-${i + 1}`}
          >
            <label className="flex items-center justify-between gap-2">
              <span className="font-mono font-semibold">AP{i + 1}</span>
              <select
                aria-label={`AP${i + 1} channel`}
                value={ch}
                onChange={(e) => setChannels(channels.map((c, j) => (j === i ? Number(e.target.value) : c)))}
                className={selectClass}
              >
                {options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-1 text-xs text-muted">{WORD[result.worst[i]!]}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <Stat label="Neighbour pairs" value={result.pairs.length} />
        <Stat label="Co-channel" value={result.coChannel} emphasis={result.coChannel > 0} />
        <Stat label="Overlapping" value={result.adjacent} emphasis={result.adjacent > 0} />
      </div>
      <p role="status" className="mt-3 text-sm text-muted">
        {result.adjacent > 0
          ? 'Overlapping channels are the worst case: each AP’s signal is noise to its neighbour, so frames are corrupted rather than politely queued. In 2.4 GHz, stick to channels that are 5 apart — 1, 6 and 11.'
          : result.coChannel > 0
            ? `Neighbours on the same channel must take turns (co-channel contention): each gets roughly half the airtime.${band === '5' && width > 20 ? ' Wider channels use up the band faster — at 80 MHz there are only two blocks here.' : ''}`
            : 'No neighbour shares or overlaps a channel: every AP has its airtime to itself.'}
      </p>
    </ExplainerFrame>
  );
}
