import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

const DEFAULT_TITLE = 'Ghatak Sports Academy India Portal';

function getDashboardAdminTitle(pathname: string): string {
  if (pathname === '/admin/dashboard')
    return 'Admin Dashboard | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/enrollments'))
    return 'Enrollment Requests | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/students'))
    return 'Students | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/fees'))
    return 'Fees Manager | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/progression'))
    return 'Progression | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/disciplines'))
    return 'Disciplines | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/events'))
    return 'Events | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/competitions'))
    return 'Competitions | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/blogs'))
    return 'Blogs | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/news'))
    return 'News | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/gallery'))
    return 'Gallery | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/testimonials'))
    return 'Testimonials | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/announcements'))
    return 'Announcements | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/admin/dashboard/about'))
    return 'About Academy | Ghatak Sports Academy India Admin Portal';
  return 'Admin Portal | Ghatak Sports Academy India Admin Portal';
}

function resolveRouteTitle(pathname: string): string {
  if (pathname === '/student')
    return 'Student Portal | Ghatak Sports Academy India Portal';
  if (pathname === '/student/login')
    return 'Student Login | Ghatak Sports Academy India Portal';
  if (pathname === '/student/set-password')
    return 'Set Password | Ghatak Sports Academy India Portal';
  if (pathname === '/student/dashboard')
    return 'Student Dashboard | Ghatak Sports Academy India Portal';

  if (pathname === '/admin/login')
    return 'Admin Access | Ghatak Sports Academy India Security';
  if (pathname.startsWith('/admin/dashboard'))
    return getDashboardAdminTitle(pathname);

  if (pathname.startsWith('/admin'))
    return 'Admin Portal | Ghatak Sports Academy India Admin Portal';
  if (pathname.startsWith('/student'))
    return 'Student Portal | Ghatak Sports Academy India Portal';

  return DEFAULT_TITLE;
}

const RouteTitleManager = () => {
  const { pathname } = useLocation();
  if (!/^\/(?:admin|cms|student)(?:\/|$)/i.test(pathname)) return null;
  return (
    <Helmet>
      <title>{resolveRouteTitle(pathname)}</title>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );
};

export default RouteTitleManager;
