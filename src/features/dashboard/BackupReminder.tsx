import { Download, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/primitives';
import { backupReminder } from '@/lib/backup';
import { exportProgressFile, useBackup } from '@/state/backup';
import { useProgress } from '@/state/progress';

const fmt = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** A nudge to export progress once there's some worth keeping and no recent backup. */
export function BackupReminder() {
  const activeDays = useProgress((s) => s.activeDays);
  const lastExportAt = useBackup((s) => s.lastExportAt);
  const snoozedUntil = useBackup((s) => s.snoozedUntil);
  const snooze = useBackup((s) => s.snooze);
  const reminder = backupReminder({
    activeDays: activeDays?.length ?? 0,
    lastExportAt,
    snoozedUntil,
    now: Date.now(),
  });
  if (!reminder) return null;
  return (
    <section
      aria-labelledby="backup-heading"
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-accent/40 bg-accent/5 p-4"
    >
      <ShieldAlert size={20} className="shrink-0 text-accent" aria-hidden="true" />
      <div className="min-w-0 flex-1 basis-64">
        <h2 id="backup-heading" className="font-semibold">
          Back up your progress
        </h2>
        <p className="text-sm text-muted">
          {reminder === 'never-exported'
            ? 'It’s stored only in this browser, and you haven’t exported it yet.'
            : `It’s stored only in this browser, and your last export was on ${fmt(lastExportAt!)}.`}{' '}
          Browsers can clear a site’s data, Safari especially after a week or so without a visit.{' '}
          <Link
            to="/progress#backup"
            className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
          >
            More about keeping it safe
          </Link>
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="primary" onClick={() => exportProgressFile()}>
          <Download size={15} /> Export progress
        </Button>
        <Button variant="ghost" onClick={() => snooze()}>
          Not now
        </Button>
      </div>
    </section>
  );
}
