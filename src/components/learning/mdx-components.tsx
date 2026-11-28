import { isValidElement, lazy, Suspense, type ComponentProps, type ReactNode } from 'react';
import { Link } from 'react-router';
import { KnowledgeCheck } from '@/components/assessment/KnowledgeCheck';
import { BandwidthPipe } from '@/components/explainers/BandwidthPipe';
import { CablePicker } from '@/components/explainers/CablePicker';
import { EtherChannelLab } from '@/components/explainers/EtherChannelLab';
import { ChannelPlanner } from '@/components/explainers/ChannelPlanner';
import { WpaHandshake } from '@/components/explainers/WpaHandshake';
import { SpineLeafExplorer } from '@/components/explainers/SpineLeafExplorer';
import { QosLab } from '@/components/explainers/QosLab';
import { VpcPacketWalk } from '@/components/explainers/VpcPacketWalk';
import { CastTypeExplorer } from '@/components/explainers/CastTypeExplorer';
import { DuplexMismatch } from '@/components/explainers/DuplexMismatch';
import { InterfaceCounterReader } from '@/components/explainers/InterfaceCounterReader';
import { Ipv6Anatomy } from '@/components/explainers/Ipv6Anatomy';
import { Ipv6CompressionDrill } from '@/components/explainers/Ipv6CompressionDrill';
import { OctetBits } from '@/components/explainers/OctetBits';
import { PacketVsCircuit } from '@/components/explainers/PacketVsCircuit';
import { SubnetDrill } from '@/components/explainers/SubnetDrill';
import { SubnetExplorer } from '@/components/explainers/SubnetExplorer';
import { SubnetSplitter } from '@/components/explainers/SubnetSplitter';
import { SupernetFinder } from '@/components/explainers/SupernetFinder';
import { VlsmPlanner } from '@/components/explainers/VlsmPlanner';
import { Callout, ConsultantLens, Deeper, ProductionNote, Term } from './LessonBlocks';

// The simulation bundle (engine + diagram) is only loaded when a lesson actually embeds one.
const SimulationWorkspace = lazy(() =>
  import('@/components/simulation/SimulationWorkspace').then((m) => ({ default: m.SimulationWorkspace })),
);

export function Simulation({
  id,
  topic,
  keyMoments,
  view,
}: {
  id: string;
  topic?: string;
  keyMoments?: boolean;
  view?: 'topology' | 'sequence' | 'layers';
}) {
  return (
    <Suspense
      fallback={
        <div className="my-6 grid h-96 place-items-center rounded-xl border border-border text-muted">
          Loading simulation…
        </div>
      }
    >
      <SimulationWorkspace scenarioId={id} topicKey={topic} keyMoments={keyMoments} view={view} />
    </Suspense>
  );
}

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

const slug = (node: ReactNode) =>
  textOf(node)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Components available inside lesson MDX without importing them. */
export const mdxComponents = {
  Callout,
  ConsultantLens,
  Deeper,
  ProductionNote,
  Term,
  Simulation,
  KnowledgeCheck,
  OctetBits,
  SubnetExplorer,
  SubnetSplitter,
  VlsmPlanner,
  SupernetFinder,
  SubnetDrill,
  CastTypeExplorer,
  PacketVsCircuit,
  BandwidthPipe,
  DuplexMismatch,
  CablePicker,
  EtherChannelLab,
  ChannelPlanner,
  WpaHandshake,
  SpineLeafExplorer,
  QosLab,
  VpcPacketWalk,
  InterfaceCounterReader,
  Ipv6Anatomy,
  Ipv6CompressionDrill,
  // Tables and code blocks scroll sideways on small screens, so they must be keyboard-focusable (WCAG 2.1.1).
  table: (props: ComponentProps<'table'>) => <table tabIndex={0} {...props} />,
  pre: (props: ComponentProps<'pre'>) => <pre tabIndex={0} {...props} />,
  // GFM task-list boxes ("- [ ]") are display-only: show a glyph instead of an unlabelled, disabled checkbox.
  input: ({ type, checked, ...props }: ComponentProps<'input'>) =>
    type === 'checkbox' ? (
      <span aria-hidden className="mr-2 inline-block font-mono text-faint">
        {checked ? '☑' : '☐'}
      </span>
    ) : (
      <input type={type} checked={checked} {...props} />
    ),
  // Internal links go through the router, so they respect the deployment base path.
  a: ({ href = '', ...props }: ComponentProps<'a'>) =>
    href.startsWith('/') ? (
      <Link to={href} {...props} />
    ) : (
      <a href={href} target="_blank" rel="noreferrer" {...props} />
    ),
  h2: (props: ComponentProps<'h2'>) => <h2 id={slug(props.children)} className="scroll-mt-20" {...props} />,
  h3: (props: ComponentProps<'h3'>) => <h3 id={slug(props.children)} className="scroll-mt-20" {...props} />,
};
