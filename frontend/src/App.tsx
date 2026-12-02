import { lazy, Suspense, useEffect, useRef } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { setAccountState, startAccount, takeReturn } from './api/account';
import { PrepBar } from './components/PrepBar';
import { buttonClass } from './components/ui';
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
        <div className="flex h-full flex-col">
          <PrepBar />
          <p role="status" className="px-6 py-9 text-sm text-fg-3 max-md:px-4">
            Loading the problem…
          </p>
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
      <main className="mx-auto grid w-full max-w-[37rem] content-start justify-items-start gap-4 px-6 py-14">
        <h1 className="text-xxl font-semibold tracking-[-0.02em]">There is no page at this address</h1>
        <p>The problem may have been renamed or moved.</p>
        <Link to="/" className={buttonClass()}>
          Back to Practice
        </Link>
      </main>
    </div>
  );
}
