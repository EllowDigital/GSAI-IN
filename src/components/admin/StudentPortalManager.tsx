import { validateStrongPassword } from '@/utils/passwordPolicy';
import { copyToClipboard } from '@/utils/copyText';
import {
  createStudentAccount,
  suggestLoginId,
} from '@/services/supabase/studentAccounts';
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
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [search, setSearch] = useState('');
  const [createdCreds, setCreatedCreds] = useState<{
    loginId: string;
    password: string;
  } | null>(null);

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
      return data || [];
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

  const handleStudentSelect = (studentId: string) => {
    setSelectedStudent(studentId);
    const student = availableStudents.find((s) => s.id === studentId);
    if (student) {
      setLoginId(suggestLoginId());
      setPassword('');
    } else {
      setLoginId('');
      setPassword('');
    }
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      return createStudentAccount(selectedStudent, loginId, password);
    },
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
        REQUEST_TIMEOUT_MS,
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
    setLoginId('');
    setPassword('');
    setCreatedCreds(null);
    setCreateOpen(true);
  };

  const handleCreateClose = (val: boolean) => {
    if (!val) {
      setSelectedStudent('');
      setLoginId('');
      setPassword('');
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
        <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-xl p-4 [overflow-wrap:anywhere] sm:p-6">
          <DialogHeader>
            <DialogTitle>Create Student Account</DialogTitle>
            <DialogDescription>
              Create login credentials for a student.
            </DialogDescription>
          </DialogHeader>

          {createdCreds ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-4 space-y-3">
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-semibold text-sm">
                    Account Created!
                  </span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-muted-foreground">Login ID:</span>
                    <div className="flex items-center gap-1.5">
                      <code className="min-w-0 break-all font-mono text-foreground">
                        {createdCreds.loginId}
                      </code>
                      <button
                        onClick={() => {
                          void copyToClipboard(createdCreds.loginId);
                        }}
                        aria-label="Copy value"
                        className="shrink-0 p-2 text-muted-foreground hover:text-foreground"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-muted-foreground">Password:</span>
                    <div className="flex items-center gap-1.5">
                      <code className="min-w-0 break-all font-mono text-foreground">
                        {createdCreds.password}
                      </code>
                      <button
                        onClick={() => {
                          void copyToClipboard(createdCreds.password);
                        }}
                        aria-label="Copy value"
                        className="shrink-0 p-2 text-muted-foreground hover:text-foreground"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Share these credentials with the student securely.
                </p>
              </div>
              <Button
                onClick={() => handleCreateClose(false)}
                className="w-full"
                variant="outline"
              >
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg bg-muted/50 border border-border p-3 flex items-start gap-2">
                <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground">
                  A unique temporary password will be generated unless you enter
                  one. The student sets a new password at first login.
                </p>
              </div>
              <div>
                <label htmlFor="portal-student" className="text-sm font-medium">
                  Select student *
                </label>
                <select
                  id="portal-student"
                  value={selectedStudent}
                  onChange={(e) => handleStudentSelect(e.target.value)}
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
              <div>
                <label
                  htmlFor="portal-login-id"
                  className="text-sm font-medium"
                >
                  Login ID *
                </label>
                <Input
                  id="portal-login-id"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value.toUpperCase())}
                  placeholder="e.g. GSAI-5549"
                  className="mt-1 font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="portal-password"
                  className="text-sm font-medium"
                >
                  Temporary password (optional)
                </label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  id="portal-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Generate automatically"
                  className="mt-1 font-mono"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Leave blank to generate a unique password, or enter at least
                  12 characters.
                </p>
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
        <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-xl p-4 [overflow-wrap:anywhere] sm:p-6">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Set a new password for{' '}
              <strong>{resetAccount?.students?.name}</strong> (
              {resetAccount?.login_id})
            </DialogDescription>
          </DialogHeader>
          {resetSuccess ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-4 space-y-3">
                <div className="flex items-center gap-2 text-green-600">
                  <ShieldCheck className="w-5 h-5" />
                  <span className="font-semibold text-sm">
                    Password Updated!
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">New Password:</span>
                  <div className="flex items-center gap-1.5">
                    <code className="min-w-0 break-all font-mono text-foreground">
                      {newPassword}
                    </code>
                    <button
                      onClick={() => {
                        void copyToClipboard(newPassword);
                      }}
                      aria-label="Copy value"
                      className="shrink-0 p-2 text-muted-foreground hover:text-foreground"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Share the new password with the student securely.
                </p>
              </div>
              <Button
                onClick={() => handleResetClose(false)}
                className="w-full"
                variant="outline"
              >
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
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
                disabled={resetMutation.isPending}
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
