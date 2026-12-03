const sections = {
  certification: {
    title: 'Certification pathways',
    phase: 'Phase 6',
    body: 'Objective-by-objective trackers for Cisco CCNA 200-301 v2.0 and CompTIA Network+, pathway-specific extensions, timed mock exams and readiness scoring. Blueprints will be re-verified against the official Cisco and CompTIA documents before this is built.',
  },
};

export function PlannedPage({ section }: { section: keyof typeof sections }) {
  const s = sections[section];
  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-2xs font-semibold tracking-[0.08em] text-faint uppercase">Planned · {s.phase}</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">{s.title}</h1>
      <p className="mt-3 leading-relaxed text-muted">{s.body}</p>
      <p className="mt-6 text-sm text-faint">
        Not built yet. See docs/PROJECT_SPECIFICATION.md §14 for the roadmap.
      </p>
    </div>
  );
}
