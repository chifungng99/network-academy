import { useEffect, useState } from 'react';
import {
  BookOpen,
  Boxes,
  Briefcase,
  ChartNoAxesColumn,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  Library,
  Menu,
  Moon,
  Network,
  PencilRuler,
  Speech,
  Sun,
  Volume2,
  VolumeX,
  Waypoints,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { runScrollRestore } from '@/lib/scroll';
import { usePageAnnouncer } from './usePageAnnouncer';
import { PageFlash } from './PageFlash';
import { cn } from '@/lib/cn';
import { useSettings } from '@/state/settings';
import { Toaster } from '@/components/feedback/Toaster';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/learn', label: 'Learn', icon: BookOpen },
  { to: '/simulations', label: 'Simulations', icon: Waypoints },
  { to: '/practice', label: 'Practice', icon: PencilRuler },
  { to: '/sandbox', label: 'Sandbox', icon: Boxes },
  { to: '/labs', label: 'Labs', icon: FlaskConical },
  { to: '/casebook', label: 'Casebook', icon: Briefcase },
  { to: '/certification', label: 'Certification', icon: GraduationCap },
  { to: '/glossary', label: 'Glossary', icon: Library },
  { to: '/progress', label: 'Progress', icon: ChartNoAxesColumn },
];

export function AppLayout() {
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const sound = useSettings((s) => s.sound);
  const setSound = useSettings((s) => s.setSound);
  const readAloud = useSettings((s) => s.readAloud);
  const setReadAloud = useSettings((s) => s.setReadAloud);
  const sidebarHidden = useSettings((s) => s.sidebarHidden);
  const setSidebarHidden = useSettings((s) => s.setSidebarHidden);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    // The page-change glow lines up with the content area, which grows when the menu is hidden.
    document.documentElement.dataset.sidebar = sidebarHidden ? 'hidden' : 'shown';
  }, [sidebarHidden]);
  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => runScrollRestore(location.pathname + location.search + location.hash), [location]);
  usePageAnnouncer('main');

  return (
    <div className="flex min-h-full">
      <a
        href="#main"
        className="sr-only z-50 rounded bg-accent px-3 py-2 text-accent-contrast focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-border bg-surface transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          menuOpen ? 'translate-x-0' : '-translate-x-full',
          sidebarHidden && 'lg:hidden',
        )}
        aria-label="Main navigation"
      >
        <div className="flex h-14 items-center gap-2 border-b border-border px-3.5">
          <span className="grid size-8 place-items-center rounded-lg bg-accent/15 text-accent">
            <Network size={18} />
          </span>
          <span className="leading-tight">
            <span className="block font-display font-semibold">Network Academy</span>
            <span className="block text-2xs tracking-tight whitespace-nowrap text-faint">
              See how networks really work
            </span>
          </span>
          <button
            type="button"
            className="ml-auto lg:hidden"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
          <button
            type="button"
            className="-mr-1.5 ml-auto hidden rounded-md p-1 text-faint hover:bg-surface-2 hover:text-text lg:block"
            onClick={() => setSidebarHidden(true)}
            aria-label="Hide menu"
            title="Hide menu"
          >
            <ChevronLeft size={18} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-0.5">
            {nav.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  end={n.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm',
                      isActive
                        ? 'bg-accent/12 font-medium text-accent'
                        : 'text-muted hover:bg-surface-2 hover:text-text',
                    )
                  }
                >
                  <n.icon size={16} />
                  {n.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-border p-3">
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-text"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              {theme === 'dark' ? 'Light theme' : 'Dark theme'}
            </button>
            <button
              type="button"
              aria-pressed={sound}
              onClick={() => setSound(!sound)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-text"
            >
              {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
              <span className="flex-1 text-left">Sound effects</span>
              <span className={cn('font-mono text-2xs', sound ? 'text-accent' : 'text-faint')}>
                {sound ? 'on' : 'off'}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={readAloud}
              onClick={() => setReadAloud(!readAloud)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-text"
            >
              <Speech size={16} />
              <span className="flex-1 text-left">Read aloud</span>
              <span className={cn('font-mono text-2xs', readAloud ? 'text-accent' : 'text-faint')}>
                {readAloud ? 'on' : 'off'}
              </span>
            </button>
          </div>
          <p className="px-3 pt-2 text-2xs leading-snug text-faint">
            Not affiliated with Cisco or CompTIA. Progress is stored only in this browser.
          </p>
          <p className="px-3 pt-1 text-2xs leading-snug text-faint">
            Free and open:{' '}
            <a
              href="https://github.com/chifungng99/network-academy#licence"
              className="underline underline-offset-2 hover:text-muted"
            >
              code MIT, content CC BY-SA 4.0
            </a>
            .
          </p>
        </div>
      </aside>
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-hidden
        />
      )}

      {sidebarHidden && (
        <button
          type="button"
          onClick={() => setSidebarHidden(false)}
          aria-label="Show menu"
          title="Show menu"
          className="fixed top-6 left-0 z-40 hidden flex-col items-center gap-2 rounded-r-md border border-l-0 border-border bg-surface px-1 py-3 text-faint shadow-1 hover:border-accent hover:text-text lg:flex"
        >
          <ChevronRight size={16} />
          <Network size={14} className="text-accent" aria-hidden />
          <span className="text-2xs font-semibold tracking-[0.08em] uppercase [writing-mode:vertical-rl]">
            Menu
          </span>
        </button>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-canvas/90 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <Menu size={20} />
          </button>
          <span className="font-semibold">Network Academy</span>
        </header>
        <main
          id="main"
          className={cn('min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8', sidebarHidden && 'lg:pl-16')}
        >
          <Outlet />
          <Toaster />
        </main>
        <PageFlash />
      </div>
      <ScrollRestoration />
    </div>
  );
}
