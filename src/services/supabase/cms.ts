import { z } from 'zod';
import { supabase } from './client';

export const permissionGroups = [
  { module: 'gallery', label: 'Gallery' },
  { module: 'blogs', label: 'Blogs' },
  { module: 'news', label: 'News' },
  { module: 'testimonials', label: 'Testimonials' },
].map((group) => ({
  ...group,
  actions: ['read', 'create', 'update', 'delete'],
}));

const permissions = z.array(z.string());
const accessSchema = z.object({ is_admin: z.boolean(), permissions });
const roleSchema = z.object({
  id: z.string(),
  name: z.string(),
  permissions,
  member_count: z.number().int().nonnegative(),
});
const userSchema = z.object({
  id: z.string(),
  email: z.string().nullable(),
  login_id: z.string().toUpperCase().nullable(),
  name: z.string().nullable(),
  is_admin: z.boolean(),
  role_ids: z.array(z.string()),
  permissions,
});
const count = z.number().int().nonnegative();
const logSchema = z.object({
  push: count,
  announcements: count,
  activity: count,
});
export type Role = z.infer<typeof roleSchema>;
export type CmsUser = z.infer<typeof userSchema>;
export type LogCounts = z.infer<typeof logSchema>;

export async function fetchAccess(
  signal: AbortSignal,
  editorClient?: typeof supabase
) {
  const api = editorClient ?? supabase;
  const { data, error } = await api
    .rpc(editorClient ? 'cms_open_workspace' : 'cms_my_access')
    .abortSignal(signal);
  if (error) throw error;
  const access = accessSchema.safeParse(data);
  if (!access.success) throw new Error('Invalid CMS access response');
  return access.data;
}
export async function fetchRoles(): Promise<Role[]> {
  const { data, error } = await supabase.rpc('cms_list_roles');
  if (error) throw error;
  return roleSchema.array().parse(data);
}
export async function findUsers(
  search: string,
  signal: AbortSignal
): Promise<CmsUser[]> {
  const { data, error } = await supabase
    .rpc('cms_find_users', {
      p_search: search.trim(),
    })
    .abortSignal(signal);
  if (error) throw error;
  return userSchema.array().parse(data);
}
export async function saveRole(
  roleId: string | null,
  name: string,
  permissions: string[]
): Promise<string> {
  const { data, error } = await supabase.rpc('cms_save_role', {
    p_id: roleId,
    p_name: name.trim(),
    p_permissions: permissions,
  });
  if (error) throw error;
  if (!data) throw new Error('Role was not saved.');
  return data;
}
export async function deleteRole(roleId: string): Promise<void> {
  const { error } = await supabase.rpc('cms_delete_role', { p_id: roleId });
  if (error) throw error;
}
export async function setUserAccess(
  userId: string,
  roleIds: string[],
  permissions: string[]
): Promise<void> {
  const { error } = await supabase.rpc('cms_set_user_access', {
    p_user_id: userId,
    p_role_ids: roleIds,
    p_permissions: permissions,
  });
  if (error) throw error;
}

export async function fetchLogCounts(signal: AbortSignal) {
  const { data, error } = await supabase
    .rpc('cms_log_counts')
    .abortSignal(signal);
  if (error) throw error;
  return logSchema.parse(data);
}
export async function clearCmsLogs() {
  const { data, error } = await supabase.rpc('clear_cms_logs');
  if (error) throw error;
  if (typeof data !== 'number') throw new Error('Could not confirm removal.');
  return data;
}

export async function notifyCmsAccess(
  target: { userId: string } | { roleId: string },
  changeId: string
) {
  const { data, error } = await supabase.functions.invoke('send-email', {
    body: { kind: 'cms', ...target, changeId },
    timeout: 45000,
  });
  if (error || !data) throw new Error('Cannot confirm access notification.');
  return data as { sent: number; failed: number; missing: number };
}
