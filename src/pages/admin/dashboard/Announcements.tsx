import { useNoticeTime } from '@/hooks/useNoticeTime';
import {
  reportDelivery,
  deliveryCounts,
  validNotificationPath,
} from '@/utils/studentCommunication';
import {
  dateInputValue,
  dateInputTimestamp,
  isCalendarDate,
} from '@/utils/adminDates';
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { AdminRecord, AdminRecords } from '@/components/admin/AdminRecords';
import { useAdminView } from '@/hooks/useAdminView';
import {
  PublishingTools,
  PublishingStatus,
} from '@/components/admin/PublishingTools';
import { useAdminCreateAction } from '@/hooks/useAdminCreateAction';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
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
import {
  Plus,
  Megaphone,
  Pencil,
  Trash2,
  Clock,
  History,
  BellRing,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { format } from 'date-fns';

import PushNotificationHistoryPanel from '@/components/admin/PushNotificationHistoryPanel';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: string;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
  created_by: string | null;
}

function getFriendlySupabaseMessage(error: unknown, fallback: string): string {
  const friendly = mapSupabaseErrorToFriendly(error);
  if (friendly?.message) return friendly.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export default function AnnouncementsManager() {
  const queryClient = useQueryClient();
  const [view, setView] = useAdminView('announcements');
  const [editingAnn, setEditingAnn] = useState<Announcement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [pushScope, setPushScope] = useState<'admin' | 'student'>('student');
  const [pushUrl, setPushUrl] = useState('/student/dashboard');
  const invalidLink = !validNotificationPath(pushUrl, pushScope);
  const [pushTarget, setPushTarget] = useState<Announcement | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [tab, setTab] = useState('notices');
  const resetFilters = () => {
    setQuery('');
    setStatus('all');
  };
  const create = () => {
    setTab('notices');
    setEditingAnn(null);
    setModalOpen(true);
  };
  useAdminCreateAction(create);

  const {
    data: announcements = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-announcements'],
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false })
        .abortSignal(signal);
      if (error) throw error;
      return data as Announcement[];
    },
    staleTime: 60000,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    placeholderData: (previousData) => previousData,
  });

  const now = useNoticeTime(announcements);
  const currentNotice = announcements.find(
    (item) => item.id === pushTarget?.id
  );
  const invalidMessage =
    !pushTarget?.title.trim() ||
    !pushTarget?.content.trim() ||
    pushTarget.title.trim().length > 120 ||
    pushTarget.content.trim().length > 300;
  const upsertMutation = useMutation({
    mutationFn: async (ann: Partial<Announcement>) => {
      if (ann.id) {
        const { error } = await supabase
          .from('announcements')
          .update({
            title: ann.title,
            content: ann.content,
            priority: ann.priority,
            is_active: ann.is_active,
            expires_at: ann.expires_at || null,
          })
          .eq('id', ann.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('announcements').insert({
          title: ann.title!,
          content: ann.content!,
          priority: ann.priority || 'normal',
          is_active: ann.is_active ?? true,
          expires_at: ann.expires_at || null,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-announcements'] });
      queryClient.invalidateQueries({ queryKey: ['student-announcements'] });
      if (!editingAnn) resetFilters();
      setModalOpen(false);
      setEditingAnn(null);
      toast.success(
        editingAnn?.id ? 'Announcement updated' : 'Announcement created'
      );
    },
    onError: (e) =>
      toast.error(
        getFriendlySupabaseMessage(e, 'Failed to save announcement.')
      ),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('announcements')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-announcements'] });
      queryClient.invalidateQueries({ queryKey: ['student-announcements'] });
      toast.success('Announcement deleted');
    },
    onError: (e) =>
      toast.error(
        getFriendlySupabaseMessage(e, 'Failed to delete announcement.')
      ),
  });

  const sendPushMutation = useMutation({
    retry: false,
    mutationFn: async (announcement: Announcement) => {
      if (
        !currentNotice?.is_active ||
        (currentNotice.expires_at &&
          Date.parse(currentNotice.expires_at) <= Date.now()) ||
        invalidLink ||
        invalidMessage
      )
        throw new Error(
          'Review the notice and its expiry date before sending.'
        );
      const message = announcement.content.trim();
      const title = announcement.title.trim();

      const { data, error } = await supabase.functions.invoke(
        'send-push-notification',
        {
          body: {
            title,
            message,
            portal_scope: pushScope,
            url: pushUrl.trim() || '/' + pushScope + '/dashboard',
          },
        }
      );

      if (error) throw error;
      return deliveryCounts(data);
    },
    onSuccess: (data) => {
      setPushTarget(null);
      queryClient.invalidateQueries({
        queryKey: ['push-notification-delivery-logs'],
      });

      reportDelivery('Push', data);
    },
    onError: (e) =>
      toast.error(
        getFriendlySupabaseMessage(e, 'Failed to send push notification.')
      ),
  });

  const cleanupSubscriptionsMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await (supabase.rpc(
        'clean_stale_push_subscriptions' as any,
        {
          p_inactive_days: 60,
          p_max_fail_count: 3,
        } as any
      ) as any);

      if (error) throw error;
      return Number(data || 0);
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({
        queryKey: ['push-notification-delivery-logs'],
      });
      toast.success(
        'Stale subscription cleanup complete',
        `${count} subscriptions marked inactive.`
      );
    },
    onError: (e) =>
      toast.error(
        getFriendlySupabaseMessage(
          e,
          'Failed to cleanup stale push subscriptions.'
        )
      ),
  });

  const priorityColor = (p: string) => {
    if (p === 'urgent') return 'bg-red-500/10 text-red-700 border-red-500/20';
    if (p === 'important')
      return 'bg-yellow-500/10 text-amber-800 border-yellow-500/20';
    return 'bg-blue-500/10 text-blue-700 border-blue-500/20';
  };

  const expired = (item: Announcement) =>
    !!item.expires_at && new Date(item.expires_at).getTime() <= now;
  const active = announcements.filter(
    (item) => item.is_active && !expired(item)
  );
  const urgent = announcements.filter((item) => item.priority === 'urgent');
  const expiring = active.filter(
    (item) =>
      item.expires_at &&
      new Date(item.expires_at).getTime() <= now + 3 * 24 * 60 * 60 * 1000
  );
  const groups = [
    { value: 'all', label: 'All notices', items: announcements },
    { value: 'active', label: 'Active', items: active },
    { value: 'urgent', label: 'Urgent', items: urgent },
    { value: 'expiring', label: 'Expire within 3 days', items: expiring },
    {
      value: 'inactive',
      label: 'Inactive',
      items: announcements.filter((item) => !item.is_active),
    },
    {
      value: 'expired',
      label: 'Expired',
      items: announcements.filter(expired),
    },
  ];
  const items =
    groups.find((group) => group.value === status)?.items ?? announcements;
  const term = query.trim().toLowerCase();
  const matching = term
    ? items.filter((ann) =>
        [ann.title, ann.content, ann.priority].some((field) =>
          field.toLowerCase().includes(term)
        )
      )
    : items;
  const filtered = Boolean(query || status !== 'all');

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Announcements"
        description="Publish notices for students and review push deliveries."
        actions={
          <Button onClick={create}>
            <Plus />
            New announcement
          </Button>
        }
      />
      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="admin-tabs" aria-label="Announcements">
          <TabsTrigger value="notices">
            <Megaphone className="h-4 w-4" />
            Notices
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="h-4 w-4" />
            Delivery logs
          </TabsTrigger>
        </TabsList>
        <TabsContent value="notices" className="space-y-4">
          <PublishingTools
            layout={{ view, onChange: setView }}
            search={query}
            onSearch={setQuery}
            placeholder="Search notices or priority"
            count={matching.length}
            total={announcements.length}
            noun={announcements.length === 1 ? 'notice' : 'notices'}
            onReset={filtered ? resetFilters : undefined}
            summary={
              <>
                <span>{active.length} active</span>
                <span>{urgent.length} urgent</span>
              </>
            }
          >
            <select
              className="h-10 max-w-full rounded-lg border bg-card px-3 text-sm max-sm:w-full"
              aria-label="Filter notices"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {groups.map((group) => (
                <option key={group.value} value={group.value}>
                  {group.label} ({group.items.length})
                </option>
              ))}
            </select>
          </PublishingTools>
          <PublishingStatus
            view={view}
            loading={isLoading}
            error={error}
            retry={() => refetch()}
            empty={!matching.length}
            filtered={filtered}
            noun="announcements"
          />
          {matching.length > 0 && (
            <AdminRecords
              view={view}
              label="Announcements"
              columns={['Notice', 'Message', 'Actions']}
            >
              {matching.map((ann) => (
                <AdminRecord
                  key={ann.id}
                  view={view}
                  heading={
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold">{ann.title}</h2>
                        <Badge
                          variant="outline"
                          className={
                            'capitalize ' + priorityColor(ann.priority)
                          }
                        >
                          {ann.priority}
                        </Badge>
                        {!ann.is_active && (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                        {expired(ann) && (
                          <Badge variant="secondary">Expired</Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                        <span>
                          Created{' '}
                          {format(new Date(ann.created_at), 'd MMM yyyy')}
                        </span>
                        {ann.expires_at && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {expired(ann) ? 'Expired' : 'Expires'}{' '}
                            {format(new Date(ann.expires_at), 'd MMM yyyy')}
                          </span>
                        )}
                      </div>
                    </div>
                  }
                  detail={
                    <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                      {ann.content}
                    </p>
                  }
                  actions={
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="outline"
                        className="flex-1 px-2"
                        onClick={() => {
                          setEditingAnn(ann);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1 px-2"
                        onClick={() => {
                          setPushTarget({ ...ann });
                          setPushScope('student');
                          setPushUrl('/student/dashboard');
                        }}
                        disabled={sendPushMutation.isPending}
                      >
                        <BellRing />
                        Push
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={'Delete ' + ann.title}
                            className="gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Delete announcement?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              “{ann.title}” will be permanently removed.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground"
                              onClick={() => deleteMutation.mutate(ann.id)}
                              disabled={deleteMutation.isPending}
                            >
                              {deleteMutation.isPending ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              ) : (
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                              )}
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  }
                />
              ))}
            </AdminRecords>
          )}
        </TabsContent>
        <TabsContent value="history">
          <PushNotificationHistoryPanel
            title="Push notifications"
            cleanupLoading={cleanupSubscriptionsMutation.isPending}
            onCleanup={() => cleanupSubscriptionsMutation.mutate()}
          />
        </TabsContent>
      </Tabs>
      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          if (!upsertMutation.isPending) {
            setModalOpen(open);
            if (!open) setEditingAnn(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingAnn ? 'Edit announcement' : 'New announcement'}
            </DialogTitle>
            <DialogDescription>
              Active notices appear in the student portal. Send push
              notifications separately.
            </DialogDescription>
          </DialogHeader>
          <AnnouncementForm
            key={editingAnn?.id ?? 'new'}
            initial={editingAnn}
            onSubmit={(data) => upsertMutation.mutate(data)}
            isPending={upsertMutation.isPending}
          />
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!pushTarget}
        onOpenChange={(open) => {
          if (!open && !sendPushMutation.isPending) setPushTarget(null);
        }}
      >
        {pushTarget && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Send push notification?</DialogTitle>
              <DialogDescription>
                Check the audience and edit the notification below. Changes here
                leave the original notice intact. Each send targets up to 200
                devices.
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-xl bg-muted p-4 text-sm">
              <Label htmlFor="push-title">Notification title</Label>
              <Input
                id="push-title"
                className="my-2 bg-white"
                disabled={sendPushMutation.isPending}
                value={pushTarget.title}
                onChange={(event) =>
                  setPushTarget({ ...pushTarget, title: event.target.value })
                }
              />
              <Label htmlFor="push-text">Message</Label>
              <Textarea
                id="push-text"
                className="my-2 bg-white"
                rows={3}
                disabled={sendPushMutation.isPending}
                value={pushTarget.content}
                onChange={(event) =>
                  setPushTarget({ ...pushTarget, content: event.target.value })
                }
              />
              <p
                role="status"
                className={
                  invalidMessage
                    ? 'text-sm text-destructive'
                    : 'text-xs text-muted-foreground'
                }
              >
                Title {pushTarget.title.trim().length}/120 / Message{' '}
                {pushTarget.content.trim().length}/300
              </p>
              {(!currentNotice?.is_active || expired(currentNotice)) && (
                <p className="mt-2 font-semibold text-amber-800">
                  This notice is inactive or expired. Activate it and check the
                  expiry date before sending.
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="push-scope">Audience</Label>
              <Select
                value={pushScope}
                disabled={sendPushMutation.isPending}
                onValueChange={(value) => {
                  if (pushUrl === '/' + pushScope + '/dashboard')
                    setPushUrl('/' + value + '/dashboard');
                  setPushScope(value as 'admin' | 'student');
                }}
              >
                <SelectTrigger id="push-scope">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Students</SelectItem>
                  <SelectItem value="admin">Admins</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="push-url">Open this link when tapped</Label>
              <Input
                id="push-url"
                disabled={sendPushMutation.isPending}
                aria-invalid={invalidLink}
                value={pushUrl}
                onChange={(e) => setPushUrl(e.target.value)}
                placeholder={'/' + pushScope + '/dashboard'}
              />
              {invalidLink && (
                <p role="alert" className="text-sm text-destructive">
                  Use a website path starting with / that this audience can
                  open.
                </p>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setPushTarget(null)}
                disabled={sendPushMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                disabled={
                  sendPushMutation.isPending ||
                  invalidLink ||
                  invalidMessage ||
                  !currentNotice?.is_active ||
                  expired(currentNotice)
                }
                onClick={() => sendPushMutation.mutate(pushTarget)}
              >
                {sendPushMutation.isPending ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <BellRing />
                )}
                Send to {pushScope === 'student' ? 'students' : 'admins'}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function AnnouncementForm({
  initial,
  onSubmit,
  isPending,
}: {
  initial: Announcement | null;
  onSubmit: (data: Partial<Announcement>) => void;
  isPending: boolean;
}) {
  const [title, setTitle] = useState(initial?.title || '');
  const [content, setContent] = useState(initial?.content || '');
  const [priority, setPriority] = useState(initial?.priority || 'normal');
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [expiresAt, setExpiresAt] = useState(
    initial?.expires_at ? dateInputValue(initial.expires_at) : ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error('Title and content are required');
      return;
    }
    if (expiresAt && !isCalendarDate(expiresAt)) {
      toast.error('Choose a valid expiry date.');
      return;
    }
    onSubmit({
      ...(initial?.id ? { id: initial.id } : {}),
      title: title.trim(),
      content: content.trim(),
      priority,
      is_active: isActive,
      expires_at: dateInputTimestamp(expiresAt, 'end', initial?.expires_at),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="notice-title">Title *</Label>
        <Input
          id="notice-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Announcement title"
          required
        />
      </div>
      <div>
        <Label htmlFor="notice-body">Content *</Label>
        <Textarea
          id="notice-body"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Announcement content..."
          rows={3}
          maxLength={1200}
          required
        />
        <p className="mt-1 text-xs text-muted-foreground">
          {content.length}/1200
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="notice-priority">Priority</Label>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger id="notice-priority">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="important">Important</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="notice-expiry">Expires on</Label>
          <Input
            id="notice-expiry"
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            aria-describedby="notice-expiry-note"
          />
          <p
            className="mt-1 text-xs text-muted-foreground"
            id="notice-expiry-note"
          >
            {initial?.expires_at &&
            expiresAt === dateInputValue(initial.expires_at)
              ? 'Expires at ' +
                format(new Date(initial.expires_at), 'p') +
                ' local time.'
              : 'New dates expire at the end of your local day. Leave blank for no expiry.'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Switch
          id="notice-active"
          checked={isActive}
          onCheckedChange={setIsActive}
        />
        <Label htmlFor="notice-active" className="mb-0">
          Active
        </Label>
      </div>
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? 'Saving...' : initial?.id ? 'Update' : 'Create'}
      </Button>
    </form>
  );
}
