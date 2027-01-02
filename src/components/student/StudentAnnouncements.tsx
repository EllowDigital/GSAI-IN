import { useNoticeTime } from '@/hooks/useNoticeTime';
import { useStudentAuth } from '@/pages/student/StudentAuthContext';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { studentSupabase as supabase } from '@/services/supabase/studentClient';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Megaphone, AlertTriangle, Info, X } from 'lucide-react';
import Spinner from '@/components/ui/spinner';

const PRIORITY_CONFIG: Record<
  string,
  { icon: React.ElementType; className: string; label: string }
> = {
  urgent: {
    icon: AlertTriangle,
    className: 'bg-red-400/10 text-red-300 border-red-400/30',
    label: 'Urgent',
  },
  important: {
    icon: Megaphone,
    className: 'bg-amber-400/10 text-amber-300 border-amber-400/30',
    label: 'Important',
  },
  normal: {
    icon: Info,
    className: 'bg-sky-400/10 text-sky-300 border-sky-400/30',
    label: 'Info',
  },
};

function getDismissedIds(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function saveDismissedIds(key: string, ids: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...ids]));
  } catch {
    // ignore
  }
}

export default function StudentAnnouncements() {
  const { profile } = useStudentAuth();
  const key = 'gsai-dismissed-announcements:' + profile?.studentId;
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() =>
    getDismissedIds(key)
  );

  const {
    data: announcements = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['student-announcements'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('announcements')
        .select('id,title,content,created_at,priority,expires_at')
        .eq('is_active', true)
        .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 20,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 8000),
    placeholderData: (previousData) => previousData,
  });

  const now = useNoticeTime(announcements);
  const active = announcements.filter(
    (row) => !row.expires_at || Date.parse(row.expires_at) > now
  );
  const handleDismiss = (id: string) => {
    const next = new Set(dismissedIds);
    next.add(id);
    setDismissedIds(next);
    saveDismissedIds(key, next);
  };
  if (isError)
    return (
      <p role="alert">
        Couldn’t load notices.{' '}
        <button className="underline" onClick={() => void refetch()}>
          Retry
        </button>
      </p>
    );
  if (isLoading)
    return (
      <div className="flex justify-center py-4">
        <Spinner size={20} />
      </div>
    );

  const visible = active.filter((a) => !dismissedIds.has(a.id));
  if (!active.length) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">Academy notices</h2>
        {visible.length < active.length && (
          <button
            type="button"
            className="min-h-9 text-sm font-semibold text-primary"
            onClick={() => {
              setDismissedIds(new Set());
              saveDismissedIds(key, new Set());
            }}
          >
            Show dismissed ({active.length - visible.length})
          </button>
        )}
      </div>
      {visible.map((a) => {
        const config = PRIORITY_CONFIG[a.priority] || PRIORITY_CONFIG.normal;
        const Icon = config.icon;
        return (
          <Card
            key={a.id}
            className={`border ${config.className} relative group`}
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg shrink-0 ${config.className}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-foreground">
                      {a.title}
                    </h4>
                    {a.priority !== 'normal' && (
                      <Badge
                        variant="outline"
                        className={`text-xs ${config.className}`}
                      >
                        {config.label}
                      </Badge>
                    )}
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground mt-1">
                    {a.content}
                  </p>
                  <p className="text-xs text-muted-foreground/60 mt-2">
                    {format(new Date(a.created_at), 'MMM d, yyyy')}
                  </p>
                </div>
                <button
                  onClick={() => handleDismiss(a.id)}
                  className="grid size-10 place-items-center rounded-md hover:bg-muted/50 text-muted-foreground hover:text-muted-foreground transition-colors shrink-0"
                  aria-label="Dismiss announcement"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
