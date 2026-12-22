import { usePersistentState } from './usePersistentState';

type Section =
  | 'students'
  | 'portal'
  | 'managers'
  | 'progression'
  | 'disciplines'
  | 'fees'
  | 'events'
  | 'competitions'
  | 'blogs'
  | 'news'
  | 'gallery'
  | 'testimonials'
  | 'enrollments'
  | 'announcements';
type Layout<S extends Section> =
  'cards' | 'table' | (S extends 'fees' ? 'grouped' : never);

export function useAdminView<S extends Section>(section: S) {
  const views =
    section === 'fees' ? ['cards', 'table', 'grouped'] : ['cards', 'table'];
  return usePersistentState<Layout<S>>(
    'admin:' + section + ':view-mode',
    'cards',
    views as Layout<S>[],
    'admin:layout:view-mode'
  );
}
