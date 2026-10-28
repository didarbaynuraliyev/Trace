import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { Spinner } from './components/ui';
import { RoadmapPage } from './pages/RoadmapPage';

const ProblemPage = lazy(() => import('./pages/ProblemPage'));

export function App() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<RoadmapPage />} />
        <Route path="/p/:slug" element={<ProblemPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

function NotFound() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-3 text-center">
      <p className="font-mono text-sm text-fg-3">404</p>
      <h1 className="text-xl font-semibold">This page doesn't exist</h1>
      <Link to="/" className="text-accent underline underline-offset-4">
        Back to the roadmap
      </Link>
    </main>
  );
}
