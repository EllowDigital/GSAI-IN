import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { supabase as academyClient } from '@/services/supabase/client';
import type { Database } from '@/services/supabase/types';
import { toast } from '@/hooks/useToast';

type Table = keyof Database['public']['Tables'];
type Key = readonly string[];
type Source = { table: Table; keys: Key[]; permission?: string };
const content = ['dashboard-analytics', 'content'];
const activity = ['dashboard-analytics', 'activity'];
const summary = ['dashboard-analytics', 'summary'];
const counts = ['admin-notification-counts'];

// Keep this map aligned with the supabase_realtime publication. A missing
// permission denotes an admin-only source, never an unrestricted editor feed.
const sources: Source[] = [
  { table: 'blogs', permission: 'blogs.read', keys: [['blogs'], content] },
  { table: 'news', permission: 'news.read', keys: [['news'], content] },
  {
    table: 'gallery_images',
    permission: 'gallery.read',
    keys: [['gallery-images'], content],
  },
  {
    table: 'program_testimonials',
    permission: 'testimonials.read',
    keys: [['admin-program-testimonials']],
  },
  { table: 'events', keys: [['events'], content] },
  { table: 'announcements', keys: [['admin-announcements'], content] },
  {
    table: 'enrollment_requests',
    keys: [['enrollment-requests'], counts, activity],
  },
  {
    table: 'fees',
    keys: [['fees'], ['fees-analytics'], counts, activity, summary],
  },
  {
    table: 'students',
    keys: [
      ['students'],
      ['all-students-for-notify'],
      ['students-without-portal'],
      ['student-progress'],
      activity,
      summary,
    ],
  },
  {
    table: 'student_programs',
    keys: [
      ['student-programs'],
      ['all-student-programs'],
      ['student-programs-all'],
      ['students'],
    ],
  },
  { table: 'promotion_history', keys: [['promotion-history']] },
  {
    table: 'student_progress',
    keys: [['student-progress'], ['students-ready-for-test']],
  },
  {
    table: 'student_discipline_progress',
    keys: [['discipline-progress-admin']],
  },
  { table: 'belt_levels', keys: [['belt-levels']] },
  {
    table: 'discipline_levels',
    keys: [['discipline-levels'], ['discipline-levels-admin']],
  },
  { table: 'disciplines', keys: [['disciplines'], ['disciplines-admin']] },
  { table: 'academy_settings', keys: [['academy-settings']] },
  {
    table: 'student_program_fee_overrides',
    keys: [['student-program-fee-overrides']],
  },
  {
    table: 'student_portal_accounts',
    keys: [
      ['portal-accounts'],
      ['students-portal-status'],
      ['students-without-portal'],
      ['cms-managers', 'users'],
    ],
  },
  { table: 'competitions', keys: [['competitions']] },
  {
    table: 'competition_registrations',
    keys: [
      ['competition-registrations'],
      ['comp-registrations'],
      ['competition-reg-counts'],
    ],
  },
  { table: 'competition_certificates', keys: [['competition-certificates']] },
];

export const useRealtime = (
  isAdmin: boolean,
  can: (permission: string) => boolean,
  supabase: typeof academyClient
) => {
  const client = useQueryClient();
  useEffect(() => {
    const active = sources.filter(
      ({ permission }) => isAdmin || (permission && can(permission))
    );
    if (!active.length) return;
    let disposed = false;
    let lastToast = 0;
    let fallback: ReturnType<typeof setInterval> | undefined;
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    function schedule(queryKey: Key) {
      if (disposed || (!isAdmin && queryKey === content)) return;
      const id = JSON.stringify(queryKey);
      if (timers.has(id)) return;
      timers.set(
        id,
        setTimeout(() => {
          timers.delete(id);
          void client.invalidateQueries({ queryKey });
        }, 350)
      );
    }
    const refresh = () => active.forEach(({ keys }) => keys.forEach(schedule));
    const channel = supabase.channel(
      isAdmin ? 'rt-admin-workspace' : 'rt-editor-workspace'
    );
    for (const { table, keys } of active) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        (payload) => {
          if (disposed) return;
          // A single insert cannot stand in for a full list in an empty cache.
          keys.forEach(schedule);
          if (
            table === 'enrollment_requests' &&
            payload.eventType === 'INSERT' &&
            Date.now() - lastToast > 15000
          ) {
            lastToast = Date.now();
            toast.info('New enrollment received', 'A new form was submitted.');
          }
        }
      );
    }
    channel.subscribe((status) => {
      if (disposed) return;
      if (status === 'SUBSCRIBED') {
        if (fallback !== undefined) {
          clearInterval(fallback);
          fallback = undefined;
          refresh();
        }
      } else if (fallback === undefined) {
        fallback = setInterval(() => {
          if (!document.hidden) refresh();
        }, 60000);
      }
    });
    return () => {
      disposed = true;
      clearInterval(fallback);
      timers.forEach((timer) => clearTimeout(timer));
      void supabase.removeChannel(channel);
    };
  }, [client, isAdmin, can, supabase]);
};
