import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { computeTopicRows } from '@/lib/topic-status';
import { Button, Panel, StatusPill } from '@/components/ui/primitives';
import { useProgress } from '@/state/progress';
import { WeakAreas } from './WeakAreas';

const fmt = (t?: number) =>
  t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export function ProgressPage() {
  const topics = useProgress((s) => s.topics);
  const exportData = useProgress((s) => s.exportData);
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

  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `network-academy-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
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

      <WeakAreas />

      <Panel title="Topics" bodyClassName="overflow-x-auto">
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
                    {best === null ? '—' : `${Math.round(best * 100)}%`}
                  </td>
                  <td className="px-4 py-2 tabular-nums">{p?.attempts.length ?? 0}</td>
                  <td className="px-4 py-2">{fmt(p?.nextReviewAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>

      <Panel title="Backup" bodyClassName="flex flex-wrap items-center gap-2 p-4">
        <Button onClick={download}>
          <Download size={15} /> Export progress
        </Button>
        <Button onClick={() => fileRef.current?.click()}>
          <Upload size={15} /> Import progress
        </Button>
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
  );
}
