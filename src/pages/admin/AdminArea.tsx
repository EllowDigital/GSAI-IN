import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AdminAuthProvider } from './AdminAuthProvider';
import { adminPages } from './navigation';
import '@/styles/admin.css';

const AdminLogin = lazy(() => import('./AdminLogin'));
const AdminLayout = lazy(() => import('./AdminLayout'));
const NotFoundAdmin = lazy(() => import('./NotFoundAdmin'));

export default function AdminArea() {
  return (
    <AdminAuthProvider>
      <Suspense
        fallback={
          <div
            role="status"
            className="flex min-h-dvh items-center justify-center gap-3 bg-slate-50 text-sm text-slate-600"
          >
            <Loader2 className="h-5 w-5 animate-spin text-primary" /> Loading
            admin…
          </div>
        }
      >
        <Routes>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="login" element={<AdminLogin />} />
          <Route path="dashboard" element={<AdminLayout />}>
            {adminPages.map(({ segment, Page }) =>
              segment ? (
                <Route key={segment} path={segment} element={<Page />} />
              ) : (
                <Route key="home" index element={<Page />} />
              )
            )}
            <Route path="*" element={<NotFoundAdmin />} />
          </Route>
          <Route path="*" element={<NotFoundAdmin />} />
        </Routes>
      </Suspense>
    </AdminAuthProvider>
  );
}
