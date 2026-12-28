import {
  Award,
  CalendarDays,
  IndianRupee,
  Newspaper,
  Trophy,
  UserRound,
} from 'lucide-react';
export const tabs = [
  ['updates', 'Updates', Newspaper],
  ['events', 'Events', CalendarDays],
  ['competitions', 'Competitions', Trophy],
  ['progression', 'Progress', Award],
  ['fees', 'Fees', IndianRupee],
  ['profile', 'Profile', UserRound],
] as const;

// Keep only recognised dashboard tabs through authentication and setup.
// A return target can never select a different origin or a privileged portal.
export function studentPath(
  page: 'login' | 'set-password' | 'dashboard',
  search: string
) {
  const tab = new URLSearchParams(search).get('tab');
  return (
    '/student/' + page + (tabs.some(([id]) => id === tab) ? '?tab=' + tab : '')
  );
}
