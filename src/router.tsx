import { createBrowserRouter } from 'react-router';
import { AppLayout } from './features/layout/AppLayout';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { NotFoundPage } from './features/layout/NotFoundPage';

/** Route-level code splitting: only the shell and dashboard load up front. */
const page =
  <T,>(load: () => Promise<T>, pick: (m: T) => React.ComponentType) =>
  async () => ({ Component: pick(await load()) });

export const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <AppLayout />,
      children: [
        { index: true, element: <DashboardPage /> },
        {
          path: 'learn',
          lazy: page(
            () => import('./features/learn/LearnPage'),
            (m) => m.LearnPage,
          ),
        },
        {
          path: 'learn/:moduleId',
          lazy: page(
            () => import('./features/learn/ModulePage'),
            (m) => m.ModulePage,
          ),
        },
        {
          path: 'learn/:moduleId/:topicId',
          lazy: page(
            () => import('./features/learn/LessonPage'),
            (m) => m.LessonPage,
          ),
        },
        {
          path: 'simulations',
          lazy: page(
            () => import('./features/simulations/SimulationsPage'),
            (m) => m.SimulationsPage,
          ),
        },
        {
          path: 'simulations/:scenarioId',
          lazy: page(
            () => import('./features/simulations/SimulationPage'),
            (m) => m.SimulationPage,
          ),
        },
        {
          path: 'practice',
          lazy: page(
            () => import('./features/practice/PracticePage'),
            (m) => m.PracticePage,
          ),
        },
        {
          path: 'practice/subnetting',
          lazy: page(
            () => import('./features/practice/SubnettingDrillPage'),
            (m) => m.SubnettingDrillPage,
          ),
        },
        {
          path: 'glossary',
          lazy: page(
            () => import('./features/glossary/GlossaryPage'),
            (m) => m.GlossaryPage,
          ),
        },
        {
          path: 'progress',
          lazy: page(
            () => import('./features/progress/ProgressPage'),
            (m) => m.ProgressPage,
          ),
        },
        ...(['sandbox', 'labs', 'casebook', 'certification'] as const).map((section) => ({
          path: section,
          lazy: async () => {
            const { PlannedPage } = await import('./features/planned/PlannedPage');
            return { Component: () => <PlannedPage section={section} /> };
          },
        })),
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);
