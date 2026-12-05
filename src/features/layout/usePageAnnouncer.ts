import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

const APP = 'Network Academy';

/** "<page heading> · Network Academy", or just the app name when there's no heading. */
export function pageTitle(heading: string | null | undefined): string {
  const h = heading?.replace(/\s+/g, ' ').trim();
  return h ? `${h} · ${APP}` : APP;
}

/**
 * Screen-reader support for moving between pages without a reload:
 *  - the document title follows the page's main heading (WCAG 2.4.2), including headings that load
 *    later or change in place (lessons, tabs), so VoiceOver, tabs and history name each page;
 *  - after an in-app navigation (not the first load), focus moves to that heading, so screen readers
 *    announce the new page instead of staying silent on the link that was clicked. It doesn't scroll:
 *    scroll restoration and #section links keep working.
 */
export function usePageAnnouncer(mainId: string) {
  const { pathname } = useLocation();
  const first = useRef(true);

  // Title: watch the main region for its h1.
  useEffect(() => {
    const main = document.getElementById(mainId);
    if (!main) return;
    const update = () => {
      const t = pageTitle(main.querySelector('h1')?.textContent);
      if (document.title !== t) document.title = t;
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(main, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [mainId]);

  // Focus: on each new page after the first, once its heading exists.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const main = document.getElementById(mainId);
    if (!main) return;
    let done = false;
    const focus = () => {
      const h1 = main.querySelector<HTMLHeadingElement>('h1');
      if (!h1 || done) return Boolean(h1);
      done = true;
      if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
      return true;
    };
    if (focus()) return;
    // Lazily loaded pages render their heading a moment later.
    const observer = new MutationObserver(() => focus() && observer.disconnect());
    observer.observe(main, { childList: true, subtree: true });
    const timer = window.setTimeout(() => observer.disconnect(), 5000);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [pathname, mainId]);
}
