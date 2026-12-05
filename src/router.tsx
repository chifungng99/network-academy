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
          path: 'practice/mock/:exam',
          lazy: page(
            () => import('./features/practice/MockExamPage'),
            (m) => m.MockExamPage,
          ),
        },
        {
          path: 'practice/assessment/:moduleId',
          lazy: page(
            () => import('./features/practice/AssessmentPage'),
            (m) => m.AssessmentPage,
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
        {
          path: 'labs',
          lazy: page(
            () => import('./features/labs/LabsPage'),
            (m) => m.LabsPage,
          ),
        },
        {
          path: 'labs/:labId',
          lazy: page(
            () => import('./features/labs/LabPage'),
            (m) => m.LabPage,
          ),
        },
        {
          path: 'sandbox',
          lazy: page(
            () => import('./features/sandbox/SandboxPage'),
            (m) => m.SandboxPage,
          ),
        },
        {
          path: 'casebook',
          lazy: page(
            () => import('./features/casebook/CasebookPage'),
            (m) => m.CasebookPage,
          ),
        },
        {
          path: 'casebook/:caseId',
          lazy: page(
            () => import('./features/casebook/CasePage'),
            (m) => m.CasePage,
          ),
        },
        {
          path: 'certification',
          lazy: page(
            () => import('./features/certification/CertificationPage'),
            (m) => m.CertificationPage,
          ),
        },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);
