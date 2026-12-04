import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router';
import { lessonIndex } from '@/content/lessons';
import { blueprints } from '@/content/objectives';
import type { TopicRow } from '@/lib/topic-status';
import { trackBlueprint, trackerSummary } from '@/lib/tracker';
import { useSettings } from '@/state/settings';

const lessonObjectives = Object.fromEntries(Object.entries(lessonIndex).map(([k, l]) => [k, l.objectives]));

/** The learner's exam at a glance: objectives practised, from lesson progress (accuracy is on the Certification page). */
export function ExamCard({ rows }: { rows: TopicRow[] }) {
  const exam = useSettings((s) => s.exam);
  const blueprint = blueprints.find((b) => b.id === exam)!;
  const status = new Map(rows.map((r) => [r.key, r.status]));
  const sum = trackerSummary(
    trackBlueprint(blueprint, {
      lessonObjectives,
      status: (k) => status.get(k) ?? 'not-started',
      accuracy: new Map(),
      labObjectives: {},
    }),
  );
  return (
    <Link
      to="/certification"
      className="flex items-center gap-4 rounded-lg border border-border bg-surface p-5 shadow-1 hover:border-border-strong hover:shadow-2 sm:col-span-2 lg:col-span-1"
    >
      <span
        className="grid size-12 shrink-0 place-items-center rounded-full border border-l7/50 bg-l7/10 text-l7"
        aria-hidden="true"
      >
        <GraduationCap size={22} />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-xl font-semibold tabular-nums">
          {sum.onTrack}
          <span className="text-base text-faint">/{sum.total}</span>
        </span>
        <span className="block text-xs text-muted">{blueprint.name} objectives practised</span>
        <span className="mt-1 block text-xs text-link">Open the tracker</span>
      </span>
    </Link>
  );
}
