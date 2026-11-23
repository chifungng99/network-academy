const sections = {
  sandbox: {
    title: 'Sandbox',
    phase: 'Phase 3',
    body: 'Build your own network: place hosts, switches and routers, cable them to ports, configure VLANs and addresses through forms, send traffic and inspect every device with simulated show commands. It runs on the same engine as the guided simulations.',
  },
  labs: {
    title: 'Practical labs',
    phase: 'Phases 3–5',
    body: 'Step-by-step labs with real tools — Cisco Packet Tracer, Wireshark, your own terminal and Docker-based Linux/FRRouting networks — from “know your own machine” to building and troubleshooting a segmented enterprise network. Every lab has objectives, a topology, expected results, hints and full solutions.',
  },
  casebook: {
    title: 'Consulting casebook',
    phase: 'Phase 5',
    body: 'Fictional client artefacts — network diagrams, firewall rulebases, switch configs and cloud exports — to review as a security consultant would, then compare your findings with model findings. Includes flat networks, firewall rule reviews, exposed management planes, cloud misconfigurations and PCI segmentation testing.',
  },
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
      <p className="text-[0.72rem] font-semibold tracking-[0.08em] text-faint uppercase">
        Planned · {s.phase}
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">{s.title}</h1>
      <p className="mt-3 leading-relaxed text-muted">{s.body}</p>
      <p className="mt-6 text-sm text-faint">
        Not built yet. See docs/PROJECT_SPECIFICATION.md §14 for the roadmap.
      </p>
    </div>
  );
}
