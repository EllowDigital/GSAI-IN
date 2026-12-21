import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Calendar, Plus } from 'lucide-react';
import { supabase } from '@/services/supabase/client';
import { Tables } from '@/services/supabase/types';
import { Button } from '@/components/ui/button';
import { useAdminAuth } from '../AdminAuthProvider';
import { useAdminCreateAction } from '@/hooks/useAdminCreateAction';
import { toast } from '@/hooks/useToast';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { ScheduleToolbar } from '@/components/admin/ScheduleToolbar';
import EventCard, {
  EventDates,
  EventActions,
} from '@/components/admin/EventCard';
import AdminEventFormModal from '@/components/admin/AdminEventFormModal';
import EventDeleteDialog from '@/components/admin/EventDeleteDialog';
import Spinner from '@/components/ui/spinner';
import { openManualWhatsAppBroadcast } from '@/utils/studentCommunication';
import AnnouncementDeliveryLogs from '@/components/admin/AnnouncementDeliveryLogs';
import { usePersistentState } from '@/hooks/usePersistentState';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

type EventRow = Tables<'events'>;

function buildEventWhatsAppMessage(event: EventRow): string {
  return [
    `*${event.title}*`,
    `Date: ${event.from_date || event.date}${event.end_date ? ' to ' + event.end_date : ''}`,
    event.location && `Location: ${event.location}`,
    event.description,
    'Shared by Ghatak Sports Academy India',
  ]
    .filter(Boolean)
    .join('\n');
}

export default function Events() {
  const { isAdmin } = useAdminAuth();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventRow | null>(null);
  const [deleteEvent, setDeleteEvent] = useState<EventRow | null>(null);
  const [viewMode, setViewMode] = usePersistentState<'cards' | 'table'>(
    'admin:layout:view-mode',
    'cards',
    ['cards', 'table']
  );
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const [period, setPeriod] = useState('all');
  const {
    data: events = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['events', 'admin'],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('from_date', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const createEvent = () => {
    setEditingEvent(null);
    setModalOpen(true);
  };
  useAdminCreateAction(createEvent);

  const onChange = () => {
    void queryClient.invalidateQueries({ queryKey: ['events'] });
    void queryClient.invalidateQueries({ queryKey: ['belt-tests'] });
  };

  const share = async (event: EventRow) => {
    const message = buildEventWhatsAppMessage(event);
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      // WhatsApp can still open with the message prefilled.
    }
    const opened = openManualWhatsAppBroadcast(message);
    toast({
      title: opened ? 'WhatsApp opened' : 'Message ready',
      description: opened
        ? 'Choose recipients in WhatsApp.'
        : 'Share the event manually in WhatsApp.',
    });
  };

  const eventActions = (event: EventRow) => ({
    event,
    onEdit: () => {
      setEditingEvent(event);
      setModalOpen(true);
    },
    onDelete: () => setDeleteEvent(event),
    onWhatsApp: () => void share(event),
  });

  const today = format(new Date(), 'yyyy-MM-dd');
  const { tags, filtered, counts } = useMemo(() => {
    const tags = new Set<string>();
    const counts = { upcoming: 0, ongoing: 0, past: 0 };
    const query = search.trim().toLowerCase();
    const filtered = events.filter((event) => {
      if (event.tag) tags.add(event.tag);
      const start = event.from_date || event.date;
      const state =
        start > today
          ? 'upcoming'
          : (event.end_date || start) < today
            ? 'past'
            : 'ongoing';
      counts[state]++;
      return (
        (period === 'all' || period === state) &&
        (!tag || event.tag === tag) &&
        (!query ||
          [event.title, event.description, event.location, event.tag].some(
            (text) => text?.toLowerCase().includes(query)
          ))
      );
    });
    if (period === 'past') filtered.reverse();
    return { tags: Array.from(tags).sort(), filtered, counts };
  }, [events, period, search, tag, today]);

  const clear = () => {
    setSearch('');
    setTag('');
    setPeriod('all');
  };

  if (!isAdmin)
    return (
      <p role="alert" className="admin-page">
        You need admin access to view events.
      </p>
    );

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Events"
        description="Schedule academy activities and share updates with students."
        actions={
          <Button onClick={createEvent}>
            <Plus />
            Add event
          </Button>
        }
      />
      <ScheduleToolbar
        name="events"
        query={search}
        onQueryChange={setSearch}
        view={viewMode}
        onViewChange={setViewMode}
        count={filtered.length}
        loading={isLoading}
        filters={[
          { value: 'all', label: 'All', count: events.length },
          { value: 'upcoming', label: 'Upcoming', count: counts.upcoming },
          { value: 'ongoing', label: 'In progress', count: counts.ongoing },
          { value: 'past', label: 'Past', count: counts.past },
        ]}
        selected={period}
        onSelect={setPeriod}
        reset={search || tag || period !== 'all' ? clear : undefined}
      >
        <select
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          aria-label="Filter by event tag"
          className="h-10 min-w-0 flex-1 truncate rounded-md border border-input bg-background px-3 text-sm sm:w-44 sm:flex-none"
        >
          <option value="">All tags</option>
          {tags.map((t) => (
            <option value={t} key={t}>
              {t}
            </option>
          ))}
        </select>
      </ScheduleToolbar>
      {error && (
        <div role="alert" className="admin-panel admin-toolbar p-4 text-sm">
          {mapSupabaseErrorToFriendly(error)?.message ||
            'Unable to load events.'}
          <Button variant="outline" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}
      {isLoading ? (
        <div className="flex justify-center py-12" role="status">
          <Spinner />
          <span className="sr-only">Loading events</span>
        </div>
      ) : !filtered.length ? (
        !error && (
          <div className="admin-panel space-y-3 px-4 py-12 text-center">
            <Calendar className="mx-auto h-8 w-8 text-muted-foreground" />
            <h2 className="font-semibold">
              {events.length ? 'No matching events' : 'No events yet'}
            </h2>
            {events.length ? (
              <Button variant="outline" onClick={clear}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={createEvent}>
                <Plus />
                Add your first event
              </Button>
            )}
          </div>
        )
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] gap-4">
          {filtered.map((event) => (
            <EventCard key={event.id} {...eventActions(event)} />
          ))}
        </div>
      ) : (
        <div className="admin-panel overflow-hidden">
          <table className="block w-full table-fixed text-left text-sm md:table">
            <caption className="sr-only">Events</caption>
            <thead className="hidden bg-muted/70 text-muted-foreground md:table-header-group">
              <tr>
                <th className="p-4 font-medium">Event</th>
                <th className="w-[27%] p-4 font-medium">Dates</th>
                <th className="w-72 p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="block divide-y md:table-row-group">
              {filtered.map((event) => (
                <tr
                  className="grid gap-2 p-3 hover:bg-muted/30 md:table-row"
                  key={event.id}
                >
                  <td className="space-y-1 [overflow-wrap:anywhere] md:p-4">
                    <p className="font-semibold">{event.title}</p>
                    {event.tag && (
                      <span className="text-xs font-medium text-primary">
                        {event.tag}
                      </span>
                    )}
                    {event.location && (
                      <p className="text-xs text-muted-foreground">
                        {event.location}
                      </p>
                    )}
                    {event.description && (
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {event.description}
                      </p>
                    )}
                  </td>
                  <td className="md:p-4">
                    <EventDates event={event} />
                  </td>
                  <td className="md:p-4">
                    <EventActions {...eventActions(event)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AnnouncementDeliveryLogs
        typeFilter="event"
        title="Event delivery history"
      />
      <AdminEventFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSaved={onChange}
        editingEvent={editingEvent}
      />
      <EventDeleteDialog
        event={deleteEvent}
        onClose={() => setDeleteEvent(null)}
        onDeleted={onChange}
      />
    </div>
  );
}
