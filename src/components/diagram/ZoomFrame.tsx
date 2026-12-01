import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Minus, Plus, Scan } from 'lucide-react';

export const ZOOM_LEVELS = [1, 1.5, 2, 3];
/** Frames narrower than this start zoomed in. */
export const NARROW_PX = 560;
const NARROW_ZOOM = 2;

/**
 * Lets a fixed-aspect diagram be zoomed and panned (by scrolling) — mainly for phones, where an
 * 800-unit-wide diagram is too small to read. While zoomed, `focus` (a point in diagram units)
 * is kept in view, so the device acting in the current step doesn't drift off-screen.
 */
export function ZoomFrame({
  children,
  width,
  height,
  focus,
  reducedMotion,
  label,
}: {
  children: ReactNode;
  width: number;
  height: number;
  focus?: { x: number; y: number } | null;
  reducedMotion?: boolean;
  label: string;
}) {
  const [zoom, setZoom] = useState(1);
  const scroller = useRef<HTMLDivElement>(null);
  const userChose = useRef(false);

  // On a narrow frame (a phone) start zoomed in, so labels are readable; the learner's own choice wins.
  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      if (userChose.current || !entry) return;
      setZoom(entry.contentRect.width < NARROW_PX ? NARROW_ZOOM : 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // With nothing to follow yet, start from the middle of the diagram.
  useEffect(() => {
    const el = scroller.current;
    if (!el || zoom === 1 || focus) return;
    el.scrollTo({
      left: (el.scrollWidth - el.clientWidth) / 2,
      top: (el.scrollHeight - el.clientHeight) / 2,
    });
  }, [zoom, focus]);

  // Follow the focus point when zoomed in.
  useEffect(() => {
    const el = scroller.current;
    if (!el || zoom === 1 || !focus) return;
    const left = (focus.x / width) * el.scrollWidth - el.clientWidth / 2;
    const top = (focus.y / height) * el.scrollHeight - el.clientHeight / 2;
    el.scrollTo({ left, top, behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [focus?.x, focus?.y, zoom, width, height, reducedMotion, focus]);

  const idx = ZOOM_LEVELS.indexOf(zoom);
  const set = (i: number) => {
    userChose.current = true;
    setZoom(ZOOM_LEVELS[Math.max(0, Math.min(ZOOM_LEVELS.length - 1, i))]!);
  };

  return (
    <div className="absolute inset-0">
      <div
        ref={scroller}
        className="h-full w-full overflow-auto"
        tabIndex={zoom > 1 ? 0 : undefined}
        aria-label={zoom > 1 ? `${label} (zoomed ${zoom}×, scroll to pan)` : undefined}
        role={zoom > 1 ? 'region' : undefined}
      >
        <div style={{ width: `${zoom * 100}%`, aspectRatio: `${width} / ${height}` }}>{children}</div>
      </div>
      <div className="absolute right-2 bottom-2 flex overflow-hidden rounded-md border border-border bg-surface/80 opacity-70 shadow-1 backdrop-blur transition-opacity focus-within:opacity-100 hover:opacity-100">
        <button
          type="button"
          className="grid size-8 place-items-center text-muted hover:text-text disabled:opacity-40"
          onClick={() => set(idx - 1)}
          disabled={idx === 0}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          className="grid h-8 min-w-10 place-items-center border-x border-border px-1 font-mono text-2xs text-muted hover:text-text"
          onClick={() => {
            userChose.current = true;
            setZoom(1);
          }}
          aria-label={zoom === 1 ? 'Reset zoom' : `${zoom}× zoom, reset`}
          title="Reset zoom"
        >
          {zoom === 1 ? <Scan size={14} /> : `${zoom}×`}
        </button>
        <button
          type="button"
          className="grid size-8 place-items-center text-muted hover:text-text disabled:opacity-40"
          onClick={() => set(idx + 1)}
          disabled={idx === ZOOM_LEVELS.length - 1}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
}
