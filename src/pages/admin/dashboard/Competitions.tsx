import { isDateRangeValid } from '@/utils/adminDates';
import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { ScheduleToolbar } from '@/components/admin/ScheduleToolbar';
import { useAdminCreateAction } from '@/hooks/useAdminCreateAction';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { toast } from '@/hooks/useToast';
import Spinner from '@/components/ui/spinner';
import {
  Plus,
  Pencil,
  Trash2,
  MapPin,
  Calendar,
  Users,
  Award,
  ImageIcon,
  X,
  ExternalLink,
  Ellipsis,
  MessageCircle,
  Trophy,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import CompetitionCertificates from '@/components/admin/CompetitionCertificates';
import CompetitionRegistrations from '@/components/admin/CompetitionRegistrations';
import { isTimeoutError, withTimeout } from '@/utils/withTimeout';
import {
  openManualWhatsAppBroadcast,
  sendQueuedAnnouncement,
} from '@/utils/studentCommunication';
import { Checkbox } from '@/components/ui/checkbox';
import AnnouncementDeliveryLogs from '@/components/admin/AnnouncementDeliveryLogs';
import { useAdminView } from '@/hooks/useAdminView';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

interface Competition {
  id: string;
  name: string;
  description: string | null;
  date: string;
  end_date: string | null;
  location_text: string | null;
  location_lat: number | null;
  location_lng: number | null;
  max_participants: number | null;
  image_url: string | null;
  status: string;
  created_at: string;
}

const STATUS_OPTIONS = [
  'upcoming',
  'ongoing',
  'completed',
  'cancelled',
] as const;
const REQUEST_TIMEOUT_MS = 15000;

const statusColors: Record<string, string> = {
  upcoming: 'bg-blue-50 text-blue-800',
  ongoing: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-muted text-muted-foreground',
  cancelled: 'bg-red-50 text-red-800',
};

const buildMapEmbedUrl = (locationText: string): string | null => {
  const query = locationText.trim();
  if (!query) return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=14&output=embed`;
};

const buildMapsOpenUrl = (locationText: string): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationText.trim())}`;

const formatError = (error: unknown): string => {
  const friendly = mapSupabaseErrorToFriendly(error);
  if (friendly?.message) return friendly.message;
  if (isTimeoutError(error)) return 'Connection is slow. Please try again.';
  if (error instanceof Error) return error.message;
  return 'Unexpected error occurred.';
};

const buildCompetitionWhatsAppMessage = (c: Competition): string => {
  const endDate = c.end_date ? ` to ${c.end_date}` : '';
  const location = c.location_text ? `\nLocation: ${c.location_text}` : '';
  const description = c.description ? `\n${c.description}` : '';

  return [
    `*${c.name}*`,
    `Date: ${c.date}${endDate}`,
    location,
    description,
    '',
    'Shared by Ghatak Sports Academy India',
  ]
    .filter(Boolean)
    .join('\n');
};

export default function Competitions() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [certOpen, setCertOpen] = useState<Competition | null>(null);
  const [regsOpen, setRegsOpen] = useState<Competition | null>(null);
  const [editing, setEditing] = useState<Competition | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useAdminView('competitions');
  const [form, setForm] = useState({
    name: '',
    description: '',
    date: '',
    end_date: '',
    location_text: '',
    max_participants: '',
    status: 'upcoming',
    image_url: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [sendEmailNotification, setSendEmailNotification] = useState(true);
  const [prepareWhatsAppMessage, setPrepareWhatsAppMessage] = useState(true);

  const [showMap, setShowMap] = useState(false);
  const mapEmbedUrl = buildMapEmbedUrl(form.location_text);
  const mapOpenUrl = form.location_text.trim()
    ? buildMapsOpenUrl(form.location_text)
    : null;

  const {
    data: competitions = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['competitions'],
    queryFn: async () => {
      const { data, error } = await withTimeout(
        supabase
          .from('competitions')
          .select('*')
          .order('date', { ascending: false }),
        REQUEST_TIMEOUT_MS,
        'Loading competitions timed out.'
      );
      if (error) throw error;
      return data as Competition[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: typeof form & { id?: string }) => {
      let image_url = values.image_url;
      if (imageFile) {
        const safeFileName = imageFile.name.replace(/\s+/g, '-').toLowerCase();
        const filename = `competitions/${Date.now()}-${safeFileName}`;
        const { error: upErr } = await withTimeout(
          supabase.storage
            .from('gallery')
            .upload(filename, imageFile, { upsert: true }),
          REQUEST_TIMEOUT_MS,
          'Image upload timed out.'
        );
        if (upErr) throw new Error('Image upload failed: ' + upErr.message);
        const { data: urlData } = supabase.storage
          .from('gallery')
          .getPublicUrl(filename);
        image_url = urlData.publicUrl;
      }
      const payload = {
        name: values.name,
        description: values.description || null,
        date: values.date,
        end_date: values.end_date || null,
        location_text: values.location_text || null,
        max_participants: values.max_participants
          ? parseInt(values.max_participants)
          : null,
        status: values.status,
        image_url: image_url || null,
      } as const;
      if (values.id) {
        const { error } = await withTimeout(
          supabase.from('competitions').update(payload).eq('id', values.id),
          REQUEST_TIMEOUT_MS,
          'Updating competition timed out.'
        );
        if (error) throw error;
      } else {
        const { error } = await withTimeout(
          supabase.from('competitions').insert(payload),
          REQUEST_TIMEOUT_MS,
          'Creating competition timed out.'
        );
        if (error) throw error;

        // Auto-create portal announcement for students
        try {
          await supabase.from('announcements').insert({
            title: `New Competition: ${payload.name}`,
            content: `${payload.description || ''}${payload.location_text ? `\nLocation: ${payload.location_text}` : ''}\nDate: ${payload.date}${payload.end_date ? ` to ${payload.end_date}` : ''}`,
            priority: 'normal',
            is_active: true,
          });
        } catch {
          // Non-critical
        }
      }

      let emailStats = { total: 0, sent: 0, failed: 0 };
      if (sendEmailNotification) {
        emailStats = await sendQueuedAnnouncement({
          type: 'competition',
          title: payload.name,
          date: payload.date,
          endDate: payload.end_date,
          location: payload.location_text,
          description: payload.description,
          pageUrl: `${window.location.origin}/student/dashboard`,
        });
      }

      return emailStats;
    },
    onSuccess: (emailStats) => {
      queryClient.invalidateQueries({ queryKey: ['competitions'] });
      toast.success(editing ? 'Competition updated.' : 'Competition created.');
      if (emailStats.total > 0) {
        toast.success(
          `Competition email sent to ${emailStats.sent}/${emailStats.total} students${emailStats.failed ? ` (${emailStats.failed} failed)` : ''}.`
        );
      }

      if (prepareWhatsAppMessage) {
        const msg = buildCompetitionWhatsAppMessage({
          id: editing?.id || 'new',
          name: form.name,
          description: form.description || null,
          date: form.date,
          end_date: form.end_date || null,
          location_text: form.location_text || null,
          location_lat: null,
          location_lng: null,
          max_participants: form.max_participants
            ? parseInt(form.max_participants)
            : null,
          image_url: form.image_url || null,
          status: form.status,
          created_at: '',
        });
        navigator.clipboard?.writeText(msg).catch(() => undefined);
        openManualWhatsAppBroadcast(msg);
      }

      closeForm();
    },
    onError: (e: Error) => toast.error('Failed: ' + formatError(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await withTimeout(
        supabase.from('competitions').delete().eq('id', id),
        REQUEST_TIMEOUT_MS,
        'Deleting competition timed out.'
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['competitions'] });
      toast.success('Competition deleted.');
    },
    onError: (e: Error) => toast.error('Failed: ' + formatError(e)),
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      name: '',
      description: '',
      date: '',
      end_date: '',
      location_text: '',
      max_participants: '',
      status: 'upcoming',
      image_url: '',
    });
    setImageFile(null);
    setImagePreview(null);
    setSendEmailNotification(true);
    setPrepareWhatsAppMessage(true);
    setFormOpen(true);
  };

  useAdminCreateAction(openNew);
  React.useEffect(
    () => () => {
      if (imagePreview?.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
    },
    [imagePreview]
  );

  const openEdit = (c: Competition) => {
    setEditing(c);
    setForm({
      name: c.name,
      description: c.description || '',
      date: c.date,
      end_date: c.end_date || '',
      location_text: c.location_text || '',
      max_participants: c.max_participants?.toString() || '',
      status: c.status,
      image_url: c.image_url || '',
    });
    setImageFile(null);
    setImagePreview(c.image_url || null);
    setSendEmailNotification(true);
    setPrepareWhatsAppMessage(true);
    setFormOpen(true);
  };

  const closeForm = () => {
    setShowMap(false);
    setFormOpen(false);
    setEditing(null);
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.date) {
      toast.error('Name and date are required.');
      return;
    }
    if (!isDateRangeValid(form.date, form.end_date)) {
      toast.error('Choose a valid competition date range.');
      return;
    }
    if (!saveMutation.isPending)
      saveMutation.mutate({ ...form, id: editing?.id });
  };

  const filtered = useMemo(
    () =>
      competitions.filter((c) => {
        const query = search.toLowerCase().trim();
        const searchable =
          `${c.name || ''} ${c.description || ''} ${c.location_text || ''}`.toLowerCase();
        const matchesSearch = query ? searchable.includes(query) : true;
        const matchesStatus =
          statusFilter === 'all' ? true : c.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [competitions, search, statusFilter]
  );

  const handleManualWhatsApp = async (competition: Competition) => {
    const message = buildCompetitionWhatsAppMessage(competition);
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      // Continue even if clipboard write fails.
    }

    const opened = openManualWhatsAppBroadcast(message);
    toast.success(
      opened
        ? 'WhatsApp opened. Message copied, choose recipients manually.'
        : 'Message copied. Send manually in WhatsApp.'
    );
  };

  const {
    data: regCounts = {},
    isLoading: loadingCounts,
    isError: countsError,
  } = useQuery({
    queryKey: ['competition-reg-counts'],
    queryFn: async () => {
      const { data, error } = await withTimeout(
        supabase.from('competition_registrations').select('competition_id'),
        REQUEST_TIMEOUT_MS,
        'Loading registrations timed out.'
      );
      if (error) throw error;
      const counts: Record<string, number> = {};
      data.forEach((r: { competition_id: string }) => {
        counts[r.competition_id] = (counts[r.competition_id] || 0) + 1;
      });
      return counts;
    },
  });

  const clear = () => {
    setSearch('');
    setStatusFilter('all');
  };
  const dates = (competition: Competition) =>
    format(parseISO(competition.date), 'd MMM yyyy') +
    (competition.end_date && competition.end_date !== competition.date
      ? ' – ' + format(parseISO(competition.end_date), 'd MMM yyyy')
      : '');

  const actions = (competition: Competition) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button
        variant="outline"
        className="flex-1 gap-1.5 px-2"
        onClick={() => setRegsOpen(competition)}
      >
        <Users />
        Registrations
        <span className="text-primary tabular-nums">
          {loadingCounts
            ? '…'
            : countsError
              ? '—'
              : regCounts[competition.id] || 0}
        </span>
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label={'Edit ' + competition.name}
        title="Edit competition"
        onClick={() => openEdit(competition)}
      >
        <Pencil />
      </Button>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={'More actions for ' + competition.name}
            title="More actions"
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            className="min-h-10 gap-2"
            onSelect={() => setCertOpen(competition)}
          >
            <Award className="h-4 w-4" />
            Certificates
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-10 gap-2"
            onSelect={() => void handleManualWhatsApp(competition)}
          >
            <MessageCircle className="h-4 w-4" />
            Share via WhatsApp
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="min-h-10 gap-2 text-destructive focus:text-destructive"
            disabled={deleteMutation.isPending}
            onSelect={() => {
              if (
                window.confirm(
                  'Delete “' + competition.name + '”? This cannot be undone.'
                )
              )
                deleteMutation.mutate(competition.id);
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete competition
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
  const status = (competition: Competition) => (
    <Badge
      variant="secondary"
      className={'capitalize ' + statusColors[competition.status]}
    >
      {competition.status}
    </Badge>
  );
  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Competitions"
        description="Manage registrations, results and certificates."
        actions={
          <Button onClick={openNew}>
            <Plus />
            Add competition
          </Button>
        }
      />
      <ScheduleToolbar
        name="competitions"
        query={search}
        onQueryChange={setSearch}
        view={viewMode}
        onViewChange={setViewMode}
        count={filtered.length}
        loading={isLoading}
        filters={[
          { value: 'all', label: 'All', count: competitions.length },
          ...STATUS_OPTIONS.map((value) => ({
            value,
            label: value.charAt(0).toUpperCase() + value.slice(1),
            count: competitions.filter((c) => c.status === value).length,
          })),
        ]}
        selected={statusFilter}
        onSelect={setStatusFilter}
        reset={search || statusFilter !== 'all' ? clear : undefined}
      />
      {error && (
        <div role="alert" className="admin-panel admin-toolbar p-4 text-sm">
          {formatError(error)}
          <Button variant="outline" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}
      {isLoading ? (
        <div className="flex justify-center py-12" role="status">
          <Spinner />
          <span className="sr-only">Loading competitions</span>
        </div>
      ) : !filtered.length ? (
        !error && (
          <div className="admin-panel space-y-3 px-4 py-12 text-center">
            <Trophy className="mx-auto h-8 w-8 text-muted-foreground" />
            <h2 className="font-semibold">
              {competitions.length
                ? 'No matching competitions'
                : 'No competitions yet'}
            </h2>
            {competitions.length ? (
              <Button variant="outline" onClick={clear}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={openNew}>
                <Plus />
                Add competition
              </Button>
            )}
          </div>
        )
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18.5rem),1fr))] gap-4">
          {filtered.map((c) => (
            <Card className="flex min-w-0 flex-col overflow-hidden" key={c.id}>
              {c.image_url && (
                <img
                  src={c.image_url}
                  alt=""
                  loading="lazy"
                  className="h-36 w-full object-cover"
                />
              )}
              <div className="flex-1 space-y-2 p-4 [overflow-wrap:anywhere]">
                {status(c)}
                <h2 className="font-semibold">{c.name}</h2>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4 shrink-0" />
                  {dates(c)}
                </p>
                {c.location_text && (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4 shrink-0" />
                    {c.location_text}
                  </p>
                )}
                {c.max_participants !== null && (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="h-4 w-4 shrink-0" />
                    Capacity {c.max_participants}
                  </p>
                )}
                {c.description && (
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {c.description}
                  </p>
                )}
              </div>
              <div className="border-t p-3">{actions(c)}</div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="admin-panel overflow-hidden">
          <table className="block w-full table-fixed text-left text-sm md:table">
            <caption className="sr-only">Competitions</caption>
            <thead className="hidden bg-muted/70 text-muted-foreground md:table-header-group">
              <tr>
                <th className="p-4 font-medium">Competition</th>
                <th className="w-[26%] p-4 font-medium">Dates & status</th>
                <th className="w-[19rem] p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="block divide-y md:table-row-group">
              {filtered.map((c) => (
                <tr
                  className="grid gap-2 p-3 hover:bg-muted/30 md:table-row"
                  key={c.id}
                >
                  <td className="space-y-1 [overflow-wrap:anywhere] md:p-4">
                    <p className="font-semibold">{c.name}</p>
                    {c.location_text && (
                      <p className="text-sm text-muted-foreground">
                        {c.location_text}
                      </p>
                    )}
                    {c.max_participants !== null && (
                      <p className="text-xs text-muted-foreground">
                        Capacity {c.max_participants}
                      </p>
                    )}
                    {c.description && (
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {c.description}
                      </p>
                    )}
                  </td>
                  <td className="space-y-1 md:p-4">
                    {status(c)}
                    <p className="text-sm text-muted-foreground">{dates(c)}</p>
                  </td>
                  <td className="md:p-4">{actions(c)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Form Modal */}
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!open && !saveMutation.isPending) closeForm();
        }}
      >
        <DialogContent className="w-[95vw] max-w-xl max-h-[92dvh] overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Edit Competition' : 'New Competition'}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? 'Update the competition details and notification options.'
                : 'New competitions also appear in the student portal.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
            <div>
              <label htmlFor="competition-name" className="text-sm font-medium">
                Name *
              </label>
              <Input
                id="competition-name"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                required
              />
            </div>
            <div>
              <label
                htmlFor="competition-description"
                className="text-sm font-medium"
              >
                Description
              </label>
              <Textarea
                id="competition-description"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                rows={3}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="competition-date"
                  className="text-sm font-medium"
                >
                  Start Date *
                </label>
                <Input
                  type="date"
                  id="competition-date"
                  value={form.date}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, date: e.target.value }))
                  }
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="competition-end_date"
                  className="text-sm font-medium"
                >
                  End Date
                </label>
                <Input
                  type="date"
                  min={form.date || undefined}
                  id="competition-end_date"
                  value={form.end_date}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, end_date: e.target.value }))
                  }
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="competition-location_text"
                className="text-sm font-medium"
              >
                Location
              </label>
              <Input
                id="competition-location_text"
                value={form.location_text}
                onChange={(e) =>
                  setForm((f) => ({ ...f, location_text: e.target.value }))
                }
                placeholder="e.g. GSAI Campus, Lucknow"
              />
              <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                {mapEmbedUrl && (
                  <button
                    type="button"
                    aria-expanded={showMap}
                    onClick={() => setShowMap(!showMap)}
                    className="min-h-9 text-primary"
                  >
                    {showMap ? 'Hide map' : 'Preview map'}
                  </button>
                )}
                {mapOpenUrl && (
                  <a
                    href={mapOpenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:opacity-80"
                  >
                    Open map <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              {mapEmbedUrl && showMap && (
                <div className="mt-2 overflow-hidden rounded-md border border-border">
                  <iframe
                    title="Competition location preview"
                    src={mapEmbedUrl}
                    className="w-full h-48"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="competition-max_participants"
                  className="text-sm font-medium"
                >
                  Max Participants
                </label>
                <Input
                  type="number"
                  min={1}
                  id="competition-max_participants"
                  value={form.max_participants}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, max_participants: e.target.value }))
                  }
                />
              </div>
              <div>
                <label
                  htmlFor="competition-status"
                  className="text-sm font-medium"
                >
                  Status
                </label>
                <select
                  id="competition-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, status: e.target.value }))
                  }
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Image</label>
              {imagePreview ? (
                <div className="relative mt-1 rounded-lg overflow-hidden border border-border">
                  <img
                    src={imagePreview}
                    alt="Competition preview"
                    className="max-h-[min(40dvh,18rem)] w-full bg-muted object-contain"
                    decoding="async"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                      setForm((f) => ({ ...f, image_url: '' }));
                    }}
                    aria-label="Remove image"
                    className="absolute top-2 right-2 p-3 rounded-full bg-background/80 hover:bg-background text-foreground"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <label className="mt-1 flex items-center justify-center gap-2 h-24 rounded-lg border-2 border-dashed border-border hover:border-primary/50 cursor-pointer focus-within:ring-2 focus-within:ring-primary transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setImageFile(file);
                        setImagePreview(URL.createObjectURL(file));
                      }
                    }}
                  />
                  <ImageIcon className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Choose image
                  </span>
                </label>
              )}
            </div>
            <div className="rounded-lg border border-border p-3 space-y-3 bg-muted/20">
              <div className="flex items-center gap-3">
                <Checkbox
                  id="competition-send-email-toggle"
                  checked={sendEmailNotification}
                  onCheckedChange={(checked) =>
                    setSendEmailNotification(Boolean(checked))
                  }
                />
                <label
                  htmlFor="competition-send-email-toggle"
                  className="text-sm font-medium"
                >
                  Email students when saved
                </label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox
                  id="competition-prepare-whatsapp-toggle"
                  checked={prepareWhatsAppMessage}
                  onCheckedChange={(checked) =>
                    setPrepareWhatsAppMessage(Boolean(checked))
                  }
                />
                <label
                  htmlFor="competition-prepare-whatsapp-toggle"
                  className="text-sm font-medium"
                >
                  Prepare a WhatsApp message
                </label>
              </div>
            </div>
            <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t bg-card py-3">
              <Button
                variant="outline"
                type="button"
                disabled={saveMutation.isPending}
                onClick={closeForm}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? (
                  <Spinner size={16} />
                ) : editing ? (
                  'Save changes'
                ) : (
                  'Create competition'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {certOpen && (
        <CompetitionCertificates
          competition={certOpen}
          open={!!certOpen}
          onOpenChange={(open) => {
            if (!open) setCertOpen(null);
          }}
        />
      )}
      {regsOpen && (
        <CompetitionRegistrations
          competition={regsOpen}
          open={!!regsOpen}
          onOpenChange={(open) => {
            if (!open) setRegsOpen(null);
          }}
        />
      )}

      <AnnouncementDeliveryLogs
        typeFilter="competition"
        title="Competition delivery history"
      />
    </div>
  );
}
