import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <p className="font-mono text-sm text-faint">404 · Destination host unreachable</p>
      <h1 className="mt-2 text-2xl font-semibold">That page doesn’t exist</h1>
      <p className="mt-2 text-muted">No route matched this address — not even the default route.</p>
      <Link to="/" className="mt-6 inline-block text-accent underline">
        Back to the dashboard
      </Link>
    </div>
  );
}
