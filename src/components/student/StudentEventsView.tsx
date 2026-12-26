import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { studentSupabase as supabase } from '@/services/supabase/studentClient';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, parseISO } from 'date-fns';
import { Calendar, MapPin } from 'lucide-react';
import Spinner from '@/components/ui/spinner';

export default function StudentEventsView() {
  const {
    data: events = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['student-events'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('id,date,end_date,image_url,title,tag,location,description')
        .order('date', { ascending: false });
      if (error) throw error;
      return data;
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 8000),
    placeholderData: (previousData) => previousData,
  });

  if (isError)
    return (
      <p role="alert">
        Unable to load events.{' '}
        <button className="underline" onClick={() => void refetch()}>
          Retry
        </button>
      </p>
    );
  if (isLoading)
    return (
      <div className="flex justify-center py-8">
        <Spinner size={20} />
      </div>
    );
  if (events.length === 0)
    return (
      <p className="text-center text-sm text-muted-foreground py-8">
        No events available.
      </p>
    );

  const today = format(new Date(), 'yyyy-MM-dd');
  const active = (e: (typeof events)[number]) =>
    (e.end_date || e.date).slice(0, 10) >= today;
  const upcoming = events.filter(active).reverse();
  const past = events.filter((e) => !active(e));
  const renderEvent = (event: (typeof events)[number]) => (
    <Card key={event.id} className="border border-border overflow-hidden">
      {event.image_url && (
        <img
          src={event.image_url}
          alt={event.title}
          className="w-full h-32 object-cover"
          loading="lazy"
        />
      )}
      <CardContent className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-foreground text-sm">
            <Link className="hover:underline" to={`/event/${event.id}`}>
              {event.title}
            </Link>
          </h3>
          {event.tag && (
            <Badge variant="secondary" className="text-xs shrink-0">
              {event.tag}
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {format(parseISO(event.date), 'MMM d, yyyy')}
            {event.end_date &&
              ` – ${format(parseISO(event.end_date), 'MMM d, yyyy')}`}
          </span>
          {event.location && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {event.location}
            </span>
          )}
        </div>
        {event.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {event.description}
          </p>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {upcoming.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">
            Upcoming Events
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {upcoming.map(renderEvent)}
          </div>
        </div>
      )}
      {past.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground">
            Past Events{' '}
            <Link className="ml-2 text-teal-700 hover:underline" to="/events">
              View all
            </Link>
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {past.slice(0, 8).map(renderEvent)}
          </div>
        </div>
      )}
    </div>
  );
}
