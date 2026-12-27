import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/sonner';
import {
  notifyCmsAccess,
  permissionGroups,
  deleteRole,
  saveRole,
  setUserAccess,
  type CmsUser,
  type Role,
} from '@/services/supabase/cms';
import { handleSupabaseError } from '@/utils/errorHandling';
import {
  ManagerPermissions,
  ManagerPermissionReview,
} from './ManagerPermissions';

export type ManagerTarget =
  | { kind: 'user'; user: CmsUser }
  | { kind: 'role'; role?: Role }
  | { kind: 'delete'; role: Role };

type EditorProps = {
  target: ManagerTarget;
  roles: Role[];
  stale: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
};

function sameValues(a: string[], b: string[]) {
  return a.length === b.length && a.every((item) => b.includes(item));
}

export function ManagerEditor({
  target,
  roles,
  stale,
  onClose,
  onSaved,
}: EditorProps) {
  const user = target.kind === 'user' ? target.user : undefined;
  const role = target.kind !== 'user' ? target.role : undefined;
  const deleting = target.kind === 'delete';
  const original = user?.permissions ?? role?.permissions ?? [];
  const [name, setName] = useState(role?.name ?? '');
  const [roleIds, setRoleIds] = useState(user?.role_ids ?? []);
  const [permissions, setPermissions] = useState(original);
  const [review, setReview] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [initialRoles] = useState(roles);

  const selectedRoles = roles.filter((item) => roleIds.includes(item.id));
  const inherited = new Set(selectedRoles.flatMap((item) => item.permissions));
  const effective = new Set([...inherited, ...permissions]);
  const previous = new Set([
    ...original,
    ...roles
      .filter((item) => user?.role_ids.includes(item.id))
      .flatMap((item) => item.permissions),
  ]);
  const revoking = !!user && !effective.size && previous.size > 0;
  const changed =
    deleting ||
    !sameValues(original, permissions) ||
    (user ? !sameValues(user.role_ids, roleIds) : role?.name !== name.trim());
  const duplicate = roles.some(
    (item) =>
      item.id !== role?.id &&
      item.name.toLowerCase() === name.trim().toLowerCase()
  );
  const invalidRole =
    target.kind === 'role' &&
    (name.trim().length < 2 || duplicate || !permissions.length);
  const outdated =
    stale ||
    user?.is_admin ||
    selectedRoles.length !== roleIds.length ||
    selectedRoles.some((item) => !initialRoles.includes(item));

  async function confirmAccess(
    target: { userId: string } | { roleId: string },
    changeId = crypto.randomUUID()
  ) {
    try {
      const { sent, failed, missing } = await notifyCmsAccess(target, changeId);
      if (sent)
        toast.success(
          'CMS email accepted for ' +
            sent +
            ' student' +
            (sent === 1 ? '' : 's') +
            '.'
        );
      if (missing)
        toast.warning(missing + ' student(s) have no valid email on file.');
      if (!failed) return;
    } catch {
      /* The grant is already saved. Retry only the notice. */
    }
    toast.warning('Access saved. Some emails could not be confirmed.', {
      action: {
        label: 'Retry email',
        onClick: () => void confirmAccess(target, changeId),
      },
    });
  }
  const mutation = useMutation({
    retry: false,
    gcTime: 0,
    mutationFn: async () => {
      switch (target.kind) {
        case 'delete':
          await deleteRole(target.role.id);
          return 'Role deleted';
        case 'user':
          await setUserAccess(target.user.id, roleIds, permissions);
          if (effective.size && changed)
            await confirmAccess({ userId: target.user.id });
          return revoking ? 'CMS access revoked' : 'User access updated';
        case 'role':
          await saveRole(target.role?.id ?? null, name.trim(), permissions);
          if (target.role && changed && target.role.member_count)
            await confirmAccess({ roleId: target.role.id });
          return target.role ? 'Role updated' : 'Role created';
      }
    },
    onSuccess: async (message) => {
      await onSaved();
      toast.success(message);
      onClose();
    },
  });

  function changeStep(next: boolean) {
    mutation.reset();
    setReview(next);
    if (content.current) {
      content.current.scrollTop = 0;
      content.current.focus();
    }
  }

  const confirming = deleting || review;
  const busy = mutation.isPending;
  const title = deleting
    ? 'Delete role?'
    : review
      ? 'Review changes'
      : user
        ? 'Manage access'
        : role
          ? 'Edit role'
          : 'Create role';
  const action = deleting
    ? 'Delete role'
    : !review
      ? 'Review changes'
      : revoking
        ? 'Revoke access'
        : user
          ? 'Save access'
          : role
            ? 'Save role'
            : 'Create role';

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        className="max-w-2xl grid-rows-[minmax(0,1fr)_auto] gap-0 overflow-hidden p-0"
        onOpenAutoFocus={() => {
          if (document.activeElement instanceof HTMLElement)
            opener.current = document.activeElement;
        }}
        onCloseAutoFocus={(event) => {
          if (!opener.current?.isConnected) return;
          event.preventDefault();
          opener.current.focus();
        }}
        onInteractOutside={(event) => {
          if (changed || busy) event.preventDefault();
        }}
      >
        <div
          ref={content}
          tabIndex={-1}
          className="space-y-5 overflow-y-auto overscroll-contain p-4 outline-none sm:p-6"
        >
          <DialogHeader className="pr-7 text-left">
            <DialogTitle aria-live="polite">{title}</DialogTitle>
            <DialogDescription>
              {user
                ? [user.name, user.login_id, user.email]
                    .filter(Boolean)
                    .join(' · ') || user.id
                : deleting
                  ? 'This action cannot be undone.'
                  : review
                    ? name.trim()
                    : 'Choose the permissions everyone with this role will receive.'}
            </DialogDescription>
          </DialogHeader>

          {deleting ? (
            <p className="text-sm">
              Delete <strong>{role.name}</strong> and remove its grants from{' '}
              {role.member_count}
              {role.member_count === 1 ? ' user' : ' users'}? Accounts, other
              roles and direct permissions will stay intact.
            </p>
          ) : review ? (
            <>
              {user ? (
                <div className="rounded-xl bg-muted p-3 text-sm">
                  <p className="font-semibold">
                    {revoking ? 'Remove all CMS access' : 'Assigned roles'}
                  </p>
                  <p>
                    {selectedRoles.map((item) => item.name).join(', ') ||
                      'No roles'}{' '}
                    · {permissions.length} direct{' '}
                    {permissions.length === 1 ? 'permission' : 'permissions'}
                  </p>
                  {revoking && (
                    <p className="mt-1 text-destructive">
                      The account and its records will be kept.
                    </p>
                  )}
                </div>
              ) : (
                role &&
                role.member_count > 0 && (
                  <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                    This change affects {role.member_count}{' '}
                    {role.member_count === 1 ? 'user' : 'users'}. Their other
                    roles and direct permissions will stay intact.
                  </p>
                )
              )}
              <ManagerPermissionReview previous={previous} next={effective} />
            </>
          ) : (
            <>
              {user ? (
                <fieldset className="min-w-0">
                  <legend className="mb-2 font-semibold">
                    Student CMS access
                  </legend>
                  <div className="mb-4 rounded-xl bg-muted/60 p-3 text-sm">
                    <p>
                      Only website content can be assigned. Fees, enrollments,
                      student records and admin settings stay restricted.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="mt-3 whitespace-normal h-auto min-h-10"
                      onClick={() => {
                        setRoleIds([]);
                        setPermissions(
                          permissionGroups.flatMap(({ module }) =>
                            ['read', 'create', 'update'].map(
                              (action) => module + '.' + action
                            )
                          )
                        );
                      }}
                    >
                      Use editor preset
                    </Button>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Replaces selections with read, create and update for all
                      four sections. Delete stays off.
                    </p>
                  </div>
                  <h3 className="mb-2 font-semibold">Assigned roles</h3>
                  {roles.length ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {roles.map((item) => (
                        <label
                          key={item.id}
                          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm hover:bg-muted has-[[aria-checked=true]]:border-primary"
                        >
                          <Checkbox
                            checked={roleIds.includes(item.id)}
                            onCheckedChange={(checked) =>
                              setRoleIds(
                                checked
                                  ? [...roleIds, item.id]
                                  : roleIds.filter((id) => id !== item.id)
                              )
                            }
                          />
                          {item.name}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No roles yet. You can still grant individual permissions
                      below.
                    </p>
                  )}
                  {(roleIds.length > 0 || permissions.length > 0) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-2 text-destructive"
                      onClick={() => {
                        setRoleIds([]);
                        setPermissions([]);
                      }}
                    >
                      Remove all CMS access
                    </Button>
                  )}
                </fieldset>
              ) : (
                <div>
                  <Label htmlFor="role-name">Role name</Label>
                  <Input
                    id="role-name"
                    required
                    minLength={2}
                    maxLength={64}
                    placeholder="Media editor"
                    autoComplete="off"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    aria-invalid={
                      duplicate || (name.length > 0 && name.trim().length < 2)
                    }
                  />
                  {duplicate && (
                    <p role="alert" className="mt-2 text-sm text-destructive">
                      This name is already in use.
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    Use 2–64 characters and choose at least one permission.
                  </p>
                </div>
              )}
              <ManagerPermissions
                selected={permissions}
                inherited={user ? inherited : undefined}
                onChange={setPermissions}
              />
            </>
          )}
        </div>
        <div className="border-t bg-background p-3 sm:px-6 sm:py-4">
          {confirming &&
          !deleting &&
          !!effective.size &&
          (user || role?.member_count) ? (
            <p className="mb-3 text-xs text-muted-foreground">
              Students with access will receive their current permissions, the
              CMS link and publishing guidelines by email.
            </p>
          ) : null}
          {mutation.isError && (
            <p
              role="alert"
              className="mb-2 max-h-20 overflow-y-auto text-sm text-destructive"
            >
              {handleSupabaseError(mutation.error).message}
            </p>
          )}
          {outdated && !busy && (
            <p role="alert" className="mb-2 text-sm text-destructive">
              Access data has changed or is unavailable. Close this dialog and
              reopen the latest record.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {!confirming && (
              <span
                className="mr-auto basis-full text-xs font-medium text-muted-foreground sm:basis-auto"
                aria-live="polite"
              >
                {effective.size} effective{' '}
                {effective.size === 1 ? 'permission' : 'permissions'}
              </span>
            )}
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => (review ? changeStep(false) : onClose())}
            >
              {review ? 'Back' : 'Cancel'}
            </Button>
            <Button
              disabled={busy || outdated || invalidRole || !changed}
              variant={
                deleting || (review && revoking) ? 'destructive' : 'default'
              }
              onClick={() =>
                confirming ? mutation.mutate() : changeStep(true)
              }
            >
              {busy && <Loader2 className="animate-spin" />}
              {busy ? 'Saving…' : action}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
