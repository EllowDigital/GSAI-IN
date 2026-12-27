import { useLocation } from 'react-router-dom';
import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Lock,
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import {
  AdminRecord,
  AdminRecords,
  AdminRecordsSkeleton,
  AdminViewToggle,
} from '@/components/admin/AdminRecords';
import RefreshButton from '@/components/admin/RefreshButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/useToast';
import { useAdminView } from '@/hooks/useAdminView';
import {
  fetchRoles,
  findUsers,
  permissionGroups,
  type CmsUser,
  type Role,
} from '@/services/supabase/cms';
import { ManagerEditor, type ManagerTarget } from './ManagerEditor';

const accessQuery = {
  // Account details should leave memory when the admin leaves this screen.
  gcTime: 0,
  staleTime: 30_000,
  refetchInterval: 60_000,
  refetchOnMount: true,
  refetchOnWindowFocus: true,
  retry: false,
};

function UserAccess({
  user,
  roles,
}: {
  user: CmsUser;
  roles: Map<string, Role>;
}) {
  if (user.is_admin)
    return (
      <p className="text-sm font-medium text-accent-foreground">
        Full administrator
      </p>
    );
  if (!user.role_ids.length && !user.permissions.length) {
    return <p className="text-sm text-muted-foreground">No CMS access</p>;
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {user.role_ids.map((id) => (
        <span
          className="max-w-full rounded-md bg-accent px-2 py-1 text-xs font-medium text-accent-foreground"
          key={id}
        >
          {roles.get(id)?.name ?? 'Unavailable role'}
        </span>
      ))}
      {user.permissions.length > 0 && (
        <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
          {user.permissions.length} direct{' '}
          {user.permissions.length === 1 ? 'permission' : 'permissions'}
        </span>
      )}
    </div>
  );
}

function RoleSummary({ role }: { role: Role }) {
  const sections = permissionGroups.filter((group) =>
    role.permissions.includes(group.module + '.read')
  );
  return (
    <div className="text-sm">
      <p className="font-medium">
        {role.permissions.length}{' '}
        {role.permissions.length === 1 ? 'permission' : 'permissions'}
      </p>
      <p className="mt-1 text-muted-foreground">
        {sections
          .slice(0, 3)
          .map((group) => group.label)
          .join(', ')}
        {sections.length > 3 && ' and ' + (sections.length - 3) + ' more'}
      </p>
    </div>
  );
}

export default function Managers() {
  const searchInput = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState('users');
  const [view, setView] = useAdminView('managers');
  const [target, setTarget] = useState<ManagerTarget | null>(null);
  const { state } = useLocation();
  const initial = typeof state?.loginId === 'string' ? state.loginId : '';
  const [search, setSearch] = useState<string>(initial);
  const [term, setTerm] = useState<string>(initial);
  const queryClient = useQueryClient();
  const rolesQuery = useQuery({
    ...accessQuery,
    queryKey: ['cms-managers', 'roles'],
    queryFn: fetchRoles,
  });
  const usersQuery = useQuery({
    ...accessQuery,
    queryKey: ['cms-managers', 'users', term],
    queryFn: ({ signal }) => findUsers(term, signal),
    enabled: tab === 'users',
  });
  const roles = rolesQuery.data ?? [];
  const users = (usersQuery.data ?? []).filter((user) => !user.is_admin);
  const roleMap = new Map(roles.map((item) => [item.id, item]));
  const loading =
    rolesQuery.isPending || (tab === 'users' && usersQuery.isPending);
  const failed = rolesQuery.isError || (tab === 'users' && usersQuery.isError);
  const refreshing =
    rolesQuery.isFetching || (tab === 'users' && usersQuery.isFetching);
  const refresh = async () => {
    await Promise.all([
      rolesQuery.refetch({ throwOnError: true }),
      tab === 'users' && usersQuery.refetch({ throwOnError: true }),
    ]);
  };
  const createRole = () => setTarget({ kind: 'role' });
  const viewActions = (
    <div className="flex items-center gap-2">
      <AdminViewToggle view={view} onChange={setView} />
      <RefreshButton
        isLoading={refreshing}
        onRefresh={refresh}
        showText={false}
      />
    </div>
  );
  const status = failed ? (
    <div
      className="admin-panel flex flex-wrap items-center justify-between gap-3 p-5"
      role="alert"
    >
      <p className="text-sm text-destructive">
        Unable to load access data. Check your connection and administrator
        access.
      </p>
      <Button
        variant="outline"
        disabled={refreshing}
        onClick={() =>
          void queryClient.invalidateQueries({ queryKey: ['cms-managers'] })
        }
      >
        Try again
      </Button>
    </div>
  ) : loading ? (
    <AdminRecordsSkeleton view={view} label={tab} />
  ) : null;

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Website managers"
        description="Choose which students can manage academy content. All other students have no CMS access."
        actions={
          <Button
            onClick={createRole}
            disabled={!rolesQuery.data || rolesQuery.isError}
          >
            <Plus /> Create role
          </Button>
        }
      />
      <section className="admin-panel flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="font-semibold">Editor portal</h2>
          <p className="my-1 text-sm text-muted-foreground">
            Assigned students sign in separately with their student ID and
            password. The editor portal has no fees, enrollments or student
            records.
          </p>
          <a
            className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-primary hover:underline"
            href="/cms/login"
            target="_blank"
            rel="noopener noreferrer"
          >
            /cms/login <ExternalLink className="size-4" />
          </a>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  location.origin + '/cms/login'
                );
                toast.success('Editor link copied');
              } catch {
                toast.error('Copy the editor link above.');
              }
            }}
          >
            <Copy /> Copy link
          </Button>
          <Button
            onClick={() => {
              setTab('users');
              setTerm('');
              setSearch('');
              requestAnimationFrame(() => searchInput.current?.focus());
            }}
          >
            <Plus />
            Add editor
          </Button>
        </div>
      </section>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="admin-tabs" aria-label="Manage CMS access">
          <TabsTrigger value="users">
            <Users className="size-4" /> Student editors
          </TabsTrigger>
          <TabsTrigger value="roles">
            <ShieldCheck className="size-4" /> Roles
          </TabsTrigger>
        </TabsList>
        <TabsContent value="users" className="mt-4 space-y-4">
          <div className="admin-panel admin-toolbar p-3 sm:p-4">
            <form
              role="search"
              className="flex min-w-0 max-w-2xl flex-[1_1_25rem] gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const value = search.trim();
                if (value.length === 1) return;
                if (value === term) void usersQuery.refetch();
                else setTerm(value);
              }}
            >
              <div className="relative min-w-0 flex-1">
                <Input
                  ref={searchInput}
                  aria-label="Search by email, name or student login ID"
                  placeholder="Student name, login ID or email"
                  maxLength={254}
                  className="pr-10"
                  autoComplete="off"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    if (!event.target.value.trim()) setTerm('');
                  }}
                />
                {search && (
                  <Button
                    type="button"
                    aria-label="Clear search"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0.5 top-0.5"
                    onClick={() => {
                      setSearch('');
                      setTerm('');
                    }}
                  >
                    <X />
                  </Button>
                )}
              </div>
              <Button
                className="h-11 px-3"
                type="submit"
                disabled={search.trim().length < 2}
                aria-label="Search users"
              >
                <Search />
                <span className="hidden sm:inline">Search</span>
              </Button>
            </form>
            {viewActions}
          </div>
          <p
            role="status"
            className="text-sm text-muted-foreground [overflow-wrap:anywhere]"
          >
            {search.trim().length === 1
              ? 'Enter at least two characters to search.'
              : term
                ? 'Search results for “' + term + '”'
                : users.length +
                  (users.length === 1
                    ? ' assigned editor. '
                    : ' assigned editors. ') +
                  'Search by student name or login ID to assign access.'}
          </p>
          {status ??
            (users.length ? (
              <AdminRecords
                view={view}
                label="CMS user access"
                columns={['Account', 'Access', 'Actions']}
              >
                {users.map((user) => (
                  <AdminRecord
                    key={user.id}
                    view={view}
                    heading={
                      <div>
                        <h2 className="font-semibold">
                          {user.name || user.login_id || user.email || user.id}
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {[
                            user.name && user.login_id,
                            (user.name || user.login_id) && user.email,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    }
                    detail={
                      <>
                        <UserAccess user={user} roles={roleMap} />
                        <p className="mt-1 text-xs text-muted-foreground">
                          {permissionGroups
                            .filter(({ module }) =>
                              [
                                ...user.permissions,
                                ...user.role_ids.flatMap(
                                  (id) => roleMap.get(id)?.permissions ?? []
                                ),
                              ].includes(module + '.read')
                            )
                            .map((g) => g.label)
                            .join(', ')}
                        </p>
                      </>
                    }
                    actions={
                      user.is_admin ? (
                        <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Lock className="size-4" /> Protected account
                        </span>
                      ) : (
                        <Button
                          variant="outline"
                          onClick={() => setTarget({ kind: 'user', user })}
                        >
                          <Pencil />{' '}
                          {user.permissions.length || user.role_ids.length
                            ? 'Manage access'
                            : 'Grant access'}
                        </Button>
                      )
                    }
                  />
                ))}
              </AdminRecords>
            ) : (
              <div className="admin-panel space-y-2 px-4 py-10 text-center">
                <Users className="mx-auto size-7 text-muted-foreground" />
                <h2 className="font-semibold">
                  {term ? 'No accounts found' : 'No student editors yet'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {term
                    ? 'Try a different email, name or login ID.'
                    : 'Search for a student with an existing portal login to assign website permissions.'}
                </p>
              </div>
            ))}
        </TabsContent>
        <TabsContent value="roles" className="mt-4 space-y-4">
          <div className="admin-toolbar">
            <p className="text-sm text-muted-foreground">
              Group permissions into roles you can assign to multiple people.
            </p>
            {viewActions}
          </div>
          {status ??
            (roles.length ? (
              <AdminRecords
                view={view}
                label="CMS roles"
                columns={['Role', 'Permissions', 'Actions']}
              >
                {roles.map((role) => (
                  <AdminRecord
                    key={role.id}
                    view={view}
                    heading={
                      <div>
                        <h2 className="font-semibold">{role.name}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {role.member_count}{' '}
                          {role.member_count === 1 ? 'user' : 'users'}
                        </p>
                      </div>
                    }
                    detail={<RoleSummary role={role} />}
                    actions={
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          onClick={() => setTarget({ kind: 'role', role })}
                        >
                          <Pencil /> Edit role
                        </Button>
                        <Button
                          variant="ghost"
                          className="text-destructive hover:bg-red-50 hover:text-destructive"
                          aria-label={'Delete ' + role.name}
                          title="Delete role"
                          size="icon"
                          onClick={() => setTarget({ kind: 'delete', role })}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    }
                  />
                ))}
              </AdminRecords>
            ) : (
              <div className="admin-panel space-y-3 px-4 py-10 text-center">
                <ShieldCheck className="mx-auto size-7 text-muted-foreground" />
                <h2 className="font-semibold">No custom roles yet</h2>
                <p className="text-sm text-muted-foreground">
                  Create a role for a group, such as gallery editors.
                </p>
                <Button variant="outline" onClick={createRole}>
                  <Plus /> Create role
                </Button>
              </div>
            ))}
        </TabsContent>
      </Tabs>
      {target && (
        <ManagerEditor
          target={target}
          roles={roles}
          stale={
            rolesQuery.isError ||
            (target.kind === 'user'
              ? usersQuery.isError ||
                users.find((item) => item.id === target.user.id) !== target.user
              : !!target.role && roleMap.get(target.role.id) !== target.role)
          }
          onClose={() => setTarget(null)}
          onSaved={async () => {
            await queryClient.invalidateQueries({
              queryKey:
                target.kind === 'role'
                  ? ['cms-managers', 'roles']
                  : ['cms-managers'],
            });
            if (target.kind === 'role' && !target.role) setTab('roles');
          }}
        />
      )}
    </div>
  );
}
