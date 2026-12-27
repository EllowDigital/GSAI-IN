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
  KeyRound,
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
  parent_phone: string;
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
}

type EnrollmentActionEmailType = 'contacted' | 'approved' | 'rejected';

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

function normalizeEmail(value?: string | null): string {
  const trimmed = (value || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : '';
}

function resolveEnrollmentRecipientEmail(req: EnrollmentRequest): string {
  return normalizeEmail(req.student_email) || normalizeEmail(req.parent_email);
}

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
  const [approveStep, setApproveStep] = useState<
    'confirm' | 'credentials' | 'done'
  >('confirm');
  const [aadharNumber, setAadharNumber] = useState('');
  const [joinDate, setJoinDate] = useState(dateInputValue());
  const [loginId, setLoginId] = useState('');
  const [createdStudentId, setCreatedStudentId] = useState<string | null>(null);
  const [createdCreds, setCreatedCreds] = useState<{
    loginId: string;
    defaultPassword: string;
    portalUrl: string;
  } | null>(null);

  const {
    data: requests = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['enrollment-requests'],
    queryFn: async ({signal}) => {
      const { data, error } = (await supabase
        .from('enrollment_requests')
        .select('id,student_name,age,gender,parent_name,parent_email,parent_phone,program,aadhar_number,student_email,student_phone,message,status,admin_notes,created_at,reviewed_at,linked_student_id')
        .order('created_at', { ascending: false }).abortSignal(signal));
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

  const getEmailSentFlagColumn = (action: EnrollmentActionEmailType) => {
    switch (action) {
      case 'contacted':
        return 'contacted_email_sent';
      case 'approved':
        return 'approved_email_sent';
      case 'rejected':
      default:
        return 'rejected_email_sent';
    }
  };

  const claimEnrollmentEmailEvent = async ({
    requestId,
    action,
    recipientEmail,
    subject,
  }: {
    requestId: string;
    action: EnrollmentActionEmailType;
    recipientEmail: string;
    subject: string;
  }) => {
    const idempotencyKey = `${requestId}:${action}:${crypto.randomUUID()}`;
    const sentFlagColumn = getEmailSentFlagColumn(action);

    const { data: flagData, error: flagError } = (await supabase
      .from('enrollment_requests')
      .select(sentFlagColumn)
      .eq('id', requestId)
      .maybeSingle());

    if (flagError) throw flagError;
    if (flagData?.[sentFlagColumn]) {
      return {
        shouldSend: false,
        reason: 'already_sent',
      } as const;
    }

    const { data, error } = (await supabase
      .from('enrollment_email_events')
      .insert({
        enrollment_request_id: requestId,
        action,
        idempotency_key: idempotencyKey,
        status: 'processing',
        recipient_email: recipientEmail,
        subject,
      })
      .select('id')
      .single());

    if (error) {
      if ((error)?.code === '23505') {
        return {
          shouldSend: false,
          reason: 'duplicate_or_processing',
        } as const;
      }
      throw error;
    }

    return {
      shouldSend: true,
      eventId: data.id as string,
    } as const;
  };

  const finalizeEnrollmentEmailEvent = async ({
    eventId,
    requestId,
    action,
    sent,
    errorMessage,
  }: {
    eventId: string;
    requestId: string;
    action: EnrollmentActionEmailType;
    sent: boolean;
    errorMessage?: string;
  }) => {
    const sentFlagColumn = getEmailSentFlagColumn(action);

    const { error: eventUpdateError } = (await supabase
      .from('enrollment_email_events')
      .update({
        status: sent ? 'sent' : 'failed',
        sent_at: sent ? new Date().toISOString() : null,
        error_message: sent ? null : errorMessage || 'Email delivery failed',
      })
      .eq('id', eventId));

    if (eventUpdateError) {
      console.error(
        'Failed to update enrollment email event',
        eventUpdateError
      );
    }

    if (sent) {
      const { error: flagUpdateError } = (await supabase
        .from('enrollment_requests')
        .update({
          [sentFlagColumn]: true,
        })
        .eq('id', requestId));
      if (flagUpdateError) {
        console.error('Failed to update enrollment email sent flag', {
          requestId,
          action,
          error: flagUpdateError,
        });
      }
    }
  };

  const sendEnrollmentActionEmail = async ({
    req,
    action,
    notes,
  }: {
    req: EnrollmentRequest;
    action: EnrollmentActionEmailType;
    notes?: string;
  }) => {
    const recipientEmail = resolveEnrollmentRecipientEmail(req);
    if (!recipientEmail) {
      toast.info(
        'No valid email found for this enrollment. Use WhatsApp only.'
      );
      return;
    }

    const { buildEnrollmentStageEmail, sendEmail } =
      await import('@/utils/resendEmail');

    const emailStage =
      action === 'contacted'
        ? 'contacted'
        : action === 'approved'
          ? 'approved'
          : 'rejected';

    const emailPayload = buildEnrollmentStageEmail(emailStage, {
      parentName: req.parent_name,
      studentName: req.student_name,
      program: req.program,
      portalUrl: `${window.location.origin}/student/login`,
      gender: req.gender,
      notes,
    });

    const claim = await claimEnrollmentEmailEvent({
      requestId: req.id,
      action,
      recipientEmail,
      subject: emailPayload.subject,
    });

    if (!claim.shouldSend) {
      if (claim.reason === 'already_sent') {
        toast.info('Email already sent for this action.');
      }
      return;
    }

    try {
      const sent = await sendEmail({
        ...emailPayload,
        to: recipientEmail,
        senderPurpose: 'onboarding',
      });

      await finalizeEnrollmentEmailEvent({
        eventId: claim.eventId,
        requestId: req.id,
        action,
        sent,
        errorMessage: sent
          ? undefined
          : `Failed to send ${action} email to ${recipientEmail}`,
      });

      if (!sent) {
        toast.warning('Action saved, but email could not be delivered.');
      }
    } catch (error: any) {
      await finalizeEnrollmentEmailEvent({
        eventId: claim.eventId,
        requestId: req.id,
        action,
        sent: false,
        errorMessage: error?.message || 'Unexpected email delivery error',
      });
      throw error;
    }
  };

  // Send rejection notification via WhatsApp + idempotent email
  const sendRejectionNotification = async (
    req: EnrollmentRequest,
    notes: string
  ) => {
    const message = buildEnrollmentRejectedMessage(
      buildMessagePayload(req, notes)
    );

    const didOpenWhatsApp = openWhatsAppConversation(req.parent_phone, message);

    try {
      await sendEnrollmentActionEmail({
        req,
        action: 'rejected',
        notes,
      });

      if (didOpenWhatsApp) {
        toast.success('Rejection sent via WhatsApp and email');
      }
    } catch (error) {
      console.error('Failed to send rejection notifications:', error);
      toast.error(
        didOpenWhatsApp
          ? 'WhatsApp sent, but email failed unexpectedly.'
          : 'Both WhatsApp and email failed.'
      );
    }

    if (!didOpenWhatsApp) {
      toast.warning('Email was processed, but WhatsApp could not open.');
    }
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
      const { error } = (await supabase
        .from('enrollment_requests')
        .update({
          status,
          admin_notes: notes || null,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', id));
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
        const { error } = (await supabase
          .from('enrollment_requests')
          .delete()
          .eq('id', req.id));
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
    setApproveStep('confirm');
    setAadharNumber(req.aadhar_number || '');
    setJoinDate(dateInputValue());
    const last4 = req.aadhar_number ? req.aadhar_number.slice(-4) : '0000';
    setLoginId(`GSAI-${last4}`);
    setCreatedStudentId(null);
    setCreatedCreds(null);
  };

  const handleCreateStudent = async () => {
    if (!approveReq || approving) return;
    if (!isCalendarDate(joinDate)) {
      toast.error('Choose a valid join date.');
      return;
    }
    if (!/^\d{12}$/.test(aadharNumber)) {
      toast.error('Aadhar number must be exactly 12 digits');
      return;
    }
    setApproving(true);
    try {
      // Check Aadhar uniqueness before creating
      const { data: existingStudent } = await supabase
        .from('students')
        .select('id, name')
        .eq('aadhar_number', aadharNumber)
        .maybeSingle();

      if (existingStudent) {
        toast.error(
          `A student with this Aadhar is already registered: ${existingStudent.name}`
        );
        setApproving(false);
        return;
      }

      // Check login ID uniqueness
      const { data: existingLogin } = await supabase
        .from('student_portal_accounts')
        .select('id')
        .eq('login_id', loginId)
        .maybeSingle();

      if (existingLogin) {
        // Append random suffix to make unique
        const suffix = Math.floor(Math.random() * 90 + 10);
        setLoginId(`${loginId}-${suffix}`);
        toast.error(
          `Login ID "${loginId}" already taken. Updated to "${loginId}-${suffix}". Please try again.`
        );
        setApproving(false);
        return;
      }

      const { data: student, error } = await supabase
        .from('students')
        .insert({
          name: approveReq.student_name,
          aadhar_number: aadharNumber,
          program: approveReq.program,
          join_date: joinDate,
          parent_name: approveReq.parent_name,
          parent_email: approveReq.parent_email,
          parent_contact: approveReq.parent_phone,
        })
        .select()
        .single();
      if (error) throw error;

      const { error: updateError } = (await supabase
        .from('enrollment_requests')
        .update({
          status: 'approved',
          admin_notes: adminNotes || null,
          linked_student_id: student.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', approveReq.id));
      if (updateError) {
        console.error('Failed to update enrollment status:', updateError);
        toast.error(
          'Student created but enrollment status update failed: ' +
            getFriendlySupabaseMessage(
              updateError,
              'Unable to update enrollment status'
            )
        );
      }

      setCreatedStudentId(student.id);
      setApproveStep('credentials');
      queryClient.invalidateQueries({ queryKey: ['enrollment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success(`Student "${student.name}" created!`);
    } catch (err: any) {
      toast.error(getFriendlySupabaseMessage(err, 'Failed to create student'));
    } finally {
      setApproving(false);
    }
  };

  const handleCreatePortal = async () => {
    if (!createdStudentId || !loginId.trim() || !approveReq) {
      toast.error('Login ID is required');
      return;
    }
    if (isActionLocked(approveReq.id, 'approved')) return;

    setActionLocked(approveReq.id, 'approved', true);
    setApproving(true);
    try {
      const portalUrl = `${window.location.origin}/student/login`;
      const { data, error } = await supabase.functions.invoke(
        'create-student-account',
        {
          body: {
            student_id: createdStudentId,
            login_id: loginId.trim(),
          },
        }
      );
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (!data?.default_password) {
        throw new Error(
          'Account created but default password was not returned.'
        );
      }

      setCreatedCreds({
        loginId: loginId.trim(),
        defaultPassword: data.default_password,
        portalUrl,
      });
      setApproveStep('done');
      queryClient.invalidateQueries({ queryKey: ['portal-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['students-without-portal'] });
      toast.success('Portal account created!');

      const recipientEmail = resolveEnrollmentRecipientEmail(approveReq);

      // Send portal credentials via email if student/parent email exists.
      if (recipientEmail) {
        try {
          const { sendEmail, buildPortalCredentialsEmail } =
            await import('@/utils/resendEmail');
          const emailPayload = buildPortalCredentialsEmail({
            parentName: approveReq.parent_name,
            studentName: approveReq.student_name,
            program: approveReq.program,
            loginId: loginId.trim(),
            portalUrl,
            defaultPassword: data.default_password,
            gender: approveReq.gender,
          });

          const claim = await claimEnrollmentEmailEvent({
            requestId: approveReq.id,
            action: 'approved',
            recipientEmail,
            subject: emailPayload.subject,
          });

          if (claim.shouldSend) {
            const sent = await sendEmail({
              ...emailPayload,
              to: recipientEmail,
              senderPurpose: 'onboarding',
            });

            await finalizeEnrollmentEmailEvent({
              eventId: claim.eventId,
              requestId: approveReq.id,
              action: 'approved',
              sent,
              errorMessage: sent
                ? undefined
                : `Failed to send approved email to ${recipientEmail}`,
            });

            if (!sent) {
              toast.warning(
                'Portal account created, but the email could not be sent.'
              );
            }
          } else if (claim.reason === 'already_sent') {
            toast.info('Approved email already sent for this request.');
          }
        } catch (error) {
          console.error('Failed to send portal credentials email:', error);
          toast.warning(
            'Portal account created, but credentials email failed.'
          );
        }
      } else {
        toast.info(
          'Portal account created. No valid email found, share credentials via WhatsApp only.'
        );
      }
    } catch (err: any) {
      toast.error(
        getFriendlySupabaseMessage(err, 'Failed to create portal account')
      );
    } finally {
      setApproving(false);
      setActionLocked(approveReq.id, 'approved', false);
    }
  };

  const handleCloseApprove = () => {
    setApproveReq(null);
    setCreatedStudentId(null);
    setCreatedCreds(null);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied!');
    } catch {
      toast.error('Copy failed. Please copy manually.');
    }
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
        await sendEnrollmentActionEmail({
          req,
          action: 'contacted',
          notes,
        });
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
        r.parent_name,
        r.program,
        r.parent_phone,
        r.student_phone,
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
    ? createWhatsAppUrl(viewReq.parent_phone, currentWhatsAppMessage)
    : null;

  const credentialsMessage =
    approveReq && createdCreds
      ? buildEnrollmentPortalMessage({
          ...buildMessagePayload(approveReq),
          loginId: createdCreds.loginId,
          defaultPassword: createdCreds.defaultPassword,
          portalUrl: createdCreds.portalUrl,
        })
      : '';

  const credentialsWhatsAppUrl = approveReq
    ? createWhatsAppUrl(approveReq.parent_phone, credentialsMessage)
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
                            href={`tel:${req.parent_phone}`}
                            className="inline-flex min-h-9 items-center gap-1 text-primary hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5 shrink-0" />{' '}
                            {req.parent_phone}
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
                      {
                        label: 'Age / Gender',
                        value: `${viewReq.age} yrs • ${viewReq.gender}`,
                      },
                      { label: 'Program', value: viewReq.program },
                      { label: 'Parent', value: viewReq.parent_name },
                      {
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
                      onClick={() => copyToClipboard(viewReq.parent_phone)}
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
        <DialogContent className="max-w-md w-[calc(100vw-1rem)] max-h-[92dvh] overflow-y-auto rounded-xl p-4 [overflow-wrap:anywhere] sm:w-[calc(100vw-2rem)] sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base leading-5 sm:text-lg sm:leading-6">
              {approveStep === 'confirm' && (
                <>
                  <UserPlus className="w-5 h-5 text-green-600" /> Step 1: Create
                  Student
                </>
              )}
              {approveStep === 'credentials' && (
                <>
                  <KeyRound className="w-5 h-5 text-primary" /> Step 2: Set
                  Login
                </>
              )}
              {approveStep === 'done' && (
                <>
                  <CheckCircle className="w-5 h-5 text-green-600" /> All Done!
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs leading-4 sm:text-sm sm:leading-5">
              {approveStep === 'confirm' &&
                `Add "${approveReq?.student_name}" to your student roster.`}
              {approveStep === 'credentials' &&
                'Create portal login so the student can access their dashboard.'}
              {approveStep === 'done' &&
                'Student is enrolled and can now log in.'}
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
                    {approveReq.parent_phone}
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
                  placeholder="12 digit Aadhar number"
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
              <Button
                onClick={handleCreateStudent}
                disabled={approving || !isCalendarDate(joinDate)}
                className="w-full min-h-11 px-3 py-2.5 text-[13px] sm:min-h-10 sm:text-sm"
              >
                {approving ? <Spinner size={16} /> : 'Create Student Record'}
              </Button>
            </div>
          )}

          {approveStep === 'credentials' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-3 text-[13px] leading-5 text-green-700 dark:text-green-400 sm:text-sm">
                Student record created. Set up their portal login.
              </div>
              <div>
                <label
                  htmlFor="enrollment-login"
                  className="text-[13px] leading-5 font-medium sm:text-sm"
                >
                  Login ID *
                </label>
                <Input
                  id="enrollment-login"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="e.g. STU001"
                  className="mt-1 text-[13px] leading-5 sm:text-sm"
                />
              </div>
              <p className="text-[11px] leading-4 text-muted-foreground sm:text-xs">
                Student will sign in using default password{' '}
                <span className="font-medium">GSAI-STUDENT-2026</span> and then
                update password from student portal.
              </p>
              <Button
                onClick={handleCreatePortal}
                disabled={approving}
                className="w-full min-h-11 px-3 py-2.5 text-[13px] sm:min-h-10 sm:text-sm"
              >
                {approving ? <Spinner size={16} /> : 'Create Portal Account'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full min-h-11 px-3 py-2.5 text-[13px] text-muted-foreground sm:min-h-9 sm:text-xs"
                onClick={handleCloseApprove}
              >
                Skip — I'll set up login later
              </Button>
            </div>
          )}

          {approveStep === 'done' && createdCreds && (
            <div className="space-y-4">
              <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-4 space-y-3">
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-semibold text-[13px] leading-5 sm:text-sm">
                    Enrollment Complete!
                  </span>
                </div>
                <div className="space-y-2 text-[13px] leading-5 sm:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-muted-foreground">Login ID:</span>
                    <div className="flex items-center gap-1.5">
                      <code className="font-mono text-foreground break-all">
                        {createdCreds.loginId}
                      </code>
                      <button
                        onClick={() => copyToClipboard(createdCreds.loginId)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-muted-foreground">
                      Default Password:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <code className="font-mono text-foreground break-all">
                        {createdCreds.defaultPassword}
                      </code>
                      <button
                        onClick={() =>
                          copyToClipboard(createdCreds.defaultPassword)
                        }
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] leading-4 text-muted-foreground sm:text-xs">
                  Share these credentials privately. Student must change the
                  default password after first sign-in.
                </p>
              </div>
              {approveReq && credentialsWhatsAppUrl && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <a
                    href={credentialsWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-3 py-2.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:min-h-10 sm:text-sm sm:col-span-2"
                  >
                    📱 Send Portal Details
                  </a>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full min-h-11 px-3 py-2.5 text-[13px] sm:min-h-10 sm:text-sm"
                    onClick={() => copyToClipboard(credentialsMessage)}
                  >
                    <Copy className="w-4 h-4 mr-2" /> Copy Message
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full min-h-11 px-3 py-2.5 text-[13px] sm:min-h-10 sm:text-sm sm:col-span-2"
                    onClick={() => copyToClipboard(approveReq.parent_phone)}
                  >
                    <Phone className="w-4 h-4 mr-2" /> Copy Parent Number
                  </Button>
                </div>
              )}
              <Button
                onClick={handleCloseApprove}
                className="w-full min-h-11 px-3 py-2.5 text-[13px] sm:min-h-10 sm:text-sm"
                variant="outline"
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
