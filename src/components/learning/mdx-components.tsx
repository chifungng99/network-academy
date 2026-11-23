import { isValidElement, lazy, Suspense, type ComponentProps, type ReactNode } from 'react';
import { KnowledgeCheck } from '@/components/assessment/KnowledgeCheck';
import { Callout, ConsultantLens, Deeper, ProductionNote, Term } from './LessonBlocks';

// The simulation bundle (engine + diagram) is only loaded when a lesson actually embeds one.
const SimulationWorkspace = lazy(() =>
  import('@/components/simulation/SimulationWorkspace').then((m) => ({ default: m.SimulationWorkspace })),
);

export function Simulation({ id, topic }: { id: string; topic?: string }) {
  return (
    <Suspense
      fallback={
        <div className="my-6 grid h-96 place-items-center rounded-xl border border-border text-muted">
          Loading simulation…
        </div>
      }
    >
      <SimulationWorkspace scenarioId={id} topicKey={topic} />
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
  h2: (props: ComponentProps<'h2'>) => <h2 id={slug(props.children)} className="scroll-mt-20" {...props} />,
  h3: (props: ComponentProps<'h3'>) => <h3 id={slug(props.children)} className="scroll-mt-20" {...props} />,
};
