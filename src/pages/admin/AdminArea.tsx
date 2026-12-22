import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLoading from '@/components/admin/AdminLoading';
import { AdminAuthProvider } from './AdminAuthProvider';
import { adminPages } from './navigation';
import '@/styles/admin.css';

const AdminLogin = lazy(() => import('./AdminLogin'));
const AdminLayout = lazy(() => import('./AdminLayout'));
const NotFoundAdmin = lazy(() => import('./NotFoundAdmin'));

export default function AdminArea() {
  return (
    <AdminAuthProvider>
      <Suspense fallback={<AdminLoading />}>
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
