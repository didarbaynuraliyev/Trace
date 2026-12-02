import { lazy, Suspense, useEffect, useRef } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { setAccountState, startAccount, takeReturn } from './api/account';
import { PrepBar } from './components/PrepBar';
import { Spinner } from './components/ui';
import { RoadmapPage } from './pages/RoadmapPage';

const ProblemPage = lazy(() => import('./pages/ProblemPage'));

function useAccountSession() {
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const here = useRef(pathname + hash);
  useEffect(() => {
    const failed = new URLSearchParams(window.location.search).get('signin') === 'failed';
    void startAccount({ failed }).then((state) => {
      if (state.status === 'checking') return;
      if (failed && state.status === 'signed-out') setAccountState({ status: 'signed-out', failed: true });
      const back = takeReturn();
      if (back) navigate(back, { replace: true });
      else if (failed) navigate(here.current, { replace: true });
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
    <div className="flex h-full flex-col">
      <PrepBar />
      <main className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="font-mono text-sm text-fg-3">404</p>
        <h1 className="text-xl font-semibold">This page doesn't exist</h1>
        <Link to="/" className="text-accent underline underline-offset-4">
          Back to the practice problems
        </Link>
      </main>
    </div>
  );
}
