import { isDateRangeValid } from '@/utils/adminDates';
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/useToast';
import { supabase } from '@/services/supabase/client';
import EventImageUploader from './EventImageUploader';
import Spinner from '@/components/ui/spinner';
import { Tables } from '@/services/supabase/types';
import {
  openManualWhatsAppBroadcast,
  sendQueuedAnnouncement,
} from '@/utils/studentCommunication';
import { Checkbox } from '@/components/ui/checkbox';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

type EventRow = Tables<'events'>;

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
  editingEvent: EventRow | null;
}

const EMPTY: Partial<EventRow> = {
  title: '',
  description: '',
  image_url: '',
  from_date: '',
  end_date: '',
  tag: '',
  location: '',
};

const getFriendlySupabaseMessage = (error: unknown, fallback: string) => {
  const friendly = mapSupabaseErrorToFriendly(error);
  if (friendly?.message) return friendly.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

const AdminEventFormModal: React.FC<ModalProps> = ({
  open,
  onOpenChange,
  editingEvent,
  onSaved,
}) => {
  const [form, setForm] = useState<Partial<EventRow>>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [sendEmailNotification, setSendEmailNotification] = useState(true);
  const [prepareWhatsAppMessage, setPrepareWhatsAppMessage] = useState(true);

  const buildEventWhatsAppMessage = () => {
    const title = (form.title || '').toString();
    const fromDate = (form.from_date || '').toString();
    const endDate = form.end_date ? ` to ${form.end_date}` : '';
    const location = form.location ? `\nLocation: ${form.location}` : '';
    const description = form.description ? `\n${form.description}` : '';

    return [
      `*${title}*`,
      `Date: ${fromDate}${endDate}`,
      location,
      description,
      '',
      'Ghatak Sports Academy India',
    ]
      .filter(Boolean)
      .join('\n');
  };

  useEffect(() => {
    // Defer state initialization to avoid synchronous setState in effect
    const t = setTimeout(() => {
      if (editingEvent) {
        setForm({
          ...editingEvent,
          from_date: editingEvent.from_date || editingEvent.date,
          end_date:
            editingEvent.end_date ||
            editingEvent.from_date ||
            editingEvent.date,
        });
        setImagePreview(editingEvent.image_url ?? null);
      } else {
        setForm(EMPTY);
        setImagePreview(null);
      }
      setImageFile(null);
      setSendEmailNotification(true);
      setPrepareWhatsAppMessage(true);
    }, 0);

    return () => clearTimeout(t);
  }, [editingEvent, open]);

  const handleChange = (key: keyof EventRow, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.title?.trim() ||
      !form.description?.trim() ||
      !form.from_date ||
      !form.end_date
    ) {
      toast.error('Enter a title, description and event dates.');
      return;
    }

    if (!isDateRangeValid(form.from_date, form.end_date)) {
      toast.error('Choose a valid event date range.');
      return;
    }
    if (loading) return;
    setLoading(true);
    try {
      let image_url = form.image_url ?? '';

      // If new image selected, upload
      if (imageFile) {
        const filename = `${Date.now()}-${imageFile.name}`;
        const { error } = await supabase.storage
          .from('events')
          .upload(filename, imageFile, { upsert: true });
        if (error) {
          toast.error(
            getFriendlySupabaseMessage(error, 'Image upload failed.')
          );
          setLoading(false);
          return;
        }
        const { data: publicUrlData } = supabase.storage
          .from('events')
          .getPublicUrl(filename);
        if (publicUrlData?.publicUrl) {
          image_url = publicUrlData.publicUrl;
        } else {
          toast.error('Failed to retrieve image URL after upload.');
          setLoading(false);
          toast.error('Image upload failed - no URL returned');
          return;
        }
      }

      if (editingEvent) {
        // Update
        const { error } = await supabase
          .from('events')
          .update({
            title: form.title,
            description: form.description,
            image_url,
            date: form.from_date,
            from_date: form.from_date,
            end_date: form.end_date,
            tag: form.tag,
            location: form.location || null,
          })
          .eq('id', editingEvent.id);
        if (error) {
          toast.error(
            'Failed to update event: ' +
              getFriendlySupabaseMessage(error, 'Unexpected error')
          );
          setLoading(false);
          return;
        }
        toast.success('Event updated.');

        if (sendEmailNotification) {
          const stats = await sendQueuedAnnouncement({
            type: 'event',
            title: (form.title || '').toString(),
            date: (form.from_date || '').toString(),
            endDate: (form.end_date || null) as string | null,
            location: (form.location || null) as string | null,
            description: (form.description || null) as string | null,
            pageUrl: `${window.location.origin}/events`,
          });

          if (stats.total > 0) {
            toast.success(
              `Event email sent to ${stats.sent}/${stats.total} students${stats.failed ? ` (${stats.failed} failed)` : ''}.`
            );
          }
        }

        if (prepareWhatsAppMessage) {
          const message = buildEventWhatsAppMessage();
          try {
            await navigator.clipboard.writeText(message);
          } catch {
            // ignore clipboard failure
          }
          openManualWhatsAppBroadcast(message);
        }
      } else {
        // Create (fix: provide date)
        const { error } = await supabase.from('events').insert([
          {
            title: form.title,
            description: form.description,
            image_url,
            from_date: form.from_date,
            end_date: form.end_date,
            tag: form.tag,
            location: form.location || null,
            date: form.from_date,
          },
        ]);
        if (error) {
          toast.error(
            'Failed to create event: ' +
              getFriendlySupabaseMessage(error, 'Unexpected error')
          );
          setLoading(false);
          return;
        }
        toast.success('Event created.');

        // Auto-create portal announcement for students
        try {
          await supabase.from('announcements').insert({
            title: `New Event: ${form.title}`,
            content: `${form.description || ''}${form.location ? `\nLocation: ${form.location}` : ''}\nDate: ${form.from_date}${form.end_date ? ` to ${form.end_date}` : ''}`,
            priority: 'normal',
            is_active: true,
          });
        } catch {
          // Non-critical — don't block the flow
        }
        if (sendEmailNotification) {
          const stats = await sendQueuedAnnouncement({
            type: 'event',
            title: (form.title || '').toString(),
            date: (form.from_date || '').toString(),
            endDate: (form.end_date || null) as string | null,
            location: (form.location || null) as string | null,
            description: (form.description || null) as string | null,
            pageUrl: `${window.location.origin}/events`,
          });

          if (stats.total > 0) {
            toast.success(
              `Event email sent to ${stats.sent}/${stats.total} students${stats.failed ? ` (${stats.failed} failed)` : ''}.`
            );
          }
        }

        if (prepareWhatsAppMessage) {
          const message = buildEventWhatsAppMessage();
          try {
            await navigator.clipboard.writeText(message);
          } catch {
            // ignore clipboard failure
          }
          openManualWhatsAppBroadcast(message);
        }
      }
      onSaved();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(
        'Failed to save event: ' +
          getFriendlySupabaseMessage(err, 'Unexpected error')
      );
    }
    setLoading(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!loading) onOpenChange(next);
      }}
    >
      <DialogContent className="w-[95vw] max-w-xl max-h-[92dvh] overflow-y-auto p-0">
        <div className="flex min-w-0 flex-col">
          <DialogHeader className="px-4 sm:px-6 pt-5 pb-4 text-left">
            <DialogTitle className="text-lg sm:text-xl">
              {editingEvent ? 'Edit Event' : 'Add New Event'}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {editingEvent
                ? 'Update the schedule or notify students of changes.'
                : 'New events also appear in the student portal.'}
            </DialogDescription>
          </DialogHeader>

          <div className="min-w-0 px-4 sm:px-6">
            <form
              id="event-editor"
              className="space-y-4 pb-4"
              onSubmit={handleSubmit}
              autoComplete="off"
            >
              <div className="flex flex-col gap-1.5">
                <label className="font-medium text-sm" htmlFor="event-title">
                  Title
                </label>
                <Input
                  id="event-title"
                  placeholder="e.g. Summer training camp"
                  value={form.title ?? ''}
                  onChange={(e) => handleChange('title', e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-medium text-sm"
                  htmlFor="event-description"
                >
                  Description
                </label>
                <Textarea
                  id="event-description"
                  placeholder="What should students know?"
                  rows={3}
                  value={form.description ?? ''}
                  onChange={(e) => handleChange('description', e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="min-w-0 space-y-1.5 text-sm font-medium">
                  <span>Start date</span>
                  <Input
                    type="date"
                    className="min-w-0"
                    required
                    value={form.from_date || ''}
                    onChange={(e) => {
                      const date = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        from_date: date,
                        end_date:
                          !prev.end_date ||
                          prev.end_date === prev.from_date ||
                          prev.end_date < date
                            ? date
                            : prev.end_date,
                      }));
                    }}
                  />
                </label>
                <label className="min-w-0 space-y-1.5 text-sm font-medium">
                  <span>End date</span>
                  <Input
                    type="date"
                    className="min-w-0"
                    required
                    min={form.from_date || undefined}
                    value={form.end_date || ''}
                    onChange={(e) => handleChange('end_date', e.target.value)}
                  />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="font-medium text-sm" htmlFor="event-tag">
                    Tag{' '}
                    <span className="text-xs text-gray-400">(optional)</span>
                  </label>
                  <Input
                    id="event-tag"
                    placeholder="Tag (e.g. Seminar, Tournament)"
                    value={form.tag ?? ''}
                    onChange={(e) => handleChange('tag', e.target.value)}
                    maxLength={32}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    className="font-medium text-sm"
                    htmlFor="event-location"
                  >
                    Location{' '}
                    <span className="text-xs text-gray-400">(optional)</span>
                  </label>
                  <Input
                    id="event-location"
                    placeholder="e.g. GSAI Campus, Lucknow"
                    value={form.location ?? ''}
                    onChange={(e) => handleChange('location', e.target.value)}
                    maxLength={120}
                  />
                </div>
              </div>{' '}
              <EventImageUploader
                setImageFile={setImageFile}
                imagePreview={imagePreview}
                setImagePreview={setImagePreview}
                onRemoveImage={() => {
                  setImageFile(null);
                  setImagePreview(null);
                  setForm((f) => ({ ...f, image_url: '' }));
                }}
              />
              <div className="rounded-lg border border-border p-3 space-y-3 bg-muted/20">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="event-send-email-toggle"
                    checked={sendEmailNotification}
                    onCheckedChange={(checked) =>
                      setSendEmailNotification(Boolean(checked))
                    }
                  />
                  <label
                    htmlFor="event-send-email-toggle"
                    className="text-sm font-medium"
                  >
                    Email students when saved
                  </label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="event-prepare-whatsapp-toggle"
                    checked={prepareWhatsAppMessage}
                    onCheckedChange={(checked) =>
                      setPrepareWhatsAppMessage(Boolean(checked))
                    }
                  />
                  <label
                    htmlFor="event-prepare-whatsapp-toggle"
                    className="text-sm font-medium"
                  >
                    Prepare a WhatsApp message
                  </label>
                </div>
              </div>
            </form>
          </div>

          <div className="sticky bottom-0 bg-card px-4 sm:px-6 py-3 border-t">
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                form="event-editor"
                className="min-w-0 flex-1 sm:flex-none"
              >
                {loading ? (
                  <Spinner size={16} />
                ) : editingEvent ? (
                  'Save changes'
                ) : (
                  'Create event'
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdminEventFormModal;
