import React from 'react';
import { format, parseISO } from 'date-fns';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  CalendarDays,
  Pencil,
  Trash2,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import { Tables } from '@/services/supabase/types';

type EventRow = Tables<'events'>;

interface Props {
  event: EventRow;
  onEdit: () => void;
  onDelete: () => void;
  onWhatsApp?: () => void;
}

export function EventDates({ event }: { event: EventRow }) {
  const start = event.from_date || event.date;
  const end = event.end_date;
  return (
    <span className="flex items-center gap-2 text-sm text-muted-foreground">
      <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
      {format(parseISO(start), 'd MMM yyyy')}
      {end && end !== start && ' – ' + format(parseISO(end), 'd MMM yyyy')}
    </span>
  );
}

export function EventActions({ event, onEdit, onDelete, onWhatsApp }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button
        variant="outline"
        className="flex-1 px-2"
        aria-label={`Edit ${event.title}`}
        onClick={onEdit}
      >
        <Pencil />
        Edit
      </Button>
      {onWhatsApp && (
        <Button
          variant="outline"
          className="flex-1 px-2"
          aria-label={`Share ${event.title} via WhatsApp`}
          onClick={onWhatsApp}
        >
          <MessageCircle className="text-emerald-700" />
          WhatsApp
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        aria-label={`Delete ${event.title}`}
        title="Delete event"
        onClick={onDelete}
      >
        <Trash2 />
      </Button>
    </div>
  );
}

export default function EventCard(props: Props) {
  const { event } = props;
  return (
    <Card className="flex min-w-0 flex-col overflow-hidden">
      {event.image_url && (
        <img
          src={event.image_url}
          alt=""
          loading="lazy"
          className="h-36 w-full object-cover"
        />
      )}
      <div className="flex-1 space-y-2 p-4 [overflow-wrap:anywhere]">
        {event.tag && (
          <span className="inline-block rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
            {event.tag}
          </span>
        )}
        <h2 className="font-semibold">{event.title}</h2>
        <EventDates event={event} />
        {event.location && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 shrink-0" />
            <span>{event.location}</span>
          </div>
        )}
        {event.description && (
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {event.description}
          </p>
        )}
      </div>
      <div className="border-t p-3">
        <EventActions {...props} />
      </div>
    </Card>
  );
}
