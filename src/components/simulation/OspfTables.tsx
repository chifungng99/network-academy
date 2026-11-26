import type { ReactNode } from 'react';
import type { DeviceSpec, OspfState, StateChange } from '@/engine';
import { cn } from '@/lib/cn';

type SectionComp = (p: { title: string; hint?: string; children: ReactNode }) => ReactNode;

const role = (o: OspfState, iface: string, ip: string) => {
  const f = o.ifaces[iface];
  if (!f || f.network !== 'broadcast') return '-';
  return ip === f.dr ? 'DR' : ip === f.bdr ? 'BDR' : 'DROTHER';
};

/** IOS-style OSPF views: neighbours, interfaces, link-state database. */
export function OspfTables({
  device,
  ospf: o,
  changes,
  Section,
}: {
  device: DeviceSpec;
  ospf: OspfState;
  changes: StateChange[];
  Section: SectionComp;
}) {
  const changed = changes.some((c) => c.table === 'ospf');
  return (
    <>
      <Section title="OSPF neighbours" hint={`${device.label}# show ip ospf neighbor`}>
        {o.neighbors.length === 0 ? (
          <p className="text-faint">No neighbours yet.</p>
        ) : (
          <table className={cn('w-full font-mono', changed && 'bg-changed')}>
            <thead className="text-left text-faint">
              <tr>
                <th className="py-0.5 pr-3 font-normal">Neighbor ID</th>
                <th className="py-0.5 pr-3 font-normal">Pri</th>
                <th className="py-0.5 pr-3 font-normal">State</th>
                <th className="py-0.5 pr-3 font-normal">Address</th>
                <th className="py-0.5 font-normal">Interface</th>
              </tr>
            </thead>
            <tbody>
              {o.neighbors.map((n) => (
                <tr key={`${n.routerId}-${n.iface}`}>
                  <td className="py-0.5 pr-3">{n.routerId}</td>
                  <td className="py-0.5 pr-3">{n.priority}</td>
                  <td className="py-0.5 pr-3">
                    {n.state.replace('-', '').toUpperCase()}/{role(o, n.iface, n.ip)}
                  </td>
                  <td className="py-0.5 pr-3">{n.ip}</td>
                  <td className="py-0.5">{n.iface}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
      <Section title="OSPF interfaces" hint={`${device.label}# show ip ospf interface brief`}>
        <table className="w-full font-mono">
          <thead className="text-left text-faint">
            <tr>
              <th className="py-0.5 pr-3 font-normal">Interface</th>
              <th className="py-0.5 pr-3 font-normal">Cost</th>
              <th className="py-0.5 pr-3 font-normal">State</th>
              <th className="py-0.5 font-normal">Nbrs F/C</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(o.ifaces).map(([id, f]) => {
              const nbrs = o.neighbors.filter((n) => n.iface === id);
              return (
                <tr key={id}>
                  <td className="py-0.5 pr-3">{id}</td>
                  <td className="py-0.5 pr-3">{f.cost}</td>
                  <td className="py-0.5 pr-3">
                    {f.state === 'Waiting' ? 'WAIT' : f.state === 'Loopback' ? 'LOOP' : f.state.toUpperCase()}
                  </td>
                  <td className="py-0.5">
                    {nbrs.filter((n) => n.state === 'Full').length}/{nbrs.length}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-1 text-faint">
          Router ID {o.routerId} · area 0 · SPF has run {o.spfRuns} time{o.spfRuns === 1 ? '' : 's'}
        </p>
      </Section>
      <Section title="Link-state database" hint={`${device.label}# show ip ospf database`}>
        <table className="w-full font-mono">
          <thead className="text-left text-faint">
            <tr>
              <th className="py-0.5 pr-3 font-normal">Type</th>
              <th className="py-0.5 pr-3 font-normal">Link ID</th>
              <th className="py-0.5 pr-3 font-normal">ADV Router</th>
              <th className="py-0.5 pr-3 font-normal">Seq#</th>
              <th className="py-0.5 font-normal">Links / attached</th>
            </tr>
          </thead>
          <tbody>
            {[...o.lsdb]
              .sort((a, b) => a.type - b.type || a.lsId.localeCompare(b.lsId, undefined, { numeric: true }))
              .map((l) => (
                <tr key={`${l.type}-${l.lsId}`}>
                  <td className="py-0.5 pr-3">{l.type === 1 ? 'Router' : 'Net'}</td>
                  <td className="py-0.5 pr-3">{l.lsId}</td>
                  <td className="py-0.5 pr-3">{l.advRouter}</td>
                  <td className="py-0.5 pr-3">0x{l.seq.toString(16)}</td>
                  <td className="py-0.5">{l.type === 1 ? l.links.length : l.attached.length}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </Section>
    </>
  );
}
