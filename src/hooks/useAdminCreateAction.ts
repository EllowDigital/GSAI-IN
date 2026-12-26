import { useEffect, useRef } from 'react';
import { useAdminAuth } from '@/pages/admin/AdminAuthProvider';
import { useLocation, useNavigate } from 'react-router-dom';

// Consume a shortcut once, including when navigating to the current section.
// Removing the flag keeps Back and reload from reopening a dismissed editor.
export function useAdminCreateAction(openEditor: () => void) {
  const { key, pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const { can } = useAdminAuth();
  const handled = useRef<string>();

  useEffect(() => {
    const params = new URLSearchParams(search);
    if (params.get('action') !== 'create' || handled.current === key) return;
    handled.current = key;
    params.delete('action');
    navigate({ pathname, search: params.toString(), hash }, { replace: true });
    if (can(pathname.replace(/\/+$/, '').split('/').pop() + '.create'))
      openEditor();
  }, [key, pathname, search, hash, navigate, openEditor, can]);
}
