import { copyToClipboard } from '@/utils/copyText';
import {
  createStudentAccount,
  type CreatedLogin,
} from '@/services/supabase/studentAccounts';
import { CreatedLoginDetails } from '@/components/admin/CreatedLoginDetails';
import {
  notifyEnrollment,
  type EnrollmentActionEmailType,
} from '@/services/supabase/enrollmentEmail';
import { dateInputValue, isCalendarDate } from '@/utils/adminDates';
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSearchParams } from 'react-router-dom';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import {
  AdminRecord,
  AdminRecords,
  AdminRecordsSkeleton,
  AdminViewToggle,
} from '@/components/admin/AdminRecords';
import { useAdminView } from '@/hooks/useAdminView';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { toast } from '@/hooks/useToast';
import { format } from 'date-fns';
import {
  UserPlus,
  Search,
  Eye,
  Check,
  X,
  Clock,
  Trash2,
  Phone,
  User,
  Copy,
  CheckCircle,
  MessageCircle,
  RefreshCw,
} from 'lucide-react';
import Spinner from '@/components/ui/spinner';
import { EnrollmentStatsSkeleton } from '@/components/admin/EnrollmentSkeletons';
import { createWhatsAppUrl, openWhatsAppConversation } from '@/utils/whatsapp';
import {
  buildEnrollmentPortalMessage,
  buildEnrollmentRejectedMessage,
  buildEnrollmentStageMessage,
  getEnrollmentStageActionLabel,
  type EnrollmentMessageStage,
} from '@/utils/enrollmentMessages';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

interface EnrollmentRequest {
  id: string;
  student_name: string;
  age: number;
  gender: string;
  parent_name: string;
  parent_email: string | null;
  parent_phone: string | null;
  program: string;
  aadhar_number: string | null;
  student_email: string | null;
  student_phone: string | null;
  message: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
  reviewed_at: string | null;
  linked_student_id?: string | null;
  students?: { student_portal_accounts?: { login_id: string } | null } | null;
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: {
    label: 'Pending',
    className: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
  },
  approved: {
    label: 'Approved',
    className: 'bg-green-500/10 text-green-600 border-green-500/20',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-red-500/10 text-red-600 border-red-500/20',
  },
  contacted: {
    label: 'Contacted',
    className: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  },
};

const resolveEnrollmentMessageStage = (
  status: string
): EnrollmentMessageStage => {
  switch (status) {
    case 'contacted':
      return 'contacted';
    case 'approved':
      return 'approved';
    case 'rejected':
      return 'rejected';
    case 'pending':
    default:
      return 'pending';
  }
};

const phoneFor = (req: EnrollmentRequest) =>
  req.parent_phone || req.student_phone || '';

function getFriendlySupabaseMessage(error: unknown, fallback: string): string {
  const friendly = mapSupabaseErrorToFriendly(error);
  if (friendly?.message) return friendly.message;
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message?: unknown }).message || fallback);
  }
  return fallback;
}

export default function EnrollmentRequestsManager() {
  const queryClient = useQueryClient();
  const [view, setView] = useAdminView('enrollments');
  const [search, setSearch] = useState('');
  const [viewReq, setViewReq] = useState<EnrollmentRequest | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [params, setParams] = useSearchParams();
  const selectedStatus = params.get('status') || '';
  const statusFilter = Object.prototype.hasOwnProperty.call(
    STATUS_CONFIG,
    selectedStatus
  )
    ? selectedStatus
    : 'all';
  const setStatusFilter = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === 'all') next.delete('status');
    else next.set('status', value);
    setParams(next, { replace: true });
  };
  const [actionLocks, setActionLocks] = useState<Record<string, boolean>>({});

  // Approve flow state
  const [approveReq, setApproveReq] = useState<EnrollmentRequest | null>(null);
  const [approveStep, setApproveStep] = useState<'confirm' | 'done'>('confirm');
  const [aadharNumber, setAadharNumber] = useState('');
  const [joinDate, setJoinDate] = useState(dateInputValue());
  const [createdCreds, setCreatedCreds] = useState<CreatedLogin | null>(null);

  const {
    data: requests = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['enrollment-requests'],
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from('enrollment_requests')
        .select(
          'id,student_name,age,gender,parent_name,parent_email,parent_phone,program,aadhar_number,student_email,student_phone,message,status,admin_notes,created_at,reviewed_at,linked_student_id,students!enrollment_requests_linked_student_id_fkey(student_portal_accounts(login_id))'
        )
        .order('created_at', { ascending: false })
        .abortSignal(signal);
      if (error) throw error;
      return (data || []) as EnrollmentRequest[];
    },
    staleTime: 10_000,
    gcTime: 5 * 60_000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  const buildMessagePayload = (req: EnrollmentRequest, notes?: string) => ({
    parentName: req.parent_name,
    parentPhone: req.parent_phone,
    studentName: req.student_name,
    age: req.age,
    gender: req.gender,
    program: req.program,
    studentEmail: req.student_email,
    studentPhone: req.student_phone,
    notes,
  });

  const getActionLockKey = (
    requestId: string,
    action: EnrollmentActionEmailType
  ) => `${requestId}:${action}`;

  const isActionLocked = (
    requestId: string,
    action: EnrollmentActionEmailType
  ) => Boolean(actionLocks[getActionLockKey(requestId, action)]);

  const setActionLocked = (
    requestId: string,
    action: EnrollmentActionEmailType,
    locked: boolean
  ) => {
    const lockKey = getActionLockKey(requestId, action);
    setActionLocks((prev) => {
      if (locked) return { ...prev, [lockKey]: true };
      const next = { ...prev };
      delete next[lockKey];
      return next;
    });
  };

  const sendEnrollmentActionEmail = async (
    req: EnrollmentRequest,
    action: 'contacted' | 'rejected'
  ) => {
    const delivery = await notifyEnrollment(req.id, action).catch(
      () => 'failed'
    );
    if (delivery === 'accepted') toast.success('Email accepted for delivery.');
    else if (delivery === 'missing')
      toast.warning('Status saved. No valid email on file.');
    else if (delivery === 'processing' || delivery === 'sent')
      toast.info('Email already sent or in progress.');
    else toast.warning('Status saved. Email delivery unconfirmed.');
  };
  const sendRejectionNotification = async (
    req: EnrollmentRequest,
    notes: string
  ) => {
    const message = buildEnrollmentRejectedMessage(
      buildMessagePayload(req, notes)
    );
    if (!openWhatsAppConversation(phoneFor(req), message))
      toast.warning('WhatsApp could not open.');
    await sendEnrollmentActionEmail(req, 'rejected');
  };

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      status,
      notes,
    }: {
      id: string;
      status: string;
      notes?: string;
    }) => {
      const { error } = await supabase
        .from('enrollment_requests')
        .update({
          status,
          admin_notes: notes || null,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', id)
        .in('status', ['pending', 'contacted'])
        .select('id')
        .single();
      if (error) throw error;
      return { id, status, notes };
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['enrollment-requests'] });
      toast.success('Request updated');
    },
    onError: (e: Error) =>
      toast.error(getFriendlySupabaseMessage(e, 'Failed to update request')),
  });

  const deleteMutation = useMutation({
    mutationFn: async (req: EnrollmentRequest) => {
      if (req.status !== 'approved') {
        const { error } = await supabase
          .from('enrollment_requests')
          .delete()
          .eq('id', req.id)
          .neq('status', 'approved')
          .select('id')
          .single();
        if (error) throw error;
        return;
      }

      let linkedStudentId = req.linked_student_id || null;

      if (!linkedStudentId && req.aadhar_number) {
        const { data: matchedStudent, error: studentLookupError } =
          await supabase
            .from('students')
            .select('id')
            .eq('aadhar_number', req.aadhar_number)
            .maybeSingle();

        if (studentLookupError) throw studentLookupError;
        linkedStudentId = matchedStudent?.id ?? null;
      }

      if (!linkedStudentId) {
        throw new Error(
          'Approved request is not linked to a student record. Delete student from Student Management first.'
        );
      }

      const { data, error } = await supabase.functions.invoke(
        'delete-student-account',
        {
          body: {
            student_id: linkedStudentId,
            enrollment_request_id: req.id,
          },
        }
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enrollment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['student-programs'] });
      queryClient.invalidateQueries({ queryKey: ['all-student-programs'] });
      queryClient.invalidateQueries({ queryKey: ['student-progress'] });
      queryClient.invalidateQueries({
        queryKey: ['discipline-progress-admin'],
      });
      queryClient.invalidateQueries({ queryKey: ['fees'] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['promotion-history'] });
      queryClient.invalidateQueries({ queryKey: ['students-portal-status'] });
      queryClient.invalidateQueries({ queryKey: ['portal-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['belt-exam-notifications'] });
      queryClient.invalidateQueries({
        queryKey: ['competition-registrations'],
      });
      queryClient.invalidateQueries({ queryKey: ['competition-certificates'] });
      toast.success('Request deleted');
    },
    onError: (e: Error) =>
      toast.error(getFriendlySupabaseMessage(e, 'Failed to delete request')),
  });

  const [approving, setApproving] = useState(false);

  const handleStartApprove = (req: EnrollmentRequest) => {
    if (isActionLocked(req.id, 'approved')) return;
    setApproveReq(req);
    if (viewReq?.id !== req.id) setAdminNotes(req.admin_notes || '');
    setApproveStep('confirm');
    setAadharNumber(req.aadhar_number || '');
    setJoinDate(dateInputValue());
    setViewReq(null);
    setCreatedCreds(null);
  };

  const handleCreateStudent = async () => {
    if (!approveReq || approving) return;
    if (!isCalendarDate(joinDate)) {
      toast.error('Choose a valid join date.');
      return;
    }
    if (!/^\d{12}$/.test(aadharNumber)) {
      toast.error('Aadhaar number must be exactly 12 digits');
      return;
    }
    setApproving(true);
    setActionLocked(approveReq.id, 'approved', true);
    try {
      // An unsaved review note belongs only to the currently selected request.
      if (adminNotes.trim() !== (approveReq.admin_notes ?? '').trim()) {
        const { error } = await supabase
          .from('enrollment_requests')
          .update({ admin_notes: adminNotes.trim() || null })
          .eq('id', approveReq.id)
          .in('status', ['pending', 'contacted'])
          .select('id')
          .single();
        if (error)
          throw new Error(
            'Could not save your review note. Refresh the enrollment and try again.'
          );
      }
      const login = await createStudentAccount({
        enrollment_id: approveReq.id,
        join_date: joinDate,
        aadhaar: aadharNumber.trim(),
      });
      setCreatedCreds(login);
      setApproveStep('done');
      toast.success('Enrollment approved and portal account created.');
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Approval unconfirmed. Refresh the roster.'
      );
    } finally {
      setApproving(false);
      setActionLocked(approveReq.id, 'approved', false);
      for (const key of [
        'students',
        'enrollment-requests',
        'admin-notification-counts',
        'portal-accounts',
        'students-without-portal',
        'students-portal-status',
        'enrollment-request-emails',
        'dashboard-analytics',
      ])
        void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
  const handleCloseApprove = () => {
    if (approving) return;
    setApproveReq(null);
    setCreatedCreds(null);
    setAadharNumber('');
  };
  const handleRejectWithNotes = (req: EnrollmentRequest) => {
    if (!adminNotes.trim()) {
      toast.error('Please add a reason/note before rejecting');
      return;
    }
    if (isActionLocked(req.id, 'rejected')) return;

    setActionLocked(req.id, 'rejected', true);
    updateMutation
      .mutateAsync({
        id: req.id,
        status: 'rejected',
        notes: adminNotes,
      })
      .then(async () => {
        await sendRejectionNotification(req, adminNotes);
        setViewReq(null);
      })
      .catch(() => undefined)
      .finally(() => {
        setActionLocked(req.id, 'rejected', false);
      });
  };

  const handleMarkContacted = (req: EnrollmentRequest, notes?: string) => {
    if (isActionLocked(req.id, 'contacted')) return;

    setActionLocked(req.id, 'contacted', true);
    updateMutation
      .mutateAsync({
        id: req.id,
        status: 'contacted',
        notes,
      })
      .then(async () => {
        await sendEnrollmentActionEmail(req, 'contacted');
      })
      .catch(() => undefined)
      .finally(() => {
        setActionLocked(req.id, 'contacted', false);
      });
  };

  const keyword = search.trim().toLowerCase();
  const filtered = requests.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    return (
      !keyword ||
      [
        r.student_name,
        r.students?.student_portal_accounts?.login_id ?? '',
        r.parent_name,
        r.program,
        r.parent_phone,
        r.student_phone,
        r.student_email,
        r.parent_email,
      ].some((field) => field?.toLowerCase().includes(keyword))
    );
  });
  const counts = requests.reduce<Record<string, number>>((result, request) => {
    result[request.status] = (result[request.status] ?? 0) + 1;
    return result;
  }, {});

  const currentWhatsAppStage = viewReq
    ? resolveEnrollmentMessageStage(viewReq.status)
    : 'pending';

  const currentWhatsAppMessage = viewReq
    ? buildEnrollmentStageMessage(
        currentWhatsAppStage,
        buildMessagePayload(
          viewReq,
          adminNotes.trim() || viewReq.admin_notes || undefined
        )
      )
    : '';

  const currentWhatsAppLabel = viewReq
    ? getEnrollmentStageActionLabel(currentWhatsAppStage)
    : 'WhatsApp Parent';

  const canRejectFromModal = adminNotes.trim().length > 0;

  const parentWhatsAppUrl = viewReq
    ? createWhatsAppUrl(phoneFor(viewReq), currentWhatsAppMessage)
    : null;

  const credentialsMessage =
    approveReq && createdCreds
      ? buildEnrollmentPortalMessage({
          ...buildMessagePayload(approveReq),
          loginId: createdCreds.loginId,
          portalUrl: 'https://ghataksportsacademy.com/student/login',
        })
      : '';

  const credentialsWhatsAppUrl = approveReq
    ? createWhatsAppUrl(phoneFor(approveReq), credentialsMessage)
    : null;

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Enrollments"
        description="Review applications, contact families and enroll students."
        actions={
          <Button
            variant="outline"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            <RefreshCw className={isFetching ? 'animate-spin' : ''} />
            Refresh
          </Button>
        }
      />
      {isLoading ? (
        <EnrollmentStatsSkeleton />
      ) : (
        !isError && (
          <div
            role="group"
            aria-label="Filter by application status"
            className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4"
          >
            {[
              { status: 'pending', color: 'bg-amber-500' },
              { status: 'contacted', color: 'bg-blue-500' },
              { status: 'approved', color: 'bg-emerald-500' },
              { status: 'rejected', color: 'bg-rose-500' },
            ].map(({ status, color }) => (
              <button
                key={status}
                aria-pressed={statusFilter === status}
                className={cn(
                  'admin-panel flex min-w-0 flex-wrap items-center justify-between gap-1 px-3 py-3 text-left transition-colors hover:border-primary/50 sm:p-4',
                  statusFilter === status &&
                    'border-primary bg-primary/5 ring-1 ring-primary'
                )}
                onClick={() =>
                  setStatusFilter(statusFilter === status ? 'all' : status)
                }
              >
                <span className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground sm:text-sm">
                  <span className={cn('h-2 w-2 rounded-full', color)} />
                  {STATUS_CONFIG[status].label}
                </span>
                <span className="text-lg font-semibold tabular-nums sm:text-xl">
                  {counts[status] ?? 0}
                </span>
              </button>
            ))}
          </div>
        )
      )}
      <section className="admin-panel">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3 sm:p-4">
          <div className="relative w-full min-w-[min(100%,14rem)] sm:max-w-sm sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search by student, parent, program or phone"
              placeholder="Name, program or phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
            {!isError && !isLoading && (
              <span role="status">
                {filtered.length} of {requests.length}{' '}
                {requests.length === 1 ? 'request' : 'requests'}
              </span>
            )}
            {(search || statusFilter !== 'all') && (
              <Button
                variant="link"
                className="px-0"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
          <AdminViewToggle view={view} onChange={setView} />
        </div>
        <div className="min-w-0">
          {isLoading ? (
            <div className="p-3">
              <AdminRecordsSkeleton view={view} label="enrollments" />
            </div>
          ) : isError ? (
            <div role="alert" className="p-6 text-center text-sm">
              Could not load enrollment requests.{' '}
              <Button variant="link" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 sm:py-16 space-y-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-muted flex items-center justify-center">
                {requests.length === 0 ? (
                  <UserPlus className="w-8 h-8 sm:w-10 sm:h-10 text-muted-foreground" />
                ) : (
                  <Search className="w-8 h-8 sm:w-10 sm:h-10 text-muted-foreground" />
                )}
              </div>
              <div className="text-center space-y-1.5">
                <h3 className="text-lg font-semibold text-foreground">
                  {requests.length === 0
                    ? 'No enrollment requests yet'
                    : 'No matching requests'}
                </h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  {requests.length === 0
                    ? 'Enrollment requests will appear here when parents submit the form on your website.'
                    : "Try adjusting your search or status filter to find the request you're looking for."}
                </p>
              </div>
              {requests.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                  }}
                >
                  Reset Filters
                </Button>
              )}
            </div>
          ) : (
            <AdminRecords
              view={view}
              label="Enrollment requests"
              columns={['Student', 'Contact and notes', 'Actions']}
              embedded
            >
              {filtered.map((req) => {
                const config =
                  STATUS_CONFIG[req.status] || STATUS_CONFIG.pending;
                return (
                  <AdminRecord
                    key={req.id}
                    view={view}
                    heading={
                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-foreground sm:text-base">
                            {req.student_name}
                          </h3>
                          {req.students?.student_portal_accounts?.login_id && (
                            <Badge variant="outline" className="font-mono">
                              {req.students.student_portal_accounts.login_id.toUpperCase()}
                            </Badge>
                          )}
                          <Badge
                            variant="outline"
                            className={`text-xs ${config.className}`}
                          >
                            {config.label}
                          </Badge>
                          <Badge
                            variant="secondary"
                            className="max-w-full text-xs"
                          >
                            {req.program}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
                          <span>
                            Age {req.age} • {req.gender}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />{' '}
                            {format(new Date(req.created_at), 'MMM d, yyyy')}
                          </span>
                        </div>
                      </div>
                    }
                    detail={
                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <User className="h-3.5 w-3.5 shrink-0" />{' '}
                            {req.parent_name}
                          </span>
                          <a
                            href={`tel:${phoneFor(req)}`}
                            className="inline-flex min-h-9 items-center gap-1 text-primary hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5 shrink-0" />{' '}
                            {phoneFor(req)}
                          </a>
                        </div>
                        {req.admin_notes && (
                          <div className="rounded-lg border border-border/60 bg-muted/40 px-2.5 py-1.5 text-xs text-muted-foreground">
                            Note: {req.admin_notes}
                          </div>
                        )}
                      </div>
                    }
                    actions={
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-10 gap-1 px-2.5 text-[13px]"
                          onClick={() => {
                            setViewReq(req);
                            setAdminNotes(req.admin_notes || '');
                          }}
                        >
                          <Eye className="w-3 h-3" /> View
                        </Button>

                        {req.status !== 'approved' &&
                          req.status !== 'rejected' && (
                            <Button
                              size="sm"
                              className="h-10 gap-1 px-2.5 text-[13px]"
                              disabled={isActionLocked(req.id, 'approved')}
                              onClick={() => handleStartApprove(req)}
                            >
                              <Check className="w-3 h-3" /> Approve
                            </Button>
                          )}

                        {req.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-10 gap-1 px-2.5 text-[13px]"
                              disabled={
                                isActionLocked(req.id, 'contacted') ||
                                updateMutation.isPending
                              }
                              onClick={() => handleMarkContacted(req)}
                            >
                              <Phone className="w-3 h-3" /> Contact
                            </Button>
                          </>
                        )}

                        {(req.status === 'pending' ||
                          req.status === 'contacted') && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-10 gap-1 px-2.5 text-[13px] text-destructive hover:bg-destructive/10 hover:text-destructive"
                            disabled={
                              isActionLocked(req.id, 'rejected') ||
                              updateMutation.isPending
                            }
                            onClick={() => {
                              setViewReq(req);
                              setAdminNotes(req.admin_notes || '');
                            }}
                          >
                            <X className="w-3 h-3" /> Reject
                          </Button>
                        )}

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete request for ${req.student_name}`}
                              title="Delete request"
                              className="ml-auto text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:ml-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete the request for {req.student_name}?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Permanently remove this enrollment request. If
                                it is approved, the linked student profile,
                                login credentials, progression, fees, and all
                                related records will also be deleted forever.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground"
                                onClick={() => deleteMutation.mutate(req)}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    }
                  />
                );
              })}
            </AdminRecords>
          )}
        </div>
      </section>

      {/* Detail Modal */}
      <Dialog
        open={!!viewReq}
        onOpenChange={(o) => {
          if (!o) setViewReq(null);
        }}
      >
        <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-[min(56rem,calc(100vw-1.5rem))] flex-col gap-0 overflow-y-auto rounded-xl p-0 [overflow-wrap:anywhere] sm:w-full">
          <DialogHeader className="shrink-0 border-b bg-card px-4 py-3.5 pr-12 text-left sm:px-6 sm:pr-12">
            <DialogTitle className="text-base leading-6 sm:text-lg">
              Enrollment Request
            </DialogTitle>
            <DialogDescription className="text-xs leading-5 sm:text-sm">
              {viewReq?.student_name} · {viewReq?.program}
            </DialogDescription>
          </DialogHeader>
          {viewReq && (
            <>
              <div className="min-w-0 shrink-0 px-4 py-4 sm:px-6 sm:py-5">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className={
                        STATUS_CONFIG[viewReq.status]?.className ||
                        'bg-muted text-muted-foreground'
                      }
                    >
                      {STATUS_CONFIG[viewReq.status]?.label || viewReq.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Submitted {format(new Date(viewReq.created_at), 'PPp')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      { label: 'Student', value: viewReq.student_name },
                      ...(viewReq.students?.student_portal_accounts?.login_id
                        ? [
                            {
                              label: 'Student ID',
                              value:
                                viewReq.students.student_portal_accounts.login_id.toUpperCase(),
                            },
                          ]
                        : []),
                      {
                        label: 'Age / Gender',
                        value: `${viewReq.age} yrs • ${viewReq.gender}`,
                      },
                      { label: 'Program', value: viewReq.program },
                      { label: 'Parent', value: viewReq.parent_name },
                      viewReq.parent_phone && {
                        label: 'Parent Phone',
                        value: viewReq.parent_phone,
                        href: `tel:${viewReq.parent_phone}`,
                      },
                      viewReq.parent_email && {
                        label: 'Parent Email',
                        value: viewReq.parent_email,
                        href: `mailto:${viewReq.parent_email}`,
                      },
                      viewReq.student_phone && {
                        label: 'Student Phone',
                        value: viewReq.student_phone,
                        href: `tel:${viewReq.student_phone}`,
                      },
                      viewReq.student_email && {
                        label: 'Student Email',
                        value: viewReq.student_email,
                        href: `mailto:${viewReq.student_email}`,
                      },
                      viewReq.aadhar_number && {
                        label: 'Aadhar Number',
                        value: viewReq.aadhar_number.replace(
                          /(\d{4})(\d{4})(\d{4})/,
                          '$1-$2-$3'
                        ),
                        mono: true,
                      },
                    ]
                      .filter(Boolean)
                      .map((field) => {
                        const f = field as {
                          label: string;
                          value: string;
                          href?: string;
                          mono?: boolean;
                        };
                        return (
                          <div key={f.label} className="bg-card p-3 sm:p-3.5">
                            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              {f.label}
                            </p>
                            {f.href ? (
                              <a
                                href={f.href}
                                className="mt-0.5 block break-all text-sm font-medium text-primary hover:underline"
                              >
                                {f.value}
                              </a>
                            ) : (
                              <p
                                className={`mt-0.5 break-words text-sm font-medium ${f.mono ? 'font-mono' : ''}`}
                              >
                                {f.value}
                              </p>
                            )}
                          </div>
                        );
                      })}
                  </div>

                  {viewReq.message && (
                    <div className="rounded-xl border border-border bg-muted/40 p-3.5 sm:p-4">
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        Message
                      </p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                        {viewReq.message}
                      </p>
                    </div>
                  )}

                  <div className="rounded-xl border border-border bg-card p-3.5 sm:p-4">
                    <label
                      htmlFor="enrollment-notes"
                      className="text-sm font-medium"
                    >
                      Admin Notes{' '}
                      {viewReq.status !== 'approved' &&
                      viewReq.status !== 'rejected'
                        ? '(required for rejection)'
                        : ''}
                    </label>
                    <Textarea
                      id="enrollment-notes"
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add a note"
                      rows={3}
                      className="mt-1.5 text-sm"
                      disabled={
                        viewReq.status === 'approved' ||
                        viewReq.status === 'rejected'
                      }
                    />
                    {viewReq.status !== 'approved' &&
                      viewReq.status !== 'rejected' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2 w-full sm:w-auto"
                          disabled={updateMutation.isPending}
                          onClick={() => {
                            updateMutation.mutate({
                              id: viewReq.id,
                              status: viewReq.status,
                              notes: adminNotes,
                            });
                          }}
                        >
                          Save Notes
                        </Button>
                      )}
                  </div>

                  {viewReq.status === 'approved' && (
                    <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-sm font-medium text-green-700 dark:text-green-400">
                      This enrollment has been approved. Student has been added.
                    </div>
                  )}
                  {viewReq.status === 'rejected' && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm font-medium text-destructive">
                      This enrollment has been rejected.
                    </div>
                  )}
                  {viewReq.status !== 'approved' &&
                    viewReq.status !== 'rejected' &&
                    !canRejectFromModal && (
                      <p className="text-xs text-muted-foreground">
                        Add a rejection reason in Admin Notes to enable the
                        reject action.
                      </p>
                    )}
                </div>
              </div>

              <div className="shrink-0 space-y-2 border-t border-border bg-card/80 px-4 py-3 sm:px-6 sm:py-4 backdrop-blur">
                {viewReq.status !== 'approved' &&
                  viewReq.status !== 'rejected' && (
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-2 [&>button]:h-auto [&>button]:whitespace-normal">
                      {viewReq.status === 'pending' && (
                        <Button
                          variant="outline"
                          className="min-h-11 w-full gap-1.5 sm:min-h-10"
                          disabled={
                            isActionLocked(viewReq.id, 'contacted') ||
                            updateMutation.isPending
                          }
                          onClick={() =>
                            handleMarkContacted(
                              viewReq,
                              adminNotes || undefined
                            )
                          }
                        >
                          <Phone className="h-4 w-4" /> Mark Contacted
                        </Button>
                      )}
                      <Button
                        className="min-h-11 w-full gap-1.5 sm:min-h-10"
                        disabled={
                          approving || isActionLocked(viewReq.id, 'approved')
                        }
                        onClick={() => {
                          setViewReq(null);
                          handleStartApprove(viewReq);
                        }}
                      >
                        <Check className="h-4 w-4" /> Approve & Create Student
                      </Button>
                      <Button
                        variant="destructive"
                        className="min-h-11 w-full gap-1.5 sm:min-h-10"
                        disabled={
                          !canRejectFromModal ||
                          isActionLocked(viewReq.id, 'rejected') ||
                          updateMutation.isPending
                        }
                        onClick={() => handleRejectWithNotes(viewReq)}
                      >
                        <X className="h-4 w-4" /> Reject & Notify
                      </Button>
                    </div>
                  )}

                {parentWhatsAppUrl ? (
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-2 [&>button]:h-auto [&>button]:whitespace-normal">
                    <a
                      href={parentWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:min-h-10"
                    >
                      {currentWhatsAppLabel}
                    </a>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 w-full sm:min-h-10"
                      onClick={() => copyToClipboard(currentWhatsAppMessage)}
                    >
                      <Copy className="mr-2 h-4 w-4" /> Copy Text
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 w-full sm:min-h-10"
                      onClick={() => copyToClipboard(phoneFor(viewReq))}
                    >
                      <Phone className="mr-2 h-4 w-4" /> Copy Number
                    </Button>
                  </div>
                ) : (
                  <div className="w-full rounded-lg bg-muted py-2 text-center text-sm font-medium text-muted-foreground">
                    Parent phone number is invalid for WhatsApp
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve & Add Student Flow */}
      <Dialog
        open={!!approveReq}
        onOpenChange={(o) => {
          if (!o) handleCloseApprove();
        }}
      >
        <DialogContent
          className="max-w-md gap-4"
          onInteractOutside={(event) => {
            if (approving || createdCreds) event.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {createdCreds ? (
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle className="size-5" aria-hidden="true" />
                </span>
              ) : (
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-primary">
                  <UserPlus className="size-5" aria-hidden="true" />
                </span>
              )}
              <span>
                {createdCreds ? 'Enrollment approved' : 'Approve enrollment'}
              </span>
            </DialogTitle>
            <DialogDescription>
              {createdCreds ? (
                <>
                  <strong className="text-foreground">
                    {approveReq?.student_name}
                  </strong>{' '}
                  can now sign in to the student portal.
                </>
              ) : (
                'Review the student details and admission date before creating the portal account.'
              )}
            </DialogDescription>
          </DialogHeader>
          {approveStep === 'confirm' && approveReq && (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1.5 text-[13px] leading-5 sm:text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Name</span>
                  <span className="font-medium break-words text-right">
                    {approveReq.student_name}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Program</span>
                  <span className="font-medium break-words text-right">
                    {approveReq.program}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Parent</span>
                  <span className="font-medium break-words text-right">
                    {approveReq.parent_name}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Phone</span>
                  <span className="font-medium break-all text-right">
                    {phoneFor(approveReq)}
                  </span>
                </div>
              </div>
              <div>
                <label
                  htmlFor="enrollment-aadhaar"
                  className="text-[13px] leading-5 font-medium sm:text-sm"
                >
                  Aadhaar number *
                </label>
                <Input
                  id="enrollment-aadhaar"
                  inputMode="numeric"
                  value={aadharNumber}
                  onChange={(e) =>
                    setAadharNumber(
                      e.target.value.replace(/\D/g, '').slice(0, 12)
                    )
                  }
                  placeholder="12-digit Aadhaar number"
                  maxLength={12}
                  className="mt-1 text-[13px] leading-5 sm:text-sm"
                />
                <p className="text-[11px] leading-4 text-muted-foreground mt-1 sm:text-xs">
                  Required for student records
                </p>
              </div>
              <div>
                <label
                  htmlFor="enrollment-join-date"
                  className="text-[13px] leading-5 font-medium sm:text-sm"
                >
                  Join date *
                </label>
                <Input
                  type="date"
                  id="enrollment-join-date"
                  required
                  aria-invalid={!isCalendarDate(joinDate)}
                  value={joinDate}
                  onChange={(e) => setJoinDate(e.target.value)}
                  className="mt-1 text-[13px] leading-5 sm:text-sm"
                />
                {!isCalendarDate(joinDate) && (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    Choose a valid join date.
                  </p>
                )}
              </div>
              <p className="rounded-lg bg-muted p-3 text-sm">
                The next {joinDate.slice(0, 4)} Student ID will be assigned
                automatically. Login details will go to{' '}
                {Array.from(
                  new Set(
                    [approveReq.student_email, approveReq.parent_email].filter(
                      Boolean
                    )
                  )
                ).join(' and ') ||
                  'no registered address. Add a valid contact before approving'}
                .
              </p>
              <Button
                onClick={handleCreateStudent}
                disabled={
                  approving ||
                  !isCalendarDate(joinDate) ||
                  aadharNumber.length !== 12 ||
                  !(approveReq.parent_email || approveReq.student_email)
                }
                className="w-full min-h-11 rounded-xl px-3"
              >
                {approving ? <Spinner size={16} /> : 'Approve & create account'}
              </Button>
            </div>
          )}

          {approveStep === 'done' && createdCreds && (
            <div className="space-y-4">
              <CreatedLoginDetails login={createdCreds} />
              {approveReq && credentialsWhatsAppUrl && (
                <div className="space-y-2">
                  <Button
                    asChild
                    variant="outline"
                    className="h-auto min-h-11 w-full whitespace-normal rounded-xl px-2 text-center text-primary"
                  >
                    <a
                      href={credentialsWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle aria-hidden="true" />
                      Share instructions on WhatsApp
                    </a>
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-auto min-h-11 whitespace-normal rounded-xl px-2 text-xs sm:text-sm"
                      onClick={() => void copyToClipboard(credentialsMessage)}
                    >
                      <Copy />
                      Copy message
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-auto min-h-11 whitespace-normal rounded-xl px-2 text-xs sm:text-sm"
                      onClick={() => void copyToClipboard(phoneFor(approveReq))}
                    >
                      <Phone />
                      Copy number
                    </Button>
                  </div>
                  <p className="text-center text-xs leading-4 text-muted-foreground">
                    Shared instructions exclude the password and code.
                  </p>
                </div>
              )}
              <Button
                onClick={handleCloseApprove}
                className="min-h-11 w-full rounded-xl"
              >
                Done
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
