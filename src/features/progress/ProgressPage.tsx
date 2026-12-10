import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, ShieldCheck, Upload } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { computeTopicRows } from '@/lib/topic-status';
import { Button, Panel, StatusPill } from '@/components/ui/primitives';
import { requestProtection, storageProtection, type Protection } from '@/lib/backup';
import { exportProgressFile, useBackup } from '@/state/backup';
import { useProgress } from '@/state/progress';
import { WeakAreas } from './WeakAreas';

const fmt = (t?: number) =>
  t
    ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
    : 'not set';

export function ProgressPage() {
  const topics = useProgress((s) => s.topics);
  const importData = useProgress((s) => s.importData);
  const reset = useProgress((s) => s.reset);
  const rows = useMemo(
    () => computeTopicRows(topics, Date.now()).filter((r) => r.available || topics[r.key]),
    [topics],
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash]);

  const lastExportAt = useBackup((s) => s.lastExportAt);
  const [protection, setProtection] = useState<Protection | null>(null);
  useEffect(() => {
    void storageProtection().then(setProtection);
  }, []);
  const protect = async () => {
    const p = await requestProtection();
    setProtection(p);
    setMessage(
      p === 'persisted'
        ? 'The browser has agreed to keep your progress.'
        : 'The browser didn’t agree this time. Browsers decide for themselves; an export is still the sure backup.',
    );
  };

  const upload = async (f: File) => {
    const r = importData(await f.text());
    setMessage(r.ok ? 'Progress imported.' : r.error);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Progress</h1>
        <p className="mt-1 text-muted">
          Your progress lives only in this browser. Export it to back it up or move it to another device.
        </p>
      </header>

      <div id="backup" className="scroll-mt-20">
        <Panel title="Backup" titleAs="h2" bodyClassName="flex flex-wrap items-center gap-2 p-4">
          <div className="w-full space-y-1 text-sm text-muted">
            <p>
              Last export: {lastExportAt ? fmt(lastExportAt) : 'never'}. Browsers can clear a site’s stored
              data (Safari may after a week or so without a visit), so export now and then, and keep the file
              somewhere safe.
            </p>
            {protection === 'persisted' && (
              <p className="flex items-center gap-1.5 text-ok">
                <ShieldCheck size={15} aria-hidden="true" /> This browser has agreed to keep your progress.
              </p>
            )}
            {protection === 'not-persisted' && (
              <p>
                You can also ask this browser to keep your progress. It decides for itself, and some browsers
                ask you first.
              </p>
            )}
          </div>
          <Button
            onClick={() => {
              exportProgressFile();
              setMessage('Progress exported. Keep the file somewhere safe, such as cloud storage or email.');
            }}
          >
            <Download size={15} /> Export progress
          </Button>
          <Button onClick={() => fileRef.current?.click()}>
            <Upload size={15} /> Import progress
          </Button>
          {protection === 'not-persisted' && (
            <Button onClick={() => void protect()}>
              <ShieldCheck size={15} /> Ask the browser to keep it
            </Button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = '';
            }}
          />
          <Button
            variant="ghost"
            className="ml-auto text-bad"
            onClick={() => {
              if (
                window.confirm(
                  'Delete all progress stored in this browser? This cannot be undone unless you have an export.',
                )
              ) {
                reset();
                setMessage('Progress reset.');
              }
            }}
          >
            <RotateCcw size={15} /> Reset all progress
          </Button>
          {message && (
            <p role="status" className="w-full text-sm text-muted">
              {message}
            </p>
          )}
        </Panel>
      </div>

      <WeakAreas />

      <Panel title="Topics" titleAs="h2" bodyClassName="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-faint">
            <tr className="border-b border-border">
              <th className="px-4 py-2 font-medium">Topic</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Best score</th>
              <th className="px-4 py-2 font-medium">Attempts</th>
              <th className="px-4 py-2 font-medium">Next re-check</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const p = topics[r.key];
              const best = p?.attempts.length ? Math.max(...p.attempts.map((a) => a.score)) : null;
              return (
                <tr key={r.key} className="border-b border-border/60">
                  <td className="px-4 py-2">
                    <Link to={`/learn/${r.moduleId}/${r.topicId}`} className="hover:text-accent">
                      {r.title}
                    </Link>
                    <span className="block text-xs text-faint">
                      Module {String(r.moduleNumber).padStart(2, '0')}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <StatusPill status={r.status} />
                  </td>
                  <td className="px-4 py-2 tabular-nums">
                    {best === null ? 'none yet' : `${Math.round(best * 100)}%`}
                  </td>
                  <td className="px-4 py-2 tabular-nums">{p?.attempts.length ?? 0}</td>
                  <td className="px-4 py-2">{fmt(p?.nextReviewAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
