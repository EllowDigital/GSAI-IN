import { displayDate } from '@/utils/adminDates';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Edit,
  Trash2,
  User,
  Calendar,
  Phone,
  KeyRound,
  CircleCheck,
} from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { supabase } from '@/services/supabase/client';
import { useQuery } from '@tanstack/react-query';
import CreatePortalAccountDialog from '../CreatePortalAccountDialog';
import { StudentCardsGridSkeleton } from '../AdminSkeletons';
import type { DirectoryStudent } from '../StudentManager';
import StudentBelt from './StudentBelt';
import BatchTag from './BatchTag';

type Props = {
  students: DirectoryStudent[];
  onEdit: (student: DirectoryStudent) => void;
  onDelete: (student: DirectoryStudent) => void;
  loading: boolean;
};

export default function StudentsCards({
  students,
  onEdit,
  onDelete,
  loading,
}: Props) {
  const [portalStudent, setPortalStudent] = useState<DirectoryStudent | null>(
    null
  );
  const { data: portalAccountIds } = useQuery({
    queryKey: ['students-portal-status'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_portal_accounts')
        .select('student_id');
      if (error) throw error;
      return new Set(data.map((row) => row.student_id));
    },
    staleTime: 30000,
  });
  if (loading) return <StudentCardsGridSkeleton />;

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4">
        {students.map((stu) => (
          <article
            key={stu.id}
            className="admin-panel flex min-w-0 flex-col gap-4 p-4 [overflow-wrap:anywhere]"
          >
            <div className="flex gap-3">
              <Avatar className="h-11 w-11 ring-1 ring-border">
                {stu.profile_image_url && (
                  <AvatarImage
                    src={stu.profile_image_url}
                    alt=""
                    className="object-cover"
                  />
                )}
                <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                  {stu.name?.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 space-y-1">
                <h2 className="font-semibold leading-snug">{stu.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {stu.programs.join(' · ')}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {stu.programs.map((prog) => (
                    <BatchTag
                      key={prog}
                      program={prog}
                      named={stu.programs.length > 1}
                      batch={stu.batches[prog.trim().toLowerCase()]}
                    />
                  ))}
                </div>
                <StudentBelt color={stu.belt_color} />
              </div>
            </div>
            <dl className="mt-auto grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-2 text-[13px]">
              <dt className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4" />
                Joined
              </dt>
              <dd className="text-right">{displayDate(stu.join_date)}</dd>
              <dt className="flex items-center gap-2 text-muted-foreground">
                <User className="h-4 w-4" />
                Parent
              </dt>
              <dd className="text-right">{stu.parent_name || '—'}</dd>
              <dt className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-4 w-4" />
                Contact
              </dt>
              <dd className="text-right">
                {stu.parent_contact ? (
                  <a
                    href={`tel:${stu.parent_contact}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {stu.parent_contact}
                  </a>
                ) : (
                  '—'
                )}
              </dd>
            </dl>
            <div className="flex flex-wrap items-center gap-1 border-t pt-3">
              {portalAccountIds?.has(stu.id) ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CircleCheck className="h-4 w-4" />
                  Portal active
                </span>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={!portalAccountIds}
                  onClick={() => setPortalStudent(stu)}
                  aria-label={`Create portal account for ${stu.name}`}
                  className="h-10 gap-1 px-1 text-xs text-primary"
                >
                  <KeyRound />
                  Add login
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(stu)}
                aria-label={`Edit ${stu.name}`}
                className="ml-auto h-10 gap-1 px-2"
              >
                <Edit />
                Edit
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => onDelete(stu)}
                aria-label={`Delete ${stu.name}`}
                title="Delete student"
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 />
              </Button>
            </div>
          </article>
        ))}
      </div>
      <CreatePortalAccountDialog
        open={!!portalStudent}
        onOpenChange={(open) => {
          if (!open) setPortalStudent(null);
        }}
        student={portalStudent}
      />
    </>
  );
}
