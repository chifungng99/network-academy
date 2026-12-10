import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';

/** How long the highlight stays, in ms. The CSS animation (`.page-flash`) runs for the same time. */
export const FLASH_MS = 1200;

/**
 * A soft glow around the edge of the content area whenever the page changes inside the app (not on
 * first load), so the eye knows where the new content is. One fade in and out, not a blink; with
 * reduced motion it's a still outline for the same time. Decorative only: screen readers get the
 * new page's heading instead (usePageAnnouncer).
 */
export function PageFlash() {
  const { pathname } = useLocation();
  const first = useRef(true);
  const [flash, setFlash] = useState(0);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setFlash((n) => n + 1);
    const timer = window.setTimeout(() => setFlash(0), FLASH_MS);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return flash ? <div key={flash} className="page-flash" data-testid="page-flash" aria-hidden /> : null;
}
