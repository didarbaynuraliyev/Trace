import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { setAccountState, startAccount, takeReturn } from './api/account';
import { Spinner } from './components/ui';
import { RoadmapPage } from './pages/RoadmapPage';

const ProblemPage = lazy(() => import('./pages/ProblemPage'));

function useAccountSession() {
  const navigate = useNavigate();
  useEffect(() => {
    const failed = new URLSearchParams(window.location.search).get('signin') === 'failed';
    void startAccount().then((state) => {
      if (failed && state.status === 'signed-out') setAccountState({ status: 'signed-out', failed: true });
      const back = takeReturn();
      if (back) navigate(back, { replace: true });
      else if (failed) navigate(window.location.pathname, { replace: true });
    });
  }, [navigate]);
}

export function App() {
  useAccountSession();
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
