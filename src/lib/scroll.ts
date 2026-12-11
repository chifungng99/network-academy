/** Scrolls a scrollable box to its bottom without moving the page or any other ancestor. */
export function scrollToEnd(box: HTMLElement | null, smooth = false): void {
  if (!box) return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  box.scrollTo({ top: box.scrollHeight, behavior: smooth && !reduced ? 'smooth' : 'auto' });
}

const RESTORE_KEY = 'network-academy:restore-scroll';

/** Asks the next visit to `path` to scroll to `y`, once the page is tall enough to get there. */
export function requestScrollRestore(path: string, y: number): void {
  try {
    sessionStorage.setItem(RESTORE_KEY, JSON.stringify({ path, y }));
  } catch {
    // Storage blocked: the learner lands at the top instead.
  }
}

/**
 * Carries out a pending restore for `path`. Lessons load their content lazily, so the router's own
 * scroll restoration runs before the page is long enough; this waits (up to 3 s) for the height.
 */
export function runScrollRestore(path: string): () => void {
  let pending: { path: string; y: number } | null = null;
  try {
    pending = JSON.parse(sessionStorage.getItem(RESTORE_KEY) ?? 'null');
  } catch {
    return () => {};
  }
  if (!pending || pending.path !== path) return () => {};
  sessionStorage.removeItem(RESTORE_KEY);
  const { y } = pending;
  const until = performance.now() + 3000;
  let frame = 0;
  const attempt = () => {
    const reachable = document.documentElement.scrollHeight - window.innerHeight >= y;
    if (reachable || performance.now() > until) window.scrollTo({ top: y });
    else frame = requestAnimationFrame(attempt);
  };
  frame = requestAnimationFrame(attempt);
  return () => cancelAnimationFrame(frame);
}
