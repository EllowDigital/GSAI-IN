import type { supabase } from '@/services/supabase/client';
import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLoading from '@/components/admin/AdminLoading';
import { AdminAuthProvider } from './AdminAuthProvider';
import { adminPages, cmsSections } from './navigation';
import '@/styles/admin.css';

const AdminLogin = lazy(() => import('./AdminLogin'));
const AdminLayout = lazy(() => import('./AdminLayout'));
const NotFoundAdmin = lazy(() => import('./NotFoundAdmin'));

export default function AdminArea({
  editorClient,
}: {
  editorClient?: typeof supabase;
}) {
  return (
    <AdminAuthProvider editorClient={editorClient}>
      <Suspense fallback={<AdminLoading />}>
        <Routes>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="login" element={<AdminLogin />} />
          <Route path="dashboard" element={<AdminLayout />}>
            {adminPages
              .filter(
                ({ segment }) => !editorClient || cmsSections.has(segment)
              )
              .map(({ segment, Page }) =>
                segment ? (
                  <Route key={segment} path={segment} element={<Page />} />
                ) : (
                  <Route key="home" index element={<Page />} />
                )
              )}
            <Route path="*" element={<NotFoundAdmin />} />
          </Route>
          <Route
            path="*"
            element={
              editorClient ? (
                <Navigate to="/cms/login" replace />
              ) : (
                <NotFoundAdmin />
              )
            }
          />
        </Routes>
      </Suspense>
    </AdminAuthProvider>
  );
}
