import { Link } from 'react-router';
import { SubnetDrill } from '@/components/explainers/SubnetDrill';

export function SubnettingDrillPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link to="/practice" className="hover:text-text">
          Practice
        </Link>
      </nav>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Subnetting drill</h1>
      <p className="mt-1 text-muted">
        Unlimited generated questions, each with a worked solution using the block-size method. Aim for speed{' '}
        <em>and</em> accuracy: on exam day you want any /24–/30 answer in under 30 seconds. New to subnetting?
        Start with{' '}
        <Link
          className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
          to="/learn/03-ipv4/subnetting"
        >
          Subnetting step by step
        </Link>
        .
      </p>
      <SubnetDrill />
      <p className="text-xs text-faint">
        Drill results are for practice only and are not saved or counted towards mastery.
      </p>
    </div>
  );
}
