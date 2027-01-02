import { lazy, type ComponentType } from 'react';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  IndianRupee,
  ChartNoAxesCombined,
  Dumbbell,
  CalendarDays,
  Trophy,
  BookOpenText,
  Newspaper,
  Images,
  MessagesSquare,
  Megaphone,
  Info,
  CalendarPlus,
  ImagePlus,
  FilePenLine,
  UserRoundPlus,
  GraduationCap,
  History,
  Settings2,
  ShieldCheck,
  Settings,
  CalendarCheck,
  CalendarClock,
  CircleDollarSign,
} from 'lucide-react';

function page(load: () => Promise<{ default: ComponentType }>) {
  return { Page: lazy(load), preload: () => void load().catch(() => {}) };
}

export const adminPages = [
  {
    segment: '',
    title: 'Dashboard',
    icon: LayoutDashboard,
    group: 'Overview',
    ...page(() => import('./dashboard/DashboardHome')),
  },
  {
    segment: 'enrollments',
    title: 'Enrollments',
    icon: UserPlus,
    group: 'Academy',
    ...page(() => import('./dashboard/EnrollmentRequests')),
  },
  {
    segment: 'students',
    title: 'Students',
    icon: Users,
    group: 'Academy',
    ...page(() => import('./dashboard/Students')),
  },
  {
    segment: 'batches',
    title: 'Batches',
    icon: CalendarClock,
    group: 'Academy',
    ...page(() => import('./dashboard/Batches')),
  },
  {
    segment: 'fees',
    title: 'Fees',
    icon: IndianRupee,
    group: 'Academy',
    ...page(() => import('./dashboard/FeesManager')),
  },
  {
    segment: 'progression',
    title: 'Progression',
    icon: ChartNoAxesCombined,
    group: 'Academy',
    ...page(() => import('./dashboard/Progression')),
  },
  {
    segment: 'disciplines',
    title: 'Disciplines',
    icon: Dumbbell,
    group: 'Academy',
    ...page(() => import('./dashboard/Disciplines')),
  },
  {
    segment: 'events',
    title: 'Events',
    icon: CalendarDays,
    group: 'Activities',
    ...page(() => import('./dashboard/Events')),
  },
  {
    segment: 'competitions',
    title: 'Competitions',
    icon: Trophy,
    group: 'Activities',
    ...page(() => import('./dashboard/Competitions')),
  },
  {
    segment: 'announcements',
    title: 'Announcements',
    icon: Megaphone,
    group: 'Activities',
    ...page(() => import('./dashboard/Announcements')),
  },
  {
    segment: 'blogs',
    title: 'Blogs',
    icon: BookOpenText,
    group: 'Website',
    ...page(() => import('./dashboard/Blogs')),
  },
  {
    segment: 'news',
    title: 'News',
    icon: Newspaper,
    group: 'Website',
    ...page(() => import('./dashboard/News')),
  },
  {
    segment: 'gallery',
    title: 'Gallery',
    icon: Images,
    group: 'Website',
    ...page(() => import('./dashboard/Gallery')),
  },
  {
    segment: 'testimonials',
    title: 'Testimonials',
    icon: MessagesSquare,
    group: 'Website',
    ...page(() => import('./dashboard/Testimonials')),
  },
  {
    segment: 'about',
    title: 'About',
    icon: Info,
    group: 'Website',
    ...page(() => import('./dashboard/About')),
  },
  {
    segment: 'managers',
    title: 'Managers & roles',
    icon: ShieldCheck,
    group: 'System',
    ...page(() => import('./dashboard/Managers')),
  },
  {
    segment: 'settings',
    title: 'Settings',
    icon: Settings,
    group: 'System',
    ...page(() => import('./dashboard/Settings')),
  },
].map((item) => ({
  ...item,
  url: item.segment ? '/admin/dashboard/' + item.segment : '/admin/dashboard',
}));

export const adminGroups = [
  ...new Set(adminPages.map((item) => item.group)),
].map((group) => ({
  group,
  items: adminPages.filter((item) => item.group === group),
}));

export const createActions = [
  {
    title: 'Add student',
    icon: UserRoundPlus,
    url: '/admin/dashboard/students?action=create',
  },
  {
    title: 'Add batch',
    icon: CalendarClock,
    url: '/admin/dashboard/batches?action=create',
  },
  {
    title: 'New announcement',
    icon: Megaphone,
    url: '/admin/dashboard/announcements?action=create',
  },
  {
    title: 'Schedule event',
    icon: CalendarPlus,
    url: '/admin/dashboard/events?action=create',
  },
  {
    title: 'New competition',
    icon: Trophy,
    url: '/admin/dashboard/competitions?action=create',
  },
  {
    title: 'Write blog post',
    icon: FilePenLine,
    url: '/admin/dashboard/blogs?action=create',
  },
  {
    title: 'Post news',
    icon: Newspaper,
    url: '/admin/dashboard/news?action=create',
  },
  {
    title: 'Upload photos',
    icon: ImagePlus,
    url: '/admin/dashboard/gallery?action=create',
  },
  {
    title: 'Add testimonial',
    icon: MessagesSquare,
    url: '/admin/dashboard/testimonials?action=create',
  },
];

export const adminShortcuts = [
  {
    title: 'Pending enrollments',
    icon: UserPlus,
    url: '/admin/dashboard/enrollments?status=pending',
  },
  {
    title: 'Unpaid fees',
    icon: CircleDollarSign,
    url: '/admin/dashboard/fees?status=unpaid',
  },
  {
    title: 'Student portal accounts',
    icon: GraduationCap,
    url: '/admin/dashboard/students?tab=portal',
  },
  {
    title: 'Fee analytics',
    icon: ChartNoAxesCombined,
    url: '/admin/dashboard/fees?tab=stats',
  },
  {
    title: 'Fee history',
    icon: History,
    url: '/admin/dashboard/fees?tab=history',
  },
  {
    title: 'Fee settings',
    icon: Settings2,
    url: '/admin/dashboard/fees?tab=settings',
  },
  {
    title: 'Belt exam calendar',
    icon: CalendarCheck,
    url: '/admin/dashboard/progression?tab=calendar',
  },
];

export const cmsSections = new Set([
  'blogs',
  'gallery',
  'news',
  'testimonials',
]);

export function allowedNavigation(
  isAdmin: boolean,
  can: (permission: string) => boolean
) {
  const pages = adminPages.filter(
    (page) =>
      isAdmin || (cmsSections.has(page.segment) && can(page.segment + '.read'))
  );
  const destination = <T extends { url: string }>(item: T) =>
    isAdmin ? item : { ...item, url: item.url.replace('/admin/', '/cms/') };
  const links = new Set(pages.map((page) => page.url));
  const groups = adminGroups
    .map(({ group, items }) => ({
      group,
      items: items.filter((page) => links.has(page.url)).map(destination),
    }))
    .filter((group) => group.items.length);
  const create = createActions.filter((action) => {
    const url = action.url.split('?')[0];
    return links.has(url) && (isAdmin || can(url.split('/').pop() + '.create'));
  });
  return {
    pages: pages.map(destination),
    groups,
    create: create.map(destination),
    shortcuts: isAdmin ? adminShortcuts : [],
    home: pages[0] ? destination(pages[0]).url : undefined,
  };
}
