import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from './client';
import type { Database } from './types';

export const permissionGroups = [
  { module: 'gallery', label: 'Gallery' },
  { module: 'blogs', label: 'Blogs' },
  { module: 'news', label: 'News' },
  { module: 'testimonials', label: 'Testimonials' },
].map((group) => ({
  ...group,
  actions: ['read', 'create', 'update', 'delete'],
}));

export type Role = {
  id: string;
  name: string;
  permissions: string[];
  member_count: number;
};
export type CmsUser = {
  id: string;
  email: string;
  login_id: string | null;
  name: string | null;
  is_admin: boolean;
  role_ids: string[];
  permissions: string[];
};
type Access = { is_admin: boolean; permissions: string[] };
export type LogCounts = {
  push: number;
  announcements: number;
  activity: number;
};
type Rpc<Returns, Args = Record<never, never>> = {
  Args: Args;
  Returns: Returns;
};
type CmsDatabase = Database & {
  public: {
    Functions: {
      cms_my_access: Rpc<Access>;
      cms_open_workspace: Rpc<Access>;
      cms_list_roles: Rpc<Role[]>;
      cms_find_users: Rpc<CmsUser[], { p_search: string }>;
      cms_save_role: Rpc<
        string,
        { p_id: string | null; p_name: string; p_permissions: string[] }
      >;
      cms_delete_role: Rpc<undefined, { p_id: string }>;
      cms_set_user_access: Rpc<
        undefined,
        { p_user_id: string; p_role_ids: string[]; p_permissions: string[] }
      >;
      cms_log_counts: Rpc<LogCounts>;
      clear_cms_logs: Rpc<number>;
    };
  };
};

// Use the same session as the rest of the CMS, including during token refresh.
const cms = supabase as unknown as SupabaseClient<CmsDatabase>;

export async function fetchAccess(
  signal: AbortSignal,
  editorClient?: typeof supabase
) {
  const api = editorClient
    ? (editorClient as unknown as SupabaseClient<CmsDatabase>)
    : cms;
  const { data, error } = await api
    .rpc(editorClient ? 'cms_open_workspace' : 'cms_my_access')
    .abortSignal(signal);
  if (error) throw error;
  if (
    !data ||
    typeof data.is_admin !== 'boolean' ||
    !Array.isArray(data.permissions) ||
    !data.permissions.every((item) => typeof item === 'string')
  )
    throw new Error('Invalid CMS access response');
  return data;
}
export async function fetchRoles(): Promise<Role[]> {
  const { data, error } = await cms.rpc('cms_list_roles');
  if (error) throw error;
  return data ?? [];
}
export async function findUsers(search: string): Promise<CmsUser[]> {
  const { data, error } = await cms.rpc('cms_find_users', {
    p_search: search.trim(),
  });
  if (error) throw error;
  return data ?? [];
}
export async function saveRole(
  roleId: string | null,
  name: string,
  permissions: string[]
): Promise<string> {
  const { data, error } = await cms.rpc('cms_save_role', {
    p_id: roleId,
    p_name: name.trim(),
    p_permissions: permissions,
  });
  if (error) throw error;
  if (!data) throw new Error('Role was not saved.');
  return data;
}
export async function deleteRole(roleId: string): Promise<void> {
  const { error } = await cms.rpc('cms_delete_role', { p_id: roleId });
  if (error) throw error;
}
export async function setUserAccess(
  userId: string,
  roleIds: string[],
  permissions: string[]
): Promise<void> {
  const { error } = await cms.rpc('cms_set_user_access', {
    p_user_id: userId,
    p_role_ids: roleIds,
    p_permissions: permissions,
  });
  if (error) throw error;
}

export async function fetchLogCounts(signal: AbortSignal) {
  const { data, error } = await cms.rpc('cms_log_counts').abortSignal(signal);
  if (error) throw error;
  if (!data) throw new Error('Log totals unavailable.');
  return data;
}
export async function clearCmsLogs() {
  const { data, error } = await cms.rpc('clear_cms_logs');
  if (error) throw error;
  if (typeof data !== 'number') throw new Error('Could not confirm removal.');
  return data;
}
