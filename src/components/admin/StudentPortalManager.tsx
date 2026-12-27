import { validateStrongPassword } from '@/utils/passwordPolicy';
import { copyToClipboard } from '@/utils/copyText';
import {
  createStudentAccount,
  reissueStudentPin,
  type CreatedLogin,
} from '@/services/supabase/studentAccounts';
import {
  CreatedLoginDetails,
  LoginDetail,
} from '@/components/admin/CreatedLoginDetails';
import { Link } from 'react-router-dom';
import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/useToast';
import Spinner from '@/components/ui/spinner';
import {
  UserPlus,
  Trash2,
  Search,
  Key,
  Copy,
  RefreshCw,
  CheckCircle,
  Info,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { isTimeoutError, withTimeout } from '@/utils/withTimeout';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

const REQUEST_TIMEOUT_MS = 15000;

const getErrorMessage = (error: unknown): string => {
  const friendly = mapSupabaseErrorToFriendly(error);
  if (friendly?.message) return friendly.message;
  if (isTimeoutError(error)) return 'Connection is slow. Please try again.';
  if (error instanceof Error) return error.message;
  return 'Unexpected error occurred.';
};

export default function StudentPortalManager() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState('');

  const [search, setSearch] = useState('');
  const [createdCreds, setCreatedCreds] = useState<CreatedLogin | null>(null);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetAccount, setResetAccount] = useState<{
    auth_user_id: string;
    login_id: string;
    students: { name: string };
  } | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const {
    data: accounts = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['portal-accounts'],
    queryFn: async () => {
      const { data, error } = await withTimeout(
        supabase
          .from('student_portal_accounts')
          .select('*, students(name, program)')
          .order('created_at', { ascending: false }),
        REQUEST_TIMEOUT_MS,
        'Loading portal accounts timed out.'
      );
      if (error) throw error;
      return (data || []).map((account) => ({
        ...account,
        login_id: account.login_id.toUpperCase(),
      }));
    },
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    placeholderData: (prev) => prev,
  });

  const {
    data: availableStudents = [],
    isLoading: loadingStudents,
    isError: studentError,
    refetch: retryStudents,
  } = useQuery({
    queryKey: ['students-without-portal'],
    queryFn: async () => {
      const { data, error } = await withTimeout(
        supabase
          .from('students')
          .select('id,name,program,student_portal_accounts()')
          .is('student_portal_accounts', null)
          .order('name'),
        REQUEST_TIMEOUT_MS,
        'Loading students timed out.'
      );
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    placeholderData: (prev) => prev,
  });

  const createMutation = useMutation({
    gcTime: 0,
    mutationFn: () => createStudentAccount({ student_id: selectedStudent }),
    onSuccess: (creds) => {
      queryClient.invalidateQueries({ queryKey: ['portal-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['students-without-portal'] });
      queryClient.invalidateQueries({ queryKey: ['students-portal-status'] });
      setCreatedCreds(creds);
      toast.success('Student portal account created!');
    },
    onError: (error: Error) => toast.error(getErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (accountId: string) => {
      const { error } = await withTimeout(
        supabase.from('student_portal_accounts').delete().eq('id', accountId),
        REQUEST_TIMEOUT_MS,
        'Deleting portal account timed out.'
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portal-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['students-without-portal'] });
      queryClient.invalidateQueries({ queryKey: ['students-portal-status'] });
      toast.success('Account removed.');
    },
    onError: (error: Error) => toast.error(getErrorMessage(error)),
  });

  const pinMutation = useMutation({
    gcTime: 0,
    retry: false,
    mutationFn: reissueStudentPin,
    onError: (error: Error) => toast.error(error.message),
  });
  const resetMutation = useMutation({
    mutationFn: async () => {
      if (!resetAccount || !newPassword.trim()) {
        throw new Error('Password is required');
      }
      const issue = validateStrongPassword(newPassword.trim());
      if (issue) throw new Error(issue);
      const { data, error } = await withTimeout(
        supabase.functions.invoke('reset-student-password', {
          body: {
            auth_user_id: resetAccount.auth_user_id,
            new_password: newPassword.trim(),
          },
        }),
        35000,
        'Resetting password timed out.'
      );
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      setNewPassword(newPassword.trim());
      setResetSuccess(true);
      toast.success('Password reset successfully!');
    },
    onError: (error: Error) => toast.error(getErrorMessage(error)),
  });

  const handleCreateOpen = () => {
    setSelectedStudent('');

    setCreatedCreds(null);
    setCreateOpen(true);
  };

  const handleCreateClose = (val: boolean) => {
    if (createMutation.isPending) return;
    if (!val) {
      setSelectedStudent('');
      createMutation.reset();
      setCreatedCreds(null);
    }
    setCreateOpen(val);
  };

  const handleResetOpen = (account) => {
    setResetAccount(account);
    setNewPassword('');
    setResetSuccess(false);
    setResetOpen(true);
  };

  const handleResetClose = (val: boolean) => {
    if (pinMutation.isPending || resetMutation.isPending) return;
    pinMutation.reset();
    if (!val) {
      setResetAccount(null);
      setNewPassword('');
      setResetSuccess(false);
    }
    setResetOpen(val);
  };

  const searchTerm = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      accounts.filter(
        (a) =>
          a.students?.name?.toLowerCase().includes(searchTerm) ||
          a.login_id?.toLowerCase().includes(searchTerm)
      ),
    [accounts, searchTerm]
  );

  return (
    <div className="space-y-5">
      <section className="admin-panel">
        <div className="flex flex-wrap items-center gap-3 border-b p-3 sm:p-4">
          <div className="relative min-w-[min(100%,15rem)] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search by student name or login ID"
              placeholder="Student name or login ID"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button
            onClick={handleCreateOpen}
            className="w-full sm:w-auto"
            disabled={!availableStudents.length}
          >
            <UserPlus />
            Create account
          </Button>
          <div
            role="status"
            className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground"
          >
            {!isLoading && !isError && (
              <span>
                <strong className="text-foreground">{filtered.length}</strong>
                {searchTerm && ` of ${accounts.length}`}{' '}
                {accounts.length === 1 ? 'account' : 'accounts'}
              </span>
            )}
            {studentError ? (
              <Button variant="link" onClick={() => void retryStudents()}>
                Retry student list
              </Button>
            ) : (
              !loadingStudents && (
                <span>
                  {availableStudents.length}{' '}
                  {availableStudents.length === 1 ? 'student' : 'students'}{' '}
                  without a login
                </span>
              )
            )}
          </div>
        </div>
        <div className="min-w-0">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Spinner size={20} />
            </div>
          ) : isError ? (
            <div role="alert" className="p-6 text-center text-sm">
              Could not load portal accounts.{' '}
              <Button variant="link" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 p-8 text-center text-sm text-muted-foreground">
              {searchTerm ? (
                <>
                  No matching accounts.
                  <Button variant="link" onClick={() => setSearch('')}>
                    Clear search
                  </Button>
                </>
              ) : (
                'No student logins yet.'
              )}
            </div>
          ) : (
            <div className="divide-y">
              {filtered.map((account) => (
                <Card
                  key={account.id}
                  className="rounded-none border-0 shadow-none transition-colors hover:bg-muted/20"
                >
                  <CardContent className="flex min-w-0 flex-col justify-between gap-2 p-4 [overflow-wrap:anywhere] sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-medium text-foreground">
                        {account.students?.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Key className="w-3 h-3" />
                          <span className="font-mono">{account.login_id}</span>
                        </span>
                        <button
                          onClick={() => {
                            void copyToClipboard(account.login_id);
                          }}
                          aria-label={`Copy login ID for ${account.students?.name}`}
                          className="inline-flex min-h-9 items-center gap-1 px-1 text-primary hover:underline"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                        <Badge variant="outline" className="max-w-full text-xs">
                          <UserCheck className="w-3 h-3 mr-1" />
                          {account.students?.program || 'Program'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-10 gap-1.5"
                      >
                        <Link
                          to="/admin/dashboard/managers"
                          state={{ loginId: account.login_id }}
                        >
                          <ShieldCheck className="size-4" /> CMS access
                        </Link>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-10 flex-1 gap-1.5 sm:flex-none"
                        onClick={() => handleResetOpen(account)}
                      >
                        <RefreshCw className="w-3 h-3" /> Reset password
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove access for ${account.students?.name}`}
                        title="Remove login"
                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => {
                          if (confirm('Remove this portal account?')) {
                            deleteMutation.mutate(account.id);
                          }
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <Dialog open={createOpen} onOpenChange={handleCreateClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {createdCreds
                ? 'Student account created'
                : 'Create portal account'}
            </DialogTitle>
            <DialogDescription>
              {createdCreds
                ? 'The student can now sign in to the student portal.'
                : 'Select a student to create their sign-in details.'}
            </DialogDescription>
          </DialogHeader>

          {createdCreds ? (
            <div className="space-y-4">
              <CreatedLoginDetails login={createdCreds} />
              <Button
                onClick={() => handleCreateClose(false)}
                className="w-full min-h-11 rounded-xl"
              >
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg bg-muted/50 border border-border p-3 flex items-start gap-2">
                <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground">
                  The admission year determines the Student ID and temporary
                  password. Registered contacts receive the 15-minute
                  first-login PIN by email.
                </p>
              </div>
              <div>
                <label htmlFor="portal-student" className="text-sm font-medium">
                  Select student *
                </label>
                <select
                  id="portal-student"
                  value={selectedStudent}
                  onChange={(e) => setSelectedStudent(e.target.value)}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm mt-1"
                >
                  <option value="">Choose a student...</option>
                  {availableStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} - {s.program}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                onClick={() => createMutation.mutate()}
                disabled={createMutation.isPending || !selectedStudent}
                className="w-full"
              >
                {createMutation.isPending ? (
                  <Spinner size={16} />
                ) : (
                  'Create Account'
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={resetOpen} onOpenChange={handleResetClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pinMutation.data
                ? 'New first-login PIN'
                : resetSuccess
                  ? 'Password updated'
                  : 'Manage sign-in'}
            </DialogTitle>
            <DialogDescription>
              {pinMutation.data
                ? 'Updated sign-in details for '
                : resetSuccess
                  ? 'Temporary password for '
                  : 'Set a new password for '}
              <strong>{resetAccount?.students?.name}</strong> (
              {resetAccount?.login_id})
            </DialogDescription>
          </DialogHeader>
          {pinMutation.data ? (
            <div className="space-y-4">
              <CreatedLoginDetails login={pinMutation.data} />
              <Button
                onClick={() => handleResetClose(false)}
                className="w-full min-h-11"
              >
                Done
              </Button>
            </div>
          ) : resetSuccess ? (
            <div className="space-y-4">
              <dl className="rounded-xl border bg-muted/30">
                <LoginDetail
                  label="New password"
                  value={newPassword}
                  privateValue
                />
              </dl>
              <p className="text-sm text-muted-foreground">
                Share this privately. The student will set a new password on the
                next sign-in.
              </p>
              <Button
                onClick={() => handleResetClose(false)}
                className="w-full min-h-11 rounded-xl"
              >
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {resetAccount &&
                /^GSAI-\d{2}-\d{3,}$/i.test(resetAccount.login_id) && (
                  <div className="rounded-xl border bg-muted/30 p-3 space-y-2">
                    <h3 className="font-semibold text-sm">First sign-in</h3>
                    <p className="text-sm text-muted-foreground">
                      For students still setting up their account. Replaces the
                      previous PIN and emails the saved contacts.
                    </p>
                    <Button
                      variant="outline"
                      className="w-full min-h-11"
                      disabled={
                        resetMutation.isPending || pinMutation.isPending
                      }
                      onClick={() =>
                        pinMutation.mutate(resetAccount.auth_user_id)
                      }
                    >
                      <RefreshCw className="size-4" />
                      {pinMutation.isPending
                        ? 'Issuing PIN…'
                        : 'Issue fresh PIN'}
                    </Button>
                  </div>
                )}
              <div>
                <label
                  htmlFor="new-portal-password"
                  className="text-sm font-medium"
                >
                  New password *
                </label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  id="new-portal-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Include upper and lowercase letters, a number and a symbol.
                  The student must change it on first login.
                </p>
              </div>
              <Button
                onClick={() => resetMutation.mutate()}
                disabled={resetMutation.isPending || pinMutation.isPending}
                className="w-full"
              >
                {resetMutation.isPending ? (
                  <Spinner size={16} />
                ) : (
                  'Reset Password'
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
