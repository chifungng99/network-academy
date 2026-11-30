import {
  Award,
  Building2,
  Clock,
  EthernetPort,
  Layers,
  MonitorPlay,
  Route,
  Server,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import type { ModuleDef } from '@/content/curriculum';
import { cn } from '@/lib/cn';
import { formatMinutes, type ModuleSummary } from '@/lib/module-summary';
import { ProgressRing } from './ProgressRing';

/** One icon per part of the course, from the network's own world. */
export const partIcon: Record<string, LucideIcon> = {
  foundations: Layers,
  local: EthernetPort,
  routing: Route,
  services: Server,
  security: ShieldCheck,
  enterprise: Building2,
  mastery: Award,
};

export const moduleNumber = (n: number) => String(n).padStart(2, '0');

/** A scannable module card: what it is, how long it takes, what's inside, and how far you are. */
export function ModuleCard({ mod, summary }: { mod: ModuleDef; summary: ModuleSummary }) {
  const Icon = partIcon[mod.part] ?? Layers;
  const complete = summary.published > 0 && summary.done === summary.lessons;
  return (
    <Link
      to={`/learn/${mod.id}`}
      className="group flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-1 transition-[border-color,box-shadow,transform] hover:-translate-y-px hover:border-border-strong hover:shadow-2"
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-md border',
            complete ? 'border-ok/40 bg-ok/10 text-ok' : 'border-border bg-surface-2 text-muted',
          )}
          aria-hidden="true"
        >
          <Icon size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-mono text-2xs tracking-[0.12em] text-faint uppercase">
            Module {moduleNumber(mod.number)}
          </span>
          <span className="mt-0.5 block font-display leading-snug font-semibold group-hover:text-accent">
            {mod.title}
          </span>
        </span>
        <ProgressRing
          done={summary.done}
          started={summary.started}
          total={summary.lessons}
          size={40}
          label={`${summary.done} of ${summary.lessons} lessons done`}
        >
          <span className="font-mono text-2xs text-muted">
            {summary.done}/{summary.lessons}
          </span>
        </ProgressRing>
      </div>
      <p className="line-clamp-2 text-sm text-muted">{mod.summary}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-faint">
        {summary.published > 0 ? (
          <>
            <span className="inline-flex items-center gap-1">
              <Clock size={13} aria-hidden="true" /> {formatMinutes(summary.minutes)}
            </span>
            <span>{summary.lessons} lessons</span>
            {summary.simulations > 0 && (
              <span className="inline-flex items-center gap-1">
                <MonitorPlay size={13} aria-hidden="true" />
                {summary.simulations} {summary.simulations === 1 ? 'simulation' : 'simulations'}
              </span>
            )}
            {summary.assessment && <span>Assessment</span>}
          </>
        ) : (
          <span>coming soon</span>
        )}
      </div>
    </Link>
  );
}
