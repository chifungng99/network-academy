import { Link, useParams } from 'react-router';
import { Simulation } from '@/components/learning/mdx-components';
import { lessonIndex } from '@/content/lessons';
import { scenarios } from '@/scenarios';
import { NotFoundPage } from '../layout/NotFoundPage';

export function SimulationPage() {
  const { scenarioId = '' } = useParams();
  const scenario = scenarios[scenarioId];
  if (!scenario) return <NotFoundPage />;
  const lesson = Object.values(lessonIndex).find((l) => l.simulations.includes(scenarioId));
  return (
    <div className="mx-auto max-w-7xl">
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link to="/simulations" className="hover:text-text">
          Simulations
        </Link>
      </nav>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">{scenario.title}</h1>
      <p className="mt-1 max-w-3xl text-muted">
        {scenario.summary}
        {lesson && (
          <>
            {' '}
            Part of the lesson{' '}
            <Link
              className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
              to={`/learn/${lesson.moduleId}/${lesson.topicId}`}
            >
              {lesson.title}
            </Link>
            .
          </>
        )}
      </p>
      <Simulation id={scenarioId} topic={lesson?.key} />
    </div>
  );
}
