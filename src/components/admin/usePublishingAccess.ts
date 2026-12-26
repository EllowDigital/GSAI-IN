import { useAdminAuth } from '@/pages/admin/AdminAuthProvider';

type Section = 'blogs' | 'gallery' | 'news' | 'testimonials';
type Write = 'create' | 'update' | 'delete';

// The UI follows the effective grants from the server. Database and storage
// policies recheck the same grants when a request reaches Supabase.
export function usePublishingAccess(section: Section) {
  const { can, isAdmin, client } = useAdminAuth();
  const canRead = can(section + '.read');
  const allowed = (action: Write) => canRead && can(section + '.' + action);

  return {
    supabase: client,
    isAdmin,
    canRead,
    canCreate: allowed('create'),
    canUpdate: allowed('update'),
    canDelete: allowed('delete'),
    requireAccess(action: Write) {
      if (!allowed(action)) {
        throw new Error('Your access has changed. Refresh and try again.');
      }
    },
  };
}
