import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import HomePage from './pages/HomePage';

const AdminPage = lazy(() => import('./pages/AdminPage'));
const VerifyPassPage = lazy(() => import('./pages/VerifyPassPage'));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/verify/:id"
          element={
            <Suspense
              fallback={
                <div className="min-h-screen flex items-center justify-center bg-[#042f8a] text-white">
                  <Loader2 className="h-8 w-8 animate-spin text-amber-300" />
                </div>
              }
            >
              <VerifyPassPage />
            </Suspense>
          }
        />
        <Route
          path="/admin"
          element={
            <Suspense
              fallback={
                <div className="min-h-screen flex items-center justify-center bg-[#0c2340] text-white">
                  <Loader2 className="h-8 w-8 animate-spin text-amber-300" />
                </div>
              }
            >
              <AdminPage />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
