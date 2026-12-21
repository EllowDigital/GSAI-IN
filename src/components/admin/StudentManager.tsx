import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, LayoutGrid, Table2, Users, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useStudents } from '@/hooks/useStudents';
import { useAllStudentPrograms } from '@/hooks/useStudentPrograms';
import { useAdminCreateAction } from '@/hooks/useAdminCreateAction';
import { usePersistentState } from '@/hooks/usePersistentState';
import { parseProgramNames } from '@/utils/studentPrograms';
import { supabase } from '@/services/supabase/client';
import StudentModal from './StudentModal';
import StudentDeleteDialog from './StudentDeleteDialog';
import StudentSummaryCard from './StudentSummaryCard';
import StudentsTable from './students/StudentsTable';
import StudentsCards from './students/StudentsCards';
import RefreshButton from './RefreshButton';

export type DirectoryStudent = ReturnType<
  typeof useStudents
>['students'][number] & {
  belt_color?: string;
  programs: string[];
};

export default function StudentManager() {
  const {
    students,
    loading,
    filteredStudents,
    search,
    setSearch,
    sortConfig,
    requestSort,
    refetchStudents,
    isBackgroundRefreshing,
  } = useStudents();
  const [program, setProgram] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<DirectoryStudent | null>(
    null
  );
  const [deleteStudent, setDeleteStudent] = useState<DirectoryStudent | null>(
    null
  );
  const [viewMode, setViewMode] = usePersistentState<'cards' | 'table'>(
    'admin:students:view-mode',
    'cards',
    ['cards', 'table']
  );

  // Keep one lookup for the directory. Typing, sorting and switching layouts
  // should only change visible students, never trigger new belt requests.
  const ids = useMemo(() => students.map((s) => s.id), [students]);
  const { data: programs } = useAllStudentPrograms(ids);
  const { data: belts, refetch: refreshBelts } = useQuery({
    queryKey: ['student-progress', 'directory', ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_progress')
        .select('student_id, belt_levels:belt_levels(color)')
        .in('student_id', ids);
      if (error) throw error;
      return new Map(
        data.map((row) => [row.student_id, row.belt_levels?.color])
      );
    },
    staleTime: 30_000,
  });

  const programNames = useMemo(
    () =>
      new Map(
        students.map((s) => {
          const names = programs?.get(s.id) ?? parseProgramNames(s.program);
          return [s.id, names.length ? names : ['Unassigned']];
        })
      ),
    [students, programs]
  );

  const visibleStudents = useMemo(
    () =>
      filteredStudents
        .filter((s) => !program || programNames.get(s.id)?.includes(program))
        .map((s) => ({
          ...s,
          programs: programNames.get(s.id) ?? [],
          belt_color: belts ? belts.get(s.id) || 'White' : undefined,
        })),
    [filteredStudents, programNames, program, belts]
  );

  const addStudent = () => {
    setEditingStudent(null);
    setIsModalOpen(true);
  };
  useAdminCreateAction(addStudent);
  const handleEdit = (student: DirectoryStudent) => {
    setEditingStudent(student);
    setIsModalOpen(true);
  };
  const resetFilters = () => {
    setSearch('');
    setProgram('');
  };

  return (
    <div className="min-w-0 space-y-4">
      <section
        className="admin-panel space-y-3 p-3 sm:p-4"
        aria-label="Directory controls"
      >
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="relative w-full sm:min-w-[14rem] sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search by student or parent name"
              placeholder="Search student or parent"
              className="pl-9"
            />
          </div>
          <StudentSummaryCard
            programs={programNames}
            value={program}
            onChange={setProgram}
          />
          <RefreshButton
            showText={false}
            isLoading={loading || isBackgroundRefreshing}
            onRefresh={async () => {
              await Promise.all([
                refetchStudents(),
                ...(ids.length ? [refreshBelts()] : []),
              ]);
            }}
            className="h-10 w-10 shrink-0 p-0"
          />
          <Button onClick={addStudent} className="flex-1 sm:flex-none">
            <Plus />
            Add student
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span role="status">
              {loading ? (
                'Loading students…'
              ) : (
                <>
                  <strong className="font-semibold tabular-nums text-foreground">
                    {visibleStudents.length}
                  </strong>
                  {(search || program) && ` of ${students.length}`}{' '}
                  {students.length === 1 ? 'student' : 'students'}
                </>
              )}
            </span>
            {(search || program) && (
              <Button
                variant="link"
                size="sm"
                onClick={resetFilters}
                className="px-1"
              >
                Clear filters
              </Button>
            )}
          </div>
          <div
            className="admin-toggle rounded-lg"
            role="group"
            aria-label="Student layout"
          >
            {(['cards', 'table'] as const).map((mode) => (
              <Button
                key={mode}
                size="icon"
                className="h-9 w-10"
                variant={viewMode === mode ? 'default' : 'ghost'}
                aria-label={mode === 'cards' ? 'Card view' : 'Table view'}
                aria-pressed={viewMode === mode}
                title={mode === 'cards' ? 'Card view' : 'Table view'}
                onClick={() => setViewMode(mode)}
              >
                {mode === 'cards' ? <LayoutGrid /> : <Table2 />}
              </Button>
            ))}
          </div>
        </div>
      </section>
      {!loading && visibleStudents.length === 0 ? (
        <section className="admin-panel space-y-3 px-4 py-12 text-center">
          <Users className="mx-auto h-8 w-8 text-muted-foreground" />
          <h2 className="font-semibold">
            {students.length ? 'No matching students' : 'No students yet'}
          </h2>
          {students.length ? (
            <Button variant="outline" onClick={resetFilters}>
              Clear filters
            </Button>
          ) : (
            <Button onClick={addStudent}>
              <Plus />
              Add first student
            </Button>
          )}
        </section>
      ) : viewMode === 'cards' ? (
        <StudentsCards
          students={visibleStudents}
          loading={loading}
          onEdit={handleEdit}
          onDelete={setDeleteStudent}
        />
      ) : (
        <div className="admin-table-wrap">
          <StudentsTable
            students={visibleStudents}
            loading={loading}
            onEdit={handleEdit}
            onDelete={setDeleteStudent}
            sortConfig={sortConfig}
            requestSort={requestSort}
          />
        </div>
      )}
      {isModalOpen && (
        <StudentModal
          open
          onOpenChange={setIsModalOpen}
          student={editingStudent}
        />
      )}
      {deleteStudent && (
        <StudentDeleteDialog
          student={deleteStudent}
          onClose={() => setDeleteStudent(null)}
        />
      )}
    </div>
  );
}
