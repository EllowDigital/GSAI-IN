import { displayDate } from '@/utils/adminDates';
import React from 'react';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, ArrowUp, ArrowDown, ChevronsUpDown } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import StudentBelt from './StudentBelt';
import BatchTag from './BatchTag';
import type { DirectoryStudent } from '../StudentManager';
import { StudentTableSkeleton } from '../AdminSkeletons';

type Props = {
  students: DirectoryStudent[];
  onEdit: (student: DirectoryStudent) => void;
  onDelete: (student: DirectoryStudent) => void;
  loading: boolean;
  sortConfig: {
    key: 'name' | 'program' | 'join_date';
    direction: 'asc' | 'desc';
  };
  requestSort: (key: 'name' | 'program' | 'join_date') => void;
};

const SortableHeader = ({
  children,
  active,
  direction,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  direction: string;
  onClick: () => void;
}) => (
  <TableHead
    aria-sort={
      active ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'
    }
  >
    <button
      className="flex min-h-10 items-center gap-1.5 hover:text-primary"
      onClick={onClick}
    >
      {children}
      {active ? (
        direction === 'asc' ? (
          <ArrowUp className="h-4 w-4 text-primary" />
        ) : (
          <ArrowDown className="h-4 w-4 text-primary" />
        )
      ) : (
        <ChevronsUpDown className="h-4 w-4" />
      )}
    </button>
  </TableHead>
);

export default function StudentsTable({
  students,
  onEdit,
  onDelete,
  loading,
  sortConfig,
  requestSort,
}: Props) {
  if (loading) return <StudentTableSkeleton />;

  return (
    <Table className="min-w-[900px] [overflow-wrap:anywhere]">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-[60px]" />
          <SortableHeader
            active={sortConfig.key === 'name'}
            direction={sortConfig.direction}
            onClick={() => requestSort('name')}
          >
            Name
          </SortableHeader>
          <TableHead className="min-w-[130px]">Aadhar</TableHead>
          <SortableHeader
            active={sortConfig.key === 'program'}
            direction={sortConfig.direction}
            onClick={() => requestSort('program')}
          >
            Programs
          </SortableHeader>
          <TableHead className="min-w-[90px]">Belt</TableHead>
          <SortableHeader
            active={sortConfig.key === 'join_date'}
            direction={sortConfig.direction}
            onClick={() => requestSort('join_date')}
          >
            Joined
          </SortableHeader>
          <TableHead className="min-w-[120px]">Parent</TableHead>
          <TableHead className="min-w-[120px]">Contact</TableHead>
          <TableHead className="sticky right-0 w-[100px] bg-muted text-center">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {students.map((stu, index) => {
          return (
            <TableRow
              key={stu.id}
              className={cn(
                'group transition-colors',
                index % 2 === 1 ? 'bg-muted/15' : ''
              )}
            >
              <TableCell className="py-2.5">
                <Avatar className="h-9 w-9 ring-1 ring-border">
                  {stu.profile_image_url ? (
                    <AvatarImage
                      src={stu.profile_image_url}
                      alt={stu.name}
                      className="object-cover"
                    />
                  ) : (
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                      {stu.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()
                        .slice(0, 2)}
                    </AvatarFallback>
                  )}
                </Avatar>
              </TableCell>
              <TableCell className="py-2.5">
                <span className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                  {stu.name}
                </span>
              </TableCell>
              <TableCell className="py-2.5">
                <span className="font-mono text-xs text-muted-foreground">
                  {stu.aadhar_number}
                </span>
              </TableCell>
              <TableCell className="py-2.5">
                <div className="flex flex-wrap gap-1">
                  {stu.programs.map((prog, i) => (
                    <span
                      key={prog}
                      className="inline-flex items-center gap-1.5"
                    >
                      <Badge
                        variant={i === 0 ? 'default' : 'secondary'}
                        className="text-xs px-2 py-0.5"
                      >
                        {prog}
                      </Badge>
                      <BatchTag
                        program={prog}
                        batch={stu.batches[prog.trim().toLowerCase()]}
                      />
                    </span>
                  ))}
                </div>
              </TableCell>
              <TableCell className="py-2.5">
                <StudentBelt color={stu.belt_color} />
              </TableCell>
              <TableCell className="py-2.5">
                <span className="text-xs text-muted-foreground">
                  {displayDate(stu.join_date)}
                </span>
              </TableCell>
              <TableCell className="py-2.5">
                <span className="text-xs text-foreground">
                  {stu.parent_name}
                </span>
              </TableCell>
              <TableCell className="py-2.5">
                <a
                  href={`tel:${stu.parent_contact}`}
                  className="text-sm text-primary hover:underline"
                >
                  {stu.parent_contact}
                </a>
              </TableCell>
              <TableCell className="sticky right-0 bg-card px-1 py-2.5">
                <div className="flex gap-1.5 justify-center">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Edit ${stu.name}`}
                    onClick={() => onEdit(stu)}
                    className="h-10 w-10 rounded-lg hover:bg-primary/10 hover:text-primary"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete ${stu.name}`}
                    onClick={() => onDelete(stu)}
                    className="h-10 w-10 rounded-lg hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
