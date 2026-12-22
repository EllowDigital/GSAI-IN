import {
  dateInputValue,
  displayDate,
  isCalendarDate,
} from '@/utils/adminDates';
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  examDetails,
  examDescription,
  rescheduledEnd,
} from '@/utils/beltTestSchedule';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/hooks/useToast';
import { addDays, format, parseISO } from 'date-fns';
import {
  CalendarDays,
  Plus,
  Users,
  Award,
  Clock,
  Trash2,
  Loader2,
  Bell,
  Send,
} from 'lucide-react';

interface BeltTest {
  id: string;
  title: string;
  date: string;
  end_date: string | null;
  description: string | null;
  tag: string | null;
}

export default function BeltTestCalendar() {
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [month, setMonth] = useState(selectedDate);
  const [deleting, setDeleting] = useState<BeltTest | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notifyDialogOpen, setNotifyDialogOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<BeltTest | null>(null);
  const [notifyTest, setNotifyTest] = useState<BeltTest | null>(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(
    new Set()
  );
  const [notifyDiscipline, setNotifyDiscipline] = useState('');
  const [formData, setFormData] = useState({
    date: '',
    title: '',
    description: '',
    time: '10:00',
    discipline: '',
  });
  const queryClient = useQueryClient();

  const {
    data: beltTests = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['belt-tests'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('id, title, date, end_date, description, tag')
        .eq('tag', 'belt_test')
        .order('date', { ascending: true });
      if (error) throw error;
      return data as BeltTest[];
    },
  });

  const {
    data: readyStudents = [],
    isLoading: loadingReady,
    isError: readyError,
    refetch: refreshReady,
  } = useQuery({
    queryKey: ['students-ready-for-test'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_progress')
        .select('id, status, stripe_count, student:students(id, name, program)')
        .or('status.eq.ready,stripe_count.gte.4');
      if (error) throw error;
      return data || [];
    },
  });

  const {
    data: allStudents = [],
    isLoading: loadingStudents,
    isError: studentsError,
    refetch: refreshStudents,
  } = useQuery({
    enabled: notifyDialogOpen,
    staleTime: 60_000,
    queryKey: ['all-students-for-notify'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select('id, name, program')
        .order('name');
      if (error) throw error;
      return data || [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: {
      id?: string;
      title: string;
      date: string;
      end_date: string | null;
      description: string;
    }) => {
      if (data.id) {
        const { error } = await supabase
          .from('events')
          .update({
            title: data.title,
            date: data.date,
            from_date: data.date,
            end_date: data.end_date,
            description: data.description,
          })
          .eq('id', data.id)
          .eq('tag', 'belt_test')
          .select('id')
          .single();
        if (error) throw error;
      } else {
        const { error } = await supabase.from('events').insert({
          title: data.title,
          date: data.date,
          from_date: data.date,
          description: data.description,
          tag: 'belt_test',
        });
        if (error) throw error;
      }
    },
    onSuccess: (_, values) => {
      selectDay(parseISO(values.date));
      queryClient.invalidateQueries({ queryKey: ['belt-tests'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast({
        title: 'Success',
        description: editingTest ? 'Belt test updated' : 'Belt test scheduled',
      });
      handleCloseDialog();
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description:
          mapSupabaseErrorToFriendly(error)?.message || error.message,
        variant: 'error',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', id)
        .eq('tag', 'belt_test')
        .select('id')
        .single();
      if (error) throw error;
    },
    onSuccess: () => {
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ['belt-tests'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast({
        title: 'Deleted',
        description: 'Belt test removed from calendar',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description:
          mapSupabaseErrorToFriendly(error)?.message || error.message,
        variant: 'error',
      });
    },
  });

  // Send notifications to students
  const notifyMutation = useMutation({
    mutationFn: async ({
      test,
      studentIds,
      discipline,
    }: {
      test: BeltTest;
      studentIds: string[];
      discipline: string;
    }) => {
      const notifications = studentIds.map((studentId) => ({
        student_id: studentId,
        event_id: test.id,
        title: `Belt Exam: ${test.title}`,
        message: `You have a belt exam scheduled on ${format(parseISO(test.date), 'MMMM d, yyyy')}. ${test.description || 'Please prepare accordingly.'}`,
        exam_date: test.date,
        discipline: discipline || null,
      }));

      const { error } = await supabase
        .from('belt_exam_notifications')
        .insert(notifications);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: 'Notifications Sent',
        description: `Notified ${selectedStudentIds.size} student(s) about the belt exam`,
      });
      setNotifyDialogOpen(false);
      setSelectedStudentIds(new Set());
      setNotifyTest(null);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description:
          mapSupabaseErrorToFriendly(error)?.message || error.message,
        variant: 'error',
      });
    },
  });

  const selectDay = (day: Date | undefined) => {
    if (!day) return;
    setSelectedDate(day);
    setMonth(day);
  };

  const handleOpenDialog = (test?: BeltTest) => {
    setEditingTest(test ?? null);
    setFormData({
      title: test?.title ?? 'Belt Grading Test',
      date: test?.date ?? dateInputValue(selectedDate),
      ...(test
        ? examDetails(test.description)
        : { time: '10:00', discipline: '', description: '' }),
    });
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingTest(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saveMutation.isPending) return;
    const { date, title, time, discipline, description } = formData;
    if (!isCalendarDate(date) || !title.trim()) {
      toast.error('Choose a date and enter a test title.');
      return;
    }
    if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      toast.error('Choose a valid time.');
      return;
    }
    saveMutation.mutate({
      id: editingTest?.id,
      title: title.trim(),
      date,
      end_date: editingTest
        ? rescheduledEnd(editingTest.date, editingTest.end_date, date)
        : null,
      description: examDescription(time, discipline, description),
    });
  };

  const handleOpenNotify = (test: BeltTest) => {
    setNotifyTest(test);
    setNotifyDiscipline(examDetails(test.description).discipline);
    setSelectedStudentIds(new Set());
    setNotifyDialogOpen(true);
  };

  const handleSendNotify = () => {
    if (!notifyTest || selectedStudentIds.size === 0) return;
    notifyMutation.mutate({
      test: notifyTest,
      studentIds: Array.from(selectedStudentIds),
      discipline: notifyDiscipline,
    });
  };

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAllStudents = () => {
    const filtered = notifyDiscipline
      ? allStudents.filter((s) =>
          s.program?.toLowerCase().includes(notifyDiscipline.toLowerCase())
        )
      : allStudents;
    setSelectedStudentIds(new Set(filtered.map((s) => s.id)));
  };

  const filteredStudentsForNotify = notifyDiscipline
    ? allStudents.filter((s) =>
        s.program?.toLowerCase().includes(notifyDiscipline.toLowerCase())
      )
    : allStudents;

  const selectedDay = dateInputValue(selectedDate);
  const testsOnSelectedDate = beltTests.filter(
    (test) => test.date === selectedDay
  );
  const testDates = beltTests.map((test) => parseISO(test.date));
  const today = new Date();
  const start = dateInputValue(today);
  const until = dateInputValue(addDays(today, 30));
  const upcomingTests = beltTests.filter(
    (test) => test.date >= start && test.date <= until
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-primary" />
            Belt Test Schedule
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Schedule belt tests and notify students via their portal
          </p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="gap-2">
          <Plus className="w-4 h-4" />
          Schedule Test
        </Button>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-3">
        <Card className="admin-panel xl:col-span-2">
          <CardContent className="p-4">
            <Calendar
              mode="single"
              required
              month={month}
              onMonthChange={setMonth}
              selected={selectedDate}
              onSelect={selectDay}
              className="w-full p-0"
              classNames={{
                month: 'w-full space-y-3',
                caption: 'relative flex h-11 items-center justify-center',
                nav_button:
                  'inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted',
                head_row: 'grid grid-cols-7',
                head_cell: 'text-xs font-medium text-muted-foreground',
                row: 'grid grid-cols-7',
                cell: 'min-w-0 text-center p-0',
                day: 'h-11 w-full rounded-lg text-sm hover:bg-muted aria-selected:bg-primary aria-selected:text-white',
                day_today: 'font-bold underline underline-offset-2',
                day_outside: 'text-muted-foreground',
              }}
              modifiers={{ hasTest: testDates }}
              modifiersClassNames={{
                hasTest:
                  'font-bold text-primary after:mx-auto after:block after:h-1 after:w-1 after:rounded-full after:bg-current',
              }}
            />

            {isError ? (
              <Button
                variant="outline"
                className="mt-3"
                onClick={() => void refetch()}
              >
                Couldn’t load exams. Retry
              </Button>
            ) : isLoading ? (
              <Skeleton className="mt-4 h-12" />
            ) : (
              <div className="mt-4 pt-4 border-t">
                <h3 className="font-medium text-sm mb-3">
                  {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                </h3>
                {testsOnSelectedDate.length > 0 ? (
                  <div className="space-y-2">
                    {testsOnSelectedDate.map((test) => (
                      <div
                        key={test.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/50 p-3 [overflow-wrap:anywhere]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Award className="w-4 h-4 text-primary" />
                          <div>
                            <p className="font-medium text-sm">{test.title}</p>
                            {test.description && (
                              <p className="whitespace-pre-line text-xs text-muted-foreground">
                                {test.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenNotify(test)}
                            title="Send notifications"
                            aria-label={'Notify students about ' + test.title}
                          >
                            <Bell className="w-4 h-4 text-primary" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenDialog(test)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={'Delete ' + test.title}
                            onClick={() => setDeleting(test)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No tests scheduled for this date
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-4">
          <Card className="admin-panel">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Upcoming Tests
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {isError ? (
                <p className="text-sm text-muted-foreground">
                  Exam dates unavailable
                </p>
              ) : isLoading ? (
                <Skeleton className="h-20" />
              ) : upcomingTests.length > 0 ? (
                upcomingTests.map((test) => (
                  <div
                    key={test.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-muted/30 text-sm"
                  >
                    <button
                      type="button"
                      onClick={() => selectDay(parseISO(test.date))}
                      className="min-h-11 min-w-0 text-left [overflow-wrap:anywhere] hover:text-primary"
                    >
                      <span className="block font-medium">{test.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {[
                          displayDate(test.date),
                          examDetails(test.description).time,
                          examDetails(test.description).discipline,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-10 w-10 shrink-0 p-0"
                      onClick={() => handleOpenNotify(test)}
                      title="Notify students"
                      aria-label={'Notify students about ' + test.title}
                    >
                      <Bell className="w-3.5 h-3.5 text-primary" />
                    </Button>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-2">
                  No upcoming tests
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4" />
                Ready for Testing
                {readyStudents.length > 0 && (
                  <Badge variant="secondary" className="ml-auto">
                    {readyStudents.length}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-64 overflow-y-auto">
              {readyError ? (
                <Button variant="outline" onClick={() => void refreshReady()}>
                  Retry student list
                </Button>
              ) : loadingReady ? (
                <Skeleton className="h-16" />
              ) : readyStudents.length > 0 ? (
                readyStudents.map((progress) => (
                  <div
                    key={progress.id}
                    className="p-2 rounded-lg bg-green-500/10 text-sm"
                  >
                    <p className="font-medium text-green-700 dark:text-green-400">
                      {progress.student?.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {progress.student?.program} • {progress.stripe_count || 0}{' '}
                      stripes
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-2">
                  No students ready yet
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Schedule Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(next) => {
          if (!next && !saveMutation.isPending) handleCloseDialog();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-primary" />
              {editingTest ? 'Edit Belt Test' : 'Schedule Belt Test'}
            </DialogTitle>
            <DialogDescription>
              Time and discipline will appear with the event notes.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Test Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Belt Grading Test"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exam-date">Exam date</Label>
              <Input
                id="exam-date"
                type="date"
                required
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="discipline">Discipline (optional)</Label>
              <Input
                id="discipline"
                value={formData.discipline}
                onChange={(e) =>
                  setFormData({ ...formData, discipline: e.target.value })
                }
                placeholder="e.g. Karate, Taekwondo"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Time</Label>
              <Input
                id="time"
                type="time"
                value={formData.time}
                onChange={(e) =>
                  setFormData({ ...formData, time: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Notes (Optional)</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Additional details..."
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseDialog}
                disabled={saveMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Test'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleting(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete belt test?</DialogTitle>
            <DialogDescription>
              {deleting?.title} on {displayDate(deleting?.date)} will be removed
              from the calendar and events. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleting && deleteMutation.mutate(deleting.id)}
            >
              Delete test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Notify Students Dialog */}
      <Dialog
        open={notifyDialogOpen}
        onOpenChange={(next) => {
          if (!notifyMutation.isPending) setNotifyDialogOpen(next);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              Notify Students
            </DialogTitle>
            <DialogDescription>
              Send belt exam notification to selected students. They'll see it
              in their Student Portal.
              {notifyTest && (
                <span className="block mt-1 font-medium">
                  {notifyTest.title} —{' '}
                  {format(parseISO(notifyTest.date), 'MMM d, yyyy')}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="exam-student-filter">Filter by discipline</Label>
              <Input
                id="exam-student-filter"
                value={notifyDiscipline}
                disabled={notifyMutation.isPending}
                onChange={(e) => {
                  setNotifyDiscipline(e.target.value);
                  setSelectedStudentIds(new Set());
                }}
                placeholder="e.g. Karate (leave empty for all)"
              />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {filteredStudentsForNotify.length} student(s) •{' '}
                {selectedStudentIds.size} selected
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={selectAllStudents}
                disabled={
                  !filteredStudentsForNotify.length || notifyMutation.isPending
                }
                className="text-xs"
              >
                Select All
              </Button>
            </div>
            <ScrollArea className="h-[min(32dvh,250px)] border rounded-lg p-2">
              <div className="space-y-1">
                {filteredStudentsForNotify.map((student) => (
                  <label
                    key={student.id}
                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${selectedStudentIds.has(student.id) ? 'bg-primary/10' : 'hover:bg-muted/50'}`}
                  >
                    <Checkbox
                      checked={selectedStudentIds.has(student.id)}
                      disabled={notifyMutation.isPending}
                      onCheckedChange={() => toggleStudent(student.id)}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {student.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {student.program}
                      </p>
                    </div>
                  </label>
                ))}
                {studentsError ? (
                  <Button
                    variant="outline"
                    onClick={() => void refreshStudents()}
                  >
                    Retry student list
                  </Button>
                ) : loadingStudents ? (
                  <Skeleton className="h-20" />
                ) : (
                  filteredStudentsForNotify.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      No students found
                    </p>
                  )
                )}
              </div>
            </ScrollArea>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setNotifyDialogOpen(false)}
              disabled={notifyMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendNotify}
              disabled={
                selectedStudentIds.size === 0 || notifyMutation.isPending
              }
              className="gap-2"
            >
              {notifyMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Notify {selectedStudentIds.size} Student(s)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
